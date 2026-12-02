import { apiway } from "@/apiway-kit/sdk";
import { pageTitle } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { AddContactButton } from "@/components/contacts/AddContactButton";
import { ContactsTable } from "@/components/contacts/ContactsTable";
import { MailImportBanner } from "@/components/contacts/MailImportBanner";
import { Shell } from "@/components/Shell";
import { filterFields, isTeam } from "@/lib/contacts/model";
import { countClientsFromMail } from "@/lib/contacts/mail-import";
import { listContacts } from "@/lib/contacts/store";
import { SLOTS } from "@/lib/slots.generated";
import { listPeople } from "@/lib/viewer";

type Search = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const fields: Record<string, string> = {};
  for (const f of filterFields()) {
    const v = one(sp[`f_${f.id}`]);
    if (v) fields[f.id] = v;
  }
  const [{ rows, total }, people, fromMail] = await Promise.all([
    listContacts({ q: one(sp.q), responsible: isTeam ? one(sp.resp) : "", fields }),
    isTeam ? listPeople() : Promise.resolve([]),
    countClientsFromMail().catch(() => 0),
  ]);
  const searching = !!one(sp.q) || Object.keys(fields).length > 0;
  // Other modules add their buttons here (Import…) — see lib/slots.generated.tsx.
  const extra = SLOTS["contacts-actions"] ?? [];
  return (
    <Shell
      active="contacts"
      action={
        <>
          {extra.map((Action, i) => (
            <Action key={i} />
          ))}
          <AddContactButton people={people} />
        </>
      }
    >
      <h1 className={pageTitle + " mb-3"}>
        {appConfig.clientNoun.many} <span className="text-[15px] font-normal text-app-ink-muted">{total}</span>
      </h1>
      {/* Mail import needs Apiway's key; without it (a bare `npm run dev`, a copy hosted elsewhere) the line is not shown. */}
      {apiway.connected() || fromMail > 0 ? <MailImportBanner fromMail={fromMail} empty={!searching && rows.every((r) => r.isExample)} /> : null}
      <ContactsTable rows={rows} total={total} people={people} />
    </Shell>
  );
}
