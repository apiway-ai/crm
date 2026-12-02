import { notFound } from "next/navigation";

import { PublicForm } from "@/components/site-forms/PublicForm";
import { APP_NAME } from "@/lib/app";
import { formFields } from "@/lib/site-forms/model";
import { getForm } from "@/lib/site-forms/store";

type Search = { embed?: string; sent?: string; error?: string };

/**
 * The form on its own page — open to anyone (everything under /public is). `?embed=1` drops the
 * page around it, for an <iframe> on the person's website. No app shell, no sign-in.
 */
export default async function PublicFormPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const form = await getForm(id);
  if (!form) notFound();
  const embed = sp.embed === "1";
  const body = <PublicForm formId={form.id} fields={formFields(form)} embed={embed} sent={sp.sent === "1"} error={sp.error} thanks={form.successText} />;
  if (embed) {
    return (
      <main className="min-h-screen bg-white px-4 py-6">
        <div className="mx-auto max-w-[420px]">{body}</div>
      </main>
    );
  }
  return (
    <main className="min-h-screen px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-[420px]">
        <p className="mb-3 text-center text-[13px] text-app-ink-muted">{APP_NAME}</p>
        <div className="rounded-[20px] bg-white px-5 py-7 shadow-app-card-soft sm:px-7">
          <h1 className="mb-5 text-balance text-center text-2xl font-semibold text-app-foreground">{form.name}</h1>
          {body}
        </div>
      </div>
    </main>
  );
}
