// The app in one file: names, stages, fields and the switched-on parts. Change it to fit a business.
import type { AppConfig } from "@/lib/app-config";

export const appConfig: AppConfig = {
  "name": "CRM",
  "locale": "en",
  "home": "/deals",
  "clientNoun": {
    "one": "Client",
    "many": "Clients"
  },
  "dealNoun": {
    "one": "Appointment",
    "many": "Appointments"
  },
  "currency": "USD",
  "stages": [
    {
      "id": "s1",
      "name": "New request"
    },
    {
      "id": "s2",
      "name": "Booked"
    },
    {
      "id": "s3",
      "name": "Came"
    },
    {
      "id": "s4",
      "name": "Paid"
    },
    {
      "id": "s5",
      "name": "Came back"
    }
  ],
  "fields": [
    {
      "id": "phone",
      "label": "Phone",
      "type": "phone"
    },
    {
      "id": "messenger",
      "label": "Telegram or Instagram",
      "type": "text"
    },
    {
      "id": "source",
      "label": "Where they came from",
      "type": "select",
      "options": [
        "Instagram",
        "Website",
        "Recommendation",
        "Advertising",
        "Other"
      ]
    },
    {
      "id": "visit-date",
      "label": "Visit date",
      "type": "date"
    },
    {
      "id": "birthday",
      "label": "Birthday",
      "type": "date"
    },
    {
      "id": "notes",
      "label": "Notes",
      "type": "text"
    }
  ],
  "features": {
    "contacts": true,
    "deals": true,
    "import": true,
    "history": true,
    "companies": false,
    "pipelines": false,
    "tags": false,
    "saved-filters": false,
    "duplicates": false,
    "export": false,
    "files": false,
    "tasks": true,
    "calendar": false,
    "recurring-tasks": false,
    "notifications": false,
    "mail": false,
    "templates": false,
    "telegram": false,
    "instagram": false,
    "newsletters": false,
    "whatsapp": false,
    "site-forms": true,
    "ads-leads": false,
    "distribution": false,
    "products": false,
    "invoices": false,
    "payments": false,
    "sales-plan": false,
    "online-payment": false,
    "stage-actions": false,
    "booking-reminder": false,
    "win-back": false,
    "birthdays": false,
    "roles": false,
    "mentions": false,
    "dashboard": true,
    "manager-reports": false,
    "reviews": false,
    "loyalty": false,
    "client-portal": false,
    "integrations": false
  },
  "team": "team",
  "brand": null
};
