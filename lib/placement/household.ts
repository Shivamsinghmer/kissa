// Both names are durable layout labels. Keep old names as aliases if renamed.
// Only catalogue IDs can become paths. Never interpolate a family's text.
export const households = [
  ["Cookware", "खाना बनाना", [
    ["pressure-cooker", "Pressure cooker", "प्रेशर कुकर"],
    ["kadai", "Kadai", "कड़ाही"],
    ["roti-tawa", "Roti tawa", "रोटी का तवा"],
    ["masala-dabba", "Masala dabba", "मसाला डिब्बा"],
    ["chakla-belan", "Chakla belan", "चकला बेलन"],
    ["sil-batta", "Sil batta", "सिल बट्टा"],
  ]],
  ["Serving", "परोसना", [
    ["tiffin", "Tiffin carrier", "टिफ़िन"],
    ["idli-stand", "Idli stand", "इडली स्टैंड"],
    ["thali", "Thali", "थाली"],
    ["filter-coffee", "Filter coffee", "फ़िल्टर कॉफ़ी"],
    ["chai-kettle", "Chai kettle", "चाय की केतली"],
    ["pickle-jar", "Pickle jar", "अचार की बरनी"],
  ]],
  ["Kitchen", "रसोई", [
    ["mixer-grinder", "Mixer grinder", "मिक्सर ग्राइंडर"],
    ["hamam-dasta", "Hamam dasta", "हमाम दस्ता"],
    ["water-filter", "Steel water filter", "स्टील का पानी फ़िल्टर"],
    ["sabzi-tokri", "Sabzi tokri", "सब्ज़ी की टोकरी"],
    ["chulha", "Clay chulha", "मिट्टी का चूल्हा"],
    ["dish-rack", "Dish rack", "बर्तन का रैक"],
  ]],
  ["Festivals & prayer", "त्योहार और पूजा", [
    ["diya", "Diya", "दीया"],
    ["puja-thali", "Puja thali", "पूजा की थाली"],
    ["ghanti", "Brass ghanti", "पीतल की घंटी"],
    ["kalash", "Kalash", "कलश"],
    ["urli", "Flower urli", "फूलों की उरली"],
    ["kuthuvilakku", "Kuthuvilakku", "कुत्तुविलक्कु"],
  ]],
  ["At home", "घर की चीज़ें", [
    ["sewing-machine", "Sewing machine", "सिलाई मशीन"],
    ["table-fan", "Table fan", "टेबल पंखा"],
    ["charcoal-iron", "Charcoal iron", "कोयले की इस्त्री"],
    ["mantel-clock", "Mantel clock", "मेज़ घड़ी"],
    ["bangle-stand", "Bangle stand", "चूड़ी स्टैंड"],
    ["harmonium", "Harmonium", "हारमोनियम"],
  ]],
  ["Music & courtyard", "संगीत और आँगन", [
    ["tabla", "Tabla", "तबला"],
    ["dholak", "Dholak", "ढोलक"],
    ["carrom-board", "Carrom board", "कैरम बोर्ड"],
    ["gullak", "Clay gullak", "मिट्टी की गुल्लक"],
    ["moorha", "Woven moorha", "बुना हुआ मूढ़ा"],
    ["chakki", "Hand chakki", "हाथ की चक्की"],
  ]],
  ["Childhood games", "बचपन के खेल", [
    ["badminton", "Badminton", "बैडमिंटन"],
    ["cricket-bat", "Cricket bat", "क्रिकेट बैट"],
    ["kite", "Kite", "पतंग"],
    ["football", "Football", "फ़ुटबॉल"],
    ["gilli-danda", "Gilli danda", "गिल्ली डंडा"],
    ["kanche", "Kanche", "कंचे"],
  ]],
  ["Everyday essentials", "रोज़मर्रा का सामान", [
    ["bucket", "Bucket", "बाल्टी"],
    ["water-mug", "Water mug", "मग्गा"],
    ["lota", "Lota", "लोटा"],
    ["plastic-stool", "Plastic stool", "प्लास्टिक का स्टूल"],
    ["water-drum", "Water drum", "पानी का ड्रम"],
    ["water-tap","Water tap","पानी का नल"],
    ["air-cooler", "Air cooler", "कूलर"],
  ]],
] as const;

export type Household = (typeof households)[number][2][number];
const models = new Map<string, Household>();
const options = new Map<string, Household>();
const key = (label: string) => label.trim().normalize().toLowerCase();
for (const [, , entries] of households) {
  for (const entry of entries) {
    models.set(key(entry[1]), entry);
    models.set(key(entry[2]), entry);
    options.set("household:" + entry[0], entry);
  }
}

export const householdModel = (label: string) => models.get(key(label))?.[0];
export const householdLabel = (value: string, hi: boolean) => options.get(value)?.[hi ? 2 : 1];
