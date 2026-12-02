import { visitorAddress } from "@/lib/site-forms/rate-limit";
import { submitForm } from "@/lib/site-forms/submit";

/**
 * The form's plain HTML post (no JavaScript needed — the visitor is not signed in to anything).
 * Answers with a redirect back to the form page, which shows the thank-you text or what went wrong.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await request.formData().catch(() => new FormData());
  const outcome = await submitForm(id, data, visitorAddress(request.headers));
  const q = new URLSearchParams();
  if (data.get("embed") === "1") q.set("embed", "1");
  q.set(outcome === "sent" ? "sent" : "error", outcome === "sent" ? "1" : outcome);
  // A relative address: the app's public host is Apiway's, not the one this server sees.
  return new Response(null, { status: 303, headers: { Location: `/public/forms/${encodeURIComponent(id)}?${q}` } });
}
