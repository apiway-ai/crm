/** Request forms — shapes safe for the browser. */
import { appConfig } from "@/app.config";
import type { ConfigField } from "@/lib/app-config";

export type SiteForm = { id: string; name: string; fields: string[]; successText: string; isExample: boolean };

export type FormInput = { name: string; fields: string[]; successText: string };

/** The config fields a form asks, in the config's order (an unknown id is skipped). */
export function formFields(form: { fields: string[] }): ConfigField[] {
  return appConfig.fields.filter((f) => form.fields.includes(f.id));
}

/** Contact fields first: what a new form asks by default. */
export function defaultFormFields(): string[] {
  return appConfig.fields.filter((f) => f.type === "phone" || f.type === "email").map((f) => f.id);
}

export function publicPath(id: string): string {
  return `/public/forms/${id}`;
}

export function embedCode(url: string): string {
  return `<iframe src="${url}?embed=1" width="100%" height="560" style="border:0;max-width:480px" title="Form"></iframe>`;
}
