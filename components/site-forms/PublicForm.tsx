/**
 * The form a website visitor fills in (the look of Apiway's public forms: one narrow column, big
 * fields, one black button). A plain HTML form — it works without JavaScript, which matters on a
 * public page. The hidden "website" field is a honeypot: people never see it, bots fill it.
 */
import { btn, CheckGlyph, input } from "@/apiway-kit/design-system";
import type { ConfigField } from "@/lib/app-config";
import { t } from "@/lib/site-forms/t";

const TYPE: Record<string, string> = { number: "number", date: "date", phone: "tel", email: "email", url: "url", text: "text" };
const AUTO: Record<string, string> = { phone: "tel", email: "email" };
const field = input + " h-12 text-[14px] max-sm:text-[16px]";

const ERRORS: Record<string, string> = {
  limit: "Too many requests. Please try again in a few minutes.",
  invalid: "Please check the fields and send again.",
  gone: "This form no longer exists.",
};

export function PublicForm({ formId, fields, embed, sent, error, thanks }: { formId: string; fields: ConfigField[]; embed: boolean; sent: boolean; error?: string; thanks: string }) {
  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-app-ok text-white" aria-hidden="true">
          <CheckGlyph className="h-4 w-4" />
        </span>
        <p className="text-pretty text-[15px] leading-6 text-app-foreground">{thanks || t("Thank you! We will get back to you soon.")}</p>
      </div>
    );
  }
  return (
    <form method="post" action={`/public/forms/${formId}/send`} className="flex flex-col gap-3">
      {embed ? <input type="hidden" name="embed" value="1" /> : null}
      <input className={field} name="name" placeholder={t("Your name")} aria-label={t("Your name")} autoComplete="name" required maxLength={200} />
      {fields.map((f) =>
        f.type === "select" ? (
          <fieldset key={f.id} className="text-left">
            <legend className="mb-2 text-[13px] text-app-ink-muted">{f.label}</legend>
            <div className="flex flex-wrap gap-2">
              {(f.options ?? []).map((o) => (
                <label key={o} className="cursor-pointer">
                  <input type="radio" name={`f_${f.id}`} value={o} className="peer sr-only" />
                  <span className="inline-flex h-9 items-center whitespace-nowrap rounded-app-pill border border-app-rule bg-app-bg px-3.5 text-[13px] text-app-foreground transition-colors peer-checked:border-app-foreground peer-checked:bg-app-foreground peer-checked:text-app-bg peer-focus-visible:ring-2 peer-focus-visible:ring-app-foreground/25">
                    {o}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : f.id === "notes" ? (
          <textarea
            key={f.id}
            name={`f_${f.id}`}
            placeholder={f.label}
            aria-label={f.label}
            maxLength={500}
            className="block min-h-24 w-full resize-y rounded-[16px] border border-app-rule bg-app-bg px-3.5 py-2.5 text-[14px] text-app-foreground outline-none placeholder:text-app-ink-soft focus:border-app-foreground max-sm:text-[16px]"
          />
        ) : (
          <label key={f.id} className="block text-left">
            {f.type === "date" ? <span className="mb-1 block text-[13px] text-app-ink-muted">{f.label}</span> : null}
            <input className={field} name={`f_${f.id}`} type={TYPE[f.type] ?? "text"} placeholder={f.type === "date" ? undefined : f.label} aria-label={f.label} autoComplete={AUTO[f.type]} maxLength={500} />
          </label>
        ),
      )}
      {/* Hidden by an inline style, not a class: if the stylesheet fails to load, a person must still not see it. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && ERRORS[error] ? (
        <p role="alert" className="text-[13px] text-app-danger-soft">
          {t(ERRORS[error])}
        </p>
      ) : null}
      <button type="submit" className={btn + " mt-1 h-12 w-full"}>
        {t("Send")}
      </button>
    </form>
  );
}
