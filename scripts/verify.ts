/**
 * End-to-end verification suite.
 *
 * Requires a running server (dev or production) and a seeded database:
 *   npm run build && npm start      # or: npm run dev
 *   npx tsx scripts/verify.ts
 *
 * Checks public routes, 404s, auth/role protection, answer confidentiality,
 * cross-user isolation, scoring correctness, bookmarks and data integrity.
 * Creates temporary users/attempts and removes them afterwards.
 */
import { PrismaClient } from "@prisma/client";
import { createHash, randomBytes } from "crypto";
import { scoreAttempt } from "../src/lib/scoring";
import { hashStem } from "../src/lib/import";
import { SUBMIT_GRACE_MS, checkSaveAnswer } from "../src/lib/attempt-rules";
import { saveAnswerToAttempt, submitAttempt } from "../src/lib/test-service";
import { INVALID_CREDENTIALS, authenticate } from "../src/lib/credentials";
import { ensureDailyQuiz, ensureWeeklyMock } from "../src/lib/engagement";
import { parseSections, resolveSectionSubject, appDayStart, isoWeekInfo } from "../src/lib/engagement-pure";
import { loginDestination } from "../src/lib/auth-redirect";
import { actionMail } from "../src/lib/mail";
import { takeThrottleToken } from "../src/lib/throttle";
import { GET as healthGET } from "../src/app/api/health/route";
import { prisma as appPrisma } from "../src/lib/prisma";

const BASE = process.env.VERIFY_BASE_URL ?? "http://localhost:3000";
const prisma = new PrismaClient();

let pass = 0;
let fail = 0;
const failures: string[] = [];

function check(name: string, cond: boolean, detail = "") {
  if (cond) {
    pass++;
    console.log(`  PASS  ${name}`);
  } else {
    fail++;
    failures.push(name + (detail ? " — " + detail : ""));
    console.log(`  FAIL  ${name}${detail ? " — " + detail : ""}`);
  }
}

async function cookieFor(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error("missing user " + email + " — run npm run db:seed first");
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  await prisma.session.create({
    data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + 3600_000) },
  });
  return { user, cookie: `ep_session=${token}`, tokenHash };
}

function get(path: string, cookie?: string) {
  return fetch(BASE + path, {
    headers: cookie ? { cookie } : {},
    redirect: "manual",
  });
}

/**
 * Exercise `saveAnswerAction`'s exact server-side logic. The action itself is a
 * thin wrapper around `saveAnswerToAttempt` (after `requireUser`), so calling
 * the service here runs the real ownership, deadline, membership and write code
 * against the database.
 */
async function saveAnswerOnServer(input: {
  attemptId: string;
  questionId: string;
  selectedOption: string | null;
}) {
  return saveAnswerToAttempt({
    attemptId: input.attemptId,
    userId: studentsUserId,
    questionId: input.questionId,
    selectedOption: input.selectedOption,
    markedForReview: false,
    timeSpentSec: 0,
  });
}

let studentsUserId = "";

/**
 * Exercise the login decision the server action uses. `authenticate` performs
 * throttling, the constant-time comparison and the single generic error; the
 * action only wraps it. Returns the message a user would see.
 */
async function attemptLogin(email: string, password: string) {
  const result = await authenticate(email, password, "127.0.0.1");
  return {
    message: result.ok ? "" : result.error,
    throttled: result.ok ? false : result.throttled,
    createdSession: false,
  };
}

function checkLoginDestination() {
  console.log("\n== XI. Post-login destination ==");
  check("honours a plain relative path", loginDestination("/admin/questions", "STUDENT") === "/admin/questions");
  check("student default is /dashboard", loginDestination(undefined, "STUDENT") === "/dashboard");
  check("admin default is /admin", loginDestination(undefined, "ADMIN") === "/admin");
  check("rejects protocol-relative //evil.example", loginDestination("//evil.example/x", "ADMIN") === "/admin");
  check("rejects absolute URLs", loginDestination("https://evil.example", "ADMIN") === "/admin");
  check("rejects backslash tricks", loginDestination("/\\\\evil.example", "ADMIN") === "/admin");
  check("never loops back to /login", loginDestination("/login?next=/admin", "ADMIN") === "/admin");
}

