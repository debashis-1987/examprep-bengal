"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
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
  correctOption: z.enum(["A", "B", "C", "D"]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]),
  en: questionTextSchema,
});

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

export async function createQuestionAction(
  _prev: AdminState,
  formData: FormData
): Promise<AdminState> {
  await requireAdmin();

  const parsed = questionSchema.safeParse({
    examId: formData.get("examId"),
    subjectId: (formData.get("subjectId") as string) || undefined,
    correctOption: formData.get("correctOption"),
    difficulty: formData.get("difficulty"),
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
    return { error: parsed.error.errors[0]?.message ?? "Please check all fields." };
  }

  const bn = parseBengali(formData);
  if (!bn.ok) return { error: bn.error };

  const data = parsed.data;
  await prisma.question.create({
    data: {
      examId: data.examId,
      subjectId: data.subjectId || null,
      correctOption: data.correctOption,
      difficulty: data.difficulty,
      texts: {
        create: [
          { lang: "en", ...data.en },
          ...(bn.text ? [{ lang: "bn", ...bn.text }] : []),
        ],
      },
    },
  });

  revalidatePath("/admin/questions");
  return { success: "Question added." };
}

export async function deleteQuestionAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await prisma.question.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/admin/questions");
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
    return { error: parsed.error.errors[0]?.message ?? "Please check all fields." };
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
  return { success: "Note published." };
}

export async function deleteNoteAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await prisma.note.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/admin/notes");
  revalidatePath("/notes");
}

const testSchema = z.object({
  examId: z.string().min(1),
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
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    durationMinutes: formData.get("durationMinutes"),
    negativeMarking: formData.get("negativeMarking") ?? 0.25,
  });

  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Please check all fields." };
  }

  const data = parsed.data;
  const questionIds = formData.getAll("questionIds").map(String).filter(Boolean);
  if (questionIds.length === 0) {
    return { error: "Select at least one question for the test." };
  }

  const test = await prisma.test.create({
    data: {
      examId: data.examId,
      title: data.title,
      description: data.description,
      durationMinutes: data.durationMinutes,
      negativeMarking: data.negativeMarking,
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
  return { success: `Test created with ${questionIds.length} questions.` };
}

export async function deleteTestAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await prisma.test.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/admin/tests");
}

export async function toggleTestPublishAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const test = await prisma.test.findUnique({ where: { id } });
  if (test) {
    await prisma.test.update({ where: { id }, data: { published: !test.published } });
  }
  revalidatePath("/admin/tests");
  redirect("/admin/tests");
}
