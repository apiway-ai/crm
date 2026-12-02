/** The import module's words. English is the key; add a language by adding its dictionary. */
import { makeT } from "@/lib/i18n";

export const t = makeT({
  ru: {
    Import: "Импорт",
    "Import {clients}": "Импорт: {clients}",
    "Import {count}": "Импортировать {count}",
    "Importing…": "Импортируем…",
    "Another file": "Другой файл",
    Skip: "Пропустить",
    Name: "Имя",
    "no name": "нет имени",
    "Column {n}": "Колонка {n}",
    "Drop a CSV file here or click to choose": "Перетащите CSV-файл сюда или нажмите, чтобы выбрать",
    "From Excel or Google Sheets: File → Download / Save as → CSV. The first row must be the headers.":
      "Из Excel или Google Таблиц: Файл → Скачать / Сохранить как → CSV. Первая строка — заголовки.",
    "Save the table as CSV first (File → Save as → CSV), then drop it here.": "Сначала сохраните таблицу как CSV (Файл → Сохранить как → CSV), потом перетащите сюда.",
    "No rows found in this file.": "В файле не нашлось строк.",
    "{file}: {count} rows. Check where each column goes.": "{file}: строк — {count}. Проверьте, куда идёт каждая колонка.",
    "Choose the column with the name.": "Выберите колонку с именем.",
    "Imported: {added}. Duplicates skipped: {duplicates}. Without a name: {noName}.": "Импортировано: {added}. Дублей пропущено: {duplicates}. Без имени: {noName}.",
    "Imported: {added}. The rest did not go through — try again.": "Импортировано: {added}. Остальное не прошло — попробуйте ещё раз.",
    "Imported from {file}": "Импорт из {file}",
  },
});
