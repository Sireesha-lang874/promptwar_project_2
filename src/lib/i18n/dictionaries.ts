import type { SupportedLocale } from "@/types/database";

export interface LocaleDictionary {
  brand: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaEmergencyHelp: string;
  ctaExplorePlatform: string;
  ctaSignIn: string;
  officialServicesNotice: string;
  nav: {
    home: string;
    requestHelp: string;
    trackRequest: string;
    commandCenter: string;
    aiControl: string;
    fleet: string;
    routing: string;
    inventory: string;
    volunteers: string;
    centres: string;
    alerts: string;
    deliveries: string;
    signIn: string;
    signOut: string;
  };
  accessibility: {
    title: string;
    language: string;
    textSize: string;
    highContrast: string;
    reducedMotion: string;
  };
  citizenForm: {
    heading: string;
    subheading: string;
    categoryLabel: string;
    locationLabel: string;
    useGps: string;
    addressLabel: string;
    affectedPeopleLabel: string;
    detailsLabel: string;
    quantityLabel: string;
    vulnerabilityLabel: string;
    accessibilityLabel: string;
    contactMethodLabel: string;
    contactValueLabel: string;
    safeInstructionsLabel: string;
    submitButton: string;
    submitting: string;
    successTitle: string;
    trackingCodeLabel: string;
    noLongerNeeded: string;
  };
  categories: Record<string, string>;
}

