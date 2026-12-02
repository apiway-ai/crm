import { pageTitle } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { AddDealButton } from "@/components/deals/AddDealButton";
import { DealBoard } from "@/components/deals/DealBoard";
import { Shell } from "@/components/Shell";
import { isTeam } from "@/lib/contacts/model";
import { contactOptions } from "@/lib/contacts/store";
import { listDeals } from "@/lib/deals/store";
import { listPeople } from "@/lib/viewer";

/** The CRM's home: the pipeline board. */
export default async function DealsPage() {
  const [deals, contacts, people] = await Promise.all([listDeals(), contactOptions(), isTeam ? listPeople() : Promise.resolve([])]);
  return (
    <Shell active="deals" action={<AddDealButton contacts={contacts} people={people} />}>
      <h1 className={pageTitle + " mb-3"}>{appConfig.dealNoun.many}</h1>
      <DealBoard deals={deals} contacts={contacts} people={people} />
    </Shell>
  );
}
