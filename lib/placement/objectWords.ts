import { placementTerms } from "./placementTerms";
import { households, type Household } from "./household";

// Only input vocabulary changes. Saved marker labels and model paths keep
// using the original catalogue so that old stories still find their objects.
const aliases: Record<Household[0], string[]> = {
  "pressure-cooker": ["pressure kukar", "कुकर", "प्रेशर कूकर"],
  kadai: ["kadhai", "karahi", "kadahi", "कड़ाई", "कढाई", "कढ़ाई"],
  "roti-tawa": ["tawa", "tava", "तवा"],
  "masala-dabba": [
    "masale ka dabba",
    "spice box",
    "मसाले का डिब्बा",
    "मसालदानी",
  ],
  "chakla-belan": ["chakla", "belan", "rolling pin", "बेलन", "चकला"],
  "sil-batta": ["silbatta", "सिलबट्टा"],
  tiffin: ["tiffin", "tiffin box", "lunch box", "टिफिन", "टिफिन बॉक्स"],
  "idli-stand": ["idli maker", "इडली का स्टैंड"],
  thali: ["thaali", "dinner plate", "खाने की थाली"],
  "filter-coffee": ["filter kaapi", "फिल्टर कॉफी"],
  "chai-kettle": ["chai ki ketli", "tea kettle", "चाय वाली केतली"],
  "pickle-jar": [
    "achar ki barni",
    "achaar ka jar",
    "अचार का मर्तबान",
    "अचार का जार",
  ],
  "mixer-grinder": ["mixie", "mixer", "मिक्सी", "मिक्सर"],
  "hamam-dasta": ["imam dasta", "mortar and pestle", "इमाम दस्ता", "ओखली"],
  "water-filter": ["water filter", "पानी का फिल्टर", "वॉटर फ़िल्टर"],
  "sabzi-tokri": ["sabji ki tokri", "vegetable basket", "सब्जी की टोकरी"],
  chulha: ["chulha", "chulha stove", "चूल्हा"],
  "dish-rack": ["bartan stand", "बर्तन स्टैंड"],
  diya: ["diya lamp", "oil lamp", "दीपक"],
  "puja-thali": ["pooja thali", "pooja ki thali", "पूजा थाली"],
  ghanti: ["ghanti", "ghantee", "पूजा की घंटी", "घंटी"],
  kalash: ["kalas", "कलसा"],
  urli: ["urli", "उरली"],
  kuthuvilakku: ["kuthu vilakku", "குத்துவிளக்கு"],
  "sewing-machine": ["silai machine", "सिलाई की मशीन"],
  "table-fan": ["table pankha", "टेबल फैन", "मेज़ का पंखा"],
  "charcoal-iron": ["coal iron", "press iron", "इस्त्री", "इस्तरी"],
  "mantel-clock": ["table clock", "मेज़ की घड़ी"],
  "bangle-stand": ["chudi stand", "चूड़ियों का स्टैंड"],
  harmonium: ["harmoniyam", "हारमोनियम"],
  tabla: ["tabala", "तबले"],
  dholak: ["dholki", "ढोलकी"],
  "carrom-board": ["carrom", "carom board", "कैरम"],
  gullak: ["gullak", "piggy bank", "गुल्लक"],
  moorha: ["moorha", "moodha", "मूढ़ा"],
  chakki: ["chakki", "चक्की"],
  badminton: ["badminton racket", "badminton racquet", "बैडमिंटन रैकेट"],
  "cricket-bat": ["cricket ka bat", "cricket bat", "क्रिकेट का बल्ला", "बल्ला"],
  kite: [
    "patang",
    "पतंगें",
    "પતંગ",
    "ঘুড়ি",
    "பட்டம்",
    "గాలిపటం",
    "ಗಾಳಿಪಟ",
    "പട്ടം",
    "ਪਤੰਗ",
    "پتنگ",
  ],
  football: ["foot ball", "फुटबॉल"],
  "gilli-danda": ["gilli danda", "गिल्ली डंडा", "गुल्ली डंडा"],
  kanche: ["kancha", "marbles", "कंचा", "काँच की गोलियाँ"],
  bucket: [
    "balti",
    "baalti",
    "baltee",
    "baaltee",
    "बालटी",
    "बकेट",
    "બાલદી",
    "বালতি",
    "வாளி",
    "బకెట్",
    "ಬಕೆಟ್",
    "ബക്കറ്റ്",
    "ਬਾਲਟੀ",
    "بالٹی",
    "बादली",
  ],
  "water-mug": [
    "mugga",
    "muggaa",
    "muga",
    "magga",
    "maggaa",
    "mugge",
    "magge",
    "mug",
    "bathing mug",
    "नहाने वाला मग",
    "water scoop",
    "bathing scoop",
    "bath mug",
    "paani ka mug",
    "nahane ka mugga",
    "मग",
    "मगा",
    "मग्गे",
    "मग्गों",
    "नहाने का मग्गा",
    "पानी का मग",
    "नहाने का मग",
    "मग्गा",
    "મગ",
    "મગ્ગો",
    "মগ",
    "மக்",
    "మగ్గు",
    "ಮಗ್",
    "മഗ്",
    "ਮੱਗ",
    "مگ",
    "ମଗ",
  ],
  lota: ["lotaa", "lota", "लोटे"],
  "plastic-stool": ["plastic ka stool", "प्लास्टिक स्टूल", "स्टूल"],
  "water-drum": ["pani ka drum", "पानी वाला ड्रम"],
  "water-tap": ["paani ka nal", "nal", "नल"],
  "air-cooler": ["cooler", "कूलर", "एयर कूलर"],
};

