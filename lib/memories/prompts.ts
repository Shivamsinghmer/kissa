import { featureFor } from "../placement/homeFeatures";
import { householdModel, type Household } from "../placement/household";
import { interiors } from "../placement/interiors";
import type { FamilyTarget } from "../placement/family";

type Pair = [string, string];
const prompts = {
  "pressure-cooker": [
    "How many whistles did the dal need?",
    "दाल में कितनी सीटियाँ लगती थीं?",
  ],
  kadai: ["What went into the oil first?", "तेल में सबसे पहले क्या जाता था?"],
  "roti-tawa": [
    "Who made the roundest rotis?",
    "सबसे गोल रोटियाँ कौन बनाता था?",
  ],
  "masala-dabba": [
    "Which spice was the family secret?",
    "कौन सा मसाला घर का राज़ था?",
  ],
  "chakla-belan": [
    "Who taught you to roll your first roti?",
    "रोटी बेलना किसने सिखाया?",
  ],
  "sil-batta": [
    "What went into the green chutney?",
    "हरी चटनी में क्या पड़ता था?",
  ],
  tiffin: ["What did you swap at lunch?", "टिफ़िन में क्या अदला-बदली करते थे?"],
  "idli-stand": [
    "How long did you leave the batter?",
    "घोल कितनी देर रखते थे?",
  ],
  thali: ["What was served first?", "सबसे पहले क्या परोसा जाता था?"],
  "filter-coffee": ["Who poured the first cup?", "पहला कप किसने बनाया?"],
  "chai-kettle": ["How did everyone take their tea?", "किसे कैसी चाय पसंद थी?"],
  "pickle-jar": [
    "Where was the pickle left in the sun?",
    "अचार को कहाँ धूप दिखाते थे?",
  ],
  "mixer-grinder": [
    "What did that sound mean was cooking?",
    "आवाज़ से कैसे पता चलता था कि क्या बन रहा है?",
  ],
  "hamam-dasta": ["What did you grind by hand?", "हाथ से क्या कूटते थे?"],
  "water-filter": ["Who filled it before bed?", "रात को पानी कौन भरता था?"],
  "sabzi-tokri": ["Who took you to the market?", "मंडी कौन ले जाता था?"],
  chulha: [
    "What tasted best over a wood fire?",
    "चूल्हे पर क्या सबसे अच्छा बनता था?",
  ],
  "dish-rack": ["Which plate was yours?", "आपकी थाली कौन सी थी?"],
  diya: ["Where did you light the first diya?", "पहला दीया कहाँ जलाया?"],
  "puja-thali": ["Who arranged the offerings?", "पूजा की थाली कौन सजाता था?"],
  ghanti: ["When did you hear the bell?", "घंटी कब सुनाई देती थी?"],
  kalash: ["What occasion was it brought out for?", "कलश किस अवसर पर निकाला?"],
  urli: ["Who chose the flowers?", "फूल किसने चुने?"],
  kuthuvilakku: ["Who passed this lamp down?", "यह दीपक किससे मिला था?"],
  "sewing-machine": ["What did they stitch for you?", "आपके लिए क्या सिला था?"],
  "table-fan": [
    "Who sat closest in summer?",
    "गर्मियों में सबसे पास कौन बैठता था?",
  ],
  "charcoal-iron": [
    "Which uniform needed pressing?",
    "किसकी वर्दी पर इस्त्री होती थी?",
  ],
  "mantel-clock": [
    "What time did everyone come home?",
    "सब कितने बजे घर आते थे?",
  ],
  "bangle-stand": [
    "Whose bangles could you recognise by sound?",
    "आवाज़ से किसकी चूड़ियाँ पहचानते थे?",
  ],
  harmonium: ["Who taught you the first notes?", "पहला सुर किसने सिखाया?"],
  tabla: ["Who kept the beat?", "ताल कौन देता था?"],
  dholak: ["Which wedding do you remember?", "किसकी शादी याद आती है?"],
  "carrom-board": ["Who always pocketed the queen?", "रानी कौन ले जाता था?"],
  gullak: ["What were you saving for?", "पैसे किसलिए जोड़ते थे?"],
  moorha: ["Whose seat was this?", "यह किसकी जगह थी?"],
  chakki: ["Who helped grind the flour?", "आटा पीसने में कौन मदद करता था?"],
  badminton: ["Where did the shuttle get stuck?", "चिड़िया कहाँ अटकती थी?"],
  "cricket-bat": ["What counted as a six?", "छक्का कब मानते थे?"],
  kite: ["Which roof did you fly it from?", "पतंग किस छत से उड़ाई?"],
  football: ["What marked the goalposts?", "गोलपोस्ट कैसे बनाते थे?"],
  "gilli-danda": ["How did you measure the distance?", "दूरी कैसे नापते थे?"],
  well: ["Who drew water from the well?", "कुएँ से पानी कौन भरता था?"],
  mango: ["Who picked the first mango of the summer?", "गर्मी का पहला आम किसने तोड़ा था?"],
  bucket: ["Who brought water home?", "घर में पानी कौन लाता था?"],
  "water-mug": ["Where did you keep the mug?", "मग्गा कहाँ रखते थे?"],
  lota: ["Who polished the lota?", "लोटा कौन चमकाता था?"],
  "plastic-stool": ["What did you climb up to reach?", "स्टूल पर चढ़कर क्या उतारते थे?"],
  "water-drum": ["When did you fill the drum?", "पानी का ड्रम कब भरते थे?"],
  "water-tap": ["What time did water come from the tap?", "नल में पानी कितने बजे आता था?"],
  "air-cooler": ["Who slept closest to the cooler?", "कूलर के पास कौन सोता था?"],
  kanche: ["Which marble did you never trade?", "कौन सा कंचा कभी नहीं दिया?"],
  radio: [
    "What programme did everyone gather to hear?",
    "सब कौन सा कार्यक्रम सुनने आते थे?",
  ],
  neem: ["Who planted this tree?", "यह पेड़ किसने लगाया?"],
  charpai: [
    "Who told stories here at night?",
    "रात को यहाँ कहानी कौन सुनाता था?",
  ],
  matka: ["Who brought the first pot of water?", "पहला घड़ा कौन भर लाया?"],
  pump: ["Who queued here in the morning?", "सुबह यहाँ कौन लाइन लगाता था?"],
  tea: ["Who stayed for one more cup?", "एक और चाय के लिए कौन रुकता था?"],
  trunk: ["Whose letters were kept here?", "यहाँ किसकी चिट्ठियाँ रखी थीं?"],
  chair: ["Who always sat here?", "यहाँ हमेशा कौन बैठता था?"],
  lantern: ["What happened during a power cut?", "बिजली जाते ही क्या होता था?"],
  tulsi: ["Who watered the tulsi?", "तुलसी में पानी कौन देता था?"],
  floor: ["What game did you play here?", "यहाँ कौन सा खेल खेलते थे?"],
  left: ["What hung on this wall?", "इस दीवार पर क्या टंगा था?"],
  right: ["What colour was it before?", "पहले इसका रंग क्या था?"],
  back: ["Whose height was marked here?", "यहाँ किसकी लंबाई नापी जाती थी?"],
  door: ["Who came through this doorway?", "इस दरवाज़े से कौन आया था?"],
  window: ["What could you see outside?", "बाहर क्या दिखता था?"],
} satisfies Record<Household[0], Pair> & Record<string, Pair>;

