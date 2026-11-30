import type { Translations } from './en';

export const hi: Translations = {
  language: 'हिंदी',

  // Scanner
  scanHint: 'दवा के नाम और मात्रा की पास से फ़ोटो लें। उसे फ़ोकस में और अच्छी रोशनी में रखें, और चमक से बचें।',
  openCamera: 'कैमरा खोलें',
  uploadImage: 'फ़ोटो अपलोड करें',
  takePhoto: 'फ़ोटो लें',
  cancel: 'रद्द करें',
  cameraError: 'कैमरा नहीं खुल सका। कृपया कैमरा की अनुमति दें, या फ़ोटो अपलोड करें।',
  reading: 'लिखावट पढ़ी जा रही है...',
  firstTimeNote: 'पहली बार स्कैन में थोड़ा ज़्यादा समय लग सकता है।',
  extractedText: 'दवा पर मिला लिखा हुआ पाठ',
  checkTextHint: 'कृपया पाठ जाँच लें। कुछ गलत हो तो आप उसे सुधार सकते हैं।',
  noTextFound: 'कोई पाठ नहीं मिला। कृपया साफ़ और रोशनी वाली फ़ोटो के साथ फिर कोशिश करें।',
  lowConfidence: 'हो सकता है पाठ सही न पढ़ा गया हो। कृपया ध्यान से जाँचें या और साफ़ फ़ोटो लें।',
  ocrError: 'फ़ोटो पढ़ते समय कुछ गलत हो गया। कृपया फिर कोशिश करें।',
  scanAgain: 'फिर से स्कैन करें',

  // Matching & medicine information
  findMedicine: 'दवा खोजें',
  possibleMatches: 'संभावित मिलान',
  verifyOnPack: 'ये केवल संभावित मिलान हैं। कृपया अपनी दवा के पैक पर नाम और मात्रा (स्ट्रेंथ) जाँच लें।',
  matchHigh: 'नाम और मात्रा मेल खाते हैं',
  matchMedium: 'नाम मेल खाता है, मात्रा नहीं मिली',
  matchLow: 'कमज़ोर मिलान। ध्यान से जाँचें',
  viewDetails: 'जानकारी देखें',
  noMatchTitle: 'हम इस दवा की पहचान नहीं कर सके।',
  noMatchBody: 'हो सकता है यह हमारी छोटी डेमो सूची में न हो, या फ़ोटो साफ़ न हो। कृपया फार्मासिस्ट या डॉक्टर से पूछें।',
  strength: 'मात्रा (स्ट्रेंथ)',
  manufacturer: 'निर्माता',
  usedFor: 'किसलिए इस्तेमाल होती है',
  safetyInfo: 'सुरक्षा जानकारी',
  strengthDiffers: 'आपके पैक पर {found} दिख रहा है, लेकिन यह जानकारी {expected} के लिए है। इस पर भरोसा न करें। फार्मासिस्ट से पूछें।',
  verifyWithPharmacist: 'कोई भी दवा लेने से पहले हमेशा फार्मासिस्ट या डॉक्टर से पूछें।',
  demoDataNote: 'यह एक छोटी डेमो सूची से शैक्षिक जानकारी है। यह चिकित्सा सलाह नहीं है और चिकित्सकीय रूप से सत्यापित नहीं है।',
  backToResults: 'नतीजों पर वापस',

  // Voice
  stopReading: 'पढ़ना रोकें',
  voiceUnavailable: 'इस भाषा की आवाज़ इस डिवाइस पर उपलब्ध नहीं है। कृपया स्क्रीन पर लिखा पाठ पढ़ें।',
  voiceUnsupported: 'यह ब्राउज़र जोर से नहीं पढ़ सकता। कृपया Chrome या Edge आज़माएं।',

  // Saving & My Medicines
  saveToMyMedicines: 'मेरी दवाओं में सहेजें',
  alsoSavePhoto: 'फ़ोटो भी इस फ़ोन में सहेजें',
  saveCheckNote: 'नाम और मात्रा पैक पर जाँचने के बाद ही सहेजें।',
  savedSuccess: 'मेरी दवाओं में सहेज लिया गया।',
  saveError: 'सहेज नहीं सके। कृपया फिर कोशिश करें।',
  cannotSaveDifferent: 'सहेजा नहीं गया क्योंकि आपके पैक की मात्रा इस जानकारी से मेल नहीं खाती।',
  noSavedMedicines: 'अभी तक कोई दवा सहेजी नहीं गई है। दवा स्कैन करके यहाँ सहेजें।',
  savedOn: 'सहेजा गया',
  confirmDelete: 'क्या यह सहेजी हुई दवा हटानी है?',
  loadError: 'इस डिवाइस पर आपकी सहेजी हुई दवाएं नहीं खुल सकीं।',
  backToList: 'सूची पर वापस',
  dataLocalNote: 'आपकी सहेजी हुई दवाएं सिर्फ़ इसी डिवाइस पर रहती हैं।',
  
  // Home Screen
  appName: 'दवा सहायक',
  appDescription: 'अपनी दवाओं को आसानी से पहचानें और समझें',
  
  // Buttons
  scanMedicine: 'दवा स्कैन करें',
  myMedicines: 'मेरी दवाएं',
  selectLanguage: 'भाषा चुनें',
  
  // Instructions
  instructions: 'अपनी दवा की पट्टी या पैकेजिंग पर कैमरा इशारा करें।',
  
  // Navigation
  home: 'होम',
  scan: 'स्कैन करें',
  saved: 'मेरी दवाएं',
  
  // General
  back: 'वापस',
  save: 'सहेजें',
  delete: 'हटाएं',
  close: 'बंद करें',
  loading: 'लोड हो रहा है...',
  error: 'त्रुटि',
  success: 'सफल',
  
  // Accessibility
  voiceAssistant: 'जोर से पढ़ें',
  readInformation: 'दवा की जानकारी जोर से पढ़ें',
  
  // Disclaimer
  disclaimer: 'यह एक शैक्षिक उपकरण है। किसी भी दवा का उपयोग करने से पहले हमेशा फार्मासिस्ट या डॉक्टर से परामर्श लें।',
  safetyNote: 'कभी भी केवल रंग या आकार से दवा की पहचान न करें।',

  // PWA
  installApp: 'ऐप इंस्टॉल करें',
  offlineReady: 'ऑफ़लाइन उपलब्ध',
  updateAvailable: 'अपडेट उपलब्ध है',
  updateNow: 'अपडेट करें',
};