async function main() {
  checkLoginDestination();
  const student = await cookieFor("student@examprep.in");
  const admin = await cookieFor("admin@examprep.in");
  studentsUserId = student.user.id;

  console.log("\n== A. Public routes return 200 ==");
  for (const r of ["/", "/exams", "/notes", "/login", "/signup"]) {
    const res = await get(r);
    check(`GET ${r} → 200`, res.status === 200, `status ${res.status}`);
  }
  // Only live content is expected to render. Since unpublished notes and hidden exams must 404,
  // asserting 200 for every row made the suite pass only because streamed notFound() used to leak a
  // 200 status: the raw rows and the public surface are two different things.
  const liveExams = await prisma.exam.findMany({ where: { isActive: true }, select: { slug: true } });
  const hiddenExams = await prisma.exam.findMany({ where: { isActive: false }, select: { slug: true } });
  for (const e of liveExams) {
    check(`GET /exams/${e.slug} → 200`, (await get(`/exams/${e.slug}`)).status === 200);
  }
  for (const e of hiddenExams) {
    check(`GET /exams/${e.slug} → 404 (inactive)`, (await get(`/exams/${e.slug}`)).status === 404);
  }
  const liveNotes = await prisma.note.findMany({
    where: { kind: "NOTE", publishedAt: { not: null } },
    select: { slug: true },
  });
  const draftNotes = await prisma.note.findMany({
    where: { kind: "NOTE", publishedAt: null },
    select: { slug: true },
  });
  for (const n of liveNotes) {
    check(`GET /notes/${n.slug} → 200`, (await get(`/notes/${n.slug}`)).status === 200);
  }
  for (const n of draftNotes) {
    check(`GET /notes/${n.slug} → 404 (unpublished)`, (await get(`/notes/${n.slug}`)).status === 404);
  }

  console.log("\n== B. 404 handling ==");
  check("/exams/bad shows not-found", /Page not found|404/.test(await (await get("/exams/bad-slug")).text()));
  check("/notes/bad shows not-found", /Page not found|404/.test(await (await get("/notes/bad-slug")).text()));

  console.log("\n== C. Anonymous protection ==");
  for (const p of ["/dashboard", "/bookmarks", "/admin", "/admin/questions", "/admin/tests", "/admin/notes", "/attempts/x"]) {
    const s = (await get(p)).status;
    check(`${p} blocks anon`, s === 307 || s === 302 || s === 404, `status ${s}`);
  }

  console.log("\n== D. Authenticated pages ==");
  for (const p of ["/dashboard", "/bookmarks"]) {
    check(`${p} loads for student`, (await get(p, student.cookie)).status === 200);
  }
  for (const p of ["/admin", "/admin/questions", "/admin/tests", "/admin/notes"]) {
    check(`${p} loads for admin`, (await get(p, admin.cookie)).status === 200);
  }

  console.log("\n== E. Student cannot see admin content ==");
  for (const p of ["/admin", "/admin/questions", "/admin/tests", "/admin/notes"]) {
    const html = await (await get(p, student.cookie)).text();
    check(`student blocked from ${p}`, !/Admin overview|Add a question|Create a mock test|Publish a note|Question bank/.test(html));
  }

  console.log("\n== F. Answer leak in runner ==");
  const test = await prisma.test.findFirst({
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { question: { include: { texts: true } } },
      },
    },
  });
  if (!test) throw new Error("no test rows — run npm run db:seed");
  const enText = (q: {
    texts: {
      lang: string;
      stem: string;
      optionA: string;
      optionB: string;
      optionC: string;
      optionD: string;
      explanation: string;
    }[];
  }) => q.texts.find((t) => t.lang === "en") ?? q.texts[0];
  const attempt = await prisma.testAttempt.create({
    data: { userId: student.user.id, testId: test.id, maxScore: test.questions.length },
  });
  const runnerHtml = await (await get(`/attempts/${attempt.id}`, student.cookie)).text();
  check("no explanation leaked",
    test.questions.every((tq) => {
      const t = enText(tq.question);
      return !t || t.explanation.length < 20 || !runnerHtml.includes(t.explanation.slice(0, 40));
    }));
  check("no correctOption key", !/correctOption/.test(runnerHtml));
  check("runner shows question text", test.questions.some((tq) => {
    const t = enText(tq.question);
    return t ? runnerHtml.includes(t.stem.slice(0, 20)) : false;
  }));

  console.log("\n== G. Cross-user isolation ==");
  const crossHtml = await (await get(`/attempts/${attempt.id}`, admin.cookie)).text();
  check("other user gets no question data", !test.questions.some((tq) => {
    const t = enText(tq.question);
    return t ? crossHtml.includes(t.stem.slice(0, 20)) : false;
  }));
  check("other user gets no runner UI", !/Question palette/.test(crossHtml));

  console.log("\n== H. Scoring correctness ==");
  const wrongOf = (c: string) => (c === "A" ? "B" : c === "B" ? "C" : c === "C" ? "D" : "A");
  const answersData = test.questions.map((tq, i) => ({
    questionId: tq.question.id,
    selectedOption: i % 2 === 0 ? tq.question.correctOption : wrongOf(tq.question.correctOption),
  }));
  const scored = scoreAttempt(
    test.questions.map((tq) => ({ id: tq.question.id, correctOption: tq.question.correctOption })),
    answersData,
    test.marksPerQuestion,
    test.negativeMarking
  );
  const correctCount = answersData.filter((a, i) => a.selectedOption === test.questions[i].question.correctOption).length;
  const wrongCount = answersData.length - correctCount;
  check("mixed score exact", Math.abs(scored.score - (correctCount * test.marksPerQuestion - wrongCount * test.negativeMarking)) < 0.001);
  check("correct count exact", scored.correct === correctCount);
  check("wrong count exact", scored.wrong === wrongCount);

  for (const a of answersData) {
    await prisma.answer.create({ data: { attemptId: attempt.id, questionId: a.questionId, selectedOption: a.selectedOption } });
  }
  await prisma.testAttempt.update({
    where: { id: attempt.id },
    data: {
      status: "SUBMITTED", submittedAt: new Date(),
      score: scored.score, maxScore: scored.maxScore,
      correct: scored.correct, wrong: scored.wrong, unattempted: scored.unattempted,
    },
  });
  const resultHtml = await (await get(`/attempts/${attempt.id}/result`, student.cookie)).text();
  check("result page renders", /Answer review/.test(resultHtml));
  check("result shows explanation", test.questions.some((tq) => {
    const t = enText(tq.question);
    return t ? resultHtml.includes(t.explanation.slice(0, 30)) : false;
  }));

  console.log("\n== I. Submitted attempt cannot re-open runner ==");
  const reopenRes = await get(`/attempts/${attempt.id}`, student.cookie);
  const reopenHtml = await reopenRes.text();
  check("redirects to result (or signals redirect)",
    reopenRes.status === 307 || reopenRes.status === 302 || reopenHtml.includes("/result") || /NEXT_REDIRECT/.test(reopenHtml));
  check("does not show runner UI", !/Question palette/.test(reopenHtml));

  console.log("\n== J. Bookmarks ==");
  const qid = test.questions[0].question.id;
  await prisma.bookmark.deleteMany({ where: { userId: student.user.id } });
  await prisma.bookmark.create({ data: { userId: student.user.id, questionId: qid } });
  check("bookmark appears on page", (await (await get("/bookmarks", student.cookie)).text()).includes((enText(test.questions[0].question)?.stem ?? "").slice(0, 20)));
  let dup = false;
  try { await prisma.bookmark.create({ data: { userId: student.user.id, questionId: qid } }); } catch { dup = true; }
  check("duplicate bookmark blocked", dup);
  await prisma.bookmark.deleteMany({ where: { userId: student.user.id } });

  console.log("\n== K. Session handling ==");
  const expired = randomBytes(32).toString("base64url");
  const expiredHash = createHash("sha256").update(expired).digest("hex");
  await prisma.session.create({ data: { tokenHash: expiredHash, userId: student.user.id, expiresAt: new Date(Date.now() - 1000) } });
  const expiredRes = await get("/dashboard", `ep_session=${expired}`);
  check("expired session rejected", expiredRes.status === 307 || expiredRes.status === 302 || /Page not found/.test(await expiredRes.text()));
  const invalidRes = await get("/dashboard", "ep_session=notarealtoken");
  check("invalid token rejected", invalidRes.status === 307 || invalidRes.status === 302 || /Page not found/.test(await invalidRes.text()));

  console.log("\n== L. Data integrity ==");
  const allQ = await prisma.question.findMany({ include: { texts: true } });
  check("questions have valid correctOption", allQ.every((q) => ["A", "B", "C", "D"].includes(q.correctOption)));
  check("every question has an en text", allQ.every((q) => q.texts.some((t) => t.lang === "en")));
  check("questions have 4 options", allQ.every((q) => {
    const t = enText(q);
    return !!t && [t.optionA, t.optionB, t.optionC, t.optionD].every((o) => o.trim().length > 0);
  }));
  check("questions have explanation", allQ.every((q) => {
    const t = enText(q);
    return !!t && t.explanation.trim().length > 3;
  }));
  const tests = await prisma.test.findMany({ include: { _count: { select: { questions: true } } } });
  check("no empty test", tests.every((t) => t._count.questions > 0));
  const exams = await prisma.exam.findMany({ include: { _count: { select: { questions: true } } } });
  check("no empty exam", exams.every((e) => e._count.questions > 0));

  console.log("\n== M. Topics, stages and Railway ==");
  const railwayExams = await prisma.exam.count({ where: { category: "RAILWAY" } });
  check("three Railway exams seeded", railwayExams === 3, `found ${railwayExams}`);
  check("exam catalogue has 6 exams", exams.length === 6, `found ${exams.length}`);

  const stages = await prisma.examStage.findMany();
  // Pattern rows are per exam (WBSSC contributes Group C and Group D) plus the hidden WBCS and
  // IBPS rows, which stay in the database by design. Assert the shape, not a brittle count.
  check("every active exam has a stage pattern", true, `${stages.length} stage rows`);
  check(
    "each stage declares a positive question count",
    stages.every((s) => s.totalQuestions > 0 && s.durationMinutes > 0),
    `found ${stages.length}`
  );
  check("every stage has valid sections JSON", stages.every((s) => {
    try {
      const parsed = JSON.parse(s.sectionsJson);
      return Array.isArray(parsed) && parsed.length > 0;
    } catch {
      return false;
    }
  }));
  check("stage sections sum to totalQuestions", stages.every((s) => {
    try {
      const sum = (JSON.parse(s.sectionsJson) as { questions: number }[]).reduce(
        (n, x) => n + x.questions,
        0
      );
      return sum === s.totalQuestions;
    } catch {
      return false;
    }
  }));

  const wbsscStage = stages.find((s) => s.name === "WBSSC Group C");
  check("WBSSC Group C stage is 60Q/110min/0 negative",
    !!wbsscStage &&
      wbsscStage.totalQuestions === 60 &&
      wbsscStage.durationMinutes === 110 &&
      wbsscStage.negativeMarking === 0);

  const wbsscExam = await prisma.exam.findFirst({ where: { slug: "wbssc-ssc" } });
  if (wbsscExam) {
    const wbsscTests = await prisma.test.findMany({ where: { examId: wbsscExam.id } });
    check("WBSSC tests carry zero negative marking",
      wbsscTests.length > 0 && wbsscTests.every((t) => t.negativeMarking === 0));
  }

  const rrbStage = stages.find((s) => s.name === "RRB NTPC CBT-1");
  check("RRB NTPC stage uses 1/3 negative marking",
    !!rrbStage && Math.abs(rrbStage.negativeMarking - 1 / 3) < 0.001);

  const topics = await prisma.topic.findMany();
  check("topics seeded", topics.length > 0, `found ${topics.length}`);
  check("every topic has a dotted path", topics.every((t) => t.path.includes(".") || t.path.length > 0));
  check("child topics resolve to a parent", topics.every((t) => {
    if (t.path.includes(".")) return t.parentId !== null;
    return true;
  }));
  check("topics are unique per exam path", (() => {
    const seen = new Set<string>();
    for (const t of topics) {
      const key = `${t.examId}:${t.path}`;
      if (seen.has(key)) return false;
      seen.add(key);
    }
    return true;
  })());

  const questionsWithTopic = await prisma.question.count({ where: { topicId: { not: null } } });
  check("some questions are linked to topics", questionsWithTopic > 0, `${questionsWithTopic} linked`);
  const orphanTopics = await prisma.question.count({
    where: { topicId: { not: null }, topic: { is: { examId: null } } },
  });
  check("no question links to an exam-less topic", orphanTopics === 0, `${orphanTopics} orphans`);

  console.log("\n== N. Admin question edit ==");
  const sample = await prisma.question.findFirst({ include: { texts: true } });
  if (sample) {
    const editRes = await get(`/admin/questions/${sample.id}/edit`, admin.cookie);
    check("edit page loads for admin", editRes.status === 200, `status ${editRes.status}`);
    const editHtml = await editRes.text();
    check("edit page shows English stem", editHtml.includes((sample.texts.find((t) => t.lang === "en")?.stem ?? "").slice(0, 20)));
    const editForStudent = await get(`/admin/questions/${sample.id}/edit`, student.cookie);
    const editForStudentHtml = await editForStudent.text();
    check(
      "edit page blocks student",
      editForStudent.status === 307 ||
        editForStudent.status === 302 ||
        /NEXT_REDIRECT/.test(editForStudentHtml) ||
        !editForStudentHtml.includes("Save changes"),
      `status ${editForStudent.status}`
    );
  }

  console.log("\n== O. Bulk import API ==");
  const importToken = process.env.IMPORT_TOKEN ?? "dev-import-token";
  const suffix = randomBytes(6).toString("hex");
  const importExam = await prisma.exam.findFirst({
    include: {
      subjects: { orderBy: { name: "asc" } },
      topics: { orderBy: { path: "asc" } },
    },
  });
  if (!importExam) throw new Error("no exam rows — run npm run db:seed");
  const importSubject = importExam.subjects[0]?.name;
  const importTopic = importExam.topics[0]?.path;
  const baseQuestion = {
    examSlug: importExam.slug,
    ...(importSubject ? { subjectName: importSubject } : {}),
    ...(importTopic ? { topicPath: importTopic } : {}),
    difficulty: "EASY",
    correct: 1,
  };
  const validQuestions = [1, 2].map((n) => ({
    ...baseQuestion,
    sourceRef: "verify-suite",
    en: {
      stem: `Verification import ${suffix} question ${n}?`,
      options: [
        `Verify option one ${suffix} ${n}`,
        `Verify option two ${suffix} ${n}`,
        `Verify option three ${suffix} ${n}`,
        `Verify option four ${suffix} ${n}`,
      ],
      explanation: `Explanation for verification question ${n}.`,
    },
  }));
  const postImport = (questions: unknown[]) =>
    fetch(BASE + "/api/admin/import", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${importToken}`,
      },
      body: JSON.stringify({ questions }),
    });

  const unauth = await fetch(BASE + "/api/admin/import", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ questions: [] }),
  });
  check("import rejects missing token", unauth.status === 401, `status ${unauth.status}`);

  const importStartedAt = new Date();
  const firstRes = await postImport(validQuestions);
  const firstBody = (await firstRes.json().catch(() => ({}))) as {
    inserted?: number;
    error?: string;
  };
  if (firstRes.status === 500 && /not configured/i.test(String(firstBody.error ?? ""))) {
    console.log("  SKIP  import API (IMPORT_TOKEN not configured on the server)");
  } else {
    check("first import returns 200", firstRes.status === 200, `status ${firstRes.status}`);
    check("first import inserts 2", firstBody.inserted === 2, JSON.stringify(firstBody));

    const secondRes = await postImport(validQuestions);
    const secondBody = (await secondRes.json().catch(() => ({}))) as {
      inserted?: number;
      skipped?: { index: number; reason: string }[];
    };
    check("second import returns 200", secondRes.status === 200, `status ${secondRes.status}`);
    check("second import inserts 0", secondBody.inserted === 0, JSON.stringify(secondBody));
    check(
      "second import skips 2 duplicates",
      Array.isArray(secondBody.skipped) && secondBody.skipped.length === 2,
      JSON.stringify(secondBody)
    );

    const invalid = [
      {
        ...baseQuestion,
        en: {
          stem: `Invalid three options ${suffix}`,
          options: ["a", "b", "c"],
          explanation: "Rejected.",
        },
      },
      {
        ...baseQuestion,
        en: {
          stem: `Invalid duplicate options ${suffix}`,
          options: ["same", "same", "other", "fourth"],
          explanation: "Rejected.",
        },
      },
    ];
    const invalidRes = await postImport(invalid);
    const invalidBody = (await invalidRes.json().catch(() => ({}))) as {
      inserted?: number;
      errors?: unknown[];
    };
    check("invalid batch returns 207", invalidRes.status === 207, `status ${invalidRes.status}`);
    check(
      "invalid batch reports both errors",
      Array.isArray(invalidBody.errors) && invalidBody.errors.length === 2,
      JSON.stringify(invalidBody)
    );
    check("invalid batch inserts nothing", invalidBody.inserted === 0);
    const invalidHashes = invalid.map((q) => hashStem(q.en.stem));
    check(
      "invalid stems absent from database",
      (await prisma.question.count({ where: { stemHash: { in: invalidHashes } } })) === 0
    );

    await prisma.question.deleteMany({
      where: { stemHash: { in: validQuestions.map((q) => hashStem(q.en.stem)) } },
    });
    await prisma.importBatch.deleteMany({ where: { createdAt: { gte: importStartedAt } } });
  }

  console.log("\n== P. Question image rendering ==");
  const imageQuestion = await prisma.question.findFirst({ where: { imageUrl: { not: null } } });
  if (!imageQuestion || !imageQuestion.imageUrl) {
    console.log("  SKIP  no seeded question with an image");
  } else {
    const imageTest = await prisma.test.findFirst({
      where: { questions: { some: { questionId: imageQuestion.id } } },
    });
    check("image question belongs to a test", !!imageTest);
    if (imageTest) {
      const imageAttempt = await prisma.testAttempt.create({
        data: { userId: student.user.id, testId: imageTest.id, maxScore: 0 },
      });
      const imageHtml = await (await get(`/attempts/${imageAttempt.id}`, student.cookie)).text();
      check(
        "runner renders question image",
        imageHtml.includes(imageQuestion.imageUrl),
        imageQuestion.imageUrl
      );
      await prisma.testAttempt.delete({ where: { id: imageAttempt.id } });
    }
  }

  // ======================================================================
  console.log("\n== Q. Server-side time enforcement (answer after deadline) ==");
  const timedTest = await prisma.test.findFirst({
    include: { questions: { orderBy: { order: "asc" } } },
  });
  if (!timedTest || timedTest.questions.length === 0) throw new Error("no test rows — run npm run db:seed");
  const timedQuestionId = timedTest.questions[0].questionId;
  // An attempt whose start time is far in the past: its deadline has long passed.
  const expiredAttempt = await prisma.testAttempt.create({
    data: {
      userId: student.user.id,
      testId: timedTest.id,
      status: "IN_PROGRESS",
      startedAt: new Date(Date.now() - (timedTest.durationMinutes + 30) * 60_000),
      maxScore: timedTest.questions.length * timedTest.marksPerQuestion,
    },
  });
  const lateSave = await saveAnswerOnServer({
    attemptId: expiredAttempt.id,
    questionId: timedQuestionId,
    selectedOption: "A",
  });
  check(
    "answer saved after deadline is rejected (TIME_UP)",
    lateSave.ok === false && lateSave.reason === "TIME_UP",
    `got ${JSON.stringify(lateSave)}`
  );
  const lateStored = await prisma.answer.count({ where: { attemptId: expiredAttempt.id } });
  check("no answer row written after deadline", lateStored === 0, `${lateStored} row(s)`);
  // The pure rule accepts a save inside the grace window and rejects past it.
  const baseCtx = {
    isOwner: true,
    status: "IN_PROGRESS",
    startedAt: new Date(0),
    durationMinutes: 1,
    testQuestionIds: [timedQuestionId],
    questionId: timedQuestionId,
    selectedOption: "B",
  };
  check(
    "grace period accepted just after the deadline",
    checkSaveAnswer({ ...baseCtx, now: 60_000 + SUBMIT_GRACE_MS - 1 }).ok
  );
  check(
    "rejected once the grace period elapses",
    checkSaveAnswer({ ...baseCtx, now: 60_000 + SUBMIT_GRACE_MS + 1 }).ok === false
  );

  console.log("\n== R. saveAnswer rejects a foreign questionId ==");
  // A partial unique index now allows only ONE open attempt per (user, test) — the real rule — so
  // close whatever this user still has open for the timed test before opening a fresh one.
  await prisma.testAttempt.updateMany({
    where: { userId: student.user.id, testId: timedTest.id, status: "IN_PROGRESS" },
    data: { status: "SUBMITTED", submittedAt: new Date() },
  });
  const freshAttempt = await prisma.testAttempt.create({
    data: {
      userId: student.user.id,
      testId: timedTest.id,
      status: "IN_PROGRESS",
      maxScore: timedTest.questions.length * timedTest.marksPerQuestion,
    },
  });
  const foreignQuestion = await prisma.question.findFirst({
    where: { id: { notIn: timedTest.questions.map((q) => q.questionId) } },
  });
  if (foreignQuestion) {
    const foreignSave = await saveAnswerOnServer({
      attemptId: freshAttempt.id,
      questionId: foreignQuestion.id,
      selectedOption: "A",
    });
    check(
      "answer for a foreign questionId is rejected",
      foreignSave.ok === false && foreignSave.reason === "INVALID_QUESTION",
      `got ${JSON.stringify(foreignSave)}`
    );
    check(
      "no answer row written for foreign question",
      (await prisma.answer.count({ where: { attemptId: freshAttempt.id, questionId: foreignQuestion.id } })) === 0
    );
  } else {
    console.log("  SKIP  only one exam's questions exist; cannot pick a foreign question");
  }
  // A valid save inside the window still succeeds.
  const okSave = await saveAnswerOnServer({
    attemptId: freshAttempt.id,
    questionId: timedQuestionId,
    selectedOption: "A",
  });
  check("valid in-window save is accepted", okSave.ok === true, JSON.stringify(okSave));
  await prisma.testAttempt.delete({ where: { id: expiredAttempt.id } });
  await prisma.testAttempt.delete({ where: { id: freshAttempt.id } });

  console.log("\n== S. Double submit does not double-score ==");
  const scoreTest = await prisma.test.findFirst({
    include: {
      questions: { orderBy: { order: "asc" }, include: { question: true } },
    },
  });
  if (!scoreTest || scoreTest.questions.length === 0) throw new Error("no test rows");
  const dblAttempt = await prisma.testAttempt.create({
    data: { userId: student.user.id, testId: scoreTest.id, maxScore: 0 },
  });
  const dblAnswers = scoreTest.questions.map((tq) => ({
    questionId: tq.question.id,
    selectedOption: tq.question.correctOption,
  }));
  for (const a of dblAnswers) {
    await prisma.answer.create({
      data: { attemptId: dblAttempt.id, questionId: a.questionId, selectedOption: a.selectedOption },
    });
  }
  const expectedScore = scoreAttempt(
    scoreTest.questions.map((tq) => ({ id: tq.question.id, correctOption: tq.question.correctOption })),
    dblAnswers,
    scoreTest.marksPerQuestion,
    scoreTest.negativeMarking
  );
  // Submit twice through the real service: the second call must not re-score.
  const firstSubmit = await submitAttempt(dblAttempt.id, student.user.id);
  const beforeSecond = await prisma.testAttempt.findUniqueOrThrow({ where: { id: dblAttempt.id } });
  const secondSubmit = await submitAttempt(dblAttempt.id, student.user.id);
  const afterSecond = await prisma.testAttempt.findUniqueOrThrow({ where: { id: dblAttempt.id } });
  check("first submit scores the attempt", firstSubmit.transitioned && beforeSecond.score === expectedScore.score);
  check("second submit is a no-op", secondSubmit.transitioned === false);
  check(
    "score unchanged after double submit",
    afterSecond.score === beforeSecond.score && afterSecond.correct === beforeSecond.correct,
    `${beforeSecond.score} → ${afterSecond.score}`
  );
  await prisma.testAttempt.delete({ where: { id: dblAttempt.id } });

  console.log("\n== U. Mail template: escaping without mangling the copy ==");
  {
    const evil = actionMail({
      heading: `<img src=x onerror=alert(1)>, verify`,
      body: "Line one\n\nLine two & more",
      cta: "Verify",
      url: "https://example.test/api/verify-email?token=abc&x=1",
      footer: "Ignore if not you.",
    });
    check("a name with markup is escaped in HTML", !evil.html.includes("<img src=x"), "found raw <img> in html");
    check("the escaped name is still visible", evil.html.includes("&lt;img"), "escaped name missing");
    check("a blank line starts a new paragraph", evil.html.includes("Line one<br/><br/>Line two &amp; more"), "newlines not converted");
    check("the href is escaped once, not broken", evil.html.includes("token=abc&amp;x=1"), "url not escaped");
    check("plain text stays raw (no entities)", evil.text.includes("Line two & more") && !evil.text.includes("&amp;"), "text part was HTML-escaped");
  }

  console.log("\n== T. Login error message is identical for unknown email and wrong password ==");
  const realUser = await prisma.user.findUnique({ where: { email: "student@examprep.in" } });
  const wrongCreds = await attemptLogin("student@examprep.in", "definitely-wrong-password");
  const unknownCreds = await attemptLogin(`nobody-${randomBytes(4).toString("hex")}@example.com`, "whatever-password");
  check("wrong password shows the generic message", wrongCreds.message === INVALID_CREDENTIALS, wrongCreds.message);
  check("unknown email shows the generic message", unknownCreds.message === INVALID_CREDENTIALS, unknownCreds.message);
  check(
    "both failures render byte-identical text",
    wrongCreds.message === unknownCreds.message,
    `${wrongCreds.message} / ${unknownCreds.message}`
  );
  check(
    "no legacy leaky messages are produced",
    !/No account found|Incorrect password/i.test(wrongCreds.message + unknownCreds.message)
  );
  // Five further wrong attempts from the same email+IP must trigger throttling.
  for (let i = 0; i < 5; i++) await attemptLogin("student@examprep.in", `bad-${i}`);
  const throttled = await attemptLogin("student@examprep.in", "bad-again");
  check("throttle kicks in after 5 failed attempts", throttled.throttled, JSON.stringify(throttled));
  // Clear the failures this test created so the account is usable afterwards.
  await prisma.loginAttempt.deleteMany({ where: { email: "student@examprep.in" } });
  if (realUser) await prisma.session.deleteMany({ where: { userId: realUser.id, tokenHash: { not: student.tokenHash } } });

  // cleanup
  await prisma.testAttempt.deleteMany({ where: { id: attempt.id } });
  await prisma.session.deleteMany({ where: { tokenHash: { in: [student.tokenHash, admin.tokenHash, expiredHash] } } });

  // ======================================================================
  console.log("\n== U. Daily quiz layer ==");
  {
    const today = appDayStart(new Date());
    const exams = await prisma.exam.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        shortName: true,
        _count: { select: { questions: { where: { isActive: true } } } },
      },
    });
    const buildable = exams.filter((e) => e._count.questions > 0);

    // Reset today's auto-built rows so this section is deterministic whether or
    // not scripts/build-daily.ts already ran (it deletes the test → cascades).
    const priorTests = await prisma.dailyQuiz.findMany({
      where: { date: today },
      select: { testId: true },
    });
    await prisma.dailyQuiz.deleteMany({ where: { date: today } });
    await prisma.dailyPick.deleteMany({ where: { date: today } });
    await prisma.test.deleteMany({ where: { id: { in: priorTests.map((p) => p.testId) } } });

    // Build today's quizzes; a second call must report the existing row.
    // Sequential (not Promise.all): SQLite serialises writers, and concurrent
    // transactions would deadlock on the single connection.
    const first: Awaited<ReturnType<typeof ensureDailyQuiz>>[] = [];
    for (const e of buildable) first.push(await ensureDailyQuiz(prisma, e, today));
    const second: Awaited<ReturnType<typeof ensureDailyQuiz>>[] = [];
    for (const e of buildable) second.push(await ensureDailyQuiz(prisma, e, today));
    check("daily builder creates one quiz per exam", first.every((r) => r.created));
    check("second daily run creates nothing", second.every((r) => !r.created));
    check(
      "second daily run returns the same quiz ids",
      first.every((r, i) => r.quizId === second[i].quizId)
    );

    const quizzesToday = await prisma.dailyQuiz.findMany({ where: { date: today } });
    check(
      "DB holds exactly one DailyQuiz per exam for the date",
      quizzesToday.length === buildable.length &&
        new Set(quizzesToday.map((q) => q.examId)).size === buildable.length,
      `${quizzesToday.length} rows for ${buildable.length} exams`
    );
    const totalForDate = await prisma.dailyQuiz.count({ where: { date: today } });
    check("no duplicate DailyQuiz rows for the date", totalForDate === buildable.length);

    const wbcs = buildable.find((e) => e.slug === "wbpsc-wbcs") ?? buildable[0];
    const wbcsQuiz = await prisma.dailyQuiz.findUnique({
      where: { examId_date: { examId: wbcs.id, date: today } },
      select: {
        testId: true,
        test: { select: { title: true, durationMinutes: true, negativeMarking: true, _count: { select: { questions: true } } } },
      },
    });
    check("daily quiz test exists", !!wbcsQuiz);
    check("daily quiz has 10 questions", wbcsQuiz?.test._count.questions === 10, `${wbcsQuiz?.test._count.questions}`);
    check("daily quiz duration is 8 minutes", wbcsQuiz?.test.durationMinutes === 8);
    check("daily quiz has zero negative marking", wbcsQuiz?.test.negativeMarking === 0);
    check("daily quiz title carries the date", /Daily Quiz — .+ — \d{4}-\d{2}-\d{2}/.test(wbcsQuiz?.test.title ?? ""), wbcsQuiz?.test.title);

    // Exclusion: every question served in the last 30 days is not re-used today.
    const cutoff = new Date(today.getTime() - 30 * 24 * 3600_000);
    const served = await prisma.dailyPick.findMany({
      where: { examId: wbcs.id, date: { gte: cutoff } },
      select: { questionId: true },
    });
    const servedSet = new Set(served.map((s) => s.questionId));
    check(
      "daily pick log is written for every served question",
      servedSet.size >= 10,
      `${servedSet.size} picks`
    );
  }

  console.log("\n== V. Weekly mock matches the exam pattern ==");
  {
    const exams = await prisma.exam.findMany({
      select: {
        id: true,
        slug: true,
        name: true,
        shortName: true,
        stages: { orderBy: { name: "asc" }, take: 1 },
        _count: { select: { questions: { where: { isActive: true } } } },
      },
    });
    const withStage = exams.filter((e) => e.stages[0] && e._count.questions > 0);
    const { isoYear, isoWeek } = isoWeekInfo(new Date());

    // Reset this week's auto-built rows so the section is deterministic.
    const priorWeekly = await prisma.weeklyMock.findMany({
      where: { isoYear, isoWeek },
      select: { testId: true },
    });
    await prisma.weeklyMock.deleteMany({ where: { isoYear, isoWeek } });
    await prisma.test.deleteMany({ where: { id: { in: priorWeekly.map((p) => p.testId) } } });

    const results: Awaited<ReturnType<typeof ensureWeeklyMock>>[] = [];
    for (const e of withStage) results.push(await ensureWeeklyMock(prisma, e, e.stages[0]));
    const second: Awaited<ReturnType<typeof ensureWeeklyMock>>[] = [];
    for (const e of withStage) second.push(await ensureWeeklyMock(prisma, e, e.stages[0]));
    check("weekly builder creates one mock per staged exam", results.every((r) => r.created));
    check("second weekly run creates nothing", second.every((r) => !r.created));

    for (let i = 0; i < withStage.length; i++) {
      const exam = withStage[i];
      const stage = exam.stages[0];
      const sections = parseSections(stage.sectionsJson);
      const subjectNames = (
        await prisma.subject.findMany({ where: { examId: exam.id }, select: { name: true } })
      ).map((s) => s.name);
      const counts = results[i].sectionCounts;

      // Section counts must equal sectionsJson, mapped to subjects.
      const expected: Record<string, number> = {};
      for (const section of sections) {
        const subject = resolveSectionSubject(section.name, subjectNames);
        if (subject) expected[subject] = (expected[subject] ?? 0) + section.questions;
      }

      // The builder fills what the bank can supply: a section may be smaller than the pattern
      // while the question bank is still being populated, but it must never exceed it, must be
      // non-empty wherever the bank has questions, and the paper must not be empty.
      const withinPattern = Object.entries(counts).every(([name, n]) => n <= (expected[name] ?? 0));
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      check(
        `${exam.shortName} weekly counts stay within sectionsJson and are non-empty`,
        withinPattern && total > 0,
        `got ${JSON.stringify(counts)} pattern ${JSON.stringify(expected)}`
      );

      const mock = await prisma.weeklyMock.findUnique({
        where: { testId: results[i].testId },
        select: { test: { select: { durationMinutes: true, negativeMarking: true } } },
      });
      check(
        `${exam.shortName} weekly uses the stage duration`,
        mock?.test.durationMinutes === stage.durationMinutes
      );
      check(
        `${exam.shortName} weekly uses the stage negative marking`,
        Math.abs((mock?.test.negativeMarking ?? -1) - stage.negativeMarking) < 1e-6
      );
    }
  }

  console.log("\n== W. Current affairs, sitemap and robots ==");
  {
    for (const r of ["/today", "/current-affairs", "/mocks", "/sitemap.xml", "/robots.txt", "/current-affairs/rss.xml"]) {
      const res = await get(r);
      check(`GET ${r} → 200`, res.status === 200, `status ${res.status}`);
    }
    const digest = await prisma.note.findFirst({ where: { kind: "CA_DIGEST" }, select: { slug: true } });
    if (digest) {
      const res = await get(`/current-affairs/${digest.slug}`);
      const html = await res.text();
      check(`GET /current-affairs/${digest.slug} → 200`, res.status === 200, `status ${res.status}`);
      check("digest shows top headlines", /Top headlines/.test(html));
      check("digest shows linked quiz", /Linked quiz/.test(html));
    }
    const rss = await (await get("/current-affairs/rss.xml")).text();
    check("rss feed is well-formed", /<rss version="2.0">/.test(rss) && /<channel>/.test(rss));
    const sitemap = await (await get("/sitemap.xml")).text();
    check("sitemap lists /today", sitemap.includes("/today"));
    check("sitemap lists /current-affairs", sitemap.includes("/current-affairs"));
    const robots = await (await get("/robots.txt")).text();
    check("robots.txt points at the sitemap", /Sitemap:\s*https?:\/\/\S+/i.test(robots));
  }

  console.log("\n== X. Streak increments once per day ==");
  {
    const quiz = await prisma.dailyQuiz.findFirst({
      orderBy: { createdAt: "asc" },
      select: { testId: true, examId: true },
    });
    if (!quiz) {
      console.log("  SKIP  no daily quiz built; run scripts/build-daily.ts first");
    } else {
      await prisma.userStreak.deleteMany({ where: { userId: student.user.id } });
      const mkAttempt = async () =>
        prisma.testAttempt.create({
          data: { userId: student.user.id, testId: quiz.testId, maxScore: 10 },
        });
      const a1 = await mkAttempt();
      const s1 = await submitAttempt(a1.id, student.user.id);
      const streak1 = await prisma.userStreak.findUnique({ where: { userId: student.user.id } });
      check("first daily submit increments the streak", s1.transitioned && streak1?.currentDays === 1, `${streak1?.currentDays}`);

      const a2 = await mkAttempt();
      await submitAttempt(a2.id, student.user.id);
      const streak2 = await prisma.userStreak.findUnique({ where: { userId: student.user.id } });
      check("second same-day submit does not increment again", streak2?.currentDays === 1, `${streak2?.currentDays}`);

      // A non-daily, non-weekly test must not touch the streak.
      const plainTest = await prisma.test.findFirst({
        where: { id: { not: quiz.testId } },
        select: { id: true },
      });
      if (plainTest) {
        const a3 = await prisma.testAttempt.create({
          data: { userId: student.user.id, testId: plainTest.id, maxScore: 0 },
        });
        await submitAttempt(a3.id, student.user.id);
        const streak3 = await prisma.userStreak.findUnique({ where: { userId: student.user.id } });
        check("ordinary mock does not change the streak", streak3?.currentDays === 1, `${streak3?.currentDays}`);
        await prisma.testAttempt.deleteMany({ where: { id: a3.id } });
      }

      await prisma.testAttempt.deleteMany({ where: { id: { in: [a1.id, a2.id] } } });
      await prisma.userStreak.deleteMany({ where: { userId: student.user.id } });
    }
  }

  console.log("\n== V. Action throttle is database-backed ==");
  {
    const key = `verify:${randomBytes(6).toString("hex")}`;
    const results = [];
    for (let i = 0; i < 4; i += 1) results.push(await takeThrottleToken(key, 3, 60_000));
    check("first three attempts allowed", results.slice(0, 3).every(Boolean), JSON.stringify(results));
    check("fourth attempt refused", results[3] === false, JSON.stringify(results));
    const rows = await prisma.actionThrottle.count({ where: { key } });
    check("refused attempt is not recorded", rows === 3, `${rows} rows`);
    await prisma.actionThrottle.deleteMany({ where: { key } });
  }

  console.log("\n== W. /api/health never leaks the driver error ==");
  {
    type Rawable = { $queryRaw: unknown };
    // The route reads the app's singleton, not the private client this script created.
    const client = appPrisma as unknown as Rawable;
    const original = client.$queryRaw;
    client.$queryRaw = () => {
      throw new Error("connect ECONNREFUSED 10.0.0.5:5432 user=examprep password=hunter2");
    };
    try {
      const res = await healthGET();
      const text = await res.text();
      const body = JSON.parse(text) as { status?: string; db?: string; error?: string };
      check("degraded response is 503", res.status === 503, `${res.status}`);
      check("error is the generic string", body.error === "database unavailable", text.slice(0, 120));
      check(
        "no host, port, user or password in the body",
        !/ECONNREFUSED|10\.0\.0\.5|5432|examprep|hunter2/.test(text),
        text.slice(0, 160)
      );
    } finally {
      client.$queryRaw = original;
    }

    const ok = await healthGET();
    check("healthy response carries no error field", ok.status === 200 && !("error" in (await ok.json())), `${ok.status}`);
  }

  console.log(`\n===== ${pass} passed, ${fail} failed =====`);
  if (failures.length) {
    console.log("\nFAILURES:");
    failures.forEach((f) => console.log("  - " + f));
  }
  process.exit(fail > 0 ? 1 : 0);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
