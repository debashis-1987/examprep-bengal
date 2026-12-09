import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/auth";
import { NoteEditForm } from "@/components/admin/note-edit-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit note · Admin" };

export default async function EditNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdminPage();

  const note = await prisma.note.findUnique({
    where: { id: id },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      content: true,
      readMinutes: true,
      publishedAt: true,
    },
  });
  if (!note) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/notes" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
        ← Back to notes
      </Link>
      <h1 className="mb-4 mt-3 text-2xl font-extrabold tracking-tight text-ink-900">Edit note</h1>
      <NoteEditForm note={note} />
    </div>
  );
}
