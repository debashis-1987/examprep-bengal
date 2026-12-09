"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { slugify } from "@/lib/utils";

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}

export type AdminState = { error?: string; success?: string };

const questionTextSchema = z.object({
  stem: z.string().trim().min(5),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  explanation: z.string().trim().min(3),
});

const questionSchema = z.object({
  examId: z.string().min(1),
  subjectId: z.string().optional(),
  topicId: z.string().optional(),
  correctOption: z.enum(["A", "B", "C", "D"]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  imageUrl: z.string().trim().optional(),
  en: questionTextSchema,
});

function imageUrlOrNull(raw: FormDataEntryValue | null) {
  const value = typeof raw === "string" ? raw.trim() : "";
  return value.length > 0 ? value : null;
}

const BN_FIELDS = ["stem", "optionA", "optionB", "optionC", "optionD", "explanation"] as const;

function parseBengali(formData: FormData) {
  const raw = {
    stem: String(formData.get("bnStem") ?? "").trim(),
    optionA: String(formData.get("bnOptionA") ?? "").trim(),
    optionB: String(formData.get("bnOptionB") ?? "").trim(),
    optionC: String(formData.get("bnOptionC") ?? "").trim(),
    optionD: String(formData.get("bnOptionD") ?? "").trim(),
    explanation: String(formData.get("bnExplanation") ?? "").trim(),
  };
  const filled = BN_FIELDS.filter((f) => raw[f].length > 0);
  if (filled.length === 0) return { ok: true as const, text: null };
  if (filled.length < BN_FIELDS.length) {
    return {
      ok: false as const,
      error:
        "Bengali translation is incomplete — fill all six Bengali fields (stem, four options, explanation) or leave them all empty.",
    };
  }
  const parsed = questionTextSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, error: "Please check the Bengali fields." };
  }
  return { ok: true as const, text: parsed.data };
}


/** A question must not point at a Subject/Topic that belongs to another exam. */
async function taxonomyError(examId: string, subjectId?: string, topicId?: string) {
  if (subjectId) {
    const ok = await prisma.subject.count({ where: { id: subjectId, examId } });
    if (!ok) return "That subject does not belong to the selected exam.";
  }
  if (topicId) {
    const ok = await prisma.topic.count({
      where: { id: topicId, OR: [{ examId }, { examId: null }] },
    });
    if (!ok) return "That topic does not belong to the selected exam.";
  }
  return null;
}

