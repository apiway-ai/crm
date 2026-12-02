import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { card } from "@/apiway-kit/design-system";
import { appConfig } from "@/app.config";
import { Shell } from "@/components/Shell";
import { t } from "@/lib/contacts/t";

/** An old link to a client who was deleted: say so inside the app, with the way back. */
export default function ContactNotFound() {
  return (
    <Shell active="contacts">
      <section className={card + " max-w-lg"}>
        <p className="text-pretty text-[14px] text-app-foreground">
          {t("This {client} was deleted or never existed.", { client: appConfig.clientNoun.one.toLowerCase() })}
        </p>
        <Link href="/contacts" className="mt-3 inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] text-app-ink-muted transition-colors hover:text-app-foreground">
          <ArrowLeft size={16} aria-hidden="true" />
          {appConfig.clientNoun.many}
        </Link>
      </section>
    </Shell>
  );
}
