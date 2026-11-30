import type { Medicine } from '../types/medicine';

/**
 * DEMONSTRATION DATA ONLY.
 * Short, general descriptions of common medicines for an educational demo.
 * Not clinically validated: have a pharmacist or doctor review every entry
 * and its Hindi/Bengali text before any real-world use.
 * No dosage information is included on purpose.
 */
export const medicineCatalogue: Medicine[] = [
  {
    id: 'paracetamol-500',
    name: 'Paracetamol',
    nameLocal: { en: 'Paracetamol', hi: 'पैरासिटामोल', bn: 'প্যারাসিটামল' },
    strengthValue: 500,
    strengthUnit: 'mg',
    uses: {
      en: 'Used to bring down fever and to relieve mild to moderate pain such as headache or body ache.',
      hi: 'बुखार कम करने और सिरदर्द या बदन दर्द जैसे हल्के से मध्यम दर्द में राहत के लिए इस्तेमाल होती है।',
      bn: 'জ্বর কমাতে এবং মাথাব্যথা বা গা-ব্যথার মতো হালকা থেকে মাঝারি ব্যথায় আরাম দিতে ব্যবহার করা হয়।',
    },
    safety: {
      en: [
        'Taking more than the amount advised by your doctor or pharmacist can seriously harm the liver.',
        'Many cold and flu medicines also contain paracetamol. Check labels so you do not take it twice.',
      ],
      hi: [
        'डॉक्टर या फार्मासिस्ट द्वारा बताई गई मात्रा से अधिक लेने पर लीवर को गंभीर नुकसान हो सकता है।',
        'कई सर्दी-ज़ुकाम की दवाओं में भी पैरासिटामोल होता है। दो बार न लें, इसके लिए लेबल देखें।',
      ],
      bn: [
        'ডাক্তার বা ফার্মাসিস্টের বলা মাত্রার বেশি খেলে লিভারের গুরুতর ক্ষতি হতে পারে।',
        'অনেক সর্দি-জ্বরের ওষুধেও প্যারাসিটামল থাকে। দুইবার খাওয়া এড়াতে লেবেল দেখে নিন।',
      ],
    },
  },
  {
    id: 'amlodipine-5',
    name: 'Amlodipine',
    nameLocal: { en: 'Amlodipine', hi: 'एम्लोडिपाइन', bn: 'অ্যামলোডিপিন' },
    strengthValue: 5,
    strengthUnit: 'mg',
    uses: {
      en: 'Used to treat high blood pressure and a type of chest pain called angina.',
      hi: 'उच्च रक्तचाप और एंजाइना नामक सीने के दर्द के इलाज में इस्तेमाल होती है।',
      bn: 'উচ্চ রক্তচাপ এবং অ্যানজাইনা নামের বুকের ব্যথার চিকিৎসায় ব্যবহার করা হয়।',
    },
    safety: {
      en: [
        'It can cause swollen ankles, dizziness or tiredness in some people.',
        'Ask your doctor before stopping or changing this medicine.',
      ],
      hi: [
        'कुछ लोगों में टखनों में सूजन, चक्कर या थकान हो सकती है।',
        'इस दवा को बंद करने या बदलने से पहले अपने डॉक्टर से पूछें।',
      ],
      bn: [
        'কিছু মানুষের গোড়ালি ফুলে যাওয়া, মাথা ঘোরা বা ক্লান্তি হতে পারে।',
        'এই ওষুধ বন্ধ বা পরিবর্তন করার আগে ডাক্তারকে জিজ্ঞাসা করুন।',
      ],
    },
  },
  {
    id: 'metformin-500',
    name: 'Metformin',
    nameLocal: { en: 'Metformin', hi: 'मेटफॉर्मिन', bn: 'মেটফরমিন' },
    strengthValue: 500,
    strengthUnit: 'mg',
    uses: {
      en: 'Used to help control blood sugar in people with type 2 diabetes.',
      hi: 'टाइप 2 मधुमेह वाले लोगों में रक्त शर्करा को नियंत्रित रखने में मदद के लिए इस्तेमाल होती है।',
      bn: 'টাইপ ২ ডায়াবেটিস আছে এমন মানুষের রক্তে শর্করা নিয়ন্ত্রণে রাখতে সাহায্য করতে ব্যবহার করা হয়।',
    },
    safety: {
      en: ['It can upset the stomach in some people.', 'Tell your doctor if you have kidney problems.'],
      hi: [
        'कुछ लोगों में इससे पेट खराब हो सकता है।',
        'यदि आपको गुर्दे की समस्या है तो अपने डॉक्टर को बताएं।',
      ],
      bn: [
        'কিছু মানুষের পেটের সমস্যা হতে পারে।',
        'আপনার কিডনির সমস্যা থাকলে ডাক্তারকে জানান।',
      ],
    },
  },
  {
    id: 'montelukast-4',
    name: 'Montelukast',
    nameLocal: { en: 'Montelukast', hi: 'मोंटेलुकास्ट', bn: 'মন্টেলুকাস্ট' },
    aliases: ['Montair'],
    excludedAliases: ['Montair LC'],
    strengthValue: 4,
    strengthUnit: 'mg',
    uses: {
      en: 'Used to help control asthma and relieve allergy symptoms. It does not treat a sudden asthma attack.',
      hi: 'अस्थमा को नियंत्रित रखने और एलर्जी के लक्षणों से राहत देने में मदद के लिए उपयोग होती है। यह अचानक होने वाले अस्थमा के दौरे का इलाज नहीं है।',
      bn: 'অ্যাজমা নিয়ন্ত্রণে রাখতে এবং অ্যালার্জির উপসর্গ কমাতে সাহায্য করে। এটি হঠাৎ অ্যাজমার আক্রমণের চিকিৎসা নয়।',
    },
    safety: {
      en: [
        'Montelukast can cause serious mood or behavior changes, including suicidal thoughts or actions. Seek medical advice promptly if these occur, including after stopping treatment.',
        "For sudden breathing symptoms, follow your clinician's action plan; montelukast is not a rescue medicine.",
      ],
      hi: [
        'मोंटेलुकास्ट से मनोदशा या व्यवहार में गंभीर बदलाव हो सकते हैं, जिनमें आत्महत्या के विचार या प्रयास शामिल हैं। ऐसे बदलाव हों तो, दवा बंद करने के बाद भी, तुरंत चिकित्सकीय सलाह लें।',
        'अचानक सांस लेने में तकलीफ होने पर डॉक्टर द्वारा बताई गई योजना का पालन करें; मोंटेलुकास्ट तुरंत राहत देने वाली दवा नहीं है।',
      ],
      bn: [
        'মন্টেলুকাস্টে মেজাজ বা আচরণে গুরুতর পরিবর্তন হতে পারে, যার মধ্যে আত্মহত্যার চিন্তা বা চেষ্টা থাকতে পারে। এমন হলে, ওষুধ বন্ধ করার পরেও, দ্রুত চিকিৎসকের পরামর্শ নিন।',
        'হঠাৎ শ্বাসকষ্ট হলে চিকিৎসকের দেওয়া পরিকল্পনা অনুসরণ করুন; মন্টেলুকাস্ট তাৎক্ষণিক উপশমের ওষুধ নয়।',
      ],
    },
  },
  {
    id: 'cetirizine-10',
    name: 'Cetirizine',
    nameLocal: { en: 'Cetirizine', hi: 'सेटिरिज़िन', bn: 'সেটিরিজিন' },
    strengthValue: 10,
    strengthUnit: 'mg',
    uses: {
      en: 'An antihistamine used to relieve allergy symptoms such as sneezing, runny nose, itchy or watery eyes and skin itching.',
      hi: 'यह एक एंटीहिस्टामिन है, जो एलर्जी के लक्षण जैसे छींक, बहती नाक, आँखों में खुजली या पानी आना और त्वचा की खुजली में राहत के लिए इस्तेमाल होती है।',
      bn: 'এটি একটি অ্যান্টিহিস্টামিন, যা অ্যালার্জির লক্ষণ যেমন হাঁচি, নাক দিয়ে জল পড়া, চোখ চুলকানো বা জল পড়া এবং ত্বকের চুলকানিতে আরাম দিতে ব্যবহার করা হয়।',
    },
    safety: {
      en: [
        'It may cause drowsiness. Be careful when driving or using machines.',
        'Alcohol can make drowsiness worse.',
      ],
      hi: [
        'इससे नींद आ सकती है। गाड़ी चलाते या मशीन चलाते समय सावधान रहें।',
        'शराब से नींद और बढ़ सकती है।',
      ],
      bn: [
        'এতে ঘুম ঘুম ভাব হতে পারে। গাড়ি চালানো বা যন্ত্র চালানোর সময় সতর্ক থাকুন।',
        'অ্যালকোহল ঘুম ঘুম ভাব আরও বাড়াতে পারে।',
      ],
    },
  },
  {
    id: 'pantoprazole-40',
    name: 'Pantoprazole',
    nameLocal: { en: 'Pantoprazole', hi: 'पैंटोप्राज़ोल', bn: 'প্যান্টোপ্রাজল' },
    strengthValue: 40,
    strengthUnit: 'mg',
    uses: {
      en: 'Reduces stomach acid. Used for acid reflux, heartburn and stomach ulcers.',
      hi: 'पेट में एसिड कम करती है। एसिड रिफ्लक्स, सीने की जलन और पेट के अल्सर में इस्तेमाल होती है।',
      bn: 'পাকস্থলীর অ্যাসিড কমায়। অ্যাসিড রিফ্লাক্স, বুক জ্বালা এবং পাকস্থলীর আলসারে ব্যবহার করা হয়।',
    },
    safety: {
      en: [
        'If used for a long time, it should be reviewed by a doctor.',
        'Tell your doctor if you have liver problems.',
      ],
      hi: [
        'लंबे समय तक इस्तेमाल करने पर डॉक्टर से समय-समय पर जाँच करवानी चाहिए।',
        'यदि आपको लीवर की समस्या है तो अपने डॉक्टर को बताएं।',
      ],
      bn: [
        'দীর্ঘদিন ব্যবহার করলে ডাক্তারের নিয়মিত পর্যালোচনা প্রয়োজন।',
        'আপনার লিভারের সমস্যা থাকলে ডাক্তারকে জানান।',
      ],
    },
  },
  {
    id: 'ibuprofen-400',
    name: 'Ibuprofen',
    nameLocal: { en: 'Ibuprofen', hi: 'आइबुप्रोफेन', bn: 'আইবুপ্রোফেন' },
    strengthValue: 400,
    strengthUnit: 'mg',
    uses: {
      en: 'Used to relieve pain, reduce swelling and bring down fever.',
      hi: 'दर्द से राहत, सूजन कम करने और बुखार उतारने के लिए इस्तेमाल होती है।',
      bn: 'ব্যথা কমাতে, ফোলা কমাতে এবং জ্বর কমাতে ব্যবহার করা হয়।',
    },
    safety: {
      en: [
        'It can irritate the stomach.',
        'Ask your doctor or pharmacist first if you have stomach ulcers, kidney problems, asthma or heart disease.',
      ],
      hi: [
        'यह पेट में जलन या परेशानी पैदा कर सकती है।',
        'यदि आपको पेट का अल्सर, गुर्दे की समस्या, अस्थमा या हृदय रोग है तो पहले अपने डॉक्टर या फार्मासिस्ट से पूछें।',
      ],
      bn: [
        'এটি পেটে জ্বালা বা অস্বস্তি সৃষ্টি করতে পারে।',
        'আপনার পেটের আলসার, কিডনির সমস্যা, হাঁপানি বা হৃদরোগ থাকলে আগে ডাক্তার বা ফার্মাসিস্টকে জিজ্ঞাসা করুন।',
      ],
    },
  },
];