function cleanWord(text: string) {
  return text
    .normalize()
    .toLowerCase()
    .replace(/[\u200b\u200c\u200d]/g, "")
    .replace(/[\t \u00a0]+/g, " ");
}
const terms = new Map<string, string>();
for (const row of Object.values(placementTerms)) {
  for (const [en, local] of Object.entries(row)) {
    if (!en.endsWith("?")) terms.set(cleanWord(local), en.toLowerCase());
  }
}
for (const [, , entries] of households) {
  for (const [id, en, hi] of entries) {
    for (const word of [en, hi, ...aliases[id]])
      terms.set(cleanWord(word), en.toLowerCase());
  }
}
const locations: Record<string, string[]> = {
  bathroom: [
    "bath room",
    "bathroom",
    "bathrum",
    "bath-room",
    "washroom",
    "nahane ka kamra",
    "gusalkhana",
    "बाथरूम",
    "बाथ रूम",
    "स्नानघर",
    "गुसलखाना",
    "ग़ुस्लख़ाना",
    "नहाने का कमरा",
    "બાથરૂમ",
    "বাথরুম",
    "বাথরুমে",
    "குளியலறை",
    "குளியலறையில்",
    "బాత్రూమ్",
    "బాత్రూంలో",
    "ಸ್ನಾನಗೃಹ",
    "ಬಾತ್‌ರೂಮ್",
    "കുളിമുറി",
    "ਬਾਥਰੂਮ",
    "باتھ روم",
  ],
  bedroom: ["bed room", "sone ka kamra", "सोने का कमरा", "बेडरूम", "शयनकक्ष"],
  kitchen: ["rasoi", "rasoi ghar", "रसोईघर", "रसोई", "किचन"],
  courtyard: ["angan", "aangan", "आँगन", "आंगन"],
  here: [
    "yaha",
    "yahan",
    "yahaan",
    "idhar",
    "yahin",
    "यहाँ",
    "यहां",
    "यहीं",
    "इधर",
    "અહીં",
    "এখানে",
    "இங்கே",
    "இங்கு",
    "ఇక్కడ",
    "ಇಲ್ಲಿ",
    "ഇവിടെ",
    "ਇੱਥੇ",
    "یہاں",
    "इथे",
    "यहाँ पर",
  ],
};
for (const [key, words] of Object.entries(locations))
  for (const word of words) terms.set(cleanWord(word), key);

function matcher(words: Map<string, string>) {
  const alternatives = [...words.keys()]
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[.*+?^$\\{}()|[\]]/g, "\\$&"))
    .join("|");
  const pattern = new RegExp(
    "(?<![\\p{L}\\p{M}\\p{N}])(?:" + alternatives + ")(?![\\p{L}\\p{M}\\p{N}])",
    "gu",
  );
  return (text: string) => text.replace(pattern, (word) => words.get(word)!);
}
const common = matcher(terms);

export function modelWords(text: string, locale: string) {
  const normalized = cleanWord(text);
  // In Marathi a leading मग often means "then", including before a
  // placement verb. The unambiguous मग्गा still names a bathing mug.
  if (locale === "mr" && (!placingObject(normalized) || /^\s*मग[\s,]/u.test(normalized)))
    return common(
      normalized.replace(/(?<![\p{L}\p{M}])मग(?![\p{L}\p{M}])/gu, " "),
    );
  return common(normalized);
}

export const negativePlacement = (text: string) =>
  /\b(?:mat|na(?=\s+(?:rakh|daal|dal|jod|bana))|nahi+n?|hatao|hata|don't|don’t|no|not|without|remove|delete|never)\b|(?:^|[\s,])(?:नहीं|नही|न|ना|मत|हटाओ|हटाना|नको|नका|না|না।|નહીં|નથી|வேண்டாம்|వద్దు|ಬೇಡ|വേണ്ട|نہیں|نہ|مت|ਨਹੀਂ)(?=$|[\s.,!?।])/iu.test(
    text.normalize(),
  );

export const placingObject = (text: string) =>
  /\b(add|put|keep|build|create|place|banao|jodo|rakh|rakho|rakhein|rakhna|rakhiye|rakhdo)\b|जोड़|बना|रख|डाल|ठेव|রাখ|রেখে|મૂક|રાખ|வை|வைக்க|పెట్టు|పెట్టండి|ಇಡು|ಇಡಿ|വയ്ക്ക|വെക്ക|رکھ|ਰੱਖ/iu.test(
    text,
  );
