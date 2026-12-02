import { notFound } from "next/navigation";

import { appConfig } from "@/app.config";
import { ContactDraft } from "@/components/ai/ContactDraft";
import { ContactProfile } from "@/components/contacts/ContactProfile";
import { Shell } from "@/components/Shell";
import { isTeam } from "@/lib/contacts/model";
import { getContact } from "@/lib/contacts/store";
import { SLOTS } from "@/lib/slots.generated";
import { listPeople } from "@/lib/viewer";

/** A client's card: their details, then what the other modules add (deals, tasks, history…). */
export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [contact, people] = await Promise.all([getContact(id), isTeam ? listPeople() : Promise.resolve([])]);
  if (!contact) notFound();
  const sections = SLOTS["contact-card"] ?? [];
  return (
    <Shell active="contacts" back={{ href: "/contacts", label: appConfig.clientNoun.many }}>
      {/* The card below shows the name; the page heading is for screen readers only, on every width. */}
      <h1 className="sr-only">{contact.name}</h1>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <ContactProfile contact={contact} people={people} />
        {sections.map((Section, i) => (
          <Section key={i} contactId={contact.id} />
        ))}
        <ContactDraft contactId={contact.id} />
      </div>
    </Shell>
  );
}