export function journal(target: FamilyTarget) {
  const key =
    target.asset === "marker"
      ? (householdModel(target.title) ?? target.title.toLowerCase())
      : target.asset;
  if (/^(calendar|कैलेंडर|कैलंडर|mantel-clock)$/.test(key)) return "timeline";
  if (/^(trunk|wardrobe|bookcase|diary|almirah|डायरी|अलमारी)$/.test(key))
    return "letter";
  if (
    /^(stove|pantry|pressure-cooker|kadai|roti-tawa|masala-dabba|chulha|pickle-jar|sil-batta|filter-coffee|chai-kettle)$/.test(
      key,
    )
  )
    return "recipe";
  return "story";
}
export function memoryPrompt(target: FamilyTarget, hi: boolean) {
  const key =
    target.asset === "marker" ? (householdModel(target.title) ?? featureFor(target.title)?.kind) : target.asset;
  const index = hi ? 1 : 0;
  if (key && Object.hasOwn(prompts, key))
    return prompts[key as keyof typeof prompts][index];
  if (key && Object.hasOwn(interiors, key))
    return interiors[key as keyof typeof interiors].questions[0][index];
  return hi
    ? target.title + " से जुड़ी पहली याद क्या है?"
    : "What is your earliest memory of " + target.title + "?";
}
