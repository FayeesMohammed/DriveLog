export const CLIENT_FORMATTERS_AND_DATA = `
  const ENUM_LABELS = {
    WALK_IN: 'Walk-In',
    WEBSITE: 'Website',
    REFERRAL: 'Referral',
    PHONE: 'Phone Enquiry',
    NONE: 'No Prior Licence',
    HAS_LL: "Learner's Licence Active",
    HAS_DL: 'Active Driving Licence',
    FOUR_WHEELER_CAR: 'Four-Wheeler (Car)',
    TWO_WHEELER_GEAR: 'Two-Wheeler (Geared)',
    TWO_WHEELER_GEARLESS: 'Two-Wheeler (Gearless)',
    LMV: 'Light Motor Vehicle (Car)',
    COURSE_PACKAGE: 'Course Package',
    EXTRA_LESSON: 'Extra Lesson',
    REFRESHER_LESSON: 'Refresher Lesson',
    TRIAL_LESSON: 'Trial Lesson',
    LICENCE_SERVICE: 'Licence Service',
    LICENCE_SERVICE_ONLY: 'Licence Service',
    ADD_ON: 'Add-On',
    COURSE_FEE: 'Course Fee',
    GOVT_FEE: 'Government Fee',
    VEHICLE_EXPENSE: 'Vehicle Expense',
    GOVT_FEE_REMITTANCE: 'Govt Fee Remittance',
    FUEL: 'Fuel',
    MAINTENANCE: 'Maintenance',
    TRAFFIC_FINE: 'Traffic Fine',
    WAITING_LL_PERIOD: 'Waiting 30-Day LL Period',
    LL_ONLINE_THEORY: 'LL Theory Test',
    DL_PRACTICAL: 'DL Practical Test',
    LEARNER_LICENCE: "Learner's Licence (LL)",
    DRIVING_LICENCE: 'Driving Licence (DL)',
    DUAL_CONTROL: 'Dual Control',
    MANUAL: 'Manual',
    AUTOMATIC: 'Automatic',
    PRACTICAL_LESSON: 'Practical Lesson',
    SIMULATOR_SESSION: 'Simulator Session',
    THEORY_CLASS: 'Theory Class',
    CONFIRMED: 'Confirmed',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
    DISRUPTED: 'Disrupted',
    ACTIVE: 'Active',
    BREAKDOWN: 'Breakdown',
    UNDER_MAINTENANCE: 'Under Maintenance',
    PAID: 'Paid',
    UNPAID: 'Unpaid',
    PENDING: 'Pending',
    VERIFICATION_PENDING: 'Verification Pending',
    REJECTED: 'Rejected',
    ISSUED: 'Issued',
    NEW: 'New',
    CONTACTED: 'Contacted',
    FOLLOW_UP: 'Follow-Up',
    TRIAL_SCHEDULED: 'Trial Scheduled',
    READY_TO_ADMIT: 'Ready to Admit',
    CONVERTED: 'Converted',
    LOST: 'Lost',
    PASS: 'Passed',
    FAIL: 'Failed',
    UNREAD: 'Unread',
    READ: 'Read',
    URGENT: 'Urgent',
    NORMAL: 'Normal',
    TODAY: 'Today',
    THIS_WEEK: 'This Week',
    THIS_MONTH: 'This Month',
    MALE: 'Male',
    FEMALE: 'Female',
    OTHER: 'Other',
    PER_LESSON: 'Per Lesson',
    MONTHLY_FIXED: 'Monthly Fixed',
    HYBRID: 'Hybrid (Base + Per Lesson)',
    PERCENTAGE: 'Percentage Split',
    ON_LEAVE: 'On Leave / Absent',
    SICK_LEAVE: 'Sick Leave',
    PERSONAL: 'Personal',
    EMERGENCY: 'Emergency',
    VEHICLE_ISSUE: 'Vehicle Issue',
    MEDICAL: 'Medical Emergency',
    ACCIDENT: 'Accident / Collision',
    SAFETY_THREAT: 'Safety Threat',
    SCOOTER_ONLY: 'Scooter / Two-Wheeler Only',
    CAR_ONLY: 'Car Only (LMV)',
    BOTH_CAR_SCOOTER: 'Both (Car + Scooter)',
    EXPIRED_DL: 'Expired Licence (Renewal)',
    PENDING_VERIFICATION: 'Pending Verification',
    VERIFIED: 'Verified',
    INSTRUCTOR: 'Instructor',
    LEARNER: 'Learner',
    OFFICE: 'Office',
    ADMIN: 'Admin / Owner',
    SCHOOL: 'School',
    APPROVED: 'Approved',
    CALCULATED: 'Calculated',
    SETTLED: 'Settled',
    DAY: 'Day',
    WEEK: 'Week',
    MONTH: 'Month',
    ALL: 'All',
  };

  function fmtEnum(val) {
    if (val === null || val === undefined || val === '') return '—';
    const key = String(val).trim();
    if (ENUM_LABELS[key]) return ENUM_LABELS[key];
    return key
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\\b\\w/g, (c) => c.toUpperCase());
  }

  function fmtINR(val) {
    const n = Number(val || 0);
    return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtIST(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const parts = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(d);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    return get('day') + ' ' + get('month') + ' ' + get('year') + ', ' + get('hour') + ':' + get('minute') + ' ' + get('dayPeriod').toUpperCase() + ' IST';
  }

  function fmtDateIST(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  }

  function esc(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toIstShiftedDate(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return null;
    // Shift by +05:30 so UTC getters reflect Asia/Kolkata wall-clock date
    return new Date(d.getTime() + 330 * 60000);
  }

  function isIsoInIstPeriod(iso, period) {
    if (!period || period === 'ALL') return true;
    const target = toIstShiftedDate(iso);
    const now = toIstShiftedDate(new Date().toISOString());
    if (!target || !now) return false;

    const ty = target.getUTCFullYear(), tm = target.getUTCMonth(), td = target.getUTCDate();
    const ny = now.getUTCFullYear(), nm = now.getUTCMonth(), nd = now.getUTCDate();

    if (period === 'DAY' || period === 'TODAY') {
      return ty === ny && tm === nm && td === nd;
    }
    if (period === 'WEEK' || period === 'THIS_WEEK') {
      const dayOfWeek = (now.getUTCDay() + 6) % 7; // Monday = 0 .. Sunday = 6
      const monMs = Date.UTC(ny, nm, nd - dayOfWeek, 0, 0, 0, 0);
      const sunMs = monMs + 7 * 86400000 - 1;
      const tMs = target.getTime();
      return tMs >= monMs && tMs <= sunMs;
    }
    if (period === 'MONTH' || period === 'THIS_MONTH') {
      return ty === ny && tm === nm;
    }
    return true;
  }

  const ROAD_SIGN_SVGS = {
    STOP: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="24,6 56,6 74,24 74,56 56,74 24,74 6,56 6,24" fill="#DC2626" stroke="#FFFFFF" stroke-width="3"/><text x="40" y="45" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="sans-serif">STOP</text></svg>',
    GIVE_WAY: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="8,14 72,14 40,70" fill="#FFFFFF" stroke="#DC2626" stroke-width="7" stroke-linejoin="round"/></svg>',
    NO_ENTRY: '<svg viewBox="0 0 80 80" width="76" height="76"><circle cx="40" cy="40" r="34" fill="#DC2626"/><rect x="14" y="34" width="52" height="12" rx="2" fill="#FFFFFF"/></svg>',
    ONE_WAY: '<svg viewBox="0 0 80 80" width="76" height="76"><rect x="10" y="8" width="60" height="64" rx="8" fill="#0284C7"/><polygon points="40,18 56,36 46,36 46,60 34,60 34,36 24,36" fill="#FFFFFF"/></svg>',
    UTURN_PROHIBITED: '<svg viewBox="0 0 80 80" width="76" height="76"><circle cx="40" cy="40" r="33" fill="#FFFFFF" stroke="#DC2626" stroke-width="7"/><path d="M26,56 L26,34 A14,14 0 0,1 54,34 L54,48" fill="none" stroke="#0F172A" stroke-width="5"/><polygon points="54,56 47,44 61,44" fill="#0F172A"/><line x1="17" y1="17" x2="63" y2="63" stroke="#DC2626" stroke-width="6"/></svg>',
    HORN_PROHIBITED: '<svg viewBox="0 0 80 80" width="76" height="76"><circle cx="40" cy="40" r="33" fill="#FFFFFF" stroke="#DC2626" stroke-width="7"/><path d="M22,43 L34,43 L48,53 L48,27 L34,37 L22,37 Z" fill="#0F172A"/><line x1="17" y1="17" x2="63" y2="63" stroke="#DC2626" stroke-width="6"/></svg>',
    SPEED_50: '<svg viewBox="0 0 80 80" width="76" height="76"><circle cx="40" cy="40" r="33" fill="#FFFFFF" stroke="#DC2626" stroke-width="7"/><text x="40" y="49" text-anchor="middle" fill="#0F172A" font-size="26" font-weight="800" font-family="sans-serif">50</text></svg>',
    RIGHT_TURN_PROHIBITED: '<svg viewBox="0 0 80 80" width="76" height="76"><circle cx="40" cy="40" r="33" fill="#FFFFFF" stroke="#DC2626" stroke-width="7"/><path d="M28,58 L28,34 L50,34" fill="none" stroke="#0F172A" stroke-width="5"/><polygon points="58,34 46,27 46,41" fill="#0F172A"/><line x1="17" y1="17" x2="63" y2="63" stroke="#DC2626" stroke-width="6"/></svg>',
    SCHOOL_AHEAD: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="40,10 72,68 8,68" fill="#FFFFFF" stroke="#DC2626" stroke-width="6" stroke-linejoin="round"/><circle cx="34" cy="39" r="4" fill="#0F172A"/><path d="M34,44 L34,58 M34,48 L27,54 M34,48 L41,54" stroke="#0F172A" stroke-width="3"/><circle cx="47" cy="42" r="3.5" fill="#0F172A"/><path d="M47,46 L47,58" stroke="#0F172A" stroke-width="3"/></svg>',
    PEDESTRIAN_CROSSING: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="40,10 72,68 8,68" fill="#FFFFFF" stroke="#DC2626" stroke-width="6" stroke-linejoin="round"/><circle cx="40" cy="34" r="4" fill="#0F172A"/><path d="M40,39 L40,51 L33,61 M40,51 L47,61 M33,44 L47,44" stroke="#0F172A" stroke-width="3" fill="none"/></svg>',
    STEEP_ASCENT: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="40,10 72,68 8,68" fill="#FFFFFF" stroke="#DC2626" stroke-width="6" stroke-linejoin="round"/><polygon points="20,60 60,60 60,38" fill="#0F172A"/></svg>',
    SLIPPERY_ROAD: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="40,10 72,68 8,68" fill="#FFFFFF" stroke="#DC2626" stroke-width="6" stroke-linejoin="round"/><rect x="30" y="34" width="20" height="10" rx="2" fill="#0F172A"/><path d="M30,50 Q40,56 32,62 M48,50 Q38,56 46,62" stroke="#0F172A" stroke-width="2.5" fill="none"/></svg>',
    NARROW_BRIDGE: '<svg viewBox="0 0 80 80" width="76" height="76"><polygon points="40,10 72,68 8,68" fill="#FFFFFF" stroke="#DC2626" stroke-width="6" stroke-linejoin="round"/><path d="M28,32 L34,42 L34,58 M52,32 L46,42 L46,58" stroke="#0F172A" stroke-width="3.5" fill="none"/></svg>',
    HOSPITAL: '<svg viewBox="0 0 80 80" width="76" height="76"><rect x="10" y="8" width="60" height="64" rx="8" fill="#0284C7"/><rect x="34" y="20" width="12" height="34" fill="#FFFFFF"/><rect x="23" y="31" width="34" height="12" fill="#FFFFFF"/></svg>',
    PETROL_PUMP: '<svg viewBox="0 0 80 80" width="76" height="76"><rect x="10" y="8" width="60" height="64" rx="8" fill="#0284C7"/><rect x="24" y="22" width="24" height="36" rx="3" fill="#FFFFFF"/><rect x="28" y="26" width="16" height="10" fill="#0284C7"/><path d="M48,34 L55,34 L55,52 L50,52" stroke="#FFFFFF" stroke-width="3.5" fill="none"/></svg>',
    PARKING: '<svg viewBox="0 0 80 80" width="76" height="76"><rect x="10" y="8" width="60" height="64" rx="8" fill="#0284C7"/><text x="40" y="54" text-anchor="middle" fill="#FFFFFF" font-size="40" font-weight="800" font-family="sans-serif">P</text></svg>',
  };

  function renderRoadSignSvg(key) {
    if (!key || !ROAD_SIGN_SVGS[key]) return '';
    return '<div style="flex-shrink:0;padding:6px;border:1px solid var(--border);border-radius:8px;background:#fff;display:inline-flex;align-items:center;justify-content:center;">' + ROAD_SIGN_SVGS[key] + '</div>';
  }

  const LICENCE_STAGES = [
    { key: 'ENQUIRY_ADMISSION', label: 'Enquiry & Admission' },
    { key: 'LL_APPLICATION', label: 'LL Application' },
    { key: 'LL_THEORY_TEST', label: 'LL Theory Test' },
    { key: 'WAITING_LL_PERIOD', label: 'LL Active (30-Day Wait)' },
    { key: 'DL_PRACTICAL', label: 'DL Practical Test' },
    { key: 'APPROVED_ISSUED', label: 'Approved / Issued' },
    { key: 'COMPLETED', label: 'Completed' },
  ];

  const STUDY_CARDS = [
    {
      category: 'Road Signs',
      title: 'Octagonal STOP Sign',
      rule: 'Mandatory halt before the stop line. Proceed only after checking cross traffic.',
      badge: 'Mandatory',
    },
    {
      category: 'Road Signs',
      title: 'Inverted Red Triangle (Give Way)',
      rule: 'Slow down and yield right-of-way to traffic on the main road ahead.',
      badge: 'Mandatory',
    },
    {
      category: 'Traffic Rules',
      title: '30-Day Learner Licence Wait Rule',
      rule: 'A Learner Licence holder must wait at least 30 days from LL issue before appearing for the official DL practical test.',
      badge: 'RTO Rule',
    },
    {
      category: 'Traffic Rules',
      title: 'Overtaking Prohibition',
      rule: 'Never overtake near pedestrian crossings, blind curves, intersections, or railway level crossings.',
      badge: 'Safety',
    },
    {
      category: 'Hand Signals',
      title: 'Right Turn Hand Signal',
      rule: 'Extend right arm horizontally with palm facing forward before turning right.',
      badge: 'Driver Signal',
    },
    {
      category: 'Hand Signals',
      title: 'Slowing Down / Stopping Signal',
      rule: 'Extend right arm and move palm downward repeatedly to warn vehicles behind.',
      badge: 'Driver Signal',
    },
  ];

  const MOCK_TEST_QUESTIONS = [
    {
      id: 'q1',
      topic: 'Road Signs',
      signKey: 'STOP',
      correctIndex: 1,
      en: {
        question: 'What does a red octagonal road sign indicate?',
        options: ['No Parking Zone', 'Mandatory Complete Stop', 'Hospital Ahead', 'One-Way Traffic'],
        explanation: 'An octagonal red sign universally mandates a complete stop behind the stop line.',
      },
      ml: {
        question: 'ചുവന്ന അഷ്ടഭുജാകൃതിയിലുള്ള റോഡ് ചിഹ്നം എന്താണ് സൂചിപ്പിക്കുന്നത്?',
        options: ['പാർക്കിംഗ് നിരോധനം', 'നിർബന്ധമായും വാഹനം നിർത്തുക (STOP)', 'ആശുപത്രി മുന്നിൽ', 'വൺ-വേ റോഡ്'],
        explanation: 'ചുവന്ന അഷ്ടഭുജ ചിഹ്നം വാഹനം പൂർണ്ണമായും നിർത്തണമെന്ന് നിർദ്ദേശിക്കുന്നു.',
      },
      hi: {
        question: 'लाल अष्टकोणीय सड़क संकेत क्या दर्शाता है?',
        options: ['नो पार्किंग ज़ोन', 'अनिवार्य रूप से रुकें (STOP)', 'आगे अस्पताल है', 'एकतरफा यातायात'],
        explanation: 'अष्टकोणीय लाल संकेत स्टॉप लाइन से पहले वाहन को पूरी तरह रोकने का निर्देश देता है।',
      },
    },
    {
      id: 'q2',
      topic: 'RTO & Licensing',
      correctIndex: 2,
      en: {
        question: 'What is the minimum waiting period after Learner Licence issue before taking the DL Practical Test?',
        options: ['7 days', '15 days', '30 days', '90 days'],
        explanation: 'Under Central Motor Vehicles Rules, a minimum 30-day holding period on an active LL is required.',
      },
      ml: {
        question: 'ലേണേഴ്സ് ലൈസൻസ് ലഭിച്ച് എത്ര ദിവസത്തിന് ശേഷമാണ് ഡ്രൈവിംഗ് ടെസ്റ്റിന് അപേക്ഷിക്കാനാവുക?',
        options: ['7 ദിവസം', '15 ദിവസം', '30 ദിവസം', '90 ദിവസം'],
        explanation: 'നിയമപ്രകാരം ലേണേഴ്സ് ലൈസൻസ് ലഭിച്ച് കുറഞ്ഞത് 30 ദിവസം പൂർത്തിയാകണം.',
      },
      hi: {
        question: 'लर्नर लाइसेंस जारी होने के कितने दिन बाद डीएल प्रैक्टिकल टेस्ट दिया जा सकता है?',
        options: ['7 दिन', '15 दिन', '30 दिन', '90 दिन'],
        explanation: 'नियमों के अनुसार एलएल जारी होने के बाद कम से कम 30 दिन की प्रतीक्षा अवधि आवश्यक है।',
      },
    },
    {
      id: 'q3',
      topic: 'Safe Driving',
      correctIndex: 0,
      en: {
        question: 'Which lane should you use when driving slowly on a multi-lane highway?',
        options: ['The leftmost lane', 'The rightmost overtaking lane', 'The center shoulder', 'Any lane with hazards on'],
        explanation: 'In India (left-hand traffic), slower vehicles must keep to the leftmost lane.',
      },
      ml: {
        question: 'പല വരികളുള്ള ഹൈവേയിൽ വേഗത കുറഞ്ഞ വാഹനങ്ങൾ ഏത് ലെയ്നിലാണ് ഓടിക്കേണ്ടത്?',
        options: ['ഏറ്റവും ഇടതുവശത്തെ ലെയ്ൻ', 'ഏറ്റവും വലതുവശത്തെ ലെയ്ൻ', 'റോഡിന്റെ മധ്യഭാഗം', 'ഏത് ലെയ്നിലും ഓടിക്കാം'],
        explanation: 'വേഗത കുറഞ്ഞ വാഹനങ്ങൾ എപ്പോഴും ഇടതുവശത്തെ ലെയ്ൻ ഉപയോഗിക്കണം.',
      },
      hi: {
        question: 'मल्टी-लेन हाईवे पर धीमी गति से चलते समय किस लेन का उपयोग करना चाहिए?',
        options: ['सबसे बाईं लेन', 'सबसे दाईं ओवरटेकिंग लेन', 'सड़क के बीच में', 'हैज़र्ड लाइट जलाकर किसी भी लेन में'],
        explanation: 'भारत में बाईं ओर यातायात नियम के तहत धीमे वाहनों को सबसे बाईं लेन में रहना चाहिए।',
      },
    },
    {
      id: 'q4',
      topic: 'Emergency Vehicles',
      correctIndex: 1,
      en: {
        question: 'When an ambulance with flashing sirens approaches from behind, what must you do?',
        options: ['Speed up to stay ahead', 'Pull safely to the left and give way', 'Stop suddenly in the middle lane', 'Ignore if signal is green'],
        explanation: 'Drivers are legally required to yield clear passage to emergency vehicles immediately.',
      },
      ml: {
        question: 'സൈറൺ മുഴക്കി ഒരു ആംബുലൻസ് പിന്നിൽ നിന്ന് വരുമ്പോൾ എന്ത് ചെയ്യണം?',
        options: ['വേഗത കൂട്ടി മുന്നോട്ട് പോകുക', 'സുരക്ഷിതമായി ഇടതുവശത്തേക്ക് ഒതുക്കി വഴി നൽകുക', 'നടുവിൽ പെട്ടെന്ന് ബ്രേക്ക് ഇടുക', 'പച്ച സിഗ്നലാണെങ്കിൽ ശ്രദ്ധിക്കേണ്ടതില്ല'],
        explanation: 'ആംബുലൻസ് പോലുള്ള അടിയന്തര വാഹനങ്ങൾക്ക് ഉടൻ ഇടതുവശത്തേക്ക് മാറി വഴി നൽകണം.',
      },
      hi: {
        question: 'जब सायरन बजाती हुई एम्बुलेंस पीछे से आए तो आपको क्या करना चाहिए?',
        options: ['तेज़ गति से आगे बढ़ें', 'सुरक्षित रूप से बाईं ओर हटकर रास्ता दें', 'बीच लेन में अचानक रुक जाएं', 'हरी बत्ती होने पर ध्यान न दें'],
        explanation: 'आपातकालीन वाहनों को तुरंत सुरक्षित तरीके से रास्ता देना कानूनी रूप से अनिवार्य है।',
      },
    },
    {
      id: 'q5',
      topic: 'Pedestrian Safety',
      correctIndex: 2,
      en: {
        question: 'Who has the first right of way at an uncontrolled zebra crossing?',
        options: ['Two-wheelers', 'Heavy commercial vehicles', 'Pedestrians crossing the road', 'Vehicles turning left'],
        explanation: 'Pedestrians on a zebra crossing always have priority.',
      },
      ml: {
        question: 'സിഗ്നലില്ലാത്ത സീബ്രാ ക്രോസിംഗിൽ ആർക്കാണ് മുൻഗണന?',
        options: ['ഇരുചക്ര വാഹനങ്ങൾക്ക്', 'ഭാരവാഹനങ്ങൾക്ക്', 'റോഡ് മുറിച്ചുകടക്കുന്ന കാൽനടയാത്രക്കാർക്ക്', 'ഇടത്തോട്ട് തിരിയുന്ന വാഹനങ്ങൾക്ക്'],
        explanation: 'സീബ്രാ ക്രോസിംഗിൽ കാൽനടയാത്രക്കാർക്കാണ് എപ്പോഴും മുൻഗണന.',
      },
      hi: {
        question: 'बिना सिग्नल वाले ज़ेबरा क्रॉसिंग पर पहला अधिकार किसका होता है?',
        options: ['दोपहिया वाहन', 'भारी वाणिज्यिक वाहन', 'सड़क पार करने वाले पैदल यात्री', 'बाएं मुड़ने वाले वाहन'],
        explanation: 'ज़ेबरा क्रॉसिंग पर पैदल यात्रियों को हमेशा प्राथमिकता दी जाती है।',
      },
    },
    {
      id: 'q6', topic: 'Mandatory Signs', correctIndex: 0,
      en: { question: 'What shape are mandatory (regulatory) road signs in India?', options: ['Circular', 'Triangular', 'Rectangular', 'Diamond'], explanation: 'Mandatory signs are circular with a red border (or blue background for compulsory direction).' },
      ml: { question: 'ഇന്ത്യയിൽ നിർബന്ധിത (Mandatory) റോഡ് ചിഹ്നങ്ങളുടെ ആകൃതി എന്താണ്?', options: ['വൃത്താകൃതി', 'ത്രികോണാകൃതി', 'ചതുരാകൃതി', 'വജ്രാകൃതി'], explanation: 'നിർബന്ധിത ചിഹ്നങ്ങൾ വൃത്താകൃതിയിലാണ്.' },
      hi: { question: 'भारत में अनिवार्य (Mandatory) सड़क संकेतों का आकार कैसा होता है?', options: ['गोलाकार', 'त्रिकोणीय', 'आयताकार', 'हीरे के आकार का'], explanation: 'अनिवार्य संकेत गोलाकार होते हैं।' },
    },
    {
      id: 'q7', topic: 'Cautionary Signs', correctIndex: 1,
      en: { question: 'What shape are cautionary (warning) road signs?', options: ['Circular', 'Triangular with red border', 'Square blue', 'Octagonal'], explanation: 'Cautionary/warning signs are equilateral triangles with a red border.' },
      ml: { question: 'മുന്നറിയിപ്പ് (Cautionary) ചിഹ്നങ്ങളുടെ ആകൃതി ഏതാണ്?', options: ['വൃത്തം', 'ചുവന്ന ബോർഡറുള്ള ത്രികോണം', 'നീല ചതുരം', 'അഷ്ടഭുജം'], explanation: 'മുന്നറിയിപ്പ് ചിഹ്നങ്ങൾ ചുവന്ന ബോർഡറുള്ള ത്രികോണങ്ങളാണ്.' },
      hi: { question: 'चेतावनी (Cautionary) सड़क संकेतों का आकार क्या होता है?', options: ['गोलाकार', 'लाल बॉर्डर वाला त्रिकोण', 'नीला वर्ग', 'अष्टकोणीय'], explanation: 'चेतावनी संकेत लाल बॉर्डर वाले त्रिकोण होते हैं।' },
    },
    {
      id: 'q8', topic: 'Informatory Signs', correctIndex: 2,
      en: { question: 'Which color and shape represent informatory road signs (e.g. Fuel, Hospital, Parking)?', options: ['Red triangle', 'Red circle', 'Blue rectangle / square', 'Yellow octagon'], explanation: 'Informatory signs are rectangular or square with a blue background.' },
      ml: { question: 'വിവരങ്ങൾ നൽകുന്ന (Informatory) റോഡ് ചിഹ്നങ്ങൾ ഏത് ആകൃതിയിലും നിറത്തിലുമാണ്?', options: ['ചുവന്ന ത്രികോണം', 'ചുവന്ന വൃത്തം', 'നീല ചതുരം / ദീർഘചതുരം', 'മഞ്ഞ അഷ്ടഭുജം'], explanation: 'വിവര ചിഹ്നങ്ങൾ നീല നിറത്തിലുള്ള ചതുരാകൃതിയിലാണ്.' },
      hi: { question: 'सूचनात्मक (Informatory) सड़क संकेत किस रंग और आकार के होते हैं?', options: ['लाल त्रिकोण', 'लाल गोला', 'नीला आयत / वर्ग', 'पीला अष्टकोण'], explanation: 'सूचनात्मक संकेत नीले रंग के आयताकार या वर्गाकार होते हैं।' },
    },
    {
      id: 'q9', topic: 'Speed Limits', correctIndex: 1,
      en: { question: 'What is the maximum speed limit for a car near a school zone or narrow road?', options: ['60 km/h', '25 km/h', '80 km/h', '50 km/h'], explanation: 'Near schools, hospitals, and pedestrian zones, speed must not exceed 25 km/h.' },
      ml: { question: 'സ്കൂൾ മേഖലയ്ക്ക് സമീപം കാറിന്റെ പരമാവധി വേഗത എത്രയാണ്?', options: ['60 km/h', '25 km/h', '80 km/h', '50 km/h'], explanation: 'സ്കൂൾ മേഖലകളിൽ വേഗത 25 km/h ആയി പരിമിതപ്പെടുത്തിയിരിക്കുന്നു.' },
      hi: { question: 'स्कूल क्षेत्र के पास कार की अधिकतम गति सीमा क्या है?', options: ['60 किमी/घंटा', '25 किमी/घंटा', '80 किमी/घंटा', '50 किमी/घंटा'], explanation: 'स्कूल क्षेत्र के पास अधिकतम गति 25 किमी/घंटा है।' },
    },
    {
      id: 'q10', topic: 'Documentation', correctIndex: 3,
      en: { question: 'Which set of documents must a driver carry while driving a private car?', options: ['Driving Licence only', 'RC and Insurance only', 'Aadhaar Card only', 'Valid DL, RC, Insurance, and PUC certificate'], explanation: 'Under the Motor Vehicles Act, DL, RC, valid Insurance, and PUC are mandatory (digital copies in DigiLocker/mParivahan are valid).' },
      ml: { question: 'സ്വകാര്യ കാർ ഓടിക്കുമ്പോൾ കൈവശം കരുതേണ്ട രേഖകൾ ഏവ?', options: ['ലൈസൻസ് മാത്രം', 'ആർ.സി, ഇൻഷുറൻസ് മാത്രം', 'ആധാർ മാത്രം', 'ഡി.എൽ, ആർ.സി, ഇൻഷുറൻസ്, പി.യു.സി'], explanation: 'ഡി.എൽ, ആർ.സി, ഇൻഷുറൻസ്, പി.യു.സി എന്നിവ നിർബന്ധമാണ്.' },
      hi: { question: 'निजी कार चलाते समय कौन-से दस्तावेज़ साथ रखना अनिवार्य है?', options: ['केवल डीएल', 'केवल आरसी और बीमा', 'केवल आधार', 'वैध डीएल, आरसी, बीमा और पीयूसी प्रमाणपत्र'], explanation: 'डीएल, आरसी, बीमा और पीयूसी सभी अनिवार्य हैं।' },
    },
    {
      id: 'q11', topic: 'Learner Licence Rules', correctIndex: 0,
      en: { question: 'What must be displayed on the front and rear of a vehicle driven by a Learner Licence holder?', options: ['Red "L" sign on a white background', 'Green "N" sign', 'Yellow triangle', 'Blue star'], explanation: 'Rule 3 of CMVR requires a visible red "L" plate on white background.' },
      ml: { question: 'ലേണേഴ്സ് ലൈസൻസുള്ളയാൾ വാഹനത്തിന് മുന്നിലും പിന്നിലും പ്രദർശിപ്പിക്കേണ്ട ചിഹ്നം?', options: ['വെള്ള പശ്ചാത്തലത്തിൽ ചുവന്ന "L"', 'പച്ച "N"', 'മഞ്ഞ ത്രികോണം', 'നീല നക്ഷത്രം'], explanation: 'വെള്ള പശ്ചാത്തലത്തിൽ ചുവന്ന "L" ബോർഡ് നിർബന്ധമാണ്.' },
      hi: { question: 'लर्नर लाइसेंस धारक के वाहन के आगे और पीछे क्या प्रदर्शित होना चाहिए?', options: ['सफेद पृष्ठभूमि पर लाल "L" चिह्न', 'हरा "N"', 'पीला त्रिकोण', 'नीला तारा'], explanation: 'सफेद पृष्ठभूमि पर लाल "L" चिह्न अनिवार्य है।' },
    },
    {
      id: 'q12', topic: 'Overtaking', correctIndex: 2,
      en: { question: 'From which side should you normally overtake another vehicle in India?', options: ['Left side', 'Either side', 'Right side', 'Road shoulder'], explanation: 'In left-hand traffic, overtaking is permitted only from the right side unless the front vehicle signals a right turn.' },
      ml: { question: 'ഇന്ത്യയിൽ മറ്റൊരു വാഹനത്തെ സാധാരണയായി ഏത് വശത്തുകൂടിയാണ് മറികടക്കേണ്ടത്?', options: ['ഇടതുവശം', 'ഏത് വശവും', 'വലതുവശം', 'റോഡിന്റെ വക്കിലൂടെ'], explanation: 'വലതുവശത്തുകൂടി മാത്രമേ മറികടക്കാവൂ.' },
      hi: { question: 'भारत में दूसरे वाहन को सामान्यतः किस तरफ से ओवरटेक करना चाहिए?', options: ['बाईं ओर से', 'किसी भी तरफ से', 'दाईं ओर से', 'सड़क के किनारे से'], explanation: 'ओवरटेक केवल दाईं ओर से ही करना चाहिए।' },
    },
    {
      id: 'q13', topic: 'Traffic Signals', correctIndex: 1,
      en: { question: 'What does a flashing amber (yellow) traffic light indicate?', options: ['Speed up to clear junction', 'Slow down and proceed with caution', 'Stop permanently', 'Turn off headlights'], explanation: 'A flashing amber light warns drivers to slow down and cross cautiously.' },
      ml: { question: 'മിന്നുന്ന മഞ്ഞ (Amber) സിഗ്നൽ എന്താണ് അർത്ഥമാക്കുന്നത്?', options: ['വേഗത കൂട്ടുക', 'വേഗത കുറച്ച് ശ്രദ്ധയോടെ മുന്നോട്ട് പോകുക', 'സ്ഥിരമായി നിർത്തുക', 'ഹെഡ്‌ലൈറ്റ് ഓഫ് ചെയ്യുക'], explanation: 'വേഗത കുറച്ച് ശ്രദ്ധയോടെ മുന്നോട്ട് പോകുക.' },
      hi: { question: 'चमकती पीली (Amber) ट्रैफिक लाइट क्या संकेत देती है?', options: ['गति बढ़ाएं', 'धीमे हों और सावधानी से आगे बढ़ें', 'स्थायी रूप से रुकें', 'हेडलाइट बंद करें'], explanation: 'चमकती पीली बत्ती सावधानी से धीमे होकर आगे बढ़ने का संकेत है।' },
    },
    {
      id: 'q14', topic: 'Road Markings', correctIndex: 0,
      en: { question: 'What does a continuous solid white or yellow center line mean?', options: ['No overtaking or crossing the line', 'Parking allowed', 'U-turn zone', 'Speed limit 100 km/h'], explanation: 'A solid center line strictly prohibits crossing or overtaking.' },
      ml: { question: 'റോഡിന്റെ മധ്യത്തിലെ തുടർച്ചയായ വെള്ള/മഞ്ഞ വര എന്താണ് സൂചിപ്പിക്കുന്നത്?', options: ['വര മുറിച്ചുകടക്കാനോ ഓവർടേക്ക് ചെയ്യാനോ പാടില്ല', 'പാർക്കിംഗ് അനുവദനീയം', 'യു-ടേൺ മേഖല', 'വേഗപരിധി 100 km/h'], explanation: 'തുടർച്ചയായ വര മുറിച്ചുകടന്ന് ഓവർടേക്ക് ചെയ്യാൻ പാടില്ല.' },
      hi: { question: 'सड़क के बीच लगातार ठोस सफेद या पीली रेखा का क्या अर्थ है?', options: ['ओवरटेक करना या रेखा पार करना मना है', 'पार्किंग की अनुमति है', 'यू-टर्न ज़ोन', 'गति सीमा 100 किमी/घंटा'], explanation: 'ठोस रेखा पार करना या ओवरटेक करना सख्त मना है।' },
    },
    {
      id: 'q15', topic: 'Parking Rules', correctIndex: 3,
      en: { question: 'Where is parking strictly prohibited?', options: ['Inside a marked bay', 'In a residential driveway with permission', 'At a paid parking lot', 'Within 15 metres of a bus stop, hospital gate, or intersection'], explanation: 'Parking near intersections, bus stops, fire hydrants, or hospital entrances obstructs safety.' },
      ml: { question: 'എവിടെയാണ് വാഹനം പാർക്ക് ചെയ്യുന്നത് കർശനമായി നിരോധിച്ചിരിക്കുന്നത്?', options: ['അടയാളപ്പെടുത്തിയ സ്ഥലത്ത്', 'അനുമതിയോടെ വീട്ടുമുറ്റത്ത്', 'പെയ്ഡ് പാർക്കിംഗിൽ', 'ബസ് സ്റ്റോപ്പ്, ആശുപത്രി ഗേറ്റ്, കവല എന്നിവയ്ക്ക് സമീപം'], explanation: 'കവലകൾക്കും ബസ് സ്റ്റോപ്പുകൾക്കും ആശുപത്രി ഗേറ്റുകൾക്കും സമീപം പാർക്കിംഗ് നിരോധിച്ചിരിക്കുന്നു.' },
      hi: { question: 'कहाँ पार्किंग सख्त वर्जित है?', options: ['चिह्नित पार्किंग बे में', 'अनुमति से ड्राइववे में', 'पेड पार्किंग में', 'बस स्टॉप, अस्पताल गेट या चौराहे के 15 मीटर के भीतर'], explanation: 'चौराहों, बस स्टॉप और अस्पताल के प्रवेश द्वार के पास पार्किंग वर्जित है।' },
    },
    {
      id: 'q16', topic: 'Night Driving', correctIndex: 1,
      en: { question: 'When approaching oncoming traffic at night, you should:', options: ['Switch to high beam', 'Dip headlights to low beam', 'Turn off headlights completely', 'Flash hazard lights'], explanation: 'Using low beam prevents dazzling oncoming drivers.' },
      ml: { question: 'രാത്രിയിൽ എതിരെ വരുന്ന വാഹനം കാണുമ്പോൾ എന്ത് ചെയ്യണം?', options: ['ഹൈ ബീം ഇടുക', 'ലോ ബീമിലേക്ക് മാറ്റുക', 'ഹെഡ്‌ലൈറ്റ് ഓഫ് ചെയ്യുക', 'ഹസാർഡ് ലൈറ്റ് ഇടുക'], explanation: 'എതിരെ വരുന്ന ഡ്രൈവറുടെ കണ്ണ് മഞ്ഞളിക്കാതിരിക്കാൻ ലോ ബീം ഉപയോഗിക്കുക.' },
      hi: { question: 'रात में सामने से आते वाहन को देखकर क्या करना चाहिए?', options: ['हाई बीम चालू करें', 'हेडलाइट को लो बीम पर करें', 'हेडलाइट बंद करें', 'हैज़र्ड लाइट जलाएं'], explanation: 'लो बीम का उपयोग करने से सामने वाले चालक की आंखें चौंधियाती नहीं हैं।' },
    },
    {
      id: 'q17', topic: 'Safety Gear', correctIndex: 2,
      en: { question: 'Under Section 194B of the Motor Vehicles Act, seat belts are mandatory for:', options: ['Driver only', 'Front seats only', 'Driver and all passengers in front and rear seats', 'Highways only'], explanation: 'All occupants in a car must wear seat belts.' },
      ml: { question: 'സീറ്റ് ബെൽറ്റ് ആർക്കൊക്കെയാണ് നിർബന്ധം?', options: ['ഡ്രൈവർക്ക് മാത്രം', 'മുൻസീറ്റിൽ മാത്രം', 'ഡ്രൈവർക്കും മുന്നിലും പിന്നിലുമുള്ള എല്ലാ യാത്രക്കാർക്കും', 'ഹൈവേയിൽ മാത്രം'], explanation: 'വാഹനത്തിലെ എല്ലാ യാത്രക്കാരും സീറ്റ് ബെൽറ്റ് ധരിക്കണം.' },
      hi: { question: 'मोटर वाहन अधिनियम के तहत सीट बेल्ट किसके लिए अनिवार्य है?', options: ['केवल चालक', 'केवल आगे की सीट', 'चालक और आगे व पीछे की सभी सीटों के यात्री', 'केवल हाईवे पर'], explanation: 'कार में बैठे सभी यात्रियों के लिए सीट बेल्ट अनिवार्य है।' },
    },
    {
      id: 'q18', topic: 'Drink & Drive', correctIndex: 0,
      en: { question: 'What is the legal blood alcohol limit under Section 185 of the Motor Vehicles Act in India?', options: ['30 mg per 100 ml of blood', '80 mg per 100 ml of blood', '100 mg per 100 ml of blood', '50 mg per 100 ml of blood'], explanation: 'Exceeding 30 mg alcohol per 100 ml of blood is a punishable offence.' },
      ml: { question: 'ഇന്ത്യയിൽ അനുവദനീയമായ രക്തത്തിലെ ആൽക്കഹോൾ പരിധി എത്രയാണ്?', options: ['30 mg / 100 ml', '80 mg / 100 ml', '100 mg / 100 ml', '50 mg / 100 ml'], explanation: '100 ml രക്തത്തിൽ 30 mg-ൽ കൂടുതൽ ആൽക്കഹോൾ ശിക്ഷാർഹമാണ്.' },
      hi: { question: 'भारत में मोटर वाहन अधिनियम की धारा 185 के तहत कानूनी रक्त अल्कोहल सीमा क्या है?', options: ['30 मिलीग्राम प्रति 100 मिलीलीटर रक्त', '80 मिलीग्राम', '100 मिलीग्राम', '50 मिलीग्राम'], explanation: '30 मिलीग्राम प्रति 100 मिलीलीटर से अधिक होना दंडनीय अपराध है।' },
    },
    {
      id: 'q19', topic: 'Gradient & Hills', correctIndex: 1,
      en: { question: 'On a steep narrow hill road where two vehicles cannot pass, who has the right of way?', options: ['Vehicle going downhill', 'Vehicle climbing uphill', 'Larger vehicle only', 'Vehicle with hazard lights'], explanation: 'Vehicles climbing uphill have priority because restarting on an incline is harder.' },
      ml: { question: 'കുത്തനെയുള്ള കയറ്റത്തിൽ രണ്ട് വാഹനങ്ങൾക്ക് കടന്നുപോകാൻ കഴിയാത്തപ്പോൾ ആർക്കാണ് മുൻഗണന?', options: ['ഇറക്കമിറങ്ങുന്ന വാഹനത്തിന്', 'കയറ്റം കയറുന്ന വാഹനത്തിന്', 'വലിയ വാഹനത്തിന്', 'ഹസാർഡ് ലൈറ്റ് ഇട്ട വാഹനത്തിന്'], explanation: 'കയറ്റം കയറുന്ന വാഹനത്തിനാണ് മുൻഗണന.' },
      hi: { question: 'संकीर्ण पहाड़ी ढलान पर दो वाहनों के न निकल पाने पर किसे प्राथमिकता मिलती है?', options: ['नीचे उतरते वाहन को', 'ऊपर चढ़ते वाहन को', 'बड़े वाहन को', 'हैज़र्ड लाइट वाले वाहन को'], explanation: 'ऊपर चढ़ने वाले वाहन को हमेशा प्राथमिकता दी जाती है।' },
    },
    {
      id: 'q20', topic: 'Right of Way', correctIndex: 2,
      en: { question: 'At an uncontrolled roundabout, which traffic has the right of way?', options: ['Traffic entering from the left', 'Fastest vehicle', 'Traffic already inside the roundabout from your right', 'Two-wheelers only'], explanation: 'Always yield to vehicles already circulating inside the roundabout approaching from your right.' },
      ml: { question: 'റൗണ്ട്എബൗട്ടിൽ ആർക്കാണ് മുൻഗണന?', options: ['ഇടതുവശത്തു നിന്ന് പ്രവേശിക്കുന്നവർക്ക്', 'വേഗത കൂടിയ വാഹനത്തിന്', 'റൗണ്ട്എബൗട്ടിനുള്ളിൽ വലതുവശത്തു നിന്ന് വരുന്ന വാഹനങ്ങൾക്ക്', 'ഇരുചക്ര വാഹനങ്ങൾക്ക്'], explanation: 'വലതുവശത്തു നിന്ന് റൗണ്ട്എബൗട്ടിനുള്ളിൽ വരുന്ന വാഹനങ്ങൾക്ക് വഴി നൽകുക.' },
      hi: { question: 'बिना सिग्नल वाले गोलचक्कर (Roundabout) पर किसे प्राथमिकता होती है?', options: ['बाईं ओर से आने वाले वाहन', 'सबसे तेज़ वाहन', 'गोलचक्कर के अंदर दाईं ओर से आ रहे वाहन', 'केवल दोपहिया'], explanation: 'गोलचक्कर के अंदर दाईं ओर से आने वाले यातायात को हमेशा रास्ता दें।' },
    },
    {
      id: 'q21', topic: 'Mobile Phone Law', correctIndex: 1,
      en: { question: 'Using a handheld mobile phone while driving is permitted:', options: ['At red traffic lights', 'Only when safely parked off the road with engine off', 'While driving under 20 km/h', 'On empty highways'], explanation: 'Handheld phone usage even at traffic signals is an offence; park safely first.' },
      ml: { question: 'ഡ്രൈവിംഗിനിടെ കൈയിൽ ഫോൺ ഉപയോഗിക്കുന്നത് എപ്പോഴാണ് അനുവദനീയം?', options: ['ചുവന്ന സിഗ്നലിൽ', 'സുരക്ഷിതമായി വശത്ത് പാർക്ക് ചെയ്ത ശേഷം മാത്രം', '20 km/h താഴെ വേഗതയിൽ', 'തിരിക്കില്ലാത്ത ഹൈവേയിൽ'], explanation: 'സുരക്ഷിതമായി വാഹനം പാർക്ക് ചെയ്ത ശേഷം മാത്രമേ ഫോൺ ഉപയോഗിക്കാവൂ.' },
      hi: { question: 'वाहन चलाते समय हाथ में मोबाइल फोन का उपयोग कब अनुमत है?', options: ['लाल बत्ती पर', 'सड़क किनारे सुरक्षित पार्क करने के बाद ही', '20 किमी/घंटा से कम गति पर', 'खाली हाईवे पर'], explanation: 'लाल बत्ती पर भी हाथ में फोन पकड़ना अपराध है; सुरक्षित पार्क करके ही उपयोग करें।' },
    },
    {
      id: 'q22', topic: 'Railway Crossings', correctIndex: 0,
      en: { question: 'Before crossing an unguarded railway level crossing, a driver must:', options: ['Stop, look both ways and listen before crossing', 'Honk loudly and speed across', 'Follow the vehicle ahead closely', 'Switch off headlights'], explanation: 'Always stop before an unguarded crossing and verify no train is approaching.' },
      ml: { question: 'ഗേറ്റില്ലാത്ത റെയിൽവേ ക്രോസ് കടക്കുമ്പോൾ എന്ത് ചെയ്യണം?', options: ['വണ്ടി നിർത്തി ഇരുവശവും നോക്കി ട്രെയിൻ ഇല്ലെന്ന് ഉറപ്പാക്കുക', 'ഹോൺ അടിച്ച് വേഗത്തിൽ കടക്കുക', 'മുന്നിലെ വണ്ടിയെ പിന്തുടരുക', 'ലൈറ്റ് ഓഫ് ചെയ്യുക'], explanation: 'നിർബന്ധമായും വാഹനം നിർത്തി ഇരുവശവും പരിശോധിക്കണം.' },
      hi: { question: 'बिना फाटक वाले रेलवे क्रॉसिंग को पार करने से पहले चालक को क्या करना चाहिए?', options: ['रुकें, दोनों तरफ देखें और ट्रेन की आवाज़ सुनें', 'हॉर्न बजाकर तेज़ी से पार करें', 'आगे वाले वाहन का पीछा करें', 'हेडलाइट बंद करें'], explanation: 'सुरक्षित रूप से रुककर दोनों तरफ देखना अनिवार्य है।' },
    },
    {
      id: 'q23', topic: 'Horn Usage', correctIndex: 3,
      en: { question: 'Where is honking strictly prohibited?', options: ['On sharp blind turns', 'When overtaking on highways', 'In heavy rain', 'In Silence Zones (Hospitals, Schools, Courts)'], explanation: 'Silence zones prohibit horn use at all times.' },
      ml: { question: 'ഹോൺ മുഴക്കുന്നത് എവിടെയാണ് കർശനമായി നിരോധിച്ചിരിക്കുന്നത്?', options: ['വളവുകളിൽ', 'ഹൈവേയിൽ', 'മഴയത്ത്', 'നിശബ്ദ മേഖലകളിൽ (ആശുപത്രികൾ, സ്കൂളുകൾ, കോടതികൾ)'], explanation: 'നിശബ്ദ മേഖലകളിൽ ഹോൺ ഉപയോഗിക്കാൻ പാടില്ല.' },
      hi: { question: 'हॉर्न बजाना कहाँ सख्त वर्जित है?', options: ['तीखे मोड़ पर', 'हाईवे पर ओवरटेक करते समय', 'तेज़ बारिश में', 'साइलेंस ज़ोन (अस्पताल, स्कूल, न्यायालय)'], explanation: 'साइलेंस ज़ोन में हॉर्न बजाना पूरी तरह प्रतिबंधित है।' },
    },
    {
      id: 'q24', topic: 'Braking & Skidding', correctIndex: 2,
      en: { question: 'What happens if you press the clutch before braking at high speed?', options: ['Stopping distance decreases', 'ABS works faster', 'Engine braking is lost and stopping distance increases', 'Fuel consumption stops'], explanation: 'At higher speeds, brake first and depress the clutch just before the engine nears idle/stalling.' },
      ml: { question: 'ഉയർന്ന വേഗതയിൽ ബ്രേക്കിന് മുമ്പ് ക്ലച്ച് അമർത്തിയാൽ എന്ത് സംഭവിക്കും?', options: ['വേഗം നിൽക്കും', 'എ.ബി.എസ് വേഗത്തിലാകും', 'എഞ്ചിൻ ബ്രേക്കിംഗ് നഷ്ടപ്പെട്ട് വാഹനം കൂടുതൽ ദൂരം നീങ്ങും', 'ഇന്ധന ഉപയോഗം നിൽക്കും'], explanation: 'ഉയർന്ന വേഗതയിൽ ആദ്യം ബ്രേക്ക് അമർത്തി വേഗത കുറച്ച ശേഷമേ ക്ലച്ച് അമർത്താവൂ.' },
      hi: { question: 'तेज़ गति में ब्रेक से पहले क्लच दबाने पर क्या होता है?', options: ['रुकने की दूरी कम होती है', 'ABS तेज़ काम करता है', 'इंजन ब्रेकिंग समाप्त हो जाती है और रुकने की दूरी बढ़ जाती है', 'ईंधन की खपत रुकती है'], explanation: 'तेज़ गति में पहले ब्रेक लगाएं और रुकने से ठीक पहले क्लच दबाएं।' },
    },
    {
      id: 'q25', topic: 'LL Validity', correctIndex: 1,
      en: { question: 'How long is an Indian Learner Licence (LL) valid from the date of issue?', options: ['3 months', '6 months', '1 year', '5 years'], explanation: 'A Learner Licence is valid for 6 months from the date of issue.' },
      ml: { question: 'ഇന്ത്യയിൽ ലേണേഴ്സ് ലൈസൻസിന്റെ കാലാവധി എത്രയാണ്?', options: ['3 മാസം', '6 മാസം', '1 വർഷം', '5 വർഷം'], explanation: 'ലേണേഴ്സ് ലൈസൻസ് 6 മാസത്തേക്കാണ് സാധുതയുള്ളത്.' },
      hi: { question: 'भारत में लर्नर लाइसेंस (LL) जारी होने की तिथि से कितने समय तक वैध होता है?', options: ['3 महीने', '6 महीने', '1 वर्ष', '5 वर्ष'], explanation: 'लर्नर लाइसेंस 6 महीने के लिए वैध होता है।' },
    },
    {
      id: 'q26', topic: 'Blind Spots', correctIndex: 0,
      en: { question: 'Before changing lanes or merging, mirrors alone are not enough because:', options: ['Vehicles in adjacent blind spots may not appear in mirrors—always do a quick shoulder check', 'Mirrors distort speed only', 'Indicators cancel blind spots', 'Side mirrors only show rear bumper'], explanation: 'A quick shoulder/blind-spot check prevents side-swipe collisions.' },
      ml: { question: 'ലെയ്ൻ മാറുന്നതിന് മുമ്പ് കണ്ണാടി മാത്രം നോക്കിയാൽ പോരാത്തത് എന്തുകൊണ്ട്?', options: ['ബ്ലൈൻഡ് സ്പോട്ടിലുള്ള വാഹനങ്ങൾ കണ്ണാടിയിൽ കാണണമെന്നില്ല', 'കണ്ണാടി വേഗത കാണിക്കില്ല', 'ഇൻഡിക്കേറ്റർ മതിയാകും', 'പിൻഭാഗം മാത്രമേ കാണൂ'], explanation: 'ലെയ്ൻ മാറുന്നതിന് മുമ്പ് ബ്ലൈൻഡ് സ്പോട്ട് കൂടി പരിശോധിക്കണം.' },
      hi: { question: 'लेन बदलने से पहले केवल शीशे देखना पर्याप्त क्यों नहीं है?', options: ['ब्लाइंड स्पॉट में मौजूद वाहन शीशे में नहीं दिखते—हमेशा शोल्डर चेक करें', 'शीशे केवल गति दिखाते हैं', 'इंडिकेटर पर्याप्त है', 'साइड मिरर केवल बंपर दिखाता है'], explanation: 'लेन बदलने से पहले हमेशा ब्लाइंड स्पॉट की जांच करें।' },
    },
    {
      id: 'q27', topic: 'Mandatory Signs', signKey: 'GIVE_WAY', correctIndex: 0,
      en: { question: 'Identify this inverted red triangle road sign:', options: ['Give Way (Yield to cross traffic)', 'No Entry', 'Steep Ascent', 'School Ahead'], explanation: 'An inverted red triangle means Give Way to traffic on the major road.' },
      ml: { question: 'ഈ തലതിരിഞ്ഞ ചുവന്ന ത്രികോണ ചിഹ്നം എന്താണ്?', options: ['വഴി നൽകുക (Give Way)', 'പ്രവേശനമില്ല', 'കയറ്റം', 'സ്കൂൾ മുന്നിൽ'], explanation: 'തലതിരിഞ്ഞ ത്രികോണം വഴി നൽകുക (Give Way) എന്നാണ് അർത്ഥമാക്കുന്നത്.' },
      hi: { question: 'इस उल्टे लाल त्रिकोण सड़क संकेत को पहचानें:', options: ['रास्ता दें (Give Way)', 'प्रवेश निषेध', 'खड़ी चढ़ाई', 'आगे स्कूल है'], explanation: 'उल्टा लाल त्रिकोण मुख्य सड़क के यातायात को रास्ता देने का संकेत है।' },
    },
    {
      id: 'q28', topic: 'Mandatory Signs', signKey: 'NO_ENTRY', correctIndex: 1,
      en: { question: 'What does this circular red sign with a horizontal white bar indicate?', options: ['One-Way Traffic', 'No Entry for all vehicles', 'Stop Ahead', 'Speed Limit Ends'], explanation: 'A red circle with a horizontal white bar strictly means No Entry.' },
      ml: { question: 'വെള്ള വരയുള്ള ഈ ചുവന്ന വൃത്തം എന്താണ് സൂചിപ്പിക്കുന്നത്?', options: ['വൺ-വേ', 'വാഹനങ്ങൾക്ക് പ്രവേശനമില്ല (No Entry)', 'നിർത്തുക', 'വേഗപരിധി അവസാനിച്ചു'], explanation: 'ഇത് പ്രവേശനമില്ല (No Entry) എന്ന നിർബന്ധിത ചിഹ്നമാണ്.' },
      hi: { question: 'सफेद पट्टी वाला यह लाल गोल संकेत क्या दर्शाता है?', options: ['एकतरफा रास्ता', 'प्रवेश निषेध (No Entry)', 'आगे रुकें', 'गति सीमा समाप्त'], explanation: 'यह सभी वाहनों के लिए प्रवेश निषेध दर्शाता है।' },
    },
    {
      id: 'q29', topic: 'Mandatory Signs', signKey: 'UTURN_PROHIBITED', correctIndex: 2,
      en: { question: 'What does this road sign prohibit?', options: ['Right Turn', 'Overtaking', 'U-Turn Prohibited', 'Parking'], explanation: 'The crossed U-arrow indicates U-Turns are prohibited.' },
      ml: { question: 'ഈ ചിഹ്നം എന്താണ് നിരോധിക്കുന്നത്?', options: ['വലത്തോട്ട് തിരിയൽ', 'ഓവർടേക്കിംഗ്', 'യു-ടേൺ നിരോധനം', 'പാർക്കിംഗ്'], explanation: 'ഇത് യു-ടേൺ നിരോധിച്ചിരിക്കുന്നു എന്ന് സൂചിപ്പിക്കുന്നു.' },
      hi: { question: 'यह सड़क संकेत किस पर रोक लगाता है?', options: ['दाएं मुड़ना', 'ओवरटेक करना', 'यू-टर्न निषेध', 'पार्किंग'], explanation: 'क्रॉस किया हुआ U-तीर यू-टर्न निषेध दर्शाता है।' },
    },
    {
      id: 'q30', topic: 'Mandatory Signs', signKey: 'HORN_PROHIBITED', correctIndex: 0,
      en: { question: 'Where will you see this crossed-horn sign?', options: ['Silence Zones (Hospitals, Schools, Courts — Horn Prohibited)', 'Highways', 'Toll Plazas', 'Railway Stations'], explanation: 'Horn Prohibited is placed in Silence Zones.' },
      ml: { question: 'ഈ ചിഹ്നം എവിടെയാണ് കാണപ്പെടുന്നത്?', options: ['നിശബ്ദ മേഖലകളിൽ (ഹോൺ നിരോധനം)', 'ഹൈവേകളിൽ', 'ടോൾ പ്ലാസകളിൽ', 'റെയിൽവേ സ്റ്റേഷനുകളിൽ'], explanation: 'നിശബ്ദ മേഖലകളിൽ ഹോൺ മുഴക്കുന്നത് നിരോധിച്ചിരിക്കുന്നു.' },
      hi: { question: 'यह क्रॉस-हॉर्न संकेत कहाँ देखा जाता है?', options: ['साइलेंस ज़ोन (अस्पताल, स्कूल — हॉर्न निषेध)', 'हाईवे', 'टोल प्लाज़ा', 'रेलवे स्टेशन'], explanation: 'साइलेंस ज़ोन में हॉर्न बजाना मना है।' },
    },
    {
      id: 'q31', topic: 'Mandatory Signs', signKey: 'SPEED_50', correctIndex: 1,
      en: { question: 'What does this circular sign with "50" indicate?', options: ['Minimum speed 50 km/h', 'Maximum speed limit 50 km/h', '50 metres to junction', 'Highway NH-50'], explanation: 'A red-bordered circular number indicates maximum permitted speed in km/h.' },
      ml: { question: '"50" എന്ന് രേഖപ്പെടുത്തിയ ഈ വൃത്ത ചിഹ്നം എന്താണ്?', options: ['കുറഞ്ഞ വേഗത 50', 'പരമാവധി വേഗപരിധി 50 km/h', '50 മീറ്റർ മുന്നിൽ കവല', 'ദേശീയപാത 50'], explanation: 'പരമാവധി വേഗപരിധി 50 km/h ആണ്.' },
      hi: { question: '"50" लिखा यह गोल संकेत क्या दर्शाता है?', options: ['न्यूनतम गति 50', 'अधिकतम गति सीमा 50 किमी/घंटा', '50 मीटर आगे चौराहा', 'NH-50'], explanation: 'लाल बॉर्डर वाला अंक अधिकतम गति सीमा दर्शाता है।' },
    },
    {
      id: 'q32', topic: 'Cautionary Signs', signKey: 'SCHOOL_AHEAD', correctIndex: 2,
      en: { question: 'What does this triangular sign showing two children walking indicate?', options: ['Pedestrian Crossing', 'Playground Only', 'School Ahead — slow down', 'Bus Stop'], explanation: 'Two children inside a red triangle warns of a School Ahead.' },
      ml: { question: 'രണ്ട് കുട്ടികൾ നടക്കുന്ന ഈ ത്രികോണ ചിഹ്നം എന്താണ്?', options: ['സീബ്രാ ക്രോസിംഗ്', 'കളിസ്ഥലം', 'മുന്നിൽ സ്കൂൾ (വേഗത കുറയ്ക്കുക)', 'ബസ് സ്റ്റോപ്പ്'], explanation: 'മുന്നിൽ സ്കൂൾ ഉണ്ട്, വേഗത കുറയ്ക്കുക എന്ന മുന്നറിയിപ്പ്.' },
      hi: { question: 'दो बच्चों को दिखाता यह त्रिकोण संकेत क्या बताता है?', options: ['पैदल पार पथ', 'खेल का मैदान', 'आगे स्कूल है — धीमे चलें', 'बस स्टॉप'], explanation: 'यह आगे स्कूल होने की चेतावनी देता है।' },
    },
    {
      id: 'q33', topic: 'Cautionary Signs', signKey: 'STEEP_ASCENT', correctIndex: 0,
      en: { question: 'Identify this triangular warning sign:', options: ['Steep Ascent ahead', 'Steep Descent ahead', 'Speed Breaker', 'Tunnel Ahead'], explanation: 'An upward slope inside a red triangle warns of a Steep Ascent.' },
      ml: { question: 'ഈ ത്രികോണ മുന്നറിയിപ്പ് ചിഹ്നം തിരിച്ചറിയുക:', options: ['കുത്തനെയുള്ള കയറ്റം (Steep Ascent)', 'കുത്തനെയുള്ള ഇറക്കം', 'സ്പീഡ് ബ്രേക്കർ', 'തുരങ്കം'], explanation: 'മുന്നിൽ കുത്തനെയുള്ള കയറ്റം ഉണ്ടെന്ന് സൂചിപ്പിക്കുന്നു.' },
      hi: { question: 'इस त्रिकोणीय चेतावनी संकेत को पहचानें:', options: ['आगे खड़ी चढ़ाई (Steep Ascent)', 'खड़ी ढलान', 'स्पीड ब्रेकर', 'आगे सुरंग'], explanation: 'यह आगे खड़ी चढ़ाई की चेतावनी देता है।' },
    },
    {
      id: 'q34', topic: 'Cautionary Signs', signKey: 'SLIPPERY_ROAD', correctIndex: 1,
      en: { question: 'What does this triangular sign with wavy tyre tracks warn of?', options: ['Rough Road', 'Slippery Road ahead', 'Narrow Bridge', 'Gravel Zone'], explanation: 'Swirling tyre marks warn drivers of a Slippery Road.' },
      ml: { question: 'വളഞ്ഞ ടയർ അടയാളങ്ങളുള്ള ഈ ചിഹ്നം എന്താണ്?', options: ['കുഴികളുള്ള റോഡ്', 'വഴുക്കലുള്ള റോഡ് (Slippery Road)', 'വീതി കുറഞ്ഞ പാലം', 'മെറ്റൽ റോഡ്'], explanation: 'മുന്നിൽ വഴുക്കലുള്ള റോഡാണ്, ശ്രദ്ധിക്കുക.' },
      hi: { question: 'लहराते टायर निशान वाला यह संकेत क्या चेतावनी देता है?', options: ['ऊबड़-खाबड़ सड़क', 'आगे फिसलन भरी सड़क', 'संकीर्ण पुल', 'बजरी क्षेत्र'], explanation: 'यह फिसलन भरी सड़क की चेतावनी देता है।' },
    },
    {
      id: 'q35', topic: 'Cautionary Signs', signKey: 'NARROW_BRIDGE', correctIndex: 2,
      en: { question: 'Identify this cautionary road sign:', options: ['Dual Carriageway', 'Road Widens', 'Narrow Bridge ahead', 'Two-Way Traffic'], explanation: 'Converging lines inside a triangle warn of a Narrow Bridge.' },
      ml: { question: 'ഈ മുന്നറിയിപ്പ് ചിഹ്നം എന്താണ്?', options: ['ഇരട്ടപ്പാത', 'റോഡ് വീതി കൂടുന്നു', 'വീതി കുറഞ്ഞ പാലം (Narrow Bridge)', 'ടൂ-വേ റോഡ്'], explanation: 'മുന്നിൽ വീതി കുറഞ്ഞ പാലം ഉണ്ടെന്ന് സൂചിപ്പിക്കുന്നു.' },
      hi: { question: 'इस चेतावनी संकेत को पहचानें:', options: ['दोहरी सड़क', 'चौड़ी सड़क', 'आगे संकीर्ण पुल (Narrow Bridge)', 'दोतरफा यातायात'], explanation: 'यह आगे संकीर्ण पुल की चेतावनी देता है।' },
    },
    {
      id: 'q36', topic: 'Informatory Signs', signKey: 'HOSPITAL', correctIndex: 0,
      en: { question: 'What does this blue rectangular sign with a white cross indicate?', options: ['Hospital nearby (No unnecessary honking)', 'First Aid Only', 'Crossroads Ahead', 'Police Station'], explanation: 'A white cross on blue background denotes a Hospital.' },
      ml: { question: 'നീല പശ്ചാത്തലത്തിലെ വെളുത്ത കുരിശ് എന്താണ് സൂചിപ്പിക്കുന്നത്?', options: ['സമീപത്ത് ആശുപത്രി (Hospital)', 'പ്രഥമശുശ്രൂഷ', 'നാല്ക്കവല', 'പോലീസ് സ്റ്റേഷൻ'], explanation: 'സമീപത്ത് ആശുപത്രി ഉണ്ടെന്ന് സൂചിപ്പിക്കുന്ന വിവര ചിഹ്നം.' },
      hi: { question: 'सफेद क्रॉस वाला यह नीला आयताकार संकेत क्या दर्शाता है?', options: ['पास में अस्पताल', 'केवल प्राथमिक चिकित्सा', 'आगे चौराहा', 'पुलिस स्टेशन'], explanation: 'नीले बोर्ड पर सफेद क्रॉस अस्पताल दर्शाता है।' },
    },
    {
      id: 'q37', topic: 'Informatory Signs', signKey: 'PETROL_PUMP', correctIndex: 1,
      en: { question: 'What does this blue informatory sign represent?', options: ['Electric Charging Only', 'Petrol / Fuel Pump ahead', 'Service Garage', 'Rest Area'], explanation: 'A fuel dispenser symbol on blue background indicates a Petrol Pump.' },
      ml: { question: 'ഈ നീല വിവര ചിഹ്നം എന്താണ്?', options: ['ഇലക്ട്രിക് ചാർജിംഗ്', 'പെട്രോൾ പമ്പ് മുന്നിൽ', 'വർക്ക്ഷോപ്പ്', 'വിശ്രമകേന്ദ്രം'], explanation: 'മുന്നിൽ പെട്രോൾ പമ്പ് ഉണ്ടെന്ന് സൂചിപ്പിക്കുന്നു.' },
      hi: { question: 'यह नीला सूचनात्मक संकेत क्या दर्शाता है?', options: ['इलेक्ट्रिक चार्जिंग', 'आगे पेट्रोल पंप', 'गैराज', 'विश्राम क्षेत्र'], explanation: 'यह आगे पेट्रोल/ईंधन पंप होने की सूचना देता है।' },
    },
    {
      id: 'q38', topic: 'Informatory Signs', signKey: 'ONE_WAY', correctIndex: 2,
      en: { question: 'What does this blue sign with a single upward white arrow mean?', options: ['No Entry', 'Compulsory Left', 'One-Way Traffic permitted in arrow direction', 'Overtaking Zone'], explanation: 'A white upward arrow on blue rectangle denotes One-Way road.' },
      ml: { question: 'മുകളിലേക്ക് അമ്പടയാളമുള്ള ഈ നീല ചിഹ്നം എന്താണ്?', options: ['പ്രവേശനമില്ല', 'ഇടത്തോട്ട് തിരിയുക', 'വൺ-വേ (അമ്പടയാള ദിശയിൽ മാത്രം)', 'ഓവർടേക്കിംഗ് മേഖല'], explanation: 'അമ്പടയാള ദിശയിൽ മാത്രം വാഹനങ്ങൾക്ക് പ്രവേശനം (One-Way).' },
      hi: { question: 'ऊपर की ओर सफेद तीर वाला यह नीला संकेत क्या बताता है?', options: ['प्रवेश निषेध', 'बाएं मुड़ना अनिवार्य', 'एकतरफा मार्ग (One-Way)', 'ओवरटेकिंग ज़ोन'], explanation: 'यह एकतरफा यातायात दिशा दर्शाता है।' },
    },
    {
      id: 'q39', topic: 'Mandatory Signs', signKey: 'RIGHT_TURN_PROHIBITED', correctIndex: 1,
      en: { question: 'What does this sign indicate?', options: ['Compulsory Right Turn', 'Right Turn Prohibited', 'U-Turn Ahead', 'Roundabout'], explanation: 'A crossed right-turn arrow inside a red circle means Right Turn Prohibited.' },
      ml: { question: 'ഈ ചിഹ്നം എന്താണ് സൂചിപ്പിക്കുന്നത്?', options: ['വലത്തോട്ട് തിരിയുക', 'വലത്തോട്ട് തിരിയുന്നത് നിരോധിച്ചിരിക്കുന്നു', 'യു-ടേൺ', 'റൗണ്ട്എബൗട്ട്'], explanation: 'വലത്തോട്ട് തിരിയുന്നത് നിരോധിച്ചിരിക്കുന്നു.' },
      hi: { question: 'यह संकेत क्या दर्शाता है?', options: ['दाएं मुड़ना अनिवार्य', 'दाएं मुड़ना निषेध', 'आगे यू-टर्न', 'गोलचक्कर'], explanation: 'यह दाएं मुड़ने पर रोक लगाता है।' },
    },
    {
      id: 'q40', topic: 'Informatory Signs', signKey: 'PARKING', correctIndex: 0,
      en: { question: 'What does a white "P" on a blue square indicate?', options: ['Designated Parking Zone', 'Pedestrian Zone', 'Police Checkpost', 'No Parking'], explanation: 'White "P" on blue background marks an authorized Parking area.' },
      ml: { question: 'നീല ബോർഡിലെ വെള്ള "P" എന്താണ് സൂചിപ്പിക്കുന്നത്?', options: ['പാർക്കിംഗ് അനുവദിച്ച സ്ഥലം', 'കാൽനടയാത്രക്കാർ', 'പോലീസ് ചെക്ക്പോസ്റ്റ്', 'നോ പാർക്കിംഗ്'], explanation: 'വാഹനങ്ങൾ പാർക്ക് ചെയ്യാൻ അനുവദിച്ച സ്ഥലം.' },
      hi: { question: 'नीले वर्ग पर सफेद "P" क्या दर्शाता है?', options: ['पार्किंग क्षेत्र', 'पैदल क्षेत्र', 'पुलिस चौकी', 'नो पार्किंग'], explanation: 'यह अधिकृत पार्किंग क्षेत्र दर्शाता है।' },
    },
  ];

  const TEST_GUIDE_DATA = {
    checklist: [
      { title: 'Valid Learner Licence (LL)', note: 'Original or DigiLocker/mParivahan copy; must be at least 30 days old for DL test.' },
      { title: 'Application Receipt & Slot Confirmation', note: 'Sarathi Parivahan printout + fee receipt (Form 2 / Form 4).' },
      { title: 'Identity & Address Proof', note: 'Aadhaar Card / Passport matching application details.' },
      { title: 'Vehicle Documents', note: 'Valid RC, Insurance, PUC certificate, and Red "L" plates front & rear.' },
    ],
    dos: [
      'Adjust driver seat, headrest, and all 3 mirrors BEFORE starting the engine.',
      'Fasten seat belt immediately (examiner watches this first).',
      'Follow Mirror → Signal → Maneuver (MSM) before every turn, lane change, or stop.',
      'Keep both hands on the steering wheel (9 and 3 o’clock) except when shifting gears.',
      'Use smooth clutch-brake coordination in 1st gear during 8-track and H-track tests.',
      'Come to a complete halt behind the white STOP line and check both sides.',
    ],
    donts: [
      'Rolling back on the gradient/slope test (even 15 cm can cause instant fail).',
      'Stalling the engine repeatedly due to sudden clutch release.',
      'Touching or knocking over track cones, poles, or kerbs.',
      'Forgetting to switch on indicators before turning or pulling out.',
      'Failing to check blind spots (shoulder check) when merging or reversing.',
      'Coasting in neutral or resting your foot continuously on the clutch pedal.',
    ],
    tracks: [
      { name: '8-Track Test', desc: 'Tests steering smoothness, low-speed balance, and mirror judgement through continuous left/right curves without touching kerbs.' },
      { name: 'H-Track / Parallel & Reverse Parking', desc: 'Tests precision reversing into a marked bay using side mirrors without crossing boundary lines or hitting cones.' },
      { name: 'Gradient / Slope Test', desc: 'Stop midway on an incline and restart smoothly using clutch bite-point + handbrake/footbrake without rolling backward.' },
      { name: 'Road Driving Assessment', desc: 'Evaluates real-traffic gear shifting, lane discipline, zebra-crossing yielding, indicator timing, and safe braking.' },
    ],
  };
`;
//# sourceMappingURL=formatters.js.map