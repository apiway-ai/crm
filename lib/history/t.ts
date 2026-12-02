/** The history module's words. English is the key; add a language by adding its dictionary. */
import { makeT } from "@/lib/i18n";

export const t = makeT({
  ru: {
    History: "История",
    Today: "Сегодня",
    Added: "Добавлен",
    "Stage changed": "Смена этапа",
    Won: "Выиграна",
    Lost: "Проиграна",
    Note: "Заметка",
    "Request from a form": "Заявка с формы",
    Task: "Задача",
    Email: "Письмо",
    "Write a note…": "Написать заметку…",
    "Add note": "Добавить заметку",
    "Note added": "Заметка добавлена",
    "Nothing has happened yet.": "Пока ничего не происходило.",
    "Open in Mail": "Открыть в Почте",
    "(no subject)": "(без темы)",
    "Emails could not be loaded right now.": "Письма сейчас не загрузились.",
    "Emails with this client appear here when the app runs on Apiway.": "Письма с клиентом появятся здесь, когда апка работает на Apiway.",
    "Delete this note?": "Удалить заметку?",
    "This cannot be undone.": "Отменить это нельзя.",
  },
});
