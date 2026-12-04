// Transport guides, ported verbatim from the public preview
// (~/workspace/sfraa-deploy/index.html — TRANS, 18 countries, 2026-12-04).
// Prices are the preview's approximate 2025 main-city values, not live fares.
export interface TransportMode {
  icon: string;
  nameAr: string;
  nameEn: string;
  priceAr: string;
  priceEn: string;
  payAr: string;
  payEn: string;
}

export interface TransportEntry {
  modes: TransportMode[];
  warnAr: string;
  warnEn: string;
}

export const TRANSPORT_DATA: Record<string, TransportEntry> = {
  "EG": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو القاهرة (٣ خطوط)",
        "nameEn": "Cairo Metro (3 lines)",
        "priceAr": "٨–٢٠ جنيهًا حسب عدد المحطات",
        "priceEn": "EGP 8–20 by number of stations",
        "payAr": "كاش أو كارت من شباك التذاكر",
        "payEn": "Cash or card at the ticket window"
      },
      {
        "icon": "🚕",
        "nameAr": "أوبر / كريم / ديدي",
        "nameEn": "Uber / Careem / DiDi",
        "priceAr": "داخل المدينة نحو ٤٠–١٢٠ جنيهًا",
        "priceEn": "Around EGP 40–120 inside the city",
        "payAr": "كاش أو كارت داخل التطبيق",
        "payEn": "Cash or card in the app"
      },
      {
        "icon": "🚌",
        "nameAr": "ميكروباص وأتوبيسات النقل العام",
        "nameEn": "Microbus & public buses",
        "priceAr": "٥–١٥ جنيهًا للمشوار",
        "priceEn": "EGP 5–15 per ride",
        "payAr": "كاش فقط — جهّز فكة",
        "payEn": "Cash only — keep small notes"
      },
      {
        "icon": "⛴️",
        "nameAr": "فلوكة في النيل (القاهرة وأسوان)",
        "nameEn": "Nile felucca (Cairo & Aswan)",
        "priceAr": "الساعة الجماعية تبدأ من ١٥٠ جنيهًا",
        "priceEn": "A shared hour starts around EGP 150",
        "payAr": "كاش بعد الاتفاق المسبق",
        "payEn": "Cash after agreeing first"
      }
    ],
    "warnAr": "إوعى تركب تاكسي أبيض من قدام المطار أو الفندق من غير اتفاق على السعر أو تشغيل العدّاد — اتفق قبل ما تتحرك.",
    "warnEn": "Never take a white taxi outside the airport or hotel without agreeing the fare or insisting on the meter first."
  },
  "JP": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو طوكيو وخطوط JR",
        "nameEn": "Tokyo Metro & JR lines",
        "priceAr": "١٨٠–٣٢٠ ينًا للمشوار داخل المدينة",
        "priceEn": "¥180–320 per ride in the city",
        "payAr": "بطاقة Suica أو Pasmo الذكية — تُشحن وتُمرر",
        "payEn": "Suica/Pasmo IC card — top up and tap"
      },
      {
        "icon": "🚕",
        "nameAr": "تاكسي رسمي",
        "nameEn": "Official taxi",
        "priceAr": "فتح العدّاد نحو ٥٠٠ ين + ١٠٠ ين كل ٢٥٥م",
        "priceEn": "About ¥500 flag fall + ¥100 per 255m",
        "payAr": "كارت أو كاش",
        "payEn": "Card or cash"
      },
      {
        "icon": "🚌",
        "nameAr": "حافلات المدينة",
        "nameEn": "City buses",
        "priceAr": "سعر موحد نحو ٢١٠–٢٣٠ ينًا",
        "priceEn": "Flat fare around ¥210–230",
        "payAr": "بطاقة IC أو فكة دقيقة",
        "payEn": "IC card or exact change"
      }
    ],
    "warnAr": "إوعى تتكلم في التليفون أو تأكل جوه المترو — مخالفة اجتماعية كبيرة في اليابان، والتزم بطابور الصعود.",
    "warnEn": "Never talk on the phone or eat on the metro — a serious social offence in Japan; queue properly to board."
  },
  "FR": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو باريس (١٤ خطًا)",
        "nameEn": "Paris Metro (14 lines)",
        "priceAr": "التذكرة ٢٫١٥ يورو — أو بطاقة Navigo أسبوعية",
        "priceEn": "€2.15 per ticket — or a weekly Navigo pass",
        "payAr": "كارت أو تطبيق أو كاش من الماكينات",
        "payEn": "Card, app or cash at machines"
      },
      {
        "icon": "🚕",
        "nameAr": "تاكسي وVTC (أوبر وبولت)",
        "nameEn": "Taxi & ride-hailing (Uber, Bolt)",
        "priceAr": "داخل المدينة نحو ١٥–٣٥ يورو",
        "priceEn": "Around €15–35 inside the city",
        "payAr": "كارت داخل التطبيق غالبًا",
        "payEn": "Usually card in the app"
      }
    ],
    "warnAr": "إوعى تشتري تذاكر مترو من باعة الشارع قدام المحطات — تذاكر مزيفة أو مستعملة، وغرامة الركوب بدون تذكرة ٥٠ يورو.",
    "warnEn": "Never buy metro tickets from street sellers outside stations — fakes or used tickets; the fine for riding without one is €50."
  },
  "IT": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو وترام روما — تذكرة BIT",
        "nameEn": "Rome metro & tram — BIT ticket",
        "priceAr": "١٫٥٠ يورو لـ ١٠٠ دقيقة تنقّل",
        "priceEn": "€1.50 for 100 minutes of travel",
        "payAr": "كارت لا تلامسي أو تطبيق أو كاش",
        "payEn": "Contactless card, app or cash"
      },
      {
        "icon": "🚕",
        "nameAr": "تاكسي أبيض رسمي",
        "nameEn": "Official white taxi",
        "priceAr": "فتح العدّاد ٣ يورو نهارًا داخل المدينة",
        "priceEn": "€3 daytime flag fall in the city",
        "payAr": "كارت أو كاش — اطلب العدّاد",
        "payEn": "Card or cash — ask for the meter"
      }
    ],
    "warnAr": "إوعى تنسى تختم (تفعّل) تذكرتك أول ما تركب — الركوب بتذكرة غير مفعّلة غرامته زي الركوب من غير تذكرة.",
    "warnEn": "Never forget to validate your ticket when you board — an unvalidated ticket is fined like having none."
  },
  "GR": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو أثينا",
        "nameEn": "Athens Metro",
        "priceAr": "١٫٢٠ يورو لـ ٩٠ دقيقة",
        "priceEn": "€1.20 for 90 minutes",
        "payAr": "بطاقة ATH.ENA أو كارت لا تلامسي",
        "payEn": "ATH.ENA card or contactless"
      },
      {
        "icon": "⛴️",
        "nameAr": "عبّارات الجزر (بيرايوس – سانتوريني)",
        "nameEn": "Island ferries (Piraeus – Santorini)",
        "priceAr": "نحو ٤٥–٨٥ يورو حسب السرعة والموسم",
        "priceEn": "About €45–85 by speed and season",
        "payAr": "حجز أونلاين بالكارت أرخص غالبًا",
        "payEn": "Booking online by card is usually cheaper"
      }
    ],
    "warnAr": "إوعى تعتمد على آخر عبّارة في اليوم للرجوع — الرياح تلغي رحلات الصيف فجأة، وخليك قريب من الميناء ليلة سفرك.",
    "warnEn": "Never rely on the last ferry of the day to return — summer winds cancel sailings suddenly; stay near the port the night before you travel."
  },
  "TR": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو وترام إسطنبول",
        "nameEn": "Istanbul metro & tram",
        "priceAr": "نحو ٢٧ ليرة للمشوار بـIstanbulkart",
        "priceEn": "About ₺27 per ride with Istanbulkart",
        "payAr": "بطاقة Istanbulkart فقط — لا كاش",
        "payEn": "Istanbulkart only — no cash"
      },
      {
        "icon": "⛴️",
        "nameAr": "عبّارات البوسفور العامة",
        "nameEn": "Public Bosphorus ferries",
        "priceAr": "نفس سعر مشوار المواصلات بالبطاقة",
        "priceEn": "Same fare as a transit ride on the card",
        "payAr": "Istanbulkart",
        "payEn": "Istanbulkart"
      },
      {
        "icon": "🚕",
        "nameAr": "تاكسي أصفر وتطبيق BiTaksi",
        "nameEn": "Yellow taxi & BiTaksi app",
        "priceAr": "بالعدّاد — المشاوير القصيرة ١٠٠–٢٥٠ ليرة تقريبًا",
        "priceEn": "Metered — short rides roughly ₺100–250",
        "payAr": "كاش أو كارت",
        "payEn": "Cash or card"
      }
    ],
    "warnAr": "إوعى تركب تاكسي سياحي يعرض عليك «سعرًا خاصًا» من قدام المعالم — أصرّ على العدّاد أو اطلب من التطبيق.",
    "warnEn": "Never take a tourist taxi offering a “special price” outside sights — insist on the meter or book through the app."
  },
  "AE": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو دبي (الأحمر والأخضر)",
        "nameEn": "Dubai Metro (Red & Green)",
        "priceAr": "٣–٧٫٥ درهم حسب المناطق ببطاقة نول",
        "priceEn": "AED 3–7.5 by zones with a Nol card",
        "payAr": "بطاقة نول فقط",
        "payEn": "Nol card only"
      },
      {
        "icon": "🚕",
        "nameAr": "تاكسي دبي وHala عبر كريم",
        "nameEn": "Dubai Taxi & Hala via Careem",
        "priceAr": "فتح العدّاد ٥ دراهم + ١٫٩٧ درهم/كم تقريبًا",
        "priceEn": "About AED 5 flag fall + AED 1.97/km",
        "payAr": "كارت أو كاش أو التطبيق",
        "payEn": "Card, cash or app"
      },
      {
        "icon": "⛴️",
        "nameAr": "العبرة التراثية في خور دبي",
        "nameEn": "Traditional abra on Dubai Creek",
        "priceAr": "درهم واحد فقط للمشوار",
        "priceEn": "Just AED 1 per crossing",
        "payAr": "كاش للسائق",
        "payEn": "Cash to the driver"
      }
    ],
    "warnAr": "إوعى تأكل أو تشرب جوه مترو دبي — غرامتها ١٠٠ درهم، وكمان ممنوع مضغ اللبان داخل المحطات.",
    "warnEn": "Never eat or drink inside Dubai Metro — the fine is AED 100, and chewing gum is banned in stations too."
  },
  "TH": {
    "modes": [
      {
        "icon": "🚆",
        "nameAr": "قطار BTS المعلق ومترو MRT — بانكوك",
        "nameEn": "BTS Skytrain & MRT — Bangkok",
        "priceAr": "١٧–٦٢ باتًا حسب المسافة",
        "priceEn": "฿17–62 by distance",
        "payAr": "بطاقة Rabbit أو تذاكر من الماكينات — كاش وكارت",
        "payEn": "Rabbit card or machine tickets — cash & card"
      },
      {
        "icon": "🛺",
        "nameAr": "توك توك",
        "nameEn": "Tuk-tuk",
        "priceAr": "المشوار القصير ٦٠–١٥٠ باتًا بعد الفصال",
        "priceEn": "Short rides ฿60–150 after haggling",
        "payAr": "كاش فقط",
        "payEn": "Cash only"
      },
      {
        "icon": "🚕",
        "nameAr": "Grab وتاكسي بالعدّاد",
        "nameEn": "Grab & metered taxi",
        "priceAr": "فتح العدّاد ٣٥ باتًا",
        "priceEn": "฿35 flag fall",
        "payAr": "كاش أو كارت داخل Grab",
        "payEn": "Cash or card in Grab"
      }
    ],
    "warnAr": "إوعى تركب توك توك من غير ما تتفق على السعر النهائي قبل التحرك — «جولة مجانية» لمحلات عمولة هي أشهر فخ.",
    "warnEn": "Never ride a tuk-tuk without agreeing the final price first — the “free tour” to commission shops is the classic trap."
  },
  "MA": {
    "modes": [
      {
        "icon": "🚕",
        "nameAr": "طاكسي صغير (بيتي طاكسي)",
        "nameEn": "Petit taxi",
        "priceAr": "بالعدّاد — مشاوير المدينة ١٠–٣٠ درهمًا غالبًا",
        "priceEn": "Metered — city rides usually MAD 10–30",
        "payAr": "كاش فقط",
        "payEn": "Cash only"
      },
      {
        "icon": "🚊",
        "nameAr": "ترام الرباط والدار البيضاء",
        "nameEn": "Rabat & Casablanca tram",
        "priceAr": "٧ دراهم للتذكرة",
        "priceEn": "MAD 7 per ticket",
        "payAr": "كاش أو كارت من الماكينات",
        "payEn": "Cash or card at machines"
      },
      {
        "icon": "🚆",
        "nameAr": "قطارات ONCF والبراق فائق السرعة",
        "nameEn": "ONCF trains & Al Boraq high-speed",
        "priceAr": "مراكش–الدار البيضاء نحو ١٠٠–١٥٠ درهمًا",
        "priceEn": "Marrakech–Casablanca about MAD 100–150",
        "payAr": "حجز أونلاين أو من المحطة",
        "payEn": "Online or at the station"
      }
    ],
    "warnAr": "إوعى تقبل «مرشدًا» يعرض يوصلك للسوق من قدام المحطة — جولته تنتهي بمحلات عمولة وضغط شراء.",
    "warnEn": "Never accept a “guide” offering to walk you to the souk from the station — the tour ends in commission shops and pressure to buy."
  },
  "ES": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو مدريد",
        "nameEn": "Madrid Metro",
        "priceAr": "١٫٥٠–٢ يورو للمشوار",
        "priceEn": "€1.50–2 per ride",
        "payAr": "بطاقة Multi أو كارت لا تلامسي",
        "payEn": "Multi card or contactless"
      }
    ],
    "warnAr": "إوعى تستهين بنشالين مترو مدريد وبرشلونة — اقفل شنطتك وخلي تليفونك بعيد عن باب القطر.",
    "warnEn": "Never underestimate pickpockets on Madrid & Barcelona metros — zip your bag and keep your phone away from the doors."
  },
  "GB": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو لندن (الأندرغراوند)",
        "nameEn": "London Underground",
        "priceAr": "٢٫٨٠ جنيهًا للمشوار بالدفع اللا تلامسي — وسقف يومي تلقائي",
        "priceEn": "£2.80 per ride contactless — with automatic daily capping",
        "payAr": "كارت لا تلامسي أو Oyster — لا كاش",
        "payEn": "Contactless or Oyster — no cash"
      },
      {
        "icon": "🚌",
        "nameAr": "حافلات لندن الحمراء",
        "nameEn": "London red buses",
        "priceAr": "١٫٧٥ جنيهًا — وركوب ثانٍ مجاني خلال ساعة",
        "priceEn": "£1.75 — second bus free within an hour",
        "payAr": "لا تلامسي فقط",
        "payEn": "Contactless only"
      }
    ],
    "warnAr": "إوعى تدفع كاش في مواصلات لندن — مفيش كاش أصلًا، وكل مشوار بكارت أو موبايل لا تلامسي.",
    "warnEn": "Never try to pay cash on London transport — it does not exist; every ride is contactless card or phone."
  },
  "US": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو نيويورك (الصب واي)",
        "nameEn": "New York Subway",
        "priceAr": "٢٫٩٠ دولارًا للمشوار",
        "priceEn": "$2.90 per ride",
        "payAr": "OMNY لا تلامسي أو MetroCard",
        "payEn": "OMNY contactless or MetroCard"
      },
      {
        "icon": "🚕",
        "nameAr": "أوبر وليفت والتاكسي الأصفر",
        "nameEn": "Uber, Lyft & yellow cabs",
        "priceAr": "مشاوير مانهاتن نحو ١٥–٤٠ دولارًا",
        "priceEn": "Manhattan rides about $15–40",
        "payAr": "كارت داخل التطبيق",
        "payEn": "Card in the app"
      }
    ],
    "warnAr": "إوعى تركب عربية سوداء غير مرخصة تعرض عليك توصيلة قدام المطار — استخدم صف التاكسي الرسمي أو التطبيق.",
    "warnEn": "Never take an unlicensed black car touting at the airport — use the official taxi line or the app."
  },
  "SA": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو الرياض",
        "nameEn": "Riyadh Metro",
        "priceAr": "٤ ريالات لساعتين تنقّل",
        "priceEn": "SAR 4 for two hours of travel",
        "payAr": "بطاقة درب أو التطبيق",
        "payEn": "Darb card or the app"
      },
      {
        "icon": "🚕",
        "nameAr": "أوبر وكريم",
        "nameEn": "Uber & Careem",
        "priceAr": "مشاوير المدينة نحو ١٥–٤٥ ريالًا",
        "priceEn": "City rides about SAR 15–45",
        "payAr": "كارت أو كاش داخل التطبيق",
        "payEn": "Card or cash in the app"
      }
    ],
    "warnAr": "إوعى تعتمد على المشي ظهرًا في صيف الرياض — الحرارة تتجاوز ٤٥ درجة، خطط تنقلاتك بالمترو أو العربية.",
    "warnEn": "Never rely on walking at noon in Riyadh’s summer — heat exceeds 45°C; plan moves by metro or car."
  },
  "QA": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو الدوحة",
        "nameEn": "Doha Metro",
        "priceAr": "ريالان للمشوار — وبطاقة يومية بـ ٦ ريالات",
        "priceEn": "QAR 2 per ride — QAR 6 day pass",
        "payAr": "بطاقة تنقّل قابلة للشحن",
        "payEn": "Reusable travel card"
      }
    ],
    "warnAr": "إوعى تصوّر داخل محطات المترو أو المنشآت الرسمية دون إذن — القوانين صارمة في قطر.",
    "warnEn": "Never film inside metro stations or official facilities without permission — the rules in Qatar are strict."
  },
  "DE": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو وترام برلين (BVG)",
        "nameEn": "Berlin U-Bahn & tram (BVG)",
        "priceAr": "نحو ٣٫٥٠ يورو لتذكرة AB قصيرة الأجل",
        "priceEn": "About €3.50 for an AB short-term ticket",
        "payAr": "تطبيق BVG أو ماكينات — كارت وكاش",
        "payEn": "BVG app or machines — card & cash"
      }
    ],
    "warnAr": "إوعى تركب من غير تذكرة معتمدة على «مفيش مفتشين» — الغرامة ٦٠ يورو والمفتشون بملابس مدنية.",
    "warnEn": "Never ride without a ticket counting on “no inspectors” — the fine is €60 and inspectors dress in plain clothes."
  },
  "NL": {
    "modes": [
      {
        "icon": "🚊",
        "nameAr": "ترام أمستردام (GVB)",
        "nameEn": "Amsterdam tram (GVB)",
        "priceAr": "نحو ٣٫٤٠ يورو لتذكرة الساعة",
        "priceEn": "About €3.40 for a one-hour ticket",
        "payAr": "الدفع اللا تلامسي مباشرة عند الصعود (OVpay)",
        "payEn": "Tap contactless directly on board (OVpay)"
      }
    ],
    "warnAr": "إوعى تمشي في ممرات الدراجات الحمراء — أمستردام مدينة دراجات، والممرات دي طرق سريعة للعجل مش للراجلين.",
    "warnEn": "Never walk in the red bike lanes — Amsterdam is a cycling city; those lanes are highways for bikes, not pedestrians."
  },
  "KR": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو سيول",
        "nameEn": "Seoul Metro",
        "priceAr": "نحو ١٬٤٠٠ وون للمشوار الأساسي",
        "priceEn": "About ₩1,400 for a base ride",
        "payAr": "بطاقة T-money — تُشحن من أي متجر",
        "payEn": "T-money card — top up at any convenience store"
      }
    ],
    "warnAr": "إوعى تنسى تعمل تسجيل خروج ببطاقتك — من غيره هتدفع أقصى أجرة وتخسر التحويلات المجانية.",
    "warnEn": "Never forget to tap out — without it you pay the maximum fare and lose free transfers."
  },
  "IN": {
    "modes": [
      {
        "icon": "🚇",
        "nameAr": "مترو دلهي",
        "nameEn": "Delhi Metro",
        "priceAr": "٢٠–٦٠ روبية حسب المسافة",
        "priceEn": "₹20–60 by distance",
        "payAr": "بطاقة ذكية أو تذكرة QR",
        "payEn": "Smart card or QR ticket"
      },
      {
        "icon": "🛺",
        "nameAr": "أوتو ريكشا",
        "nameEn": "Auto rickshaw",
        "priceAr": "بالعدّاد رسميًا — اتفق قبل الركوب عمليًا",
        "priceEn": "Metered officially — agree first in practice",
        "payAr": "كاش أو UPI",
        "payEn": "Cash or UPI"
      }
    ],
    "warnAr": "إوعى تركب أوتو ريكشا من قدام المعالم السياحية من غير اتفاق مكتوب على السعر — السعر بيزيد ٣ أضعاف للسائح.",
    "warnEn": "Never take an auto rickshaw outside tourist sights without an agreed price — tourists get quoted triple."
  }
};

export function transportFor(code: string): TransportEntry | null {
  return TRANSPORT_DATA[code.toUpperCase()] ?? null;
}
