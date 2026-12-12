export const translations = {
  en: {
    appName: "CropGuard",
    appSubtitle: "Farmer Crop Health & Advisory",
    online: "Online",
    offline: "Offline",
    lowData: "Low-Data",
    syncQueueCount: "Queued Scans: {count}",
    nav: {
      scan: "Scan",
      map: "Map",
      dashboard: "Dashboard",
      advisor: "Advisor",
      weather: "Weather",
      schemes: "Schemes",
      assistant: "Ask AI",
      settings: "Settings"
    },
    scan: {
      title: "Crop Disease Scanner",
      takePhoto: "Take Photo",
      chooseGallery: "Choose from Gallery",
      scanning: "Analyzing crop leaf...",
      retake: "Retake Photo",
      confirmScan: "Run Disease Analysis",
      qualityIssueTitle: "Image Quality Warning",
      lowLightWarning: "Image is too dark or blurry. Please take a clear photo in daylight.",
      provisionalNotice: "Offline mode: Estimated with on-device heuristics. Will automatically sync with Gemini when connected.",
      notAPlant: "No crop or plant leaf detected. Please take a clear picture of a leaf or crop.",
      confidenceGauge: "Prediction Confidence",
      veryLikely: "Very Likely",
      possible: "Possible",
      uncertain: "Uncertain / Low Confidence",
      lowConfidenceWarning: "Confidence is below threshold. Please retake photo in clear sunlight or consult your local agriculture extension officer.",
      candidatesTitle: "Top Candidate Diseases",
      viewTreatment: "View Treatment & Safety Guide",
      speechPrompt: "Listen to Summary"
    },
    treatment: {
      title: "Treatment & Safety Advisor",
      symptoms: "Key Symptoms",
      organicControls: "Organic & Cultural Controls (Preferred First)",
      chemicalControls: "Chemical Options & Dosages",
      safetyProtocols: "Safety & PPE Guidelines",
      dosage: "Dosage",
      sprayInterval: "Spray Interval",
      phiNotice: "Pre-Harvest Interval (PHI): {days} days",
      reiNotice: "Re-entry Interval (REI): {hours} hours",
      disclaimerTitle: "Mandatory Safety Disclaimer",
      disclaimerText: "Always verify with your local agricultural officer and read the manufacturer's chemical label before application. Strictly avoid banned chemicals. Wear appropriate PPE."
    },
    map: {
      title: "Disease Hotspot Map",
      clusterCount: "Active Clusters",
      nearbyAlert: "Alert: Active disease cluster detected near your farm!",
      cases: "cases",
      severity: "Severity",
      cacheTilesBtn: "Download Offline Map (20km radius)",
      tilesCachedSuccess: "Map tiles saved for offline use."
    },
    weather: {
      title: "Agricultural Weather",
      forecast7Days: "7-Day Farm Forecast",
      diseaseRisk: "Disease Outbreak Risk",
      sprayWindow: "Spray Window Recommendation",
      lastUpdated: "Last updated"
    },
    schemes: {
      title: "Government Schemes for Farmers",
      filterState: "Filter by State",
      filterCategory: "Filter by Category",
      eligibilityCheck: "Eligibility Checklist",
      applyLink: "Official Portal Link",
      verifiedOn: "Verified on"
    },
    assistant: {
      title: "Farming AI Assistant",
      inputPlaceholder: "Ask about crops, fertilizers, pest control, or weather...",
      send: "Send",
      keyRequired: "Gemini API Key Required",
      keyPrompt: "Please configure your free Gemini API key in Settings to use the AI assistant and full vision diagnosis."
    },
    settings: {
      title: "Settings & Setup",
      apiKeyTitle: "Google Gemini API Key",
      apiKeySubtitle: "Stored only on this device. Never sent to any 3rd party server.",
      apiKeyPlaceholder: "Paste your AI Studio API key here (AIzaSy...)",
      testKey: "Test Key",
      saveKey: "Save Key",
      removeKey: "Remove Key",
      howToGetKey: "How to get a FREE API key from Google AI Studio",
      thresholdTitle: "Confidence Threshold for Diagnosis",
      languageTitle: "Select Language",
      lowDataTitle: "Low-Data Mode (reduces bandwidth)",
      clearData: "Clear All Local Data",
      clearDataConfirm: "Are you sure you want to delete all scans, cached map tiles, and offline data?"
    }
  },
  hi: {
    appName: "क्रॉपगार्ड (CropGuard)",
    appSubtitle: "किसान फसल स्वास्थ्य और उपचार सलाहकार",
    online: "ऑनलाइन",
    offline: "ऑफ़लाइन",
    lowData: "लो-डेटा मोड",
    syncQueueCount: "लंबित स्कैन: {count}",
    nav: {
      scan: "जाँचें",
      map: "नक्शा",
      dashboard: "डैशबोर्ड",
      advisor: "उपचार",
      weather: "मौसम",
      schemes: "योजनाएं",
      assistant: "एआई मित्र",
      settings: "सेटिंग्स"
    },
    scan: {
      title: "फसल रोग पहचान",
      takePhoto: "फोटो लें",
      chooseGallery: "गैलरी से चुनें",
      scanning: "पत्ती की जाँच हो रही है...",
      retake: "दोबारा फोटो लें",
      confirmScan: "रोग विश्लेषण शुरू करें",
      qualityIssueTitle: "फोटो गुणवत्ता चेतावनी",
      lowLightWarning: "फोटो धुंधली या बहुत अंधेरी है। कृपया धूप में साफ फोटो लें।",
      provisionalNotice: "ऑफ़लाइन मोड: अस्थायी परिणाम। इंटरनेट आने पर जेमिनी एआई से स्वतः अपडेट होगा।",
      notAPlant: "कोई पौधा या पत्ती नहीं मिली। कृपया फसल की पत्ती की साफ तस्वीर लें।",
      confidenceGauge: "सटीकता स्कोर",
      veryLikely: "अत्यधिक संभावित",
      possible: "संभावित",
      uncertain: "अनिश्चित / कम विश्वास",
      lowConfidenceWarning: "पहचान में अनिश्चितता है। कृपया धूप में दोबारा फोटो लें या कृषि अधिकारी से संपर्क करें।",
      candidatesTitle: "संभावित रोग",
      viewTreatment: "उपचार व सुरक्षा गाइड देखें",
      speechPrompt: "आवाज़ में सुनें"
    },
    treatment: {
      title: "उपचार एवं सुरक्षा सलाहकार",
      symptoms: "प्रमुख लक्षण",
      organicControls: "जैविक व प्राकृतिक नियंत्रण (प्राथमिकता दें)",
      chemicalControls: "कीटनाशक व छिड़काव मात्रा",
      safetyProtocols: "सुरक्षा एवं व्यक्तिगत सुरक्षा उपकरण (PPE)",
      dosage: "मात्रा",
      sprayInterval: "छिड़काव अंतराल",
      phiNotice: "फसल कटाई से पहले का अंतराल: {days} दिन",
      reiNotice: "खेत में पुनः प्रवेश का समय: {hours} घंटे",
      disclaimerTitle: "अनिवार्य सुरक्षा अस्वीकरण",
      disclaimerText: "दवा छिड़कने से पहले हमेशा स्थानीय कृषि अधिकारी से सलाह लें और उत्पाद लेबल पढ़ें। प्रतिबंधित कीटनाशकों से बचें।"
    },
    map: {
      title: "रोग हॉटस्पॉट नक्शा",
      clusterCount: "सक्रिय रोग क्षेत्र",
      nearbyAlert: "चेतावनी: आपके खेत के निकट रोग का प्रकोप देखा गया है!",
      cases: "मामले",
      severity: "गंभीरता",
      cacheTilesBtn: "ऑफ़लाइन नक्शा डाउनलोड करें (20 किमी)",
      tilesCachedSuccess: "नक्शा ऑफ़लाइन सुरक्षित कर लिया गया है।"
    },
    weather: {
      title: "कृषि मौसम पूर्वानुमान",
      forecast7Days: "7 दिनों का मौसम",
      diseaseRisk: "फसल रोग का जोखिम",
      sprayWindow: "छिड़काव के लिए उपयुक्त समय",
      lastUpdated: "अंतिम अपडेट"
    },
    schemes: {
      title: "सरकारी किसान योजनाएं",
      filterState: "राज्य चुनें",
      filterCategory: "श्रेणी चुनें",
      eligibilityCheck: "पात्रता जाँच",
      applyLink: "सरकारी पोर्टल लिंक",
      verifiedOn: "सत्यापित तिथि"
    },
    assistant: {
      title: "किसान एआई सहायक",
      inputPlaceholder: "फसल, खाद, कीट या मौसम के बारे में पूछें...",
      send: "भेजें",
      keyRequired: "जेमिनी एपीआई कुंजी आवश्यक है",
      keyPrompt: "पूर्ण निदान और एआई मित्र के लिए कृपया सेटिंग्स में निःशुल्क जेमिनी एपीआई कुंजी दर्ज करें।"
    },
    settings: {
      title: "सेटिंग्स व कॉन्फ़िगरेशन",
      apiKeyTitle: "गूगल जेमिनी एपीआई कुंजी",
      apiKeySubtitle: "केवल आपके फोन में सुरक्षित रहती है। किसी अन्य सर्वर पर नहीं भेजी जाती।",
      apiKeyPlaceholder: "AI Studio कुंजी यहाँ पेस्ट करें (AIzaSy...)",
      testKey: "परीक्षण करें",
      saveKey: "सहेजें",
      removeKey: "हटाएं",
      howToGetKey: "Google AI Studio से मुफ्त कुंजी कैसे प्राप्त करें",
      thresholdTitle: "रोग पुष्टि न्यूनतम सीमा",
      languageTitle: "भाषा चुनें",
      lowDataTitle: "लो-डेटा मोड (इंटरनेट बचत)",
      clearData: "सारा स्थानीय डेटा हटाएं",
      clearDataConfirm: "क्या आप सभी स्कैन, नक्शे और डेटा मिटाना चाहते हैं?"
    }
  }
};

export type LanguageCode = 'en' | 'hi';
