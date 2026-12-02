import { contactOptions, getContact } from "@/lib/contacts/store";
import { isTeam } from "@/lib/contacts/model";
import { dealsForContact } from "@/lib/deals/store";
import { listPeople } from "@/lib/viewer";

import { ContactDealsList } from "./ContactDealsList";

/** A section of the client's card (slot "contact-card"): this client's deals. */
export async function ContactDeals({ contactId }: { contactId: string }) {
  const [contact, deals, contacts, people] = await Promise.all([
    getContact(contactId),
    dealsForContact(contactId),
    contactOptions(),
    isTeam ? listPeople() : Promise.resolve([]),
  ]);
  if (!contact) return null;
  return <ContactDealsList contactId={contact.id} deals={deals} contacts={contacts} people={people} />;
}
