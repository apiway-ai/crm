import { apiway } from "@/apiway-kit/sdk";
import { card, panelTitle } from "@/apiway-kit/design-system";

import { DraftForm } from "./DraftForm";

/** A section of the client's card: AI writes a message to this client. Needs Apiway; off without it. */
export async function ContactDraft({ contactId }: { contactId: string }) {
  const on = await apiway.available();
  return (
    <section className={card}>
      <h2 className={panelTitle}>Write a message with AI</h2>
      {on ? (
        <DraftForm contactId={contactId} />
      ) : (
        <p className="mt-3 text-pretty text-[13px] text-app-ink-muted">
          AI drafts turn on when this CRM runs on Apiway: <code className="app-data">npx -y apiway deploy</code>
        </p>
      )}
    </section>
  );
}
