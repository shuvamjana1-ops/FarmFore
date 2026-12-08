export const enTranslations = {
  brandName: 'FarmFore',
  tagline: 'Growing Today, Securing Tomorrow.',
  demoDataLabel: 'DEMO DATA',
  liveDataLabel: 'LIVE WEATHER',
  observedDataLabel: 'OBSERVED DATA',
  estimateDisclaimer:
    'Estimates are based on recent observed market prices and do not guarantee future prices.',
  weatherDisclaimer:
    'Weather forecasts and risk scores are estimates—they cannot guarantee crop loss or safety. Check field conditions daily.',

  // Navigation
  nav: {
    features: 'Features',
    impact: 'Impact',
    languages: 'Languages',
    demo: 'Demo Mode',
    startCta: 'Start Farming Smarter',
    dashboard: 'Dashboard',
    weather: 'Weather',
    market: 'Selling',
    assistant: 'AI Advice',
    notifications: 'Alerts',
    farmProfile: 'Farm Profile',
    logout: 'Sign Out',
    login: 'Sign In',
  },

  // Landing Page
  landing: {
    kicker: 'Built for 1–3 acre smallholder farms',
    headline: 'Your Farm. Your Future. Smarter Decisions.',
    subheadline:
      'FarmFore turns local weather forecasts and regional mandi prices into plain-language daily guidance in English, Bengali, and Hindi—designed for everyday smartphones.',
    primaryCta: 'Start Farming Smarter',
    secondaryCta: 'Try Sample Farmer Demo',
    featureSectionTitle: 'Practical intelligence for every harvest cycle',
    featureSectionSubtitle:
      'Clear daily actions instead of complicated charts, built to work reliably even on slow village connections.',
    features: {
      weatherTitle: 'Weather Protection',
      weatherDesc:
        'Track 5-day local rainfall, heat, humidity, and wind forecasts with transparent crop-specific risk thresholds so you can protect fields early.',
      sellingTitle: 'Smart Selling Insights',
      sellingDesc:
        'Compare observed regional mandi prices and historical price trends to spot steadier selling windows without guesswork.',
      aiTitle: 'Local Language AI Advice',
      aiDesc:
        'Ask practical questions about drainage, heat care, or harvest timing in Bengali, Hindi, or English and get short, affordable field tips.',
    },
    impactTitle: 'Designed around the real risks small farmers face',
    impactSubtitle:
      'Smallholder farmers with 1 to 3 acres lose up to a third of seasonal income to sudden weather shifts and selling during local price dips. FarmFore puts transparent field signals in one clear screen.',
    impactStat1Value: '1–3 Acres',
    impactStat1Label: 'Tailored for smallholder vegetable and grain plots',
    impactStat2Value: '5-Day',
    impactStat2Label: 'Local weather outlook with transparent crop thresholds',
    impactStat3Value: '3 Languages',
    impactStat3Label: 'Full guidance in English, বাংলা, and हिन्दी',
    languagesSectionTitle: 'Every alert and button in your preferred language',
    languagesSectionDesc:
      'Switch seamlessly between English, Bengali, and Hindi at any time from your dashboard.',
    finalCtaTitle: 'Ready to check your crop risk and local market trends?',
    finalCtaDesc:
      'Create a free farmer profile or explore the clearly labelled sample farm in under 30 seconds.',
    footerNote:
      'FarmFore Agricultural Decision-Support Platform. Weather via Open-Meteo; transparent demo mode included for offline preview.',
  },

  // Auth Page
  auth: {
    titleSignIn: 'Sign in to FarmFore',
    titleSignUp: 'Create your farmer account',
    subtitle: 'Manage your crop risk alerts, selling insights, and daily farming advice.',
    tabSignIn: 'Sign In',
    tabSignUp: 'Sign Up',
    fullNameLabel: 'Farmer Name',
    fullNamePlaceholder: 'e.g. Ramesh Mondal',
    emailLabel: 'Email Address',
    emailPlaceholder: 'farmer@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'At least 6 characters',
    submitSignIn: 'Sign In',
    submitSignUp: 'Create Account',
    demoBannerTitle: 'Local Development Demo Mode',
    demoBannerDesc:
      'Test every feature right away with a sample 2-acre tomato farm in Purba Bardhaman, West Bengal. No AWS credentials required.',
    demoButton: 'Continue with Sample Farmer (Demo)',
    backToHome: 'Back to Home',
    errorRequired: 'Please complete all required fields.',
    errorPasswordLength: 'Password must be at least 6 characters.',
  },

  // Onboarding / Farm Profile
  onboarding: {
    title: 'Set up your farm profile',
    editTitle: 'Update farm & crop details',
    subtitle:
      'Tell us your crop, land size, and location so FarmFore can tailor weather alerts and nearby market insights.',
    nameLabel: 'Farmer Name',
    languageLabel: 'Preferred Language',
    countryLabel: 'Country',
    villageLabel: 'Village / Town (Optional)',
    villagePlaceholder: 'e.g. Kalna',
    districtLabel: 'District',
    districtPlaceholder: 'Search and select district',
    stateLabel: 'State / Union Territory',
    statePlaceholder: 'Search state or Union Territory',
    subdistrictLabel: 'Block / Subdistrict / Tehsil (Optional)',
    subdistrictPlaceholder: 'Select block or subdistrict (optional)',
    pinCodeLabel: 'PIN Code (Optional)',
    pinCodePlaceholder: 'e.g. 713409',
    cropLabel: 'Primary Crop',
    cropCustomPlaceholder: 'Or type another crop name',
    landSizeLabel: 'Approximate Land Size (Acres)',
    sowingDateLabel: 'Sowing Date (Optional)',
    saveButton: 'Save Farm Profile',
    cancelButton: 'Cancel',
    savedSuccess: 'Farm profile updated successfully.',
    validationError: 'Please fill in your name, state, district, crop, and valid land size.',
  },

  // Dashboard
  dashboard: {
    welcome: 'Welcome back',
    currentCrop: 'Current Crop',
    farmLocation: 'Farm Location',
    landSizeUnit: 'acres',
    editFarmBtn: 'Edit Farm',
    changeLocationBtn: 'Change Location',
    refreshBtn: 'Refresh Data',
    weatherCardTitle: 'Weather Status',
    temperature: 'Temperature',
    rainfall: 'Rainfall',
    rainChance: 'Rain Chance',
    humidity: 'Humidity',
    windSpeed: 'Wind Speed',
    forecastPeriod: 'Forecast Period',
    lastUpdated: 'Last updated',
    preferredLanguage: 'Language',
    cachedBanner: 'Showing saved offline snapshot from {{time}}',
    retryBtn: 'Retry',
    cropRiskCardTitle: 'Crop Risk',
    riskScoreLabel: 'Risk Score',
    whyAssigned: 'Why this risk level was assigned',
    sellingCardTitle: 'Selling Insight',
    currentPriceLabel: 'Latest Observed Price',
    trendLabel: '7-Day Trend',
    suggestedWindowLabel: 'Suggested Window',
    confidenceLabel: 'Confidence',
    aiTipCardTitle: 'AI Farming Tip',
    getFreshTipBtn: 'Refresh Tip',
    askAiBtn: 'Ask AI Assistant',
    quickActionsTitle: 'Quick Actions',
    actionWeather: 'Check 5-Day Forecast',
    actionMarket: 'Compare Mandi Prices',
    actionAssistant: 'Ask Farming Question',
    actionUpdateCrop: 'Change Crop or Village',
    unreadAlerts: 'unread alerts',
  },

  // Risk levels & explanations
  risk: {
    LOW: 'Low Risk',
    MODERATE: 'Moderate Risk',
    HIGH: 'High Risk',
    risk_summary_low:
      'Forecast weather stays within comfortable limits for your {{crop}} crop over the next 3 days.',
    risk_summary_heavy_rain:
      'Heavy rainfall may affect your {{crop}} crop. Check field drainage and monitor the forecast closely.',
    risk_summary_moderate_rain:
      'Moderate rainfall is expected for your {{crop}} crop. Keep drainage furrows clear before rain arrives.',
    risk_summary_high_heat:
      'High daytime heat may stress your {{crop}} crop. Water early in the morning and protect soil moisture.',
    risk_summary_warm_weather:
      'Warm afternoon temperatures may dry topsoil faster for your {{crop}} crop. Check moisture regularly.',
    risk_summary_cold_stress:
      'Cool night temperatures may slow growth for your {{crop}} crop. Protect tender plants overnight.',
    risk_summary_high_humidity:
      'High humidity can increase leaf spot or fungal pressure on your {{crop}} crop. Inspect lower leaves.',
    risk_summary_strong_wind:
      'Stronger winds are forecast near your {{crop}} plot. Check plant stakes and loose supports.',
    actions: {
      check_drainage: 'Open blocked field drainage channels so rainwater does not pool around roots.',
      delay_fertilizer_spray: 'Avoid applying fertilizer or sprays right before heavy rain.',
      clear_field_channels: 'Clear weeds and soil from side furrows ahead of expected showers.',
      irrigate_early_morning: 'Irrigate early in the morning or late afternoon to reduce water loss.',
      apply_mulch: 'Spread dry straw or leaf mulch around plant bases to keep soil cooler.',
      monitor_soil_moisture: 'Check topsoil moisture 5 cm deep before afternoon heat peaks.',
      protect_young_plants_night: 'Use light dry grass cover for young seedlings during cold nights.',
      inspect_leaf_spots: 'Check undersides of leaves in the morning for early blight or mildew spots.',
      stake_tall_plants: 'Tie or reinforce bamboo stakes for taller stems before wind gusts arrive.',
      continue_regular_care: 'Continue regular weeding and scheduled irrigation.',
      check_forecast_daily: 'Review the 5-day forecast each morning for sudden shifts.',
    },
    metrics: {
      rainfall: 'Peak 3-Day Rain',
      temperature_high: 'Peak Heat',
      temperature_low: 'Lowest Temp',
      humidity: 'Peak Humidity',
      wind: 'Peak Wind',
    },
    thresholdNote: 'Threshold for {{crop}}',
  },

  // Weather Module
  weather: {
    title: 'Weather Intelligence',
    subtitle: 'Local 5-day weather outlook and transparent crop-specific risk scoring.',
    fiveDayTitle: '5-Day Forecast',
    thresholdsTitle: 'Crop Risk Thresholds',
    thresholdsDesc:
      'FarmFore compares the next 72 hours of weather against these transparent limits for your crop.',
    adjustThresholdTitle: 'Customize Rain Alert Limit (mm/day)',
    resetThresholds: 'Reset Default Limits',
    conditions: {
      clear: 'Clear Sky',
      partly_cloudy: 'Partly Cloudy',
      rain: 'Light to Moderate Rain',
      heavy_rain: 'Heavy Rain',
      storm: 'Thunderstorm',
    },
    dataUnavailable: 'Live weather could not be reached. Showing clearly marked demo weather data.',
    errorTitle: 'Live weather data is currently unavailable',
    errorDetail:
      'FarmFore could not reach Open-Meteo for your farm coordinates. We never invent weather forecasts. Retry now or preview clearly labelled Demo Weather.',
    viewDemoBtn: 'View Demo Weather (DEMO DATA)',
  },

  // Market Module
  market: {
    title: 'Smart Selling Assistant',
    subtitle: 'Observed regional mandi prices, 7-day trends, and market comparisons.',
    cropSelectLabel: 'Crop',
    stateSelectLabel: 'State / Union Territory',
    districtFilterLabel: 'District',
    allStatesOption: 'All States & UTs',
    districtPlaceholder: 'Search district...',
    marketSelectLabel: 'Market / Mandi',
    varietyLabel: 'Variety',
    minPriceLabel: 'Min Price',
    maxPriceLabel: 'Max Price',
    modalPriceLabel: 'Modal Price',
    nearbyMarketBadge: 'Nearby District',
    selectedDistrictBadge: 'Your District',
    liveUnavailableBanner: 'Market price information is currently unavailable for this location.',
    liveUnavailableDetail:
      'No verified price records were found for this crop and location. FarmFore never invents live market prices or silently substitutes unrelated state prices.',
    tryDemoSwitch: 'Switch to Sample Market Data',
    testUnavailableSwitch: 'Test Unavailable Data State',
    observedHeading: 'Observed Market Price',
    trendHeading: '7-Day Observed Price History',
    comparisonHeading: 'Compare Available Markets',
    estimateHeading: 'Selling Window Estimate',
    trends: {
      RISING: 'Rising',
      STABLE: 'Steady',
      FALLING: 'Declining',
      UNAVAILABLE: 'Unavailable',
    },
    windows: {
      sell_now: 'Consider selling in the next 1–2 days',
      wait_3_5_days: 'Prices are rising—holding 3–5 days may be favorable if crop quality stays firm',
      monitor_closely: 'Monitor daily mandi arrivals before transporting your harvest',
      unavailable: 'Selling window unavailable without observed price records',
    },
    confidence: {
      LOW: 'Low Confidence',
      MEDIUM: 'Moderate Confidence',
      HIGH: 'Higher Confidence',
    },
    perQuintal: 'per quintal (100 kg)',
    sourceLabel: 'Data Source',
    observedAtLabel: 'Observed',
    freshnessLabel: 'Data Freshness',
    freshToday: 'Updated today',
    freshDaysAgo: '{{days}} day(s) old',
  },

  // AI Assistant
  assistant: {
    title: 'AI Agricultural Assistant',
    subtitle: 'Simple, safe farming advice grounded strictly in your farm weather and market data.',
    placeholder: 'Ask a question about your crop, rain care, or selling timing...',
    sendButton: 'Ask',
    clearHistoryBtn: 'Clear Chat',
    thinking: 'Preparing practical advice...',
    quickPromptsTitle: 'Tap a quick question',
    quickPrompts: [
      'What should I do in my field today based on the weather?',
      'Should I sell my harvest now or wait a few days?',
      'How can I protect my crop from heavy rain or high humidity?',
      'Give me one low-cost tip to keep my crop healthy this week.',
    ],
    contextNote: 'Grounded in your current crop, weather summary, and observed market prices.',
    extensionOfficerNote:
      'For serious crop disease or pest outbreaks, always consult a qualified local agricultural extension officer.',
    errorPrefix: 'Unable to fetch AI advice right now:',
    voiceLanguageLabel: 'Voice input language',
    voiceStartLabel: 'Speak question',
    voiceStopLabel: 'Stop listening',
    voiceListening: 'Listening in {{lang}}... speak clearly near your microphone.',
    voiceTranscribing: 'Transcribing your voice question...',
    voiceCapturedToast: 'Voice question captured in {{lang}}.',
    voiceHint: 'Tap the microphone to ask by voice in English, বাংলা (Bengali), or हिन्दी (Hindi).',
  },

  // Notifications
  notifications: {
    title: 'Farm Alerts & Notifications',
    subtitle: 'Important weather warnings, crop reminders, and market updates—kept brief and useful.',
    markAllRead: 'Mark All Read',
    markRead: 'Mark Read',
    emptyTitle: 'You are all caught up',
    emptyDesc: 'No urgent farm alerts right now. We will alert you when weather risks or prices change.',
    categories: {
      WEATHER: 'Weather Warning',
      FORECAST_CHANGE: 'Forecast Update',
      CROP_REMINDER: 'Crop Reminder',
      MARKET_UPDATE: 'Market Update',
    },
    severity: {
      INFO: 'Info',
      WARNING: 'Caution',
      HIGH: 'High Priority',
    },
  },

  // PWA & Connectivity
  pwa: {
    installApp: 'Install App',
    installIOS: 'Install on iPhone',
    iosTitle: 'Add FarmFore to Home Screen',
    iosStep1: 'Tap the Share button in Safari.',
    iosStep2: 'Scroll down and tap "Add to Home Screen".',
    close: 'Close',
    offlineBanner: 'Offline Mode — Showing saved farm information.',
  },
};

export type TranslationDictionary = typeof enTranslations;
