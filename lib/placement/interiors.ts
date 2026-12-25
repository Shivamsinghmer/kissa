import type { PlacedObject } from "../contracts/scene";

export const interiorAssets = [
  "stove",
  "sink",
  "pantry",
  "fridge",
  "bed",
  "wardrobe",
  "nightstand",
  "vanity",
  "sofa",
  "television",
  "album",
  "bookcase",
] as const;

export type InteriorAsset = (typeof interiorAssets)[number];
export type Furniture = Omit<PlacedObject, "asset"> & {
  asset: InteriorAsset;
  interior: true;
};
type Text = [string, string];
type Entry = {
  size: PlacedObject["size"];
  label: Text;
  start: Text;
  stop: Text;
  questions: [Text, Text];
};

export const interiors: Record<InteriorAsset, Entry> = {
  stove: {
    size: [1.32, 1.39, 0.74],
    label: ["Pressure cooker", "प्रेशर कुकर"],
    start: ["Start cooking", "खाना पकाएँ"],
    stop: ["Turn off stove", "चूल्हा बंद करें"],
    questions: [
      [
        "What was in the cooker when you came home from school?",
        "स्कूल से लौटते समय कुकर में क्या पक रहा होता था?",
      ],
      ["Who got the first hot roti?", "पहली गरम रोटी किसे मिलती थी?"],
    ],
  },
  sink: {
    size: [1.32, 1.28, 0.74],
    label: ["Kitchen sink", "रसोई का नल"],
    start: ["Turn on tap", "नल खोलें"],
    stop: ["Turn off tap", "नल बंद करें"],
    questions: [
      [
        "Who stayed to wash up after dinner?",
        "रात के खाने के बाद बर्तन कौन धोता था?",
      ],
      [
        "What would you talk about while you worked?",
        "काम करते हुए आप लोग क्या बातें करते थे?",
      ],
    ],
  },
  pantry: {
    size: [1.16, 1.91, 0.54],
    label: ["Spice cupboard", "मसालों की अलमारी"],
    start: ["Pull out drawer", "दराज़ खोलें"],
    stop: ["Close drawer", "दराज़ बंद करें"],
    questions: [
      [
        "Which smell takes you back to this kitchen?",
        "कौन सी खुशबू आपको इस रसोई की याद दिलाती है?",
      ],
      [
        "Whose pickle recipe do you remember?",
        "आपको किसके अचार की विधि याद है?",
      ],
    ],
  },
  fridge: {
    size: [0.77, 1.82, 0.9],
    label: ["Fridge", "फ़्रिज"],
    start: ["Open fridge", "फ़्रिज खोलें"],
    stop: ["Close fridge", "फ़्रिज बंद करें"],
    questions: [
      [
        "What treat did you look for in the fridge?",
        "फ़्रिज में आप कौन सी मिठाई ढूँढते थे?",
      ],
      ["Who saved some for you?", "आपके लिए उसे कौन बचाकर रखता था?"],
    ],
  },
  bed: {
    size: [1.85, 1.32, 2.18],
    label: ["Quilted bed", "रजाई वाला पलंग"],
    start: ["Fold quilt", "रजाई मोड़ें"],
    stop: ["Spread quilt", "रजाई बिछाएँ"],
    questions: [
      [
        "Who told you stories under this quilt?",
        "इस रजाई में आपको कहानियाँ कौन सुनाता था?",
      ],
      [
        "How did your favourite story begin?",
        "आपकी पसंदीदा कहानी कैसे शुरू होती थी?",
      ],
    ],
  },
  wardrobe: {
    size: [1.28, 2.11, 0.8],
    label: ["Wooden wardrobe", "लकड़ी की अलमारी"],
    start: ["Open wardrobe", "अलमारी खोलें"],
    stop: ["Close wardrobe", "अलमारी बंद करें"],
    questions: [
      [
        "Which outfit came out only on special days?",
        "कौन से कपड़े सिर्फ़ ख़ास दिनों में निकलते थे?",
      ],
      [
        "When did you last see someone wearing it?",
        "आखिरी बार आपने इसे किसे पहने देखा था?",
      ],
    ],
  },
  nightstand: {
    size: [0.65, 1.23, 0.55],
    label: ["Bedside lamp", "पलंग का लैंप"],
    start: ["Light lamp", "लैंप जलाएँ"],
    stop: ["Switch off lamp", "लैंप बुझाएँ"],
    questions: [
      [
        "What did you read by this lamp?",
        "इस लैंप की रोशनी में आप क्या पढ़ते थे?",
      ],
      [
        "Who would tell you it was time to sleep?",
        "सोने का समय हो गया, यह कौन कहता था?",
      ],
    ],
  },
  vanity: {
    size: [1.09, 1.75, 0.62],
    label: ["Dressing table", "श्रृंगार मेज़"],
    start: ["Open drawer", "दराज़ खोलें"],
    stop: ["Close drawer", "दराज़ बंद करें"],
    questions: [
      [
        "Who got ready in front of this mirror?",
        "इस आईने के सामने कौन तैयार होता था?",
      ],
      [
        "Which festival do these bangles remind you of?",
        "इन चूड़ियों से आपको किस त्योहार की याद आती है?",
      ],
    ],
  },
  sofa: {
    size: [2.47, 1.15, 1.1],
    label: ["Sofa", "सोफ़ा"],
    start: ["Lift cushion", "कुशन उठाएँ"],
    stop: ["Put cushion back", "कुशन वापस रखें"],
    questions: [
      ["Who always claimed this seat?", "इस जगह पर हमेशा कौन बैठता था?"],
      [
        "What would you find tucked between the cushions?",
        "कुशन के बीच क्या छुपा मिलता था?",
      ],
    ],
  },
  television: {
    size: [1.48, 1.65, 0.78],
    label: ["Television", "टीवी"],
    start: ["Switch on TV", "टीवी चलाएँ"],
    stop: ["Switch off TV", "टीवी बंद करें"],
    questions: [
      ["What did everyone gather to watch?", "सब लोग एक साथ क्या देखते थे?"],
      ["Who adjusted the antenna?", "एंटीना कौन ठीक करता था?"],
    ],
  },
  album: {
    size: [1.19, 0.95, 0.71],
    label: ["Family album", "परिवार का एल्बम"],
    start: ["Open album", "एल्बम खोलें"],
    stop: ["Close album", "एल्बम बंद करें"],
    questions: [
      [
        "Which photograph would you put on the first page?",
        "पहले पन्ने पर आप कौन सी तस्वीर लगाएँगे?",
      ],
      [
        "What happened just before that picture was taken?",
        "तस्वीर खिंचने से ठीक पहले क्या हुआ था?",
      ],
    ],
  },
  bookcase: {
    size: [1.11, 2.05, 0.48],
    label: ["Bookshelf", "किताबों की अलमारी"],
    start: ["Pull out book", "किताब निकालें"],
    stop: ["Return book", "किताब वापस रखें"],
    questions: [
      [
        "Which book did you keep coming back to?",
        "आप कौन सी किताब बार-बार पढ़ते थे?",
      ],
      ["Who first gave it to you?", "यह किताब आपको किसने दी थी?"],
    ],
  },
};
