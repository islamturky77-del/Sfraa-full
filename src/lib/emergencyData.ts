// Emergency numbers + safety guide, ported verbatim from the public preview
// (~/workspace/sfraa-deploy/index.html — EMERG, 55 countries, 2026-12-04).
// Static reference data: numbers are the preview's curated values, not live lookups.
export interface EmergencyEntry {
  police: string;
  ambulance: string;
  fire: string;
  /** e.g. tourist police / unified emergency — label + number when the country has one. */
  extraLabelAr?: string;
  extraLabelEn?: string;
  extraNumber?: string;
  noteAr?: string;
  noteEn?: string;
}

export const EMERGENCY_DATA: Record<string, EmergencyEntry> = {
  "EG": {
    "police": "122",
    "ambulance": "123",
    "fire": "180",
    "extraLabelAr": "شرطة السياحة",
    "extraLabelEn": "Tourist police",
    "extraNumber": "126",
    "noteAr": "احفظ رقم شرطة السياحة 126 — مخصص لمشاكل السائحين ويرد بالإنجليزية غالبًا.",
    "noteEn": "Save the tourist police number 126 — dedicated to visitor problems and usually answers in English."
  },
  "MA": {
    "police": "19",
    "ambulance": "15",
    "fire": "15"
  },
  "DZ": {
    "police": "17",
    "ambulance": "14",
    "fire": "14"
  },
  "TN": {
    "police": "197",
    "ambulance": "190",
    "fire": "198"
  },
  "SA": {
    "police": "999",
    "ambulance": "997",
    "fire": "998",
    "extraLabelAr": "الطوارئ الموحّد (مكة والرياض)",
    "extraLabelEn": "Unified emergency (Makkah & Riyadh)",
    "extraNumber": "911"
  },
  "AE": {
    "police": "999",
    "ambulance": "998",
    "fire": "997",
    "noteAr": "في دبي يمكنك طلب الإسعاف والشرطة أيضًا من تطبيق DubaiNow، والغرامات على إعاقة سيارات الإسعاف صارمة جدًا.",
    "noteEn": "In Dubai you can also request police/ambulance via the DubaiNow app; blocking ambulances is heavily fined."
  },
  "QA": {
    "police": "999",
    "ambulance": "999",
    "fire": "999"
  },
  "KW": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "OM": {
    "police": "9999",
    "ambulance": "9999",
    "fire": "9999"
  },
  "BH": {
    "police": "999",
    "ambulance": "999",
    "fire": "999"
  },
  "JO": {
    "police": "911",
    "ambulance": "911",
    "fire": "911"
  },
  "LB": {
    "police": "112",
    "ambulance": "140",
    "fire": "175"
  },
  "TR": {
    "police": "112",
    "ambulance": "112",
    "fire": "112",
    "noteAr": "تركيا وحّدت كل الطوارئ في 112 — الشرطة والإسعاف والحريق من نفس الرقم.",
    "noteEn": "Türkiye unified all emergencies into 112 — police, ambulance and fire on one number."
  },
  "FR": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "IT": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "ES": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "PT": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "GR": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "DE": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "AT": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "NL": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "BE": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "SE": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "DK": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "FI": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "PL": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "CZ": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "HU": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "HR": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "IE": {
    "police": "999",
    "ambulance": "999",
    "fire": "999"
  },
  "GB": {
    "police": "999",
    "ambulance": "999",
    "fire": "999"
  },
  "CH": {
    "police": "117",
    "ambulance": "144",
    "fire": "118"
  },
  "NO": {
    "police": "112",
    "ambulance": "113",
    "fire": "110"
  },
  "RU": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "US": {
    "police": "911",
    "ambulance": "911",
    "fire": "911",
    "noteAr": "الإسعاف في أمريكا مكلف جدًا بدون تأمين — تأمين سفر طبي ليس رفاهية هناك.",
    "noteEn": "Ambulances in the US are very expensive uninsured — medical travel insurance is not a luxury there."
  },
  "CA": {
    "police": "911",
    "ambulance": "911",
    "fire": "911"
  },
  "MX": {
    "police": "911",
    "ambulance": "911",
    "fire": "911"
  },
  "BR": {
    "police": "190",
    "ambulance": "192",
    "fire": "193"
  },
  "AR": {
    "police": "911",
    "ambulance": "107",
    "fire": "100"
  },
  "CL": {
    "police": "133",
    "ambulance": "131",
    "fire": "132"
  },
  "JP": {
    "police": "110",
    "ambulance": "119",
    "fire": "119",
    "noteAr": "الشرطة 110 والإسعاف والحريق 119 — احتفظ بعنوان فندقك مكتوبًا باليابانية لتُريه لأي شخص يساعدك.",
    "noteEn": "Police is 110, ambulance & fire 119 — keep your hotel address written in Japanese to show anyone helping you."
  },
  "KR": {
    "police": "112",
    "ambulance": "119",
    "fire": "119"
  },
  "CN": {
    "police": "110",
    "ambulance": "120",
    "fire": "119"
  },
  "TH": {
    "police": "191",
    "ambulance": "1669",
    "fire": "199",
    "extraLabelAr": "شرطة السياحة",
    "extraLabelEn": "Tourist police",
    "extraNumber": "1155"
  },
  "ID": {
    "police": "110",
    "ambulance": "118",
    "fire": "113"
  },
  "MY": {
    "police": "999",
    "ambulance": "999",
    "fire": "999"
  },
  "SG": {
    "police": "999",
    "ambulance": "995",
    "fire": "995"
  },
  "IN": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "PK": {
    "police": "15",
    "ambulance": "115",
    "fire": "16"
  },
  "AU": {
    "police": "000",
    "ambulance": "000",
    "fire": "000"
  },
  "NZ": {
    "police": "111",
    "ambulance": "111",
    "fire": "111"
  },
  "ZA": {
    "police": "10111",
    "ambulance": "10177",
    "fire": "112"
  },
  "KE": {
    "police": "999",
    "ambulance": "999",
    "fire": "999"
  },
  "NG": {
    "police": "112",
    "ambulance": "112",
    "fire": "112"
  },
  "MV": {
    "police": "119",
    "ambulance": "102",
    "fire": "118"
  }
};

