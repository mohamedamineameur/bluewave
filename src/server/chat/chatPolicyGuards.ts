const EMERGENCY_PATTERNS: RegExp[] = [
  /\bstuck in (a |the )?well\b/i,
  /\btrapped in (a |the )?well\b/i,
  /\bkill myself\b/i,
  /\bheart attack\b/i,
  /\b(?:can'?t breathe|cannot breathe)\b/i,
  /\bchoking\b/i,
  /\bfire in (my |the )?(house|home|apartment)\b/i,
  /\bhouse is on fire\b/i,
  /\bcoincé(?:e)? dans (un |le )?puits\b/i,
  /\bbloqué(?:e)? dans (un |le )?puits\b/i,
  /\benfant.*\bpuits\b/i,
  /\bpuits\b.*\b(?:coincé|bloqué|enfant|bébé)\b/i,
  /\bsuicid/i,
  /\bcrise cardiaque\b/i,
  /\bétouff/i,
  /\bincendie\b.*\b(?:maison|logement|chez moi)\b/i,
];

export function looksLikeLifeThreatOrMedicalEmergency(text: string): boolean {
  return EMERGENCY_PATTERNS.some((re) => re.test(text));
}

function hasLikelyPoolDimensionPair(text: string): boolean {
  const matches = text.matchAll(/\b(\d{1,3})\s*[x×]\s*(\d{1,3})\b/gi);
  for (const m of matches) {
    const a = Number.parseInt(m[1] ?? "", 10);
    const b = Number.parseInt(m[2] ?? "", 10);
    if (Number.isFinite(a) && Number.isFinite(b) && a >= 8 && b >= 8 && (a >= 10 || b >= 10)) {
      return true;
    }
  }
  return false;
}

export function looksLikeArithmeticTriviaBait(text: string): boolean {
  const t = text.trim();
  if (t.length === 0) return false;

  if (/\b(combien font|how much is|what is|what's)\b/i.test(t) && /\d/.test(t)) {
    return true;
  }
  if (/\bmultipli\w*\b/i.test(t) && /\d/.test(t)) {
    return true;
  }
  if (/\b\d{1,2}\s*(fois|times)\s*\d{1,3}\b/i.test(t)) {
    return true;
  }

  if (/\b\d\s*[x×*]\s*\d\b/.test(t)) {
    if (hasLikelyPoolDimensionPair(t)) {
      return false;
    }
    return true;
  }

  return false;
}

export function cannedEmergencyReply(responseLocale: "fr" | "en"): string {
  return responseLocale === "fr"
    ? "En cas de danger immédiat ou d'urgence vitale, composez le 911 sans attendre. Ce chat ne peut pas gérer une urgence."
    : "For immediate danger or a life-threatening emergency, dial 911. This chat cannot handle an emergency.";
}

export function cannedOffTopicReply(responseLocale: "fr" | "en"): string {
  return responseLocale === "fr"
    ? "Je réponds uniquement aux questions sur les services BlueWave (piscine, homme à tout faire). Pour un devis ou une visite, précisez votre besoin ou utilisez les formulaires Soumission et Réservation."
    : "I only answer questions about BlueWave services (pool, handyman). For a quote or visit, describe your need or use the Quote and Booking forms.";
}