export const DICTIONARIES: Record<SupportedLocale, LocaleDictionary> = {
  en: {
    brand: "ResQFlow AI",
    tagline: "Autonomous Emergency Response & Supply Chain Logistics Swarm",
    heroTitle: "Relief, Reimagined. Every Resource. Every Life. Every Moment.",
    heroSubtitle:
      "Intelligent disaster-response coordination connecting people, supplies, volunteers, and safe delivery operations when every moment matters.",
    ctaEmergencyHelp: "Request Emergency Help",
    ctaExplorePlatform: "Explore Platform",
    ctaSignIn: "Sign In",
    officialServicesNotice:
      "Important: ResQFlow AI coordinates community and humanitarian relief logistics. It is NOT a replacement for official emergency services (call 112 / 911 / local disaster helpline for immediate life-threatening emergencies).",
    nav: {
      home: "Home",
      requestHelp: "Request Help",
      trackRequest: "Track Status",
      commandCenter: "Command Center",
      aiControl: "AI Swarm",
      fleet: "Fleet",
      routing: "Routing",
      inventory: "Inventory",
      volunteers: "Volunteers",
      centres: "Relief Centres",
      alerts: "Risk Alerts",
      deliveries: "Deliveries",
      signIn: "Sign In",
      signOut: "Sign Out",
    },
    accessibility: {
      title: "Accessibility & Language",
      language: "Language",
      textSize: "Text Size",
      highContrast: "High Contrast",
      reducedMotion: "Reduced Motion",
    },
    citizenForm: {
      heading: "Request Emergency Relief",
      subheading:
        "Share your location and urgent needs. Every request receives a unique tracking ID once confirmed by our server.",
      categoryLabel: "Type of Assistance Needed",
      locationLabel: "Location Coordinates",
      useGps: "Use My Current GPS Location",
      addressLabel: "Address, Area, or Nearest Landmark",
      affectedPeopleLabel: "Number of People Affected",
      detailsLabel: "Describe What Is Needed",
      quantityLabel: "Estimated Quantity",
      vulnerabilityLabel: "Urgency & Vulnerability Indicators",
      accessibilityLabel: "Accessibility or Communication Needs (Optional)",
      contactMethodLabel: "Preferred Contact Method",
      contactValueLabel: "Phone Number or Contact Handle",
      safeInstructionsLabel: "Safe Contact / Access Instructions (Optional)",
      submitButton: "Submit Emergency Request",
      submitting: "Registering with server...",
      successTitle: "Emergency Request Confirmed",
      trackingCodeLabel: "Your Unique Tracking ID",
      noLongerNeeded: "Mark Assistance No Longer Needed",
    },
    categories: {
      food: "Food & Rations",
      drinking_water: "Drinking Water",
      medical_assistance: "Medical Assistance",
      medicines: "Essential Medicines",
      shelter: "Emergency Shelter",
      hygiene_supplies: "Hygiene Supplies",
      childcare_essentials: "Childcare Essentials",
      elderly_assistance: "Elderly Assistance",
      other: "Other Emergency Support",
    },
  },
  te: {
    brand: "ResQFlow AI",
    tagline: "స్వయంప్రతిపత్తి విపత్తు సహాయ & సరఫరా సమన్వయ వేదిక",
    heroTitle: "సహాయం, కొత్త రూపంలో. ప్రతి వనరు. ప్రతి ప్రాణం. ప్రతి క్షణం.",
    heroSubtitle:
      "ప్రతి క్షణం కీలకమైనప్పుడు ప్రజలు, సహాయ సామగ్రి, వాలంటీర్లు మరియు సురక్షిత డెలివరీలను అనుసంధానించే విపత్తు సహాయ సమన్వయ వేదిక.",
    ctaEmergencyHelp: "అత్యవసర సహాయం కోరండి",
    ctaExplorePlatform: "వేదికను చూడండి",
    ctaSignIn: "సైన్ ఇన్",
    officialServicesNotice:
      "ముఖ్య గమనిక: ResQFlow AI సహాయ సరఫరాలను సమన్వయం చేస్తుంది. ఇది అధికారిక అత్యవసర సేవలకు ప్రత్యామ్నాయం కాదు (ప్రాణాపాయ పరిస్థితుల్లో వెంటనే 112 లేదా స్థానిక అత్యవసర నంబర్‌కు కాల్ చేయండి).",
    nav: {
      home: "హోమ్",
      requestHelp: "సహాయం కోరండి",
      trackRequest: "స్థితి చూడండి",
      commandCenter: "కమాండ్ సెంటర్",
      aiControl: "AI నియంత్రణ",
      fleet: "వాహనాలు",
      routing: "మార్గ ప్రణాళిక",
      inventory: "సరఫరా నిల్వ",
      volunteers: "వాలంటీర్లు",
      centres: "సహాయ కేంద్రాలు",
      alerts: "ప్రమాద హెచ్చరికలు",
      deliveries: "డెలివరీలు",
      signIn: "సైన్ ఇన్",
      signOut: "సైన్ అవుట్",
    },
    accessibility: {
      title: "సౌలభ్యం & భాష",
      language: "భాష",
      textSize: "అక్షరాల పరిమాణం",
      highContrast: "హై కాంట్రాస్ట్",
      reducedMotion: "తక్కువ కదలిక",
    },
    citizenForm: {
      heading: "అత్యవసర సహాయ అభ్యర్థన",
      subheading:
        "మీ స్థానం మరియు అవసరాలను నమోదు చేయండి. సర్వర్ నిర్ధారించిన తర్వాత మీకు ప్రత్యేక ట్రాకింగ్ ఐడి లభిస్తుంది.",
      categoryLabel: "అవసరమైన సహాయం రకం",
      locationLabel: "స్థాన వివరాలు",
      useGps: "నా ప్రస్తుత GPS స్థానాన్ని ఉపయోగించు",
      addressLabel: "చిరునామా లేదా సమీప గుర్తు",
      affectedPeopleLabel: "ప్రభావితమైన వ్యక్తుల సంఖ్య",
      detailsLabel: "అవసరమైన సహాయ వివరాలు",
      quantityLabel: "అంచనా పరిమాణం",
      vulnerabilityLabel: "అత్యవసర & ప్రత్యేక అవసర సూచికలు",
      accessibilityLabel: "కమ్యూనికేషన్ లేదా ప్రత్యేక సౌలభ్య అవసరాలు (ఐచ్ఛికం)",
      contactMethodLabel: "సంప్రదింపు విధానం",
      contactValueLabel: "ఫోన్ నంబర్ లేదా సంప్రదింపు వివరాలు",
      safeInstructionsLabel: "సురక్షిత సంప్రదింపు సూచనలు (ఐచ్ఛికం)",
      submitButton: "అత్యవసర అభ్యర్థనను పంపండి",
      submitting: "సర్వర్‌లో నమోదు అవుతోంది...",
      successTitle: "అభ్యర్థన నిర్ధారించబడింది",
      trackingCodeLabel: "మీ ప్రత్యేక ట్రాకింగ్ ఐడి",
      noLongerNeeded: "ఇక సహాయం అవసరం లేదు అని గుర్తించండి",
    },
    categories: {
      food: "ఆహారం",
      drinking_water: "తాగునీరు",
      medical_assistance: "వైద్య సహాయం",
      medicines: "మందులు",
      shelter: "ఆశ్రయం",
      hygiene_supplies: "పరిశుభ్రత సామగ్రి",
      childcare_essentials: "శిశు సంరక్షణ వస్తువులు",
      elderly_assistance: "వృద్ధుల సహాయం",
      other: "ఇతర అత్యవసర సహాయం",
    },
  },
  hi: {
    brand: "ResQFlow AI",
    tagline: "स्वायत्त आपदा प्रतिक्रिया और आपूर्ति श्रृंखला समन्वय मंच",
    heroTitle: "राहत, नए रूप में। हर संसाधन। हर जीवन। हर पल।",
    heroSubtitle:
      "बुद्धिमान आपदा-प्रतिक्रिया समन्वय जो संकट के हर पल में लोगों, राहत सामग्री, स्वयंसेवकों और सुरक्षित डिलीवरी को जोड़ता है।",
    ctaEmergencyHelp: "आपातकालीन मदद मांगें",
    ctaExplorePlatform: "प्लेटफ़ॉर्म देखें",
    ctaSignIn: "साइन इन करें",
    officialServicesNotice:
      "महत्वपूर्ण सूचना: ResQFlow AI सामुदायिक और मानवीय राहत कार्यों का समन्वय करता है। यह आधिकारिक आपातकालीन सेवाओं का विकल्प नहीं है (तत्काल जीवन-संकट के लिए 112 या स्थानीय आपातकालीन नंबर पर कॉल करें)।",
    nav: {
      home: "होम",
      requestHelp: "मदद मांगें",
      trackRequest: "स्थिति देखें",
      commandCenter: "कमांड सेंटर",
      aiControl: "AI नियंत्रण",
      fleet: "वाहन बेड़ा",
      routing: "रूट योजना",
      inventory: "आपूर्ति भंडार",
      volunteers: "स्वयंसेवक",
      centres: "राहत केंद्र",
      alerts: "जोखिम अलर्ट",
      deliveries: "डिलीवरी",
      signIn: "साइन इन",
      signOut: "साइन आउट",
    },
    accessibility: {
      title: "सुगम्यता और भाषा",
      language: "भाषा",
      textSize: "फ़ॉन्ट आकार",
      highContrast: "हाई कॉन्ट्रास्ट",
      reducedMotion: "कम एनीमेशन",
    },
    citizenForm: {
      heading: "आपातकालीन राहत अनुरोध",
      subheading:
        "अपना स्थान और ज़रूरतें साझा करें। सर्वर द्वारा पुष्टि होने पर आपको एक विशिष्ट ट्रैकिंग आईडी मिलेगी।",
      categoryLabel: "आवश्यक सहायता का प्रकार",
      locationLabel: "स्थान निर्देशांक",
      useGps: "मेरा वर्तमान GPS स्थान उपयोग करें",
      addressLabel: "पता, क्षेत्र या नज़दीकी पहचान चिह्न",
      affectedPeopleLabel: "प्रभावित लोगों की संख्या",
      detailsLabel: "आवश्यक सहायता का विवरण लिखें",
      quantityLabel: "अनुमानित मात्रा",
      vulnerabilityLabel: "तात्कालिकता और संवेदनशीलता संकेत",
      accessibilityLabel: "सुगम्यता या संचार आवश्यकताएँ (वैकल्पिक)",
      contactMethodLabel: "पसंदीदा संपर्क माध्यम",
      contactValueLabel: "फ़ोन नंबर या संपर्क विवरण",
      safeInstructionsLabel: "सुरक्षित संपर्क निर्देश (वैकल्पिक)",
      submitButton: "आपातकालीन अनुरोध भेजें",
      submitting: "सर्वर पर पंजीकरण हो रहा है...",
      successTitle: "आपातकालीन अनुरोध की पुष्टि हुई",
      trackingCodeLabel: "आपकी विशिष्ट ट्रैकिंग आईडी",
      noLongerNeeded: "सहायता की अब आवश्यकता नहीं है चिह्नित करें",
    },
    categories: {
      food: "भोजन और राशन",
      drinking_water: "पीने का पानी",
      medical_assistance: "चिकित्सा सहायता",
      medicines: "आवश्यक दवाइयाँ",
      shelter: "आपातकालीन आश्रय",
      hygiene_supplies: "स्वच्छता सामग्री",
      childcare_essentials: "शिशु देखभाल सामग्री",
      elderly_assistance: "बुजुर्ग सहायता",
      other: "अन्य आपातकालीन सहायता",
    },
  },
};
