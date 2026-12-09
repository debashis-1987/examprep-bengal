import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { TestEditForm } from "@/components/admin/test-edit-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit test · Admin" };

export default async function EditTestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage();

  const test = await prisma.test.findUnique({
    where: { id: id },
    select: {
      id: true,
      title: true,
      description: true,
      durationMinutes: true,
      negativeMarking: true,
      published: true,
      exam: { select: { shortName: true } },
      _count: { select: { questions: true } },
    },
  });
  if (!test) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/tests" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
        ← Back to tests
      </Link>
      <h1 className="mb-4 mt-3 text-2xl font-extrabold tracking-tight text-ink-900">Edit test</h1>
      <TestEditForm
        test={{
          id: test.id,
          title: test.title,
          description: test.description,
          durationMinutes: test.durationMinutes,
          negativeMarking: test.negativeMarking,
          published: test.published,
          questions: test._count.questions,
          examName: test.exam.shortName,
        }}
      />
    </div>
  );
}
