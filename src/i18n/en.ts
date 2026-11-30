export const en = {
  language: 'English',

  // Scanner
  scanHint: 'Take a close-up photo of the medicine name and strength. Keep it in focus, well lit, and avoid glare.',
  openCamera: 'Open Camera',
  uploadImage: 'Upload Photo',
  takePhoto: 'Take Photo',
  cancel: 'Cancel',
  cameraError: 'Could not open the camera. Please allow camera access, or upload a photo instead.',
  reading: 'Reading text...',
  firstTimeNote: 'The first scan may take a little longer.',
  extractedText: 'Text found on the medicine',
  checkTextHint: 'Please check the text. You can correct it if something is wrong.',
  noTextFound: 'No text was found. Try again with a clearer, well-lit photo.',
  lowConfidence: 'The text may not be read correctly. Please check it carefully or take a clearer photo.',
  ocrError: 'Something went wrong while reading the photo. Please try again.',
  scanAgain: 'Scan Again',

  // Matching & medicine information
  findMedicine: 'Find Medicine',
  possibleMatches: 'Possible matches',
  verifyOnPack: 'These are only possible matches. Please check the name and strength on your medicine pack.',
  matchHigh: 'Name and strength match',
  matchMedium: 'Name matches, strength not found',
  matchLow: 'Weak match. Check carefully',
  viewDetails: 'View details',
  noMatchTitle: 'We could not identify this medicine.',
  noMatchBody: 'It may not be in our small demo list, or the photo may not be clear. Please ask a pharmacist or doctor.',
  strength: 'Strength',
  manufacturer: 'Manufacturer',
  usedFor: 'What it is used for',
  safetyInfo: 'Safety information',
  strengthDiffers: 'Your pack seems to show {found}, but this information is for {expected}. Do not rely on it. Ask a pharmacist.',
  verifyWithPharmacist: 'Always check with a pharmacist or doctor before using any medicine.',
  demoDataNote: 'This is educational information from a small demonstration list. It is not medical advice and has not been clinically verified.',
  backToResults: 'Back to results',

  // Voice
  stopReading: 'Stop Reading',
  voiceUnavailable: 'A voice for this language is not installed on this device. Please read the text on the screen.',
  voiceUnsupported: 'This browser cannot read aloud. Please try Chrome or Edge.',

  // Saving & My Medicines
  saveToMyMedicines: 'Save to My Medicines',
  alsoSavePhoto: 'Also save the photo on this phone',
  saveCheckNote: 'Save only after you have checked the name and strength on your pack.',
  savedSuccess: 'Saved to My Medicines.',
  saveError: 'Could not save. Please try again.',
  cannotSaveDifferent: 'Not saved because the strength on your pack does not match this information.',
  noSavedMedicines: 'No saved medicines yet. Scan a medicine and save it here.',
  savedOn: 'Saved on',
  confirmDelete: 'Delete this saved medicine?',
  loadError: 'Could not open your saved medicines on this device.',
  backToList: 'Back to list',
  dataLocalNote: 'Your saved medicines stay only on this device.',
  
  // Home Screen
  appName: 'Medicine Assistant',
  appDescription: 'Identify and understand your medicines easily',
  
  // Buttons
  scanMedicine: 'Scan Medicine',
  myMedicines: 'My Medicines',
  selectLanguage: 'Select Language',
  
  // Instructions
  instructions: 'Point your camera at a medicine strip or package to identify your medicine.',
  
  // Navigation
  home: 'Home',
  scan: 'Scan',
  saved: 'My Medicines',
  
  // General
  back: 'Back',
  save: 'Save',
  delete: 'Delete',
  close: 'Close',
  loading: 'Loading...',
  error: 'Error',
  success: 'Success',
  
  // Accessibility
  voiceAssistant: 'Read Aloud',
  readInformation: 'Read medicine information aloud',
  
  // Disclaimer
  disclaimer: 'This is an educational tool. Always consult a pharmacist or doctor before using any medicine.',
  safetyNote: 'Never identify medicines by color or shape alone.',

  // PWA
  installApp: 'Install App',
  offlineReady: 'Available offline',
  updateAvailable: 'An update is available',
  updateNow: 'Update',
  otherReadings: 'Other possible readings (check carefully)',
  advancedOcrUnavailable: 'Advanced on-device text reading was unavailable. This is a lower-confidence fallback; verify the text on the package.',
  localOcrDownloadNote: 'The first scan downloads the on-device OCR engine and models and may use substantial data. They are cached for later offline scans.',
  detectedMedicineName: 'Possible medicine name from text',
  onlineLookupPrivacy: 'Only medicine-name candidates are checked online; your photo and OCR text stay on this device.',
  searchingOnline: 'Checking online medicine sources...',
  onlineRecordNotFound: 'No exact record was found in the checked online sources. This product may not be listed; verify the package or ask a pharmacist.',
  onlineLookupError: 'The online lookup could not be completed:',
  tata1mgIndexWarming: 'The Tata 1mg catalogue is still syncing, so its result may not be available yet. Please try again later.',
  rxNormRecords: 'RxNorm search results',
  fdaLabel: 'FDA label information',
  openFdaSource: 'View source on openFDA',
  medicineNameNotFound: 'A likely medicine name could not be separated from the OCR text. Check the extracted text and ask a pharmacist if you are unsure.',
  onlineSourceWarning: 'Some sources could not be checked:',
  searchRxNorm: 'Search RxNorm',
  searchOpenFda: 'Search openFDA',
  possibleMedicineName: 'Possible medicine name',
  genericComposition: 'Generic composition',
  dosageInformation: 'Dosage information',
  sideEffects: 'Side effects',
  warnings: 'Warnings and precautions',
  storageInstructions: 'Storage instructions',
  prescriptionStatus: 'Prescription status (Rx/OTC)',
  infoUnavailable: 'Not available from the checked source.',
  onlineMedicineDisclaimer: 'Information is taken from the linked source and may not apply to this exact pack. Do not use it to decide a dose or whether to take a medicine.',
  viewMedicineSource: 'View source: {source}',
  noMedicineDetected: 'We could not identify the medicine with enough confidence. Please upload a clearer image or capture the medicine strip in good lighting.',
  productMatchWarning: 'This is a possible database match, not a confirmed identification. Verify the name and composition on the package.',
};

export type Translations = typeof en;