export async function createQuestionAction(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const parsed = questionSchema.safeParse({
    examId: formData.get("examId"),
    subjectId: (formData.get("subjectId") as string) || undefined,
    topicId: (formData.get("topicId") as string) || undefined,
    correctOption: formData.get("correctOption"),
    difficulty: formData.get("difficulty"),
    imageUrl: (formData.get("imageUrl") as string) || undefined,
    en: {
      stem: formData.get("body"),
      optionA: formData.get("optionA"),
      optionB: formData.get("optionB"),
      optionC: formData.get("optionC"),
      optionD: formData.get("optionD"),
      explanation: formData.get("explanation"),
    },
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check all fields." };
  }

  const bn = parseBengali(formData);
  if (!bn.ok) return { error: bn.error };

  const data = parsed.data;
  const taxErr = await taxonomyError(data.examId, data.subjectId, data.topicId);
  if (taxErr) return { error: taxErr };

  const created = await prisma.question.create({
    data: {
      examId: data.examId,
      subjectId: data.subjectId || null,
      topicId: data.topicId || null,
      correctOption: data.correctOption,
      difficulty: data.difficulty,
      imageUrl: imageUrlOrNull(formData.get("imageUrl")),
      texts: {
        create: [
          { lang: "en", ...data.en },
          ...(bn.text ? [{ lang: "bn", ...bn.text }] : []),
        ],
      },
    },
  });

  await audit("QUESTION_CREATE", "Question", created.id, data.en.stem.slice(0, 120));
  revalidatePath("/admin/questions");
  revalidateTag("exams", { expire: 0 });
  return { success: "Question added." };
}

export async function updateQuestionAction(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing question id." };

  const existing = await prisma.question.findUnique({ where: { id } });
  if (!existing) return { error: "Question not found." };

  const parsed = questionSchema.safeParse({
    examId: formData.get("examId"),
    subjectId: (formData.get("subjectId") as string) || undefined,
    topicId: (formData.get("topicId") as string) || undefined,
    correctOption: formData.get("correctOption"),
    difficulty: formData.get("difficulty"),
    imageUrl: (formData.get("imageUrl") as string) || undefined,
    en: {
      stem: formData.get("body"),
      optionA: formData.get("optionA"),
      optionB: formData.get("optionB"),
      optionC: formData.get("optionC"),
      optionD: formData.get("optionD"),
      explanation: formData.get("explanation"),
    },
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check all fields." };
  }

  const bn = parseBengali(formData);
  if (!bn.ok) return { error: bn.error };

  const data = parsed.data;

  const taxErr = await taxonomyError(data.examId, data.subjectId, data.topicId);
  if (taxErr) return { error: taxErr };

  await prisma.question.update({
    where: { id },
    data: {
      examId: data.examId,
      subjectId: data.subjectId || null,
      topicId: data.topicId || null,
      correctOption: data.correctOption,
      difficulty: data.difficulty,
      imageUrl: imageUrlOrNull(formData.get("imageUrl")),
    },
  });

  // English text is always present (seeded/migrated); upsert keeps ids stable.
  await prisma.questionText.upsert({
    where: { questionId_lang: { questionId: id, lang: "en" } },
    create: { questionId: id, lang: "en", ...data.en },
    update: { ...data.en },
  });

  // A Bengali row is only written when every field is filled; an empty form
  // leaves any existing translation untouched.
  if (bn.text) {
    await prisma.questionText.upsert({
      where: { questionId_lang: { questionId: id, lang: "bn" } },
      create: { questionId: id, lang: "bn", ...bn.text },
      update: { ...bn.text },
    });
  }

  await audit("QUESTION_UPDATE", "Question", id, data.en.stem.slice(0, 120));
  revalidatePath("/admin/questions");
  revalidatePath(`/admin/questions/${id}/edit`);
  revalidateTag("exams", { expire: 0 });
  return { success: "Question updated." };
}

export async function deleteQuestionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) {
    revalidatePath("/admin/questions");
    return;
  }

  // A question that has ever been used in a test must be soft-deleted so past
  // attempts and results keep their rows intact. Only genuinely unused
  // questions are removed outright.
  const usedInTest = await prisma.testQuestion.count({ where: { questionId: id } });
  if (usedInTest > 0) {
    await prisma.question
      .update({ where: { id }, data: { isActive: false } })
      .catch(() => undefined);
  } else {
    await prisma.question.deleteMany({ where: { id } }).catch(() => undefined);
  }
  await audit(usedInTest > 0 ? "QUESTION_SOFT_DELETE" : "QUESTION_DELETE", "Question", id);
  revalidatePath("/admin/questions");
  revalidateTag("exams", { expire: 0 });
}

export async function restoreQuestionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) {
    await prisma.question
      .update({ where: { id }, data: { isActive: true } })
      .catch(() => undefined);
    await audit("QUESTION_RESTORE", "Question", id);
  }
  revalidatePath("/admin/questions");
  revalidateTag("exams", { expire: 0 });
}

const noteSchema = z.object({
  examId: z.string().min(1),
  subjectId: z.string().optional(),
  title: z.string().trim().min(3),
  summary: z.string().trim().min(3),
  content: z.string().trim().min(10),
  readMinutes: z.coerce.number().min(1).max(120),
});

