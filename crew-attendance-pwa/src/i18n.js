// Bilingual (English / Spanish) messages returned by the API.
// The PWA shows these directly, so workers see replies in their own language.

export const MESSAGES = {
  en: {
    checkedIn: "Checked in. Have a good shift!",
    checkedOut: "Checked out. Thanks for your work today!",
    alreadyIn: "You are already checked in.",
    notIn: "You are not checked in yet.",
    badPin: "Worker ID or PIN is incorrect.",
    badRequest: "Something is missing from the request.",
    outsideSite: "You need to be at the job site to check in.",
  },
  es: {
    checkedIn: "Entrada registrada. ¡Que tengas un buen turno!",
    checkedOut: "Salida registrada. ¡Gracias por tu trabajo hoy!",
    alreadyIn: "Ya registraste tu entrada.",
    notIn: "Todavía no has registrado tu entrada.",
    badPin: "El ID de trabajador o el PIN no es correcto.",
    badRequest: "Falta información en la solicitud.",
    outsideSite: "Debes estar en el sitio de trabajo para registrar tu entrada.",
  },
};

/** Picks "es" or "en" from an explicit choice or an Accept-Language header. */
export function pickLang(explicit, acceptLanguage = "") {
  if (explicit === "es" || explicit === "en") return explicit;
  return acceptLanguage.toLowerCase().startsWith("es") ? "es" : "en";
}

export function t(lang, key) {
  return (MESSAGES[lang] ?? MESSAGES.en)[key] ?? key;
}
