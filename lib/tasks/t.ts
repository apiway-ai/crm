/** The tasks module's words. English is the key; add a language by adding its dictionary. */
import { makeT } from "@/lib/i18n";

export const t = makeT({
  ru: {
    Task: "Задача",
    Overdue: "Просрочено",
    Today: "Сегодня",
    Upcoming: "Дальше",
    "No date": "Без срока",
    "What to do": "Что сделать",
    When: "Когда",
    Notes: "Заметки",
    "Nobody matches this search.": "Ничего не нашлось.",
    "Delete this task?": "Удалить задачу?",
    "This cannot be undone.": "Это нельзя отменить.",
    "Mark as done": "Отметить выполненной",
    "Mark as not done": "Вернуть в работу",
    "Done: {title}": "Выполнено: {title}",
    "No open tasks.": "Открытых задач нет.",
    "No open tasks. Add one with the button at the top.": "Открытых задач нет. Добавьте задачу кнопкой вверху.",
    "Apiway is not reachable right now.": "Apiway сейчас недоступен.",
    "Tasks work in the preview and the published app on Apiway — they are kept in your Apiway calendar.":
      "Задачи работают в превью и в опубликованной апке на Apiway — они хранятся в вашем календаре Apiway.",
  },
});