export async function createNoteAction(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const parsed = noteSchema.safeParse({
    examId: formData.get("examId"),
    subjectId: (formData.get("subjectId") as string) || undefined,
    title: formData.get("title"),
    summary: formData.get("summary"),
    content: formData.get("content"),
    readMinutes: formData.get("readMinutes") ?? 5,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check all fields." };
  }

  const data = parsed.data;
  const exam = await prisma.exam.findUnique({ where: { id: data.examId } });
  if (!exam) return { error: "Exam not found." };

  const baseSlug = `${exam.slug}-${slugify(data.title)}`;
  let slug = baseSlug;
  let n = 1;
  while (await prisma.note.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${n++}`;
  }

  await prisma.note.create({
    data: {
      examId: data.examId,
      subjectId: data.subjectId || null,
      slug,
      title: data.title,
      summary: data.summary,
      content: data.content,
      readMinutes: data.readMinutes,
    },
  });

  revalidatePath("/admin/notes");
  revalidatePath("/notes");
  revalidateTag("notes", { expire: 0 });
  revalidateTag("exams", { expire: 0 });
  return { success: "Note published." };
}

const noteEditSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(3),
  summary: z.string().trim().min(3),
  content: z.string().trim().min(10),
  readMinutes: z.coerce.number().min(1).max(120),
  published: z.coerce.boolean().optional(),
});

/** Edit an existing note. The pipeline owns generated notes, but a typo must be fixable by hand. */
export async function updateNoteAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireAdmin();

  const parsed = noteEditSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title"),
    summary: formData.get("summary"),
    content: formData.get("content"),
    readMinutes: formData.get("readMinutes") ?? 5,
    published: formData.get("published") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check all fields." };
  }

  const { id, published, ...data } = parsed.data;
  const existing = await prisma.note.findUnique({ where: { id }, select: { publishedAt: true } });
  if (!existing) return { error: "Note not found." };

  await prisma.note.update({
    where: { id },
    data: {
      ...data,
      // Keep the original publish date when it is already public; set it on first publish.
      publishedAt: published ? existing.publishedAt ?? new Date() : null,
    },
  });
  await audit("NOTE_UPDATE", "Note", id);

  revalidatePath("/admin/notes");
  revalidatePath("/notes");
  revalidateTag("notes", { expire: 0 });
  revalidateTag("exams", { expire: 0 });
  return { success: "Note updated." };
}

const testEditSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(3),
  description: z.string().trim().default(""),
  durationMinutes: z.coerce.number().min(1).max(300),
  negativeMarking: z.coerce.number().min(0).max(1),
  published: z.coerce.boolean().optional(),
});

/**
 * Edit a test's metadata. Deliberately not the question list: composition is a bigger change and is
 * still done through the import path, which keeps the pattern honest in one place.
 */
export async function updateTestAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  await requireAdmin();

  const parsed = testEditSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    durationMinutes: formData.get("durationMinutes"),
    negativeMarking: formData.get("negativeMarking"),
    published: formData.get("published") === "on",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check all fields." };
  }

  const { id, ...data } = parsed.data;
  const existing = await prisma.test.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return { error: "Test not found." };

  await prisma.test.update({ where: { id }, data });
  await audit("TEST_UPDATE", "Test", id);

  revalidatePath("/admin/tests");
  revalidatePath("/mocks");
  revalidateTag("exams", { expire: 0 });
  return { success: "Test updated." };
}

export async function deleteNoteAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) {
    await prisma.note.deleteMany({ where: { id } }).catch(() => undefined);
    await audit("NOTE_DELETE", "Note", id);
  }
  revalidatePath("/admin/notes");
  revalidatePath("/notes");
  revalidateTag("notes", { expire: 0 });
  revalidateTag("exams", { expire: 0 });
}

const testSchema = z.object({
  examId: z.string().min(1),
  stageId: z.string().optional(),
  title: z.string().trim().min(3),
  description: z.string().trim().default(""),
  durationMinutes: z.coerce.number().min(1).max(300),
  negativeMarking: z.coerce.number().min(0).max(1),
});

export async function createTestAction(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const parsed = testSchema.safeParse({
    examId: formData.get("examId"),
    stageId: (formData.get("stageId") as string) || undefined,
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    durationMinutes: formData.get("durationMinutes"),
    negativeMarking: formData.get("negativeMarking") ?? 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check all fields." };
  }

  const data = parsed.data;

  // When created from a stage, inherit its duration and negative marking
  // (overriding whatever the form posted) so pattern numbers stay exact.
  let durationMinutes = data.durationMinutes;
  let negativeMarking = data.negativeMarking;
  let marksPerQuestion = 1;
  if (data.stageId) {
    const stage = await prisma.examStage.findUnique({ where: { id: data.stageId } });
    if (!stage || stage.examId !== data.examId) {
      return { error: "Selected stage does not belong to this exam." };
    }
    durationMinutes = stage.durationMinutes;
    negativeMarking = stage.negativeMarking;
    marksPerQuestion = stage.marksPerQuestion;
  }

  const questionIds = formData.getAll("questionIds").map(String).filter(Boolean);
  if (questionIds.length === 0) {
    return { error: "Select at least one question for the test." };
  }

  const test = await prisma.test.create({
    data: {
      examId: data.examId,
      title: data.title,
      description: data.description,
      durationMinutes,
      marksPerQuestion,
      negativeMarking,
    },
  });

  await prisma.testQuestion.createMany({
    data: questionIds.map((questionId, order) => ({
      testId: test.id,
      questionId,
      order,
    })),
  });

  revalidatePath("/admin/tests");
  revalidateTag("exams", { expire: 0 });
  return { success: `Test created with ${questionIds.length} questions.` };
}

export async function deleteTestAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) {
    await prisma.test.deleteMany({ where: { id } }).catch(() => undefined);
    await audit("TEST_DELETE", "Test", id);
  }
  revalidatePath("/admin/tests");
  revalidateTag("exams", { expire: 0 });
}

export async function toggleTestPublishAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const test = await prisma.test.findUnique({ where: { id } });
  if (test) {
    await prisma.test.update({ where: { id }, data: { published: !test.published } });
    await audit(test.published ? "TEST_UNPUBLISH" : "TEST_PUBLISH", "Test", id, test.title);
  }
  revalidatePath("/admin/tests");
  revalidateTag("exams", { expire: 0 });
  redirect("/admin/tests");
}


/** Hide a reported question (isActive=false) — the takedown half of the report button. */
export async function hideReportedQuestionAction(formData: FormData) {
  await requireAdmin();
  const questionId = String(formData.get("questionId") ?? "");
  if (questionId) {
    await prisma.question.update({ where: { id: questionId }, data: { isActive: false } }).catch(() => undefined);
    await prisma.questionReport.updateMany({
      where: { questionId, status: "OPEN" },
      data: { status: "ACTIONED" },
    });
  }
  await audit("QUESTION_HIDE_FROM_REPORTS", "Question", questionId);
  revalidatePath("/admin/reports");
  revalidateTag("exams", { expire: 0 });
  redirect("/admin/reports");
}

/** Close reports as dismissed without hiding the question (reporter was wrong). */
export async function dismissReportsAction(formData: FormData) {
  await requireAdmin();
  const questionId = String(formData.get("questionId") ?? "");
  if (questionId) {
    await prisma.questionReport.updateMany({
      where: { questionId, status: "OPEN" },
      data: { status: "DISMISSED" },
    });
  }
  await audit("REPORTS_DISMISS", "Question", questionId);
  revalidatePath("/admin/reports");
  redirect("/admin/reports");
}


/** Current-affairs digests: they publish themselves, so admin only needs pull/push/delete. */
export async function setDigestPublishedAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const publish = String(formData.get("publish") ?? "") === "1";
  if (id) {
    await prisma.note.update({
      where: { id },
      data: { publishedAt: publish ? new Date() : null },
    }).catch(() => undefined);
  }
  await audit(publish ? "DIGEST_PUBLISH" : "DIGEST_UNPUBLISH", "Note", id);
  revalidatePath("/admin/current-affairs");
  revalidatePath("/current-affairs");
  revalidateTag("notes", { expire: 0 });
  redirect("/admin/current-affairs");
}

export async function deleteDigestAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) {
    // Deleting the note unlinks its quiz (Question.caDigestId is ON DELETE SET NULL), it does
    // not delete the questions themselves.
    await prisma.note.deleteMany({ where: { id } }).catch(() => undefined);
  }
  revalidatePath("/admin/current-affairs");
  revalidatePath("/current-affairs");
  revalidateTag("notes", { expire: 0 });
  redirect("/admin/current-affairs");
}
