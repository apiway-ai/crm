/** The forms module's words. English is the key; add a language by adding its dictionary. */
import { makeT } from "@/lib/i18n";

export const t = makeT({
  ru: {
    "Website form": "Форма на сайт",
    "New request": "Новая заявка",
    "Thank you! We will get back to you soon.": "Спасибо! Мы скоро свяжемся с вами.",
    "This form no longer exists.": "Этой формы больше нет.",
    "Too many requests. Please try again in a few minutes.": "Слишком много заявок. Попробуйте через несколько минут.",
    "Please check the fields and send again.": "Проверьте поля и отправьте ещё раз.",
    "Your name": "Ваше имя",
    Send: "Отправить",
    "Form name": "Название формы",
    "Fields to ask": "Какие поля спросить",
    "Name is always asked.": "Имя спрашивается всегда.",
    "Thank-you text": "Текст после отправки",
    "Link to the form": "Ссылка на форму",
    "Embed on your website": "Код для сайта",
    Copy: "Копировать",
    Copied: "Скопировано",
    "Could not copy — select the text and copy it.": "Не получилось скопировать — выделите текст и скопируйте.",
    "Open the form": "Открыть форму",
    "Delete this form?": "Удалить форму?",
    "The link stops working. Requests already sent stay.": "Ссылка перестанет работать. Уже пришедшие заявки останутся.",
    "No forms yet. A form adds a visitor of your website to {clients} and {deals}.":
      "Форм пока нет. Форма превращает посетителя сайта в клиента и сделку в первом этапе.",
    Name: "Имя",
  },
});
