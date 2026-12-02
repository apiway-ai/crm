import { pageTitle } from "@/apiway-kit/design-system";
import { AddFormButton, FormsList } from "@/components/site-forms/FormsList";
import { Shell } from "@/components/Shell";
import { publishedUrl } from "@/lib/app-url";
import { listForms } from "@/lib/site-forms/store";
import { t } from "@/lib/site-forms/t";

/** Request forms for the person's website: link and embed code for each. */
export default async function FormsPage() {
  const forms = await listForms();
  // The published address, so the link and the embed code work outside the app — even copied from the preview.
  const baseUrl = publishedUrl();
  return (
    <Shell active="forms" action={<AddFormButton />}>
      <h1 className={pageTitle + " mb-3"}>{t("Forms")}</h1>
      <FormsList forms={forms} baseUrl={baseUrl} />
    </Shell>
  );
}
