import { z } from "zod";

// Keep the standard browser tag (or) separate from Sarvam's REST code (od-IN).
export const names = {
  en: ["English", "English"],
  hi: ["Hindi", "हिन्दी"],
  as: ["Assamese", "অসমীয়া"],
  bn: ["Bengali", "বাংলা"],
  brx: ["Bodo", "बड़ो"],
  doi: ["Dogri", "डोगरी"],
  gu: ["Gujarati", "ગુજરાતી"],
  kn: ["Kannada", "ಕನ್ನಡ"],
  ks: ["Kashmiri", "کٲشُر"],
  kok: ["Konkani", "कोंकणी"],
  mai: ["Maithili", "मैथिली"],
  ml: ["Malayalam", "മലയാളം"],
  mni: ["Manipuri", "ꯃꯤꯇꯩ ꯂꯣꯟ"],
  mr: ["Marathi", "मराठी"],
  ne: ["Nepali", "नेपाली"],
  or: ["Odia", "ଓଡ଼ିଆ"],
  pa: ["Punjabi", "ਪੰਜਾਬੀ"],
  sa: ["Sanskrit", "संस्कृतम्"],
  sat: ["Santali", "ᱥᱟᱱᱛᱟᱲᱤ"],
  sd: ["Sindhi", "سنڌي"],
  ta: ["Tamil", "தமிழ்"],
  te: ["Telugu", "తెలుగు"],
  ur: ["Urdu", "اردو"],
} as const;
export type Language = keyof typeof names;
export const languages = Object.keys(names) as Language[];
export const languageSchema = z.enum(languages as [Language, ...Language[]]);
export function providerCode(lang: Language) {
  return (lang === "or" ? "od" : lang) + "-IN";
}
export function fromProvider(value: unknown) {
  if (typeof value !== "string") return;
  return languages.find((code) => providerCode(code) === value);
}
