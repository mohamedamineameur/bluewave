import type { AppLocale } from "@/i18n/routing";

const TEMPLATE_COPY: Record<
  string,
  { titleFr: string; titleEn: string; usageFr: string; usageEn: string }
> = {
  booking_confirmation_email: {
    titleFr: "Confirmation de réservation (courriel)",
    titleEn: "Booking confirmation (email)",
    usageFr:
      "Envoyé au client juste après une réservation pour confirmer que la demande a bien été reçue.",
    usageEn: "Sent to the customer right after a booking to confirm the request was received.",
  },
  booking_confirmation_sms: {
    titleFr: "Confirmation de réservation (SMS)",
    titleEn: "Booking confirmation (SMS)",
    usageFr: "Court message texte envoyé au client après la réservation.",
    usageEn: "Short text message sent to the customer after the booking.",
  },
  booking_reminder_email: {
    titleFr: "Rappel de rendez-vous (courriel)",
    titleEn: "Appointment reminder (email)",
    usageFr: "Envoyé avant le rendez-vous pour rappeler la date et l’heure au client.",
    usageEn: "Sent before the appointment to remind the customer of the date and time.",
  },
  booking_reminder_sms: {
    titleFr: "Rappel de rendez-vous (SMS)",
    titleEn: "Appointment reminder (SMS)",
    usageFr: "Court rappel par texto avant le rendez-vous.",
    usageEn: "Short reminder text before the appointment.",
  },
};

const PLACEHOLDER_COPY: Record<string, { fr: string; en: string }> = {
  publicRef: {
    fr: "Référence publique du rendez-vous (ex. code affiché au client)",
    en: "Public booking reference (e.g. code shown to the customer)",
  },
  scheduledStart: {
    fr: "Date et heure prévues du rendez-vous",
    en: "Scheduled date and time of the appointment",
  },
};

const PLACEHOLDER_FRIENDLY: Record<string, { fr: string; en: string }> = {
  publicRef: { fr: "Référence du rendez-vous", en: "Booking reference" },
  scheduledStart: { fr: "Date et heure du rendez-vous", en: "Appointment date and time" },
};

const SAMPLE_PUBLIC_REF = "BW-2024-001";

function sampleScheduledStartFormatted(locale: AppLocale): string {
  const d = new Date("2026-03-15T14:30:00-04:00");
  const region = locale === "fr" ? "fr-CA" : "en-CA";
  return new Intl.DateTimeFormat(region, { dateStyle: "long", timeStyle: "short" }).format(d);
}

export function humanizeTemplateKey(key: string): string {
  return key.replace(/_/g, " ");
}

export function templateTitle(key: string, locale: AppLocale): string {
  const row = TEMPLATE_COPY[key];
  if (row) return locale === "fr" ? row.titleFr : row.titleEn;
  const base = humanizeTemplateKey(key);
  return locale === "fr" ? base.charAt(0).toUpperCase() + base.slice(1) : base;
}

export function templateUsage(key: string, locale: AppLocale): string {
  const row = TEMPLATE_COPY[key];
  if (row) return locale === "fr" ? row.usageFr : row.usageEn;
  return locale === "fr"
    ? "Message envoyé automatiquement lorsque les conditions prévues sont réunies."
    : "Message sent automatically when the configured conditions are met.";
}

export function channelDisplayLabel(channel: string, locale: AppLocale): string {
  const c = channel.toLowerCase();
  if (c === "email") return locale === "fr" ? "Courriel" : "Email";
  if (c === "sms") return "SMS";
  return channel;
}

const PLACEHOLDER_TOKEN_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export function extractPlaceholderKeys(text: string): string[] {
  const keys = new Set<string>();
  let m: RegExpExecArray | null;
  const re = new RegExp(PLACEHOLDER_TOKEN_RE.source, "g");
  while ((m = re.exec(text)) !== null) {
    keys.add(m[1]);
  }
  return [...keys];
}

export function collectPlaceholdersFromTemplate(fields: {
  subjectFr: string | null;
  subjectEn: string | null;
  bodyFr: string;
  bodyEn: string;
}): string[] {
  const keys = new Set<string>();
  for (const fragment of [fields.subjectFr, fields.subjectEn, fields.bodyFr, fields.bodyEn]) {
    if (fragment == null || fragment === "") continue;
    for (const k of extractPlaceholderKeys(fragment)) keys.add(k);
  }
  return [...keys].sort((a, b) => a.localeCompare(b));
}

export function placeholderLegend(placeholderKey: string, locale: AppLocale): string | null {
  const row = PLACEHOLDER_COPY[placeholderKey];
  if (!row) return null;
  return locale === "fr" ? row.fr : row.en;
}

export function placeholderFriendlyName(placeholderKey: string, locale: AppLocale): string {
  const row = PLACEHOLDER_FRIENDLY[placeholderKey];
  if (row) return locale === "fr" ? row.fr : row.en;
  return placeholderLegend(placeholderKey, locale) ?? placeholderKey;
}

export function previewTemplateText(template: string, locale: AppLocale): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    if (key === "publicRef") return SAMPLE_PUBLIC_REF;
    if (key === "scheduledStart") return sampleScheduledStartFormatted(locale);
    return `[${key}]`;
  });
}

export function previewSampleDisclaimer(locale: AppLocale): string {
  return locale === "fr"
    ? "Les aperçus utilisent des valeurs d’exemple. Le message envoyé au client contiendra les vraies informations."
    : "Previews use sample values. The message sent to the customer will contain real data.";
}

export function bodyEditorHint(locale: AppLocale): string {
  return locale === "fr"
    ? "Modifiez les textes ci-dessous. Les aperçus montrent le résultat avec des exemples ; vous pouvez aussi utiliser les boutons « Insérer » pour ajouter un champ sans taper les accolades."
    : "Edit the texts below. Previews show the result with sample values; you can also use the Insert buttons to add a field without typing braces.";
}

export function pendingSendBannerCopy(locale: AppLocale): string {
  return locale === "fr"
    ? "Si les envois automatiques ont pris du retard, déclenchez ici l’envoi des courriels et SMS encore en attente."
    : "If automated sends are behind, trigger pending email and SMS deliveries here.";
}
