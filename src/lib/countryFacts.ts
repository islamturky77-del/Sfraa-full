// Static country facts (capital, currency, languages, calling code, timezone).
// Generated 2026-12-25 from world-countries (ODbL) + countries-and-timezones
// (MIT) reference data; Arabic capital names for major destinations.
// Used as fallback when the DB row has NULL facts — never invented values.

export interface CountryFacts {
  capital: string | null;
  currency: string | null;
  currencySymbol: string | null;
  languages: string[];
  callingCode: string | null;
  timezone: string | null;
}

export const COUNTRY_FACTS: Record<string, CountryFacts> = {
 "AF": {
  "capital": "Kabul",
  "currency": "AFN",
  "currencySymbol": "؋",
  "languages": [
   "الدارية",
   "البشتو",
   "التركمانية"
  ],
  "callingCode": "+93",
  "timezone": "UTC+4:30"
 },
 "AL": {
  "capital": "تيرانا",
  "currency": "ALL",
  "currencySymbol": "L",
  "languages": [
   "الألبانية"
  ],
  "callingCode": "+355",
  "timezone": "UTC+1"
 },
 "DZ": {
  "capital": "الجزائر",
  "currency": "DZD",
  "currencySymbol": "د.ج",
  "languages": [
   "العربية"
  ],
  "callingCode": "+213",
  "timezone": "UTC+1"
 },
 "AD": {
  "capital": "أندورا لا فيلا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الكتالانية"
  ],
  "callingCode": "+376",
  "timezone": "UTC+1"
 },
 "AO": {
  "capital": "لواندا",
  "currency": "AOA",
  "currencySymbol": "Kz",
  "languages": [
   "البرتغالية"
  ],
  "callingCode": "+244",
  "timezone": "UTC+1"
 },
 "AG": {
  "capital": "Saint John's",
  "currency": "XCD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1268",
  "timezone": "UTC-4"
 },
 "AR": {
  "capital": "بوينس آيرس",
  "currency": "ARS",
  "currencySymbol": "$",
  "languages": [
   "الغوارانية",
   "الإسبانية"
  ],
  "callingCode": "+54",
  "timezone": "UTC-3"
 },
 "AM": {
  "capital": "يريفان",
  "currency": "AMD",
  "currencySymbol": "֏",
  "languages": [
   "الأرمنية"
  ],
  "callingCode": "+374",
  "timezone": "UTC+4"
 },
 "AU": {
  "capital": "كانبرا",
  "currency": "AUD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+61",
  "timezone": "UTC+10 إلى UTC+8"
 },
 "AT": {
  "capital": "فيينا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "bar"
  ],
  "callingCode": "+43",
  "timezone": "UTC+1"
 },
 "AZ": {
  "capital": "باكو",
  "currency": "AZN",
  "currencySymbol": "₼",
  "languages": [
   "الأذربيجانية",
   "الروسية"
  ],
  "callingCode": "+994",
  "timezone": "UTC+4"
 },
 "BS": {
  "capital": "ناساو",
  "currency": "BSD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1242",
  "timezone": "UTC-5"
 },
 "BH": {
  "capital": "المنامة",
  "currency": "BHD",
  "currencySymbol": ".د.ب",
  "languages": [
   "العربية"
  ],
  "callingCode": "+973",
  "timezone": "UTC+3"
 },
 "BD": {
  "capital": "دكا",
  "currency": "BDT",
  "currencySymbol": "৳",
  "languages": [
   "البنغالية"
  ],
  "callingCode": "+880",
  "timezone": "UTC+6"
 },
 "BB": {
  "capital": "Bridgetown",
  "currency": "BBD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1246",
  "timezone": "UTC-4"
 },
 "BY": {
  "capital": "Minsk",
  "currency": "BYN",
  "currencySymbol": "Br",
  "languages": [
   "البيلاروسية",
   "الروسية"
  ],
  "callingCode": "+375",
  "timezone": "UTC+3"
 },
 "BE": {
  "capital": "بروكسل",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الألمانية",
   "الفرنسية",
   "الهولندية"
  ],
  "callingCode": "+32",
  "timezone": "UTC+1"
 },
 "BZ": {
  "capital": "Belmopan",
  "currency": "BZD",
  "currencySymbol": "$",
  "languages": [
   "bjz",
   "الإنجليزية",
   "الإسبانية"
  ],
  "callingCode": "+501",
  "timezone": "UTC-6"
 },
 "BJ": {
  "capital": "Porto-Novo",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+229",
  "timezone": "UTC+1"
 },
 "BT": {
  "capital": "Thimphu",
  "currency": "BTN",
  "currencySymbol": "Nu.",
  "languages": [
   "دزونكا"
  ],
  "callingCode": "+975",
  "timezone": "UTC+6"
 },
 "BO": {
  "capital": "لاباز",
  "currency": "BOB",
  "currencySymbol": "Bs.",
  "languages": [
   "الأيمارا",
   "الغوارانية",
   "كيشوا"
  ],
  "callingCode": "+591",
  "timezone": "UTC-4"
 },
 "BA": {
  "capital": "سراييفو",
  "currency": "BAM",
  "currencySymbol": "KM",
  "languages": [
   "البوسنية",
   "الكرواتية",
   "الصربية"
  ],
  "callingCode": "+387",
  "timezone": "UTC+1"
 },
 "BW": {
  "capital": "Gaborone",
  "currency": "BWP",
  "currencySymbol": "P",
  "languages": [
   "الإنجليزية",
   "التسوانية"
  ],
  "callingCode": "+267",
  "timezone": "UTC+2"
 },
 "BR": {
  "capital": "برازيليا",
  "currency": "BRL",
  "currencySymbol": "R$",
  "languages": [
   "البرتغالية"
  ],
  "callingCode": "+55",
  "timezone": "UTC-3 إلى UTC-2"
 },
 "BN": {
  "capital": "Bandar Seri Begawan",
  "currency": "BND",
  "currencySymbol": "$",
  "languages": [
   "الماليزية"
  ],
  "callingCode": "+673",
  "timezone": "UTC+8"
 },
 "BG": {
  "capital": "صوفيا",
  "currency": "BGN",
  "currencySymbol": "лв",
  "languages": [
   "البلغارية"
  ],
  "callingCode": "+359",
  "timezone": "UTC+2"
 },
 "BF": {
  "capital": "Ouagadougou",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+226",
  "timezone": "UTC+0"
 },
 "BI": {
  "capital": "Gitega",
  "currency": "BIF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية",
   "الرندي"
  ],
  "callingCode": "+257",
  "timezone": "UTC+2"
 },
 "KH": {
  "capital": "بنوم بنه",
  "currency": "KHR",
  "currencySymbol": "៛",
  "languages": [
   "الخميرية"
  ],
  "callingCode": "+855",
  "timezone": "UTC+7"
 },
 "CM": {
  "capital": "ياوندي",
  "currency": "XAF",
  "currencySymbol": "Fr",
  "languages": [
   "الإنجليزية",
   "الفرنسية"
  ],
  "callingCode": "+237",
  "timezone": "UTC+1"
 },
 "CA": {
  "capital": "أوتاوا",
  "currency": "CAD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "الفرنسية"
  ],
  "callingCode": "+1",
  "timezone": "UTC-7 إلى UTC-3:30"
 },
 "CV": {
  "capital": "Praia",
  "currency": "CVE",
  "currencySymbol": "Esc",
  "languages": [
   "البرتغالية"
  ],
  "callingCode": "+238",
  "timezone": "UTC-1"
 },
 "CF": {
  "capital": "Bangui",
  "currency": "XAF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية",
   "السانجو"
  ],
  "callingCode": "+236",
  "timezone": "UTC+1"
 },
 "TD": {
  "capital": "N'Djamena",
  "currency": "XAF",
  "currencySymbol": "Fr",
  "languages": [
   "العربية",
   "الفرنسية"
  ],
  "callingCode": "+235",
  "timezone": "UTC+1"
 },
 "CL": {
  "capital": "سانتياغو",
  "currency": "CLP",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+56",
  "timezone": "UTC-3 إلى UTC-6"
 },
 "CN": {
  "capital": "بكين",
  "currency": "CNY",
  "currencySymbol": "¥",
  "languages": [
   "الصينية"
  ],
  "callingCode": "+86",
  "timezone": "UTC+8 إلى UTC+6"
 },
 "CO": {
  "capital": "بوغوتا",
  "currency": "COP",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+57",
  "timezone": "UTC-5"
 },
 "KM": {
  "capital": "موروني",
  "currency": "KMF",
  "currencySymbol": "Fr",
  "languages": [
   "العربية",
   "الفرنسية",
   "zdj"
  ],
  "callingCode": "+269",
  "timezone": "UTC+3"
 },
 "CG": {
  "capital": "Brazzaville",
  "currency": "XAF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية",
   "الكونغو",
   "اللينجالا"
  ],
  "callingCode": "+242",
  "timezone": "UTC+1"
 },
 "CD": {
  "capital": "Kinshasa",
  "currency": "CDF",
  "currencySymbol": "FC",
  "languages": [
   "الفرنسية",
   "الكونغو",
   "اللينجالا"
  ],
  "callingCode": "+243",
  "timezone": "UTC+1 إلى UTC+2"
 },
 "CR": {
  "capital": "سان خوسيه",
  "currency": "CRC",
  "currencySymbol": "₡",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+506",
  "timezone": "UTC-6"
 },
 "HR": {
  "capital": "زغرب",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الكرواتية"
  ],
  "callingCode": "+385",
  "timezone": "UTC+1"
 },
 "CU": {
  "capital": "هافانا",
  "currency": "CUC",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+53",
  "timezone": "UTC-5"
 },
 "CY": {
  "capital": "نيقوسيا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "اليونانية",
   "التركية"
  ],
  "callingCode": "+357",
  "timezone": "UTC+2"
 },
 "CZ": {
  "capital": "براغ",
  "currency": "CZK",
  "currencySymbol": "Kč",
  "languages": [
   "التشيكية",
   "السلوفاكية"
  ],
  "callingCode": "+420",
  "timezone": "UTC+1"
 },
 "DK": {
  "capital": "كوبنهاغن",
  "currency": "DKK",
  "currencySymbol": "kr",
  "languages": [
   "الدانمركية"
  ],
  "callingCode": "+45",
  "timezone": "UTC+1"
 },
 "DJ": {
  "capital": "جيبوتي",
  "currency": "DJF",
  "currencySymbol": "Fr",
  "languages": [
   "العربية",
   "الفرنسية"
  ],
  "callingCode": "+253",
  "timezone": "UTC+3"
 },
 "DM": {
  "capital": "Roseau",
  "currency": "XCD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1767",
  "timezone": "UTC-4"
 },
 "DO": {
  "capital": "سانتو دومينغو",
  "currency": "DOP",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+1",
  "timezone": "UTC-4"
 },
 "EC": {
  "capital": "كيتو",
  "currency": "USD",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+593",
  "timezone": "UTC-5 إلى UTC-6"
 },
 "EG": {
  "capital": "القاهرة",
  "currency": "EGP",
  "currencySymbol": "£",
  "languages": [
   "العربية"
  ],
  "callingCode": "+20",
  "timezone": "UTC+2"
 },
 "SV": {
  "capital": "San Salvador",
  "currency": "USD",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+503",
  "timezone": "UTC-6"
 },
 "GQ": {
  "capital": "Malabo",
  "currency": "XAF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية",
   "البرتغالية",
   "الإسبانية"
  ],
  "callingCode": "+240",
  "timezone": "UTC+1"
 },
 "ER": {
  "capital": "Asmara",
  "currency": "ERN",
  "currencySymbol": "Nfk",
  "languages": [
   "العربية",
   "الإنجليزية",
   "التغرينية"
  ],
  "callingCode": "+291",
  "timezone": "UTC+3"
 },
 "EE": {
  "capital": "تالين",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإستونية"
  ],
  "callingCode": "+372",
  "timezone": "UTC+2"
 },
 "SZ": {
  "capital": "Lobamba",
  "currency": "SZL",
  "currencySymbol": "L",
  "languages": [
   "الإنجليزية",
   "السواتي"
  ],
  "callingCode": "+268",
  "timezone": "UTC+2"
 },
 "ET": {
  "capital": "أديس أبابا",
  "currency": "ETB",
  "currencySymbol": "Br",
  "languages": [
   "الأمهرية"
  ],
  "callingCode": "+251",
  "timezone": "UTC+3"
 },
 "FJ": {
  "capital": "سوفا",
  "currency": "FJD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "الفيجية",
   "hif"
  ],
  "callingCode": "+679",
  "timezone": "UTC+12"
 },
 "FI": {
  "capital": "هلسنكي",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الفنلندية",
   "السويدية"
  ],
  "callingCode": "+358",
  "timezone": "UTC+2"
 },
 "FR": {
  "capital": "باريس",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+33",
  "timezone": "UTC+1"
 },
 "GA": {
  "capital": "Libreville",
  "currency": "XAF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+241",
  "timezone": "UTC+1"
 },
 "GM": {
  "capital": "Banjul",
  "currency": "GMD",
  "currencySymbol": "D",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+220",
  "timezone": "UTC+0"
 },
 "GE": {
  "capital": "تبليسي",
  "currency": "GEL",
  "currencySymbol": "₾",
  "languages": [
   "الجورجية"
  ],
  "callingCode": "+995",
  "timezone": "UTC+4"
 },
 "DE": {
  "capital": "برلين",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الألمانية"
  ],
  "callingCode": "+49",
  "timezone": "UTC+1"
 },
 "GH": {
  "capital": "أكرا",
  "currency": "GHS",
  "currencySymbol": "₵",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+233",
  "timezone": "UTC+0"
 },
 "GR": {
  "capital": "أثينا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "اليونانية"
  ],
  "callingCode": "+30",
  "timezone": "UTC+2"
 },
 "GD": {
  "capital": "St. George's",
  "currency": "XCD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1473",
  "timezone": "UTC-4"
 },
 "GT": {
  "capital": "غواتيمالا سيتي",
  "currency": "GTQ",
  "currencySymbol": "Q",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+502",
  "timezone": "UTC-6"
 },
 "GN": {
  "capital": "Conakry",
  "currency": "GNF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+224",
  "timezone": "UTC+0"
 },
 "GW": {
  "capital": "Bissau",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "البرتغالية",
   "pov"
  ],
  "callingCode": "+245",
  "timezone": "UTC+0"
 },
 "GY": {
  "capital": "Georgetown",
  "currency": "GYD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+592",
  "timezone": "UTC-4"
 },
 "HT": {
  "capital": "Port-au-Prince",
  "currency": "HTG",
  "currencySymbol": "G",
  "languages": [
   "الفرنسية",
   "الكريولية الهايتية"
  ],
  "callingCode": "+509",
  "timezone": "UTC-5"
 },
 "HN": {
  "capital": "Tegucigalpa",
  "currency": "HNL",
  "currencySymbol": "L",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+504",
  "timezone": "UTC-6"
 },
 "HU": {
  "capital": "بودابست",
  "currency": "HUF",
  "currencySymbol": "Ft",
  "languages": [
   "الهنغارية"
  ],
  "callingCode": "+36",
  "timezone": "UTC+1"
 },
 "IS": {
  "capital": "ريكيافيك",
  "currency": "ISK",
  "currencySymbol": "kr",
  "languages": [
   "الأيسلندية"
  ],
  "callingCode": "+354",
  "timezone": "UTC+0"
 },
 "IN": {
  "capital": "نيودلهي",
  "currency": "INR",
  "currencySymbol": "₹",
  "languages": [
   "الإنجليزية",
   "الهندية",
   "التاميلية"
  ],
  "callingCode": "+91",
  "timezone": "UTC+5:30"
 },
 "ID": {
  "capital": "جاكرتا",
  "currency": "IDR",
  "currencySymbol": "Rp",
  "languages": [
   "الإندونيسية"
  ],
  "callingCode": "+62",
  "timezone": "UTC+7 إلى UTC+8"
 },
 "IR": {
  "capital": "طهران",
  "currency": "IRR",
  "currencySymbol": "﷼",
  "languages": [
   "الفارسية"
  ],
  "callingCode": "+98",
  "timezone": "UTC+3:30"
 },
 "IQ": {
  "capital": "بغداد",
  "currency": "IQD",
  "currencySymbol": "ع.د",
  "languages": [
   "العربية",
   "الآرامية",
   "السورانية الكردية"
  ],
  "callingCode": "+964",
  "timezone": "UTC+3"
 },
 "IE": {
  "capital": "دبلن",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإنجليزية",
   "الأيرلندية"
  ],
  "callingCode": "+353",
  "timezone": "UTC+0"
 },
 "IL": {
  "capital": "Jerusalem",
  "currency": "ILS",
  "currencySymbol": "₪",
  "languages": [
   "العربية",
   "العبرية"
  ],
  "callingCode": "+972",
  "timezone": "UTC+2"
 },
 "IT": {
  "capital": "روما",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإيطالية"
  ],
  "callingCode": "+39",
  "timezone": "UTC+1"
 },
 "JM": {
  "capital": "كينغستون",
  "currency": "JMD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "jam"
  ],
  "callingCode": "+1876",
  "timezone": "UTC-5"
 },
 "JP": {
  "capital": "طوكيو",
  "currency": "JPY",
  "currencySymbol": "¥",
  "languages": [
   "اليابانية"
  ],
  "callingCode": "+81",
  "timezone": "UTC+9"
 },
 "JO": {
  "capital": "عمّان",
  "currency": "JOD",
  "currencySymbol": "د.ا",
  "languages": [
   "العربية"
  ],
  "callingCode": "+962",
  "timezone": "UTC+3"
 },
 "KZ": {
  "capital": "أستانا",
  "currency": "KZT",
  "currencySymbol": "₸",
  "languages": [
   "الكازاخستانية",
   "الروسية"
  ],
  "callingCode": "+7",
  "timezone": "UTC+5"
 },
 "KE": {
  "capital": "نيروبي",
  "currency": "KES",
  "currencySymbol": "Sh",
  "languages": [
   "الإنجليزية",
   "السواحلية"
  ],
  "callingCode": "+254",
  "timezone": "UTC+3"
 },
 "KI": {
  "capital": "South Tarawa",
  "currency": "AUD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "لغة أهل جبل طارق"
  ],
  "callingCode": "+686",
  "timezone": "UTC+13 إلى UTC+12"
 },
 "KP": {
  "capital": "Pyongyang",
  "currency": "KPW",
  "currencySymbol": "₩",
  "languages": [
   "الكورية"
  ],
  "callingCode": "+850",
  "timezone": "UTC+9"
 },
 "KR": {
  "capital": "سول",
  "currency": "KRW",
  "currencySymbol": "₩",
  "languages": [
   "الكورية"
  ],
  "callingCode": "+82",
  "timezone": "UTC+9"
 },
 "KW": {
  "capital": "مدينة الكويت",
  "currency": "KWD",
  "currencySymbol": "د.ك",
  "languages": [
   "العربية"
  ],
  "callingCode": "+965",
  "timezone": "UTC+3"
 },
 "KG": {
  "capital": "Bishkek",
  "currency": "KGS",
  "currencySymbol": "с",
  "languages": [
   "القيرغيزية",
   "الروسية"
  ],
  "callingCode": "+996",
  "timezone": "UTC+6"
 },
 "LA": {
  "capital": "فيينتيان",
  "currency": "LAK",
  "currencySymbol": "₭",
  "languages": [
   "اللاوية"
  ],
  "callingCode": "+856",
  "timezone": "UTC+7"
 },
 "LV": {
  "capital": "ريغا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "اللاتفية"
  ],
  "callingCode": "+371",
  "timezone": "UTC+2"
 },
 "LB": {
  "capital": "بيروت",
  "currency": "LBP",
  "currencySymbol": "ل.ل",
  "languages": [
   "العربية",
   "الفرنسية"
  ],
  "callingCode": "+961",
  "timezone": "UTC+2"
 },
 "LS": {
  "capital": "Maseru",
  "currency": "LSL",
  "currencySymbol": "L",
  "languages": [
   "الإنجليزية",
   "السوتو الجنوبية"
  ],
  "callingCode": "+266",
  "timezone": "UTC+2"
 },
 "LR": {
  "capital": "Monrovia",
  "currency": "LRD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+231",
  "timezone": "UTC+0"
 },
 "LY": {
  "capital": "طرابلس",
  "currency": "LYD",
  "currencySymbol": "ل.د",
  "languages": [
   "العربية"
  ],
  "callingCode": "+218",
  "timezone": "UTC+2"
 },
 "LI": {
  "capital": "Vaduz",
  "currency": "CHF",
  "currencySymbol": "Fr",
  "languages": [
   "الألمانية"
  ],
  "callingCode": "+423",
  "timezone": "UTC+1"
 },
 "LT": {
  "capital": "فيلنيوس",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الليتوانية"
  ],
  "callingCode": "+370",
  "timezone": "UTC+2"
 },
 "LU": {
  "capital": "لوكسمبورغ",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الألمانية",
   "الفرنسية",
   "اللكسمبورغية"
  ],
  "callingCode": "+352",
  "timezone": "UTC+1"
 },
 "MG": {
  "capital": "أنتاناناريفو",
  "currency": "MGA",
  "currencySymbol": "Ar",
  "languages": [
   "الفرنسية",
   "الملغاشي"
  ],
  "callingCode": "+261",
  "timezone": "UTC+3"
 },
 "MW": {
  "capital": "Lilongwe",
  "currency": "MWK",
  "currencySymbol": "MK",
  "languages": [
   "الإنجليزية",
   "النيانجا"
  ],
  "callingCode": "+265",
  "timezone": "UTC+2"
 },
 "MY": {
  "capital": "كوالالمبور",
  "currency": "MYR",
  "currencySymbol": "RM",
  "languages": [
   "الإنجليزية",
   "الماليزية"
  ],
  "callingCode": "+60",
  "timezone": "UTC+8"
 },
 "MV": {
  "capital": "ماليه",
  "currency": "MVR",
  "currencySymbol": ".ރ",
  "languages": [
   "المالديفية"
  ],
  "callingCode": "+960",
  "timezone": "UTC+5"
 },
 "ML": {
  "capital": "Bamako",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+223",
  "timezone": "UTC+0"
 },
 "MT": {
  "capital": "فاليتا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإنجليزية",
   "المالطية"
  ],
  "callingCode": "+356",
  "timezone": "UTC+1"
 },
 "MH": {
  "capital": "Majuro",
  "currency": "USD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "المارشالية"
  ],
  "callingCode": "+692",
  "timezone": "UTC+12"
 },
 "MR": {
  "capital": "نواكشوط",
  "currency": "MRU",
  "currencySymbol": "UM",
  "languages": [
   "العربية"
  ],
  "callingCode": "+222",
  "timezone": "UTC+0"
 },
 "MU": {
  "capital": "بورت لويس",
  "currency": "MUR",
  "currencySymbol": "₨",
  "languages": [
   "الإنجليزية",
   "الفرنسية",
   "المورسيانية"
  ],
  "callingCode": "+230",
  "timezone": "UTC+4"
 },
 "MX": {
  "capital": "مكسيكو سيتي",
  "currency": "MXN",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+52",
  "timezone": "UTC-6 إلى UTC-8"
 },
 "FM": {
  "capital": "Palikir",
  "currency": null,
  "currencySymbol": null,
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+691",
  "timezone": "UTC+11 إلى UTC+10"
 },
 "MD": {
  "capital": "Chișinău",
  "currency": "MDL",
  "currencySymbol": "L",
  "languages": [
   "الرومانية"
  ],
  "callingCode": "+373",
  "timezone": "UTC+2"
 },
 "MC": {
  "capital": "موناكو",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+377",
  "timezone": "UTC+1"
 },
 "MN": {
  "capital": "Ulan Bator",
  "currency": "MNT",
  "currencySymbol": "₮",
  "languages": [
   "المنغولية"
  ],
  "callingCode": "+976",
  "timezone": "UTC+7 إلى UTC+8"
 },
 "ME": {
  "capital": "بودغوريتسا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الصربية (الجبل الأسود)"
  ],
  "callingCode": "+382",
  "timezone": "UTC+1"
 },
 "MA": {
  "capital": "الرباط",
  "currency": "MAD",
  "currencySymbol": "د.م.",
  "languages": [
   "العربية",
   "ber"
  ],
  "callingCode": "+212",
  "timezone": "UTC+0"
 },
 "MZ": {
  "capital": "مابوتو",
  "currency": "MZN",
  "currencySymbol": "MT",
  "languages": [
   "البرتغالية"
  ],
  "callingCode": "+258",
  "timezone": "UTC+2"
 },
 "MM": {
  "capital": "نايبيداو",
  "currency": "MMK",
  "currencySymbol": "Ks",
  "languages": [
   "البورمية"
  ],
  "callingCode": "+95",
  "timezone": "UTC+6:30"
 },
 "NA": {
  "capital": "Windhoek",
  "currency": "NAD",
  "currencySymbol": "$",
  "languages": [
   "الأفريقانية",
   "الألمانية",
   "الإنجليزية"
  ],
  "callingCode": "+264",
  "timezone": "UTC+2"
 },
 "NR": {
  "capital": "Yaren",
  "currency": "AUD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "النورو"
  ],
  "callingCode": "+674",
  "timezone": "UTC+12"
 },
 "NP": {
  "capital": "كاتماندو",
  "currency": "NPR",
  "currencySymbol": "₨",
  "languages": [
   "النيبالية"
  ],
  "callingCode": "+977",
  "timezone": "UTC+5:45"
 },
 "NL": {
  "capital": "أمستردام",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الهولندية"
  ],
  "callingCode": "+31",
  "timezone": "UTC+1"
 },
 "NZ": {
  "capital": "ويلينغتون",
  "currency": "NZD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "الماورية",
   "nzs"
  ],
  "callingCode": "+64",
  "timezone": "UTC+12 إلى UTC+12:45"
 },
 "NI": {
  "capital": "Managua",
  "currency": "NIO",
  "currencySymbol": "C$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+505",
  "timezone": "UTC-6"
 },
 "NE": {
  "capital": "Niamey",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+227",
  "timezone": "UTC+1"
 },
 "NG": {
  "capital": "أبوجا",
  "currency": "NGN",
  "currencySymbol": "₦",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+234",
  "timezone": "UTC+1"
 },
 "MK": {
  "capital": "سكوبيه",
  "currency": "MKD",
  "currencySymbol": "den",
  "languages": [
   "المقدونية"
  ],
  "callingCode": "+389",
  "timezone": "UTC+1"
 },
 "NO": {
  "capital": "أوسلو",
  "currency": "NOK",
  "currencySymbol": "kr",
  "languages": [
   "النرويجية نينورسك",
   "النرويجية بوكمال",
   "smi"
  ],
  "callingCode": "+47",
  "timezone": "UTC+1"
 },
 "OM": {
  "capital": "مسقط",
  "currency": "OMR",
  "currencySymbol": "ر.ع.",
  "languages": [
   "العربية"
  ],
  "callingCode": "+968",
  "timezone": "UTC+4"
 },
 "PK": {
  "capital": "إسلام آباد",
  "currency": "PKR",
  "currencySymbol": "₨",
  "languages": [
   "الإنجليزية",
   "الأوردية"
  ],
  "callingCode": "+92",
  "timezone": "UTC+5"
 },
 "PW": {
  "capital": "Ngerulmud",
  "currency": "USD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "البالوان"
  ],
  "callingCode": "+680",
  "timezone": "UTC+9"
 },
 "PS": {
  "capital": "القدس",
  "currency": "EGP",
  "currencySymbol": "E£",
  "languages": [
   "العربية"
  ],
  "callingCode": "+970",
  "timezone": "UTC+2"
 },
 "PA": {
  "capital": "بنما سيتي",
  "currency": "PAB",
  "currencySymbol": "B/.",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+507",
  "timezone": "UTC-5"
 },
 "PG": {
  "capital": "بورت مورسبي",
  "currency": "PGK",
  "currencySymbol": "K",
  "languages": [
   "الإنجليزية",
   "الهيري موتو",
   "التوك بيسين"
  ],
  "callingCode": "+675",
  "timezone": "UTC+11 إلى UTC+10"
 },
 "PY": {
  "capital": "أسونسيون",
  "currency": "PYG",
  "currencySymbol": "₲",
  "languages": [
   "الغوارانية",
   "الإسبانية"
  ],
  "callingCode": "+595",
  "timezone": "UTC-3"
 },
 "PE": {
  "capital": "ليما",
  "currency": "PEN",
  "currencySymbol": "S/.",
  "languages": [
   "الأيمارا",
   "كيشوا",
   "الإسبانية"
  ],
  "callingCode": "+51",
  "timezone": "UTC-5"
 },
 "PH": {
  "capital": "مانيلا",
  "currency": "PHP",
  "currencySymbol": "₱",
  "languages": [
   "الإنجليزية",
   "الفلبينية"
  ],
  "callingCode": "+63",
  "timezone": "UTC+8"
 },
 "PL": {
  "capital": "وارسو",
  "currency": "PLN",
  "currencySymbol": "zł",
  "languages": [
   "البولندية"
  ],
  "callingCode": "+48",
  "timezone": "UTC+1"
 },
 "PT": {
  "capital": "لشبونة",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "البرتغالية"
  ],
  "callingCode": "+351",
  "timezone": "UTC-1 إلى UTC+0"
 },
 "QA": {
  "capital": "الدوحة",
  "currency": "QAR",
  "currencySymbol": "ر.ق",
  "languages": [
   "العربية"
  ],
  "callingCode": "+974",
  "timezone": "UTC+3"
 },
 "RO": {
  "capital": "بوخارست",
  "currency": "RON",
  "currencySymbol": "lei",
  "languages": [
   "الرومانية"
  ],
  "callingCode": "+40",
  "timezone": "UTC+2"
 },
 "RU": {
  "capital": "موسكو",
  "currency": "RUB",
  "currencySymbol": "₽",
  "languages": [
   "الروسية"
  ],
  "callingCode": "+7",
  "timezone": "UTC+12 إلى UTC+3"
 },
 "RW": {
  "capital": "كيغالي",
  "currency": "RWF",
  "currencySymbol": "Fr",
  "languages": [
   "الإنجليزية",
   "الفرنسية",
   "الكينيارواندا"
  ],
  "callingCode": "+250",
  "timezone": "UTC+2"
 },
 "KN": {
  "capital": "Basseterre",
  "currency": "XCD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1869",
  "timezone": "UTC-4"
 },
 "LC": {
  "capital": "Castries",
  "currency": "XCD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1758",
  "timezone": "UTC-4"
 },
 "VC": {
  "capital": "Kingstown",
  "currency": "XCD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1784",
  "timezone": "UTC-4"
 },
 "WS": {
  "capital": "Apia",
  "currency": "WST",
  "currencySymbol": "T",
  "languages": [
   "الإنجليزية",
   "الساموائية"
  ],
  "callingCode": "+685",
  "timezone": "UTC+13"
 },
 "SM": {
  "capital": "City of San Marino",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإيطالية"
  ],
  "callingCode": "+378",
  "timezone": "UTC+1"
 },
 "ST": {
  "capital": "São Tomé",
  "currency": "STN",
  "currencySymbol": "Db",
  "languages": [
   "البرتغالية"
  ],
  "callingCode": "+239",
  "timezone": "UTC+0"
 },
 "SA": {
  "capital": "الرياض",
  "currency": "SAR",
  "currencySymbol": "ر.س",
  "languages": [
   "العربية"
  ],
  "callingCode": "+966",
  "timezone": "UTC+3"
 },
 "SN": {
  "capital": "داكار",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+221",
  "timezone": "UTC+0"
 },
 "RS": {
  "capital": "بلغراد",
  "currency": "RSD",
  "currencySymbol": "дин.",
  "languages": [
   "الصربية"
  ],
  "callingCode": "+381",
  "timezone": "UTC+1"
 },
 "SC": {
  "capital": "فيكتوريا",
  "currency": "SCR",
  "currencySymbol": "₨",
  "languages": [
   "الفرنسية الكريولية السيشيلية",
   "الإنجليزية",
   "الفرنسية"
  ],
  "callingCode": "+248",
  "timezone": "UTC+4"
 },
 "SL": {
  "capital": "Freetown",
  "currency": "SLL",
  "currencySymbol": "Le",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+232",
  "timezone": "UTC+0"
 },
 "SG": {
  "capital": "سنغافورة",
  "currency": "SGD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "الماليزية",
   "التاميلية"
  ],
  "callingCode": "+65",
  "timezone": "UTC+8"
 },
 "SK": {
  "capital": "براتيسلافا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "السلوفاكية"
  ],
  "callingCode": "+421",
  "timezone": "UTC+1"
 },
 "SI": {
  "capital": "ليوبليانا",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "السلوفانية"
  ],
  "callingCode": "+386",
  "timezone": "UTC+1"
 },
 "SB": {
  "capital": "Honiara",
  "currency": "SBD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+677",
  "timezone": "UTC+11"
 },
 "SO": {
  "capital": "مقديشو",
  "currency": "SOS",
  "currencySymbol": "Sh",
  "languages": [
   "العربية",
   "الصومالية"
  ],
  "callingCode": "+252",
  "timezone": "UTC+3"
 },
 "ZA": {
  "capital": "بريتوريا",
  "currency": "ZAR",
  "currencySymbol": "R",
  "languages": [
   "الأفريقانية",
   "الإنجليزية",
   "النديبيل الجنوبي"
  ],
  "callingCode": "+27",
  "timezone": "UTC+2"
 },
 "SS": {
  "capital": "Juba",
  "currency": "SSP",
  "currencySymbol": "£",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+211",
  "timezone": "UTC+2"
 },
 "ES": {
  "capital": "مدريد",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+34",
  "timezone": "UTC+1 إلى UTC+0"
 },
 "LK": {
  "capital": "كولومبو",
  "currency": "LKR",
  "currencySymbol": "Rs  රු",
  "languages": [
   "السنهالية",
   "التاميلية"
  ],
  "callingCode": "+94",
  "timezone": "UTC+5:30"
 },
 "SD": {
  "capital": "الخرطوم",
  "currency": "SDG",
  "currencySymbol": "PT",
  "languages": [
   "العربية",
   "الإنجليزية"
  ],
  "callingCode": "+249",
  "timezone": "UTC+2"
 },
 "SR": {
  "capital": "Paramaribo",
  "currency": "SRD",
  "currencySymbol": "$",
  "languages": [
   "الهولندية"
  ],
  "callingCode": "+597",
  "timezone": "UTC-3"
 },
 "SE": {
  "capital": "ستوكهولم",
  "currency": "SEK",
  "currencySymbol": "kr",
  "languages": [
   "السويدية"
  ],
  "callingCode": "+46",
  "timezone": "UTC+1"
 },
 "CH": {
  "capital": "برن",
  "currency": "CHF",
  "currencySymbol": "Fr.",
  "languages": [
   "الفرنسية",
   "الألمانية السويسرية",
   "الإيطالية"
  ],
  "callingCode": "+41",
  "timezone": "UTC+1"
 },
 "SY": {
  "capital": "دمشق",
  "currency": "SYP",
  "currencySymbol": "£",
  "languages": [
   "العربية"
  ],
  "callingCode": "+963",
  "timezone": "UTC+3"
 },
 "TW": {
  "capital": "Taipei",
  "currency": "TWD",
  "currencySymbol": "$",
  "languages": [
   "الصينية"
  ],
  "callingCode": "+886",
  "timezone": "UTC+8"
 },
 "TJ": {
  "capital": "Dushanbe",
  "currency": "TJS",
  "currencySymbol": "ЅМ",
  "languages": [
   "الروسية",
   "الطاجيكية"
  ],
  "callingCode": "+992",
  "timezone": "UTC+5"
 },
 "TZ": {
  "capital": "دودوما",
  "currency": "TZS",
  "currencySymbol": "Sh",
  "languages": [
   "الإنجليزية",
   "السواحلية"
  ],
  "callingCode": "+255",
  "timezone": "UTC+3"
 },
 "TH": {
  "capital": "بانكوك",
  "currency": "THB",
  "currencySymbol": "฿",
  "languages": [
   "التايلاندية"
  ],
  "callingCode": "+66",
  "timezone": "UTC+7"
 },
 "TL": {
  "capital": "Dili",
  "currency": "USD",
  "currencySymbol": "$",
  "languages": [
   "البرتغالية",
   "التيتم"
  ],
  "callingCode": "+670",
  "timezone": "UTC+9"
 },
 "TG": {
  "capital": "Lomé",
  "currency": "XOF",
  "currencySymbol": "Fr",
  "languages": [
   "الفرنسية"
  ],
  "callingCode": "+228",
  "timezone": "UTC+0"
 },
 "TO": {
  "capital": "Nuku'alofa",
  "currency": "TOP",
  "currencySymbol": "T$",
  "languages": [
   "الإنجليزية",
   "التونغية"
  ],
  "callingCode": "+676",
  "timezone": "UTC+13"
 },
 "TT": {
  "capital": "Port of Spain",
  "currency": "TTD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1868",
  "timezone": "UTC-4"
 },
 "TN": {
  "capital": "تونس",
  "currency": "TND",
  "currencySymbol": "د.ت",
  "languages": [
   "العربية"
  ],
  "callingCode": "+216",
  "timezone": "UTC+1"
 },
 "TR": {
  "capital": "أنقرة",
  "currency": "TRY",
  "currencySymbol": "₺",
  "languages": [
   "التركية"
  ],
  "callingCode": "+90",
  "timezone": "UTC+3"
 },
 "TM": {
  "capital": "Ashgabat",
  "currency": "TMT",
  "currencySymbol": "m",
  "languages": [
   "الروسية",
   "التركمانية"
  ],
  "callingCode": "+993",
  "timezone": "UTC+5"
 },
 "TV": {
  "capital": "Funafuti",
  "currency": "AUD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية",
   "التوفالو"
  ],
  "callingCode": "+688",
  "timezone": "UTC+12"
 },
 "UG": {
  "capital": "كمبالا",
  "currency": "UGX",
  "currencySymbol": "Sh",
  "languages": [
   "الإنجليزية",
   "السواحلية"
  ],
  "callingCode": "+256",
  "timezone": "UTC+3"
 },
 "UA": {
  "capital": "كييف",
  "currency": "UAH",
  "currencySymbol": "₴",
  "languages": [
   "الأوكرانية"
  ],
  "callingCode": "+380",
  "timezone": "UTC+2 إلى UTC+3"
 },
 "AE": {
  "capital": "أبوظبي",
  "currency": "AED",
  "currencySymbol": "د.إ",
  "languages": [
   "العربية"
  ],
  "callingCode": "+971",
  "timezone": "UTC+4"
 },
 "GB": {
  "capital": "لندن",
  "currency": "GBP",
  "currencySymbol": "£",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+44",
  "timezone": "UTC+0"
 },
 "US": {
  "capital": "واشنطن",
  "currency": "USD",
  "currencySymbol": "$",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+1",
  "timezone": "UTC-10 إلى UTC-8"
 },
 "UY": {
  "capital": "مونتيفيديو",
  "currency": "UYU",
  "currencySymbol": "$",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+598",
  "timezone": "UTC-3"
 },
 "UZ": {
  "capital": "طشقند",
  "currency": "UZS",
  "currencySymbol": "so'm",
  "languages": [
   "الروسية",
   "الأوزبكية"
  ],
  "callingCode": "+998",
  "timezone": "UTC+5"
 },
 "VU": {
  "capital": "Port Vila",
  "currency": "VUV",
  "currencySymbol": "Vt",
  "languages": [
   "البيسلامية",
   "الإنجليزية",
   "الفرنسية"
  ],
  "callingCode": "+678",
  "timezone": "UTC+11"
 },
 "VA": {
  "capital": "Vatican City",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الإيطالية",
   "اللاتينية"
  ],
  "callingCode": "+3",
  "timezone": "UTC+1"
 },
 "VE": {
  "capital": "كاراكاس",
  "currency": "VES",
  "currencySymbol": "Bs.S.",
  "languages": [
   "الإسبانية"
  ],
  "callingCode": "+58",
  "timezone": "UTC-4"
 },
 "VN": {
  "capital": "هانوي",
  "currency": "VND",
  "currencySymbol": "₫",
  "languages": [
   "الفيتنامية"
  ],
  "callingCode": "+84",
  "timezone": "UTC+7"
 },
 "YE": {
  "capital": "صنعاء",
  "currency": "YER",
  "currencySymbol": "﷼",
  "languages": [
   "العربية"
  ],
  "callingCode": "+967",
  "timezone": "UTC+3"
 },
 "ZM": {
  "capital": "Lusaka",
  "currency": "ZMW",
  "currencySymbol": "ZK",
  "languages": [
   "الإنجليزية"
  ],
  "callingCode": "+260",
  "timezone": "UTC+2"
 },
 "ZW": {
  "capital": "Harare",
  "currency": "BWP",
  "currencySymbol": "P",
  "languages": [
   "bwg",
   "الإنجليزية",
   "kck"
  ],
  "callingCode": "+263",
  "timezone": "UTC+2"
 },
 "XK": {
  "capital": "Pristina",
  "currency": "EUR",
  "currencySymbol": "€",
  "languages": [
   "الألبانية",
   "الصربية"
  ],
  "callingCode": "+383",
  "timezone": null
 }
};

export const countryFactsFor = (code: string): CountryFacts | null =>
  COUNTRY_FACTS[code?.toUpperCase()] ?? null;
