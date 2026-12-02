/** The dashboard's words. English is the key; add a language by adding its dictionary. */
import { makeT } from "@/lib/i18n";

export const t = makeT({
  ru: {
    Today: "Сегодня",
    "Last 7 days": "7 дней",
    "Last 30 days": "30 дней",
    "This month": "Этот месяц",
    "All time": "Всё время",
    "New {clients}": "Новые {clients}",
    "New {deals}": "Новые {deals}",
    "New {clients} in this period": "Новые {clients} за период",
    Won: "Выиграно",
    Lost: "Проиграно",
    Revenue: "Выручка",
    "Average check": "Средний чек",
    Conversion: "Конверсия",
    "{won} won of {closed} closed": "{won} из {closed} закрытых",
    Funnel: "Воронка",
    "{deals} created in this period, by where they are now": "{deals} за период — на каком этапе сейчас",
    "{count} in this period": "{count} за период",
    "None in this period yet.": "За этот период пока нет.",
    "Not set": "Не указано",
  },
});