export function emergencyFor(code: string): EmergencyEntry | null {
  return EMERGENCY_DATA[code.toUpperCase()] ?? null;
}

// Safety tips shown under the emergency numbers — verbatim from the preview's
// renderEmbassy() (same 6 tips, Arabic + English).
export const SAFETY_TIPS_AR: string[] = [
  'صوّر جواز سفرك واحتفظ بنسخة على هاتفك وسحابتك — واترك الأصل في خزنة الفندق.',
  'شارك موقعك المباشر مع شخص تثق به عند التنقل ليلًا أو بين المدن.',
  'احتفظ بعنوان فندقك مكتوبًا بلغة البلد لتُريه لسائق التاكسي أو أي مساعد.',
  'لا تحمل كل نقودك في مكان واحد — وزّعها بين المحفظة والحقيبة والفندق.',
  'تأمين السفر الطبي ينقذك من فواتير إسعاف باهظة في دول كثيرة — لا تسافر بدونه.',
  'اتفق على سعر التاكسي قبل الركوب أو أصرّ على العدّاد، ولا تركب سيارة غير مرخّصة.',
];

export const SAFETY_TIPS_EN: string[] = [
  'Photograph your passport and keep a copy on your phone and cloud — leave the original in the hotel safe.',
  'Share your live location with someone you trust when moving at night or between cities.',
  'Keep your hotel address written in the local language to show a taxi driver or helper.',
  'Never carry all your money in one place — split it between wallet, bag and hotel.',
  'Medical travel insurance saves you from huge ambulance bills in many countries — never travel without it.',
  'Agree the taxi fare before riding or insist on the meter, and never take an unlicensed car.',
];
