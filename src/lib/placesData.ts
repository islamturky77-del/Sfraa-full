// Famous places, ported verbatim from the public preview
// (~/workspace/sfraa-deploy/index.html — PLACES_REAL 13 countries x 25 places,
// CATP category meta, PRICE_L, and the GEN templates used for every other
// country, 2026-12-04). Static curated data, not live OpenStreetMap results.
// Review counts and generated-place ratings use the preview's own deterministic
// hash so the numbers are stable across renders.
export type PlaceCategory = 'mall' | 'park' | 'play' | 'night' | 'tour';

export interface PlaceCategoryMeta {
  icon: string;
  ar: string;
  en: string;
  color: string;
  hoursAr: string;
  hoursEn: string;
  durationAr: string;
  durationEn: string;
  bestAr: string;
  bestEn: string;
}

export const PLACE_CATEGORIES: Record<PlaceCategory, PlaceCategoryMeta> = {
  "mall": {
    "icon": "🛍️",
    "ar": "مولات وتسوق",
    "en": "Malls & Shopping",
    "color": "#671fa8",
    "hoursAr": "10ص – 10م",
    "hoursEn": "10am – 10pm",
    "durationAr": "2–4 ساعات",
    "durationEn": "2–4 hrs",
    "bestAr": "أيام الأسبوع صباحًا",
    "bestEn": "Weekday mornings"
  },
  "park": {
    "icon": "🌳",
    "ar": "حدائق عامة",
    "en": "Public Parks",
    "color": "#2b8a3e",
    "hoursAr": "6ص – 9م",
    "hoursEn": "6am – 9pm",
    "durationAr": "1–3 ساعات",
    "durationEn": "1–3 hrs",
    "bestAr": "الصباح الباكر والغروب",
    "bestEn": "Early morning & sunset"
  },
  "play": {
    "icon": "🎡",
    "ar": "لعب وترفيه",
    "en": "Play & Fun",
    "color": "#d9480f",
    "hoursAr": "10ص – 10م",
    "hoursEn": "10am – 10pm",
    "durationAr": "3–6 ساعات",
    "durationEn": "3–6 hrs",
    "bestAr": "أيام الأسبوع",
    "bestEn": "Weekdays"
  },
  "night": {
    "icon": "🌙",
    "ar": "سهر وحياة ليلية",
    "en": "Nightlife",
    "color": "#5b21b6",
    "hoursAr": "6م – 2ص",
    "hoursEn": "6pm – 2am",
    "durationAr": "2–4 ساعات",
    "durationEn": "2–4 hrs",
    "bestAr": "الخميس والجمعة ليلاً",
    "bestEn": "Thu & Fri nights"
  },
  "tour": {
    "icon": "🏛️",
    "ar": "سياحة ومعالم",
    "en": "Sights & Tourism",
    "color": "#9a6a0a",
    "hoursAr": "9ص – 6م",
    "hoursEn": "9am – 6pm",
    "durationAr": "2–4 ساعات",
    "durationEn": "2–4 hrs",
    "bestAr": "الصباح قبل الزحام",
    "bestEn": "Morning before crowds"
  }
};

export const PRICE_LABELS_AR = ["مجاني","اقتصادي","متوسط","فاخر"];
export const PRICE_LABELS_EN = ["Free","Budget","Mid-range","Luxury"];

export function priceLabel(price: number, lang: 'ar' | 'en'): string {
  const labels = lang === 'ar' ? PRICE_LABELS_AR : PRICE_LABELS_EN;
  return labels[price] + (price ? ' ' + '$'.repeat(price) : '');
}

// Raw place tuple, same field order as the preview:
// [category, nameAr, nameEn, cityAr, cityEn, rating, price 0-3,
//  descAr, descEn, tipAr, tipEn]
export type RawPlace = [
  cat: PlaceCategory,
  nameAr: string,
  nameEn: string,
  cityAr: string,
  cityEn: string,
  rating: number,
  price: 0 | 1 | 2 | 3,
  descAr: string,
  descEn: string,
  tipAr: string,
  tipEn: string,
];

export const REAL_PLACES: Record<string, RawPlace[]> = {
  "EG": [
    [
      "tour",
      "أهرامات الجيزة",
      "Pyramids of Giza",
      "الجيزة",
      "Giza",
      4.9,
      2,
      "آخر عجائب العالم القديم الباقية: خوفو وخفرع ومنقرع على هضبة الجيزة منذ 4500 عام.",
      "The last surviving wonder of the ancient world: Khufu, Khafre and Menkaure on the Giza plateau for 4,500 years.",
      "ادخل 8 صباحًا من بوابة أبو الهول لتتجنب الزحام وحرارة الظهر.",
      "Enter at 8am via the Sphinx gate to beat crowds and midday heat."
    ],
    [
      "tour",
      "المتحف المصري الكبير",
      "Grand Egyptian Museum",
      "الجيزة",
      "Giza",
      4.9,
      2,
      "أكبر متحف أثري في العالم قرب الأهرامات، يضم كنوز توت عنخ آمون كاملة لأول مرة.",
      "The world's largest archaeological museum by the pyramids, displaying Tutankhamun's full treasures for the first time.",
      "احجز تذكرة الدخول أونلاين وابدأ بقاعة توت عنخ آمون.",
      "Book online and start with the Tutankhamun hall."
    ],
    [
      "tour",
      "خان الخليلي",
      "Khan el-Khalili",
      "القاهرة",
      "Cairo",
      4.7,
      1,
      "سوق تاريخي من القرن 14 في قلب القاهرة الإسلامية: نحاس وبهارات ومقاهٍ عتيقة.",
      "A 14th-century historic bazaar in Islamic Cairo: copperware, spices and old cafés.",
      "فاصل في السعر وابدأ بنصف السعر المعروض، واختم بقهوة في مقهى الفيشاوي.",
      "Haggle from half the asking price, and end with coffee at El Fishawy café."
    ],
    [
      "tour",
      "قلعة صلاح الدين وجامع محمد علي",
      "Cairo Citadel & Mohamed Ali Mosque",
      "القاهرة",
      "Cairo",
      4.8,
      1,
      "قلعة من القرن 12 تطل على القاهرة كلها، وبداخلها جامع محمد علي الشهير بقبابه.",
      "A 12th-century citadel overlooking all of Cairo, home to the famous Mohamed Ali Mosque.",
      "اصعد قبل الغروب بساعة لإطلالة بانورامية ذهبية على المدينة.",
      "Go an hour before sunset for a golden panoramic view."
    ],
    [
      "tour",
      "معبد الكرنك",
      "Karnak Temple",
      "الأقصر",
      "Luxor",
      4.9,
      2,
      "أكبر مجمع معابد في العالم القديم: قاعة أعمدة عملاقة وبحيرة مقدسة على ضفة النيل.",
      "The largest ancient temple complex in the world: a giant hypostyle hall and sacred lake on the Nile bank.",
      "زر صباحًا باكرًا وخذ مرشدًا لشرح النقوش — الفرق هائل.",
      "Visit early morning with a guide for the inscriptions — it makes a huge difference."
    ],
    [
      "mall",
      "مول مصر",
      "Mall of Egypt",
      "6 أكتوبر",
      "6th of October City",
      4.7,
      2,
      "من أكبر مولات مصر: مئات المتاجر وسكي مصر للتزلج الداخلي وسينما فوكس.",
      "One of Egypt's biggest malls: hundreds of stores, Ski Egypt indoor snow park and VOX cinema.",
      "اجمع زيارته مع سكي مصر في نفس اليوم لتوفير المشوار.",
      "Combine it with Ski Egypt on the same day to save the trip."
    ],
    [
      "mall",
      "سيتي ستارز",
      "City Stars",
      "مدينة نصر، القاهرة",
      "Nasr City, Cairo",
      4.6,
      2,
      "أيقونة تسوق القاهرة في مدينة نصر: براندات عالمية ومدينة ملاهٍ داخلية ومطاعم.",
      "Cairo's shopping icon in Nasr City: global brands, an indoor theme park and restaurants.",
      "الأبراج الفندقية ملاصقة — مناسب لو إقامتك قريبة من المطار.",
      "The hotel towers are attached — handy if you stay near the airport."
    ],
    [
      "mall",
      "كايرو فستيفال سيتي مول",
      "Cairo Festival City Mall",
      "التجمع الخامس",
      "New Cairo",
      4.6,
      2,
      "مول مفتوح حول نافورة راقصة وبحيرة، بمتاجر عالمية ومقاهٍ على الماء.",
      "An open-air mall around a dancing fountain and lake, with global stores and waterfront cafés.",
      "النافورة الراقصة تبدأ عروضها مساءً — وقت العشاء أجمل.",
      "The dancing fountain shows start in the evening — dinner time is best."
    ],
    [
      "mall",
      "مول العرب",
      "Mall of Arabia",
      "6 أكتوبر",
      "6th of October City",
      4.5,
      2,
      "مجمع ضخم بحديقة داخلية ونوافير، وجهة عائلية كاملة غرب القاهرة.",
      "A huge complex with an indoor park and fountains — a full family destination west of Cairo.",
      "يوم كامل يحتاجه: تسوق وملاهٍ وسينما وعشاء.",
      "It needs a full day: shopping, rides, cinema and dinner."
    ],
    [
      "mall",
      "أركان بلازا",
      "Arkan Plaza",
      "الشيخ زايد",
      "Sheikh Zayed City",
      4.6,
      3,
      "وجهة تسوق ومطاعم راقية في الهواء الطلق بالشيخ زايد، مفضلة لسهرات الويك إند.",
      "An upscale open-air shopping and dining destination in Sheikh Zayed, loved for weekend nights.",
      "احجز مطعمك مسبقًا في عطلة نهاية الأسبوع.",
      "Book your restaurant ahead on weekends."
    ],
    [
      "park",
      "حديقة الأزهر",
      "Al-Azhar Park",
      "القاهرة",
      "Cairo",
      4.7,
      1,
      "تلة خضراء تاريخية تطل على القاهرة الإسلامية والمآذن — أجمل غروب في العاصمة.",
      "A historic green hill overlooking Islamic Cairo and its minarets — the capital's best sunset.",
      "اجلس في مطعم التلة قبل الغروب بنصف ساعة.",
      "Sit at the hilltop restaurant half an hour before sunset."
    ],
    [
      "park",
      "ممشى أهل مصر",
      "Ahl Masr Walkway",
      "القاهرة",
      "Cairo",
      4.6,
      0,
      "كورنيش عصري على النيل بمقاهٍ ومطاعم عائمة وممشى واسع للمشاة.",
      "A modern Nile corniche with floating cafés, restaurants and a wide pedestrian walkway.",
      "أجمل وقت بعد العصر حتى أول الليل.",
      "Best from late afternoon into early evening."
    ],
    [
      "park",
      "حديقة الأسرة",
      "Family Park",
      "الرحاب",
      "El Rehab",
      4.5,
      1,
      "حديقة عائلية ضخمة ببحيرات وحديقة حيوان صغيرة وقطار ومناطق لعب.",
      "A huge family park with lakes, a mini zoo, a train and play areas.",
      "مثالية لنزهة يوم كامل مع الأطفال — خذ معك أكلات خفيفة.",
      "Perfect for a full family day with kids — bring light snacks."
    ],
    [
      "park",
      "جزيرة النباتات",
      "Aswan Botanical Garden",
      "أسوان",
      "Aswan",
      4.7,
      1,
      "جزيرة نيلية خضراء من النباتات الاستوائية تصلها بفلوكة عبر النيل.",
      "A lush Nile island of tropical plants reached by felucca across the river.",
      "اجمعها مع جولة فلوكة وقت الغروب.",
      "Combine it with a sunset felucca ride."
    ],
    [
      "park",
      "حديقة فريال",
      "Ferial Garden",
      "أسوان",
      "Aswan",
      4.5,
      0,
      "حديقة هادئة على صخور الجرانيت تطل على النيل وجزيرة إلفنتين.",
      "A quiet garden on granite rocks overlooking the Nile and Elephantine Island.",
      "مكان مثالي لقراءة كتاب بعيدًا عن الزحام.",
      "A perfect quiet spot to read away from crowds."
    ],
    [
      "play",
      "دريم بارك",
      "Dream Park",
      "6 أكتوبر",
      "6th of October City",
      4.5,
      2,
      "أكبر مدينة ملاهٍ في مصر: أفعوانيات وألعاب مائية وعروض للأطفال.",
      "Egypt's largest theme park: roller coasters, water rides and kids' shows.",
      "اشترِ التذكرة الشاملة أونلاين وابدأ بالألعاب الكبيرة عكس اتجاه الزحام.",
      "Buy the all-inclusive ticket online and start with big rides against the crowd flow."
    ],
    [
      "play",
      "حديقة حيوان الجيزة",
      "Giza Zoo",
      "الجيزة",
      "Giza",
      4.3,
      1,
      "من أقدم حدائق الحيوان في العالم (1891) بأشجار عتيقة وبيت زواحف تاريخي.",
      "One of the world's oldest zoos (1891) with ancient trees and a historic reptile house.",
      "زر صباح الجمعة باكرًا قبل الزحام.",
      "Visit early on Friday morning before crowds."
    ],
    [
      "play",
      "كيدزانيا القاهرة",
      "KidZania Cairo",
      "التجمع الخامس",
      "New Cairo",
      4.6,
      2,
      "مدينة أطفال تعليمية يجرّب فيها الصغار المهن: طبيب وطيار ورجل إطفاء.",
      "An educational kids' city where children try real jobs: doctor, pilot, firefighter.",
      "احجز جلسة الصباح — أقل ازدحامًا وأطول لعبًا.",
      "Book the morning session — less crowded, more play time."
    ],
    [
      "play",
      "سكي مصر",
      "Ski Egypt",
      "6 أكتوبر",
      "6th of October City",
      4.6,
      2,
      "تزلج حقيقي على الثلج داخل مول مصر مع بطاريق حية — تجربة فريدة في أفريقيا.",
      "Real snow skiing inside Mall of Egypt with live penguins — unique in Africa.",
      "الملابس الشتوية مشمولة في التذكرة، لا تحمل شيئًا.",
      "Winter gear is included in the ticket — bring nothing."
    ],
    [
      "play",
      "أكوا بارك",
      "Aqua Park",
      "طريق الإسماعيلية",
      "Ismailia Road, Cairo",
      4.3,
      2,
      "مدينة ألعاب مائية كبيرة بمنزلقات وأمواج صناعية شرق القاهرة.",
      "A large water park with slides and a wave pool east of Cairo.",
      "اذهب في أيام الأسبوع لتفادي طوابير المنزلقات.",
      "Go on weekdays to skip slide queues."
    ],
    [
      "night",
      "شارع المعز لدين الله",
      "Al-Muizz Street",
      "القاهرة",
      "Cairo",
      4.8,
      0,
      "أعظم متحف مفتوح للآثار الإسلامية، يتحول ليلاً لمهرجان أضواء ومقاهٍ شعبية.",
      "The greatest open-air museum of Islamic architecture, turning into a festival of lights and local cafés at night.",
      "ابدأ من باب الفتوح وامشِ حتى باب زويلة ليلاً.",
      "Walk from Bab al-Futuh to Bab Zuweila at night."
    ],
    [
      "night",
      "برج القاهرة",
      "Cairo Tower",
      "الزمالك",
      "Zamalek",
      4.6,
      1,
      "برج 187 مترًا بمطعم دوّار وإطلالة 360 درجة على القاهرة والنيل ليلاً.",
      "A 187m tower with a revolving restaurant and 360° night views over Cairo and the Nile.",
      "المطعم الدوّار يحتاج حجزًا — أو اكتفِ بمنصة المشاهدة.",
      "The revolving restaurant needs booking — or just use the viewing deck."
    ],
    [
      "night",
      "دار الأوبرا المصرية",
      "Cairo Opera House",
      "الجزيرة",
      "Gezira, Cairo",
      4.7,
      2,
      "حفلات موسيقى عربية وكلاسيكية وباليه في مجمع ثقافي على جزيرة الجزيرة.",
      "Arabic and classical concerts and ballet in a cultural complex on Gezira Island.",
      "تابع جدول الحفلات الشهرية واحجز مبكرًا للحفلات الكبيرة.",
      "Check the monthly schedule and book early for big concerts."
    ],
    [
      "night",
      "فلوكة النيل الليلية",
      "Nile Felucca Night Ride",
      "القاهرة",
      "Cairo",
      4.7,
      1,
      "إبحار هادئ بفلوكة شراعية تحت أضواء القاهرة — أروق سهرة في العاصمة.",
      "A calm sailboat ride under Cairo's lights — the most relaxing night in the capital.",
      "اتفق على السعر والمدة قبل الركوب، وخذ مشروبك معك.",
      "Agree price and duration before boarding, and bring your drink."
    ],
    [
      "night",
      "سهرة خان الخليلي وجمالون",
      "Khan el-Khalili Night & El-Gamaleya",
      "القاهرة",
      "Cairo",
      4.6,
      1,
      "حي الحسين والجمالية ليلاً: أكلات شعبية ومقاهٍ تاريخية وروح القاهرة القديمة.",
      "El-Hussein and El-Gamaleya at night: street food, historic cafés and old Cairo's soul.",
      "جرّب الكشري والفتة من المحلات الشعبية حول الحسين.",
      "Try koshary and fatta at the local spots around El-Hussein."
    ]
  ],
  "AE": [
    [
      "tour",
      "برج خليفة",
      "Burj Khalifa",
      "دبي",
      "Dubai",
      4.9,
      3,
      "أطول مبنى في العالم (828م) بمنصات مشاهدة في الطابقين 124 و148 ونافورة دبي أسفله.",
      "The world's tallest building (828m) with observation decks on floors 124 and 148, and the Dubai Fountain below.",
      "احجز وقت الغروب قبلها بأيام — التذاكر تنفد سريعًا.",
      "Book the sunset slot days ahead — tickets sell out fast."
    ],
    [
      "tour",
      "جامع الشيخ زايد الكبير",
      "Sheikh Zayed Grand Mosque",
      "أبوظبي",
      "Abu Dhabi",
      4.9,
      1,
      "تحفة معمارية بيضاء بـ82 قبة وأكبر سجادة يدوية في العالم، تتسع لـ50 ألف مصلٍّ.",
      "A white architectural masterpiece with 82 domes and the world's largest hand-knotted carpet, holding 50,000 worshippers.",
      "الزي الرسمي المحتشم إلزامي، والجولات الإرشادية مجانية.",
      "Modest dress is required; guided tours are free."
    ],
    [
      "tour",
      "متحف اللوفر أبوظبي",
      "Louvre Abu Dhabi",
      "أبوظبي",
      "Abu Dhabi",
      4.8,
      2,
      "متحف عالمي تحت قبة «مطر الضوء» الشهيرة على جزيرة السعديات.",
      "A world-class museum under the famous \"rain of light\" dome on Saadiyat Island.",
      "اجمعه مع الكاياك حول المتحف لتجربة مختلفة.",
      "Combine it with kayaking around the museum."
    ],
    [
      "tour",
      "دبي القديمة وخور دبي",
      "Old Dubai & Dubai Creek",
      "دبي",
      "Dubai",
      4.7,
      1,
      "حي الفهيدي التاريخي وأبراج الهواء وأسواق الذهب والتوابل وقوارب العبرة بديرهم واحد.",
      "Al Fahidi historic quarter, wind towers, gold and spice souks, and 1-dirham abra boats.",
      "ابدأ الصباح في سوق التوابل واختم بعشاء على ضفة الخور.",
      "Start at the Spice Souk in the morning and end with dinner on the creek bank."
    ],
    [
      "tour",
      "قصر الوطن",
      "Qasr Al Watan",
      "أبوظبي",
      "Abu Dhabi",
      4.8,
      2,
      "قصر رئاسي فخم مفتوح للزوار: قاعات ذهبية وأكبر قبة في الإمارات.",
      "A lavish presidential palace open to visitors: gilded halls and the UAE's largest dome.",
      "عرض الضوء الليلي «قصة قصر» يستحق البقاء حتى المساء.",
      "The evening light show \"Palace in Motion\" is worth staying for."
    ],
    [
      "mall",
      "دبي مول",
      "The Dubai Mall",
      "دبي",
      "Dubai",
      4.8,
      2,
      "أحد أكبر مولات العالم: 1200 متجر وأكواريوم عملاق وحلبة تزلج بجوار برج خليفة.",
      "One of the world's largest malls: 1,200 stores, a giant aquarium and an ice rink by Burj Khalifa.",
      "خصص يومًا كاملاً وادخله من بوابة الأكواريوم لتوفير الوقت.",
      "Give it a full day and enter via the aquarium entrance to save time."
    ],
    [
      "mall",
      "مول الإمارات",
      "Mall of the Emirates",
      "دبي",
      "Dubai",
      4.7,
      2,
      "مول فاخر يضم سكي دبي للتزلج الداخلي ومئات البراندات العالمية.",
      "A luxury mall home to Ski Dubai indoor skiing and hundreds of global brands.",
      "المترو يصله مباشرة — لا تحتاج سيارة.",
      "The metro connects directly — no car needed."
    ],
    [
      "mall",
      "ياس مول",
      "Yas Mall",
      "أبوظبي",
      "Abu Dhabi",
      4.6,
      2,
      "أكبر مول في أبوظبي على جزيرة ياس، متصل مباشرة بعالم فيراري.",
      "Abu Dhabi's largest mall on Yas Island, directly linked to Ferrari World.",
      "خطط يوم ياس كاملاً: فيراري صباحًا والمول مساءً.",
      "Plan a full Yas day: Ferrari World by day, the mall by night."
    ],
    [
      "mall",
      "ابن بطوطة مول",
      "Ibn Battuta Mall",
      "دبي",
      "Dubai",
      4.6,
      1,
      "مول مستوحى من رحلات ابن بطوطة: ست قاعات بديكورات فارسية وصينية ومصرية.",
      "A mall themed on Ibn Battuta's travels: six courts with Persian, Chinese and Egyptian decor.",
      "التقط صورًا في القاعة الفارسية — الأجمل في المول.",
      "Take photos in the Persian court — the mall's prettiest."
    ],
    [
      "mall",
      "سوق مدينة جميرا",
      "Souk Madinat Jumeirah",
      "دبي",
      "Dubai",
      4.6,
      2,
      "سوق عربي فاخر بقنوات مائية وقوارب عبرة وإطلالة على برج العرب.",
      "An upscale Arabian souk with waterways, abra boats and Burj Al Arab views.",
      "احجز مطعمًا على القناة وقت الغروب.",
      "Book a canal-side restaurant at sunset."
    ],
    [
      "park",
      "حديقة زعبيل",
      "Zabeel Park",
      "دبي",
      "Dubai",
      4.6,
      1,
      "حديقة واسعة تضم برواز دبي الشهير وحدائق ومناطق شواء.",
      "A spacious park home to the famous Dubai Frame, gardens and BBQ areas.",
      "اجمع الحديقة مع صعود البرواز في زيارة واحدة.",
      "Combine the park with the Frame in one visit."
    ],
    [
      "park",
      "حديقة الخور",
      "Creek Park",
      "دبي",
      "Dubai",
      4.5,
      1,
      "من أقدم حدائق دبي على ضفة الخور: تلفريك ودولفيناريوم ومساحات خضراء.",
      "One of Dubai's oldest parks on the creek: cable car, dolphinarium and green lawns.",
      "ركوب التلفريك عند الغروب أجمل إطلالة على الخور.",
      "The cable car at sunset gives the best creek view."
    ],
    [
      "park",
      "حديقة الممزر",
      "Al Mamzar Beach Park",
      "دبي",
      "Dubai",
      4.5,
      1,
      "حديقة شاطئية بخمسة شواطئ وشاليهات ومناطق شواء على الخليج.",
      "A beach park with five beaches, chalets and BBQ areas on the Gulf.",
      "احجز شاليهًا مبكرًا في عطلات نهاية الأسبوع.",
      "Book a chalet early on weekends."
    ],
    [
      "park",
      "كورنيش أبوظبي",
      "Abu Dhabi Corniche",
      "أبوظبي",
      "Abu Dhabi",
      4.7,
      0,
      "ممشى بحري 8 كم بشواطئ معتمدة ومسارات دراجات وإطلالة على الأبراج.",
      "An 8km waterfront walkway with certified beaches, cycle paths and skyline views.",
      "استأجر دراجة وقت العصر وامشِ حتى المارينا.",
      "Rent a bike in the afternoon and ride to the marina."
    ],
    [
      "park",
      "حديقة مشرف الوطنية",
      "Mushrif National Park",
      "دبي",
      "Dubai",
      4.5,
      1,
      "غابة غاف طبيعية داخل المدينة بمسارات مشي ودراجات جبلية.",
      "A natural ghaf forest inside the city with walking trails and mountain biking.",
      "أفضل وقت صباح الشتاء — الظل الطبيعي رائع.",
      "Best on winter mornings — the natural shade is great."
    ],
    [
      "play",
      "عالم فيراري",
      "Ferrari World",
      "أبوظبي",
      "Abu Dhabi",
      4.7,
      3,
      "أكبر مدينة ملاهٍ مغطاة في العالم وأسرع أفعوانية على الكوكب: فورمولا روسا.",
      "The world's largest indoor theme park with the fastest coaster on Earth: Formula Rossa.",
      "ابدأ بفورمولا روسا فور الفتح قبل الطوابير.",
      "Start with Formula Rossa right at opening."
    ],
    [
      "play",
      "أكوافنتشر وتر بارك",
      "Aquaventure Waterpark",
      "دبي",
      "Dubai",
      4.7,
      3,
      "مدينة مائية ضخمة في أتلانتس النخلة بمنزلقات تمر عبر أحواض أسماك القرش.",
      "A huge waterpark at Atlantis The Palm with slides passing through shark lagoons.",
      "تذكرة الأكواريوم «ذا لوست تشامبرز» مشتركة أوفر.",
      "The combo ticket with The Lost Chambers aquarium is better value."
    ],
    [
      "play",
      "آي إم جي عالم المغامرات",
      "IMG Worlds of Adventure",
      "دبي",
      "Dubai",
      4.6,
      2,
      "مدينة ملاهٍ داخلية ضخمة بعوالم مارفل وكارتون نتورك وديناصورات.",
      "A massive indoor theme park with Marvel, Cartoon Network and dinosaur zones.",
      "مثالية في الصيف — كل شيء مكيّف بالكامل.",
      "Perfect in summer — fully air-conditioned."
    ],
    [
      "play",
      "سكي دبي",
      "Ski Dubai",
      "دبي",
      "Dubai",
      4.7,
      3,
      "منحدر تزلج داخلي بثلج حقيقي وبطاريق داخل مول الإمارات.",
      "An indoor ski slope with real snow and penguins inside Mall of the Emirates.",
      "احجز درس المبتدئين لو أول مرة تتزلج.",
      "Book a beginner lesson if it's your first time skiing."
    ],
    [
      "play",
      "حديقة وايلد وادي المائية",
      "Wild Wadi Waterpark",
      "دبي",
      "Dubai",
      4.6,
      2,
      "مدينة مائية بإطلالة برج العرب وألعاب مثيرة لكل الأعمار.",
      "A waterpark facing Burj Al Arab with thrilling rides for all ages.",
      "ضيوف فنادق جميرا يدخلون مجانًا — تحقق قبل الحجز.",
      "Jumeirah hotel guests enter free — check before booking."
    ],
    [
      "night",
      "دبي مارينا ووك",
      "Dubai Marina Walk",
      "دبي",
      "Dubai",
      4.7,
      0,
      "ممشى 7 كم حول مرسى اليخوت: مطاعم ومقاهٍ وسهرات على الماء.",
      "A 7km promenade around the yacht marina: restaurants, cafés and waterside nights.",
      "رحلة يخت الغروب من المارينا تجربة لا تُفوَّت.",
      "A sunset yacht cruise from the marina is unmissable."
    ],
    [
      "night",
      "عين دبي وبلوواترز",
      "Ain Dubai & Bluewaters",
      "دبي",
      "Dubai",
      4.7,
      2,
      "أكبر عجلة مشاهدة في العالم (250م) على جزيرة بلوواترز بمطاعم وسهرات.",
      "The world's tallest observation wheel (250m) on Bluewaters Island with dining and nightlife.",
      "اركبها ليلاً لرؤية دبي مضيئة بالكامل.",
      "Ride it at night to see Dubai fully lit."
    ],
    [
      "night",
      "نافورة دبي وسوق البحار",
      "Dubai Fountain & Souk Al Bahar",
      "دبي",
      "Dubai",
      4.8,
      0,
      "أكبر نافورة راقصة في العالم تعرض كل نصف ساعة مساءً بجوار برج خليفة.",
      "The world's largest dancing fountain performs every 30 minutes in the evening by Burj Khalifa.",
      "عشاء على تراس سوق البحار يعطيك أفضل زاوية مشاهدة.",
      "Dinner on a Souk Al Bahar terrace gives the best viewing angle."
    ],
    [
      "night",
      "أت.موسفير — برج خليفة",
      "At.mosphere, Burj Khalifa",
      "دبي",
      "Dubai",
      4.7,
      3,
      "لاونج ومطعم في الطابق 122 من برج خليفة — سهرة فوق السحاب.",
      "A lounge and restaurant on floor 122 of Burj Khalifa — a night above the clouds.",
      "الحجز إلزامي وبحد أدنى للطلبات — تحقق قبل الذهاب.",
      "Booking is mandatory with a minimum spend — check first."
    ],
    [
      "night",
      "حي دبي للتصميم d3",
      "Dubai Design District (d3)",
      "دبي",
      "Dubai",
      4.5,
      1,
      "حي إبداعي بمعارض فنية ومقاهٍ عصرية وفعاليات ليلية شبابية.",
      "A creative district with art galleries, trendy cafés and youthful night events.",
      "تابع فعاليات أسبوع دبي للتصميم لو وافق زيارتك.",
      "Check Dubai Design Week events if they match your trip."
    ]
  ],
  "SA": [
    [
      "tour",
      "العلا ومدائن صالح (الحجر)",
      "AlUla & Hegra",
      "العلا",
      "AlUla",
      4.9,
      2,
      "أول موقع سعودي في التراث العالمي: مقابر نبطية منحوتة في الصخر وسط صحراء ذهبية.",
      "Saudi Arabia's first World Heritage site: Nabataean rock tombs in a golden desert.",
      "زر في الشتاء واجمعها مع جبل الفيل ومطل الحرة.",
      "Visit in winter and combine with Elephant Rock and Harrat viewpoint."
    ],
    [
      "tour",
      "الدرعية التاريخية — البجيري",
      "Historic Diriyah — Al Bujairi",
      "الدرعية",
      "Diriyah",
      4.8,
      1,
      "عاصمة الدولة السعودية الأولى وحي البجيري بمطاعمه المطلة على وادي حنيفة.",
      "The first Saudi capital, with Al Bujairi's dining terrace overlooking Wadi Hanifa.",
      "العشاء في البجيري ليلاً أجمل تجربة — احجز مبكرًا.",
      "Dinner at Al Bujairi at night is the best experience — book early."
    ],
    [
      "tour",
      "قصر المصمك والمتحف الوطني",
      "Masmak Fortress & National Museum",
      "الرياض",
      "Riyadh",
      4.7,
      1,
      "حصن طيني من 1865 شهد توحيد المملكة، وبجواره المتحف الوطني الشامل.",
      "An 1865 mud fortress central to the kingdom's unification, beside the comprehensive National Museum.",
      "ابدأ بالمتحف الوطني ثم المصمك وسوق الزل في مشوار واحد.",
      "Do the National Museum, then Masmak and Souq Al Zal in one trip."
    ],
    [
      "tour",
      "حافة العالم",
      "Edge of the World",
      "الرياض",
      "Riyadh",
      4.8,
      2,
      "منحدرات جبل طويق الشاهقة على بعد 90 كم من الرياض — إطلالة لا نهائية على الصحراء.",
      "The towering Tuwaiq escarpment 90km from Riyadh — an endless desert vista.",
      "اذهب مع رحلة منظمة وبسيارة دفع رباعي، واختم بالغروب.",
      "Go with an organized 4x4 tour and finish at sunset."
    ],
    [
      "tour",
      "جدة التاريخية (البلد)",
      "Historic Jeddah (Al Balad)",
      "جدة",
      "Jeddah",
      4.7,
      1,
      "بيوت حجرية مرجانية ورواشين خشبية من قرون، قلب جدة القديم وموقع تراث عالمي.",
      "Centuries-old coral-stone houses with wooden roshan balconies — Jeddah's old heart and a World Heritage site.",
      "امشِ فيها بعد العصر وجرّب البليلة من العربات الشعبية.",
      "Walk it after Asr and try balila from street carts."
    ],
    [
      "mall",
      "الرياض بارك",
      "Riyadh Park",
      "الرياض",
      "Riyadh",
      4.6,
      2,
      "من أحدث مولات الرياض: براندات عالمية وسينما آيماكس ومطاعم راقية.",
      "One of Riyadh's newest malls: global brands, an IMAX cinema and fine dining.",
      "مواقفه ضخمة لكن الويك إند مزدحم — اذهب مبكرًا.",
      "Parking is huge but weekends are packed — go early."
    ],
    [
      "mall",
      "النخيل مول",
      "Al Nakheel Mall",
      "الرياض",
      "Riyadh",
      4.6,
      2,
      "مول عائلي شهير شرق الرياض بمتاجر متنوعة ومنطقة ألعاب كبيرة.",
      "A popular family mall in east Riyadh with varied stores and a big play zone.",
      "قريب من غرناطة — اجمع المولين في يوم واحد.",
      "Near Granada — combine both malls in one day."
    ],
    [
      "mall",
      "رد سي مول",
      "Red Sea Mall",
      "جدة",
      "Jeddah",
      4.6,
      2,
      "أشهر مولات جدة قرب الكورنيش: تسوق وسينما وأكبر نافورة داخلية.",
      "Jeddah's most famous mall near the Corniche: shopping, cinema and a huge indoor fountain.",
      "اجمعه مع سهرة كورنيش جدة في نفس اليوم.",
      "Combine it with a Jeddah Corniche night."
    ],
    [
      "mall",
      "مول العرب جدة",
      "Mall of Arabia Jeddah",
      "جدة",
      "Jeddah",
      4.5,
      2,
      "مجمع ضخم قرب المطار بمتاجر عالمية ومدينة ألعاب داخلية.",
      "A huge complex near the airport with global stores and an indoor theme park.",
      "مثالي لمشوار أخير قبل رحلة الطيران.",
      "Perfect for a last stop before a flight."
    ],
    [
      "mall",
      "بوليفارد رياض سيتي",
      "Boulevard Riyadh City",
      "الرياض",
      "Riyadh",
      4.7,
      2,
      "مدينة ترفيه وتسوق مفتوحة: نوافير ومسارح ومطاعم عالمية في موسم الرياض.",
      "An open entertainment and shopping city: fountains, theatres and world restaurants during Riyadh Season.",
      "التذاكر حسب الفعاليات — تحقق من تقويم موسم الرياض.",
      "Tickets vary by event — check the Riyadh Season calendar."
    ],
    [
      "park",
      "وادي حنيفة",
      "Wadi Hanifa",
      "الرياض",
      "Riyadh",
      4.7,
      0,
      "وادٍ أخضر يمتد 120 كم بمماشي وبحيرات — رئة الرياض الطبيعية.",
      "A 120km green valley with walkways and lakes — Riyadh's natural lung.",
      "أجمل مقاطعه قرب الدرعية وقت العصر.",
      "Its prettiest stretch is near Diriyah in the afternoon."
    ],
    [
      "park",
      "حديقة الملك عبدالله",
      "King Abdullah Park",
      "الرياض",
      "Riyadh",
      4.5,
      1,
      "حديقة ضخمة ببحيرة ونافورة راقصة ومسارح مفتوحة في الملز.",
      "A huge park in Al Malaz with a lake, dancing fountain and open theatres.",
      "عروض النافورة تبدأ بعد المغرب.",
      "Fountain shows start after Maghrib."
    ],
    [
      "park",
      "كورنيش جدة الجديد",
      "Jeddah Corniche",
      "جدة",
      "Jeddah",
      4.7,
      0,
      "واجهة بحرية عصرية 30 كم: شواطئ ومنحوتات ومسارات وملاعب على البحر الأحمر.",
      "A modern 30km waterfront: beaches, sculptures, paths and courts on the Red Sea.",
      "نافورة الملك فهد — الأعلى في العالم — تُرى من الكورنيش ليلاً.",
      "King Fahd Fountain — the world's tallest — is visible from here at night."
    ],
    [
      "park",
      "منتزه الملك فهد",
      "King Fahd Park",
      "الدمام",
      "Dammam",
      4.5,
      0,
      "أكبر حدائق المنطقة الشرقية ببحيرات ومساحات خضراء واسعة.",
      "The Eastern Province's largest park with lakes and wide green spaces.",
      "نزهة عائلية مثالية يوم الجمعة.",
      "A perfect family picnic spot on Fridays."
    ],
    [
      "park",
      "حديقة السلام",
      "Salam Park",
      "الرياض",
      "Riyadh",
      4.5,
      1,
      "حديقة ببحيرة كبيرة وقوارب ومزارع نخيل في قلب الرياض.",
      "A park with a large lake, boats and palm groves in Riyadh's heart.",
      "ركوب القوارب وقت الغروب أجمل نشاط فيها.",
      "Boat rides at sunset are its best activity."
    ],
    [
      "play",
      "حديقة حيوان الرياض",
      "Riyadh Zoo",
      "الرياض",
      "Riyadh",
      4.4,
      1,
      "أكبر حديقة حيوان في المملكة بأكثر من 1500 حيوان وقطار داخلي.",
      "The kingdom's largest zoo with 1,500+ animals and an internal train.",
      "زر صباحًا — الحيوانات أنشط قبل الحر.",
      "Visit in the morning — animals are livelier before the heat."
    ],
    [
      "play",
      "فقيه أكواريوم",
      "Fakieh Aquarium",
      "جدة",
      "Jeddah",
      4.5,
      2,
      "الأكواريوم الوحيد في السعودية على كورنيش جدة مع عروض دلافين.",
      "Saudi Arabia's only public aquarium, on Jeddah's Corniche with dolphin shows.",
      "اجمعه مع الغروب على الكورنيش.",
      "Combine it with sunset on the Corniche."
    ],
    [
      "play",
      "سفاري الرياض",
      "Riyadh Safari",
      "الرياض",
      "Riyadh",
      4.5,
      2,
      "تجربة سفاري مفتوحة بحيوانات نادرة ضمن فعاليات موسم الرياض.",
      "An open safari experience with rare animals during Riyadh Season.",
      "احجز جولة السيارات المفتوحة لتجربة أقرب للحيوانات.",
      "Book the open-vehicle tour for a closer animal experience."
    ],
    [
      "play",
      "ونتر وندرلاند الرياض",
      "Winter Wonderland Riyadh",
      "الرياض",
      "Riyadh",
      4.6,
      2,
      "مدينة ملاهٍ شتوية ضخمة بألعاب عالمية وحلبة تزلج في موسم الرياض.",
      "A huge winter theme park with world rides and an ice rink during Riyadh Season.",
      "الألعاب الكبرى أولاً فور الدخول قبل الطوابير.",
      "Hit the big rides first at entry before queues build."
    ],
    [
      "play",
      "تشكي تشيز ومراكز الترفيه العائلي",
      "Family Entertainment Centers",
      "الرياض",
      "Riyadh",
      4.3,
      2,
      "مراكز ألعاب داخلية منتشرة في المولات: بولينج وأركيد ومناطق أطفال.",
      "Indoor play centers across the malls: bowling, arcades and kids' zones.",
      "عروض أيام الأسبوع أوفر بكثير للعائلات.",
      "Weekday family deals are far cheaper."
    ],
    [
      "night",
      "بوليفارد وورلد",
      "Boulevard World",
      "الرياض",
      "Riyadh",
      4.8,
      2,
      "مدينة عالمية مصغرة: ثقافات ومطاعم دول حول بحيرة صناعية — سهرة الرياض الأولى.",
      "A miniature world city: cultures and restaurants of many countries around a lagoon — Riyadh's top night out.",
      "خصص لها مساءً كاملاً وابدأ بمنطقة بلدك المفضل.",
      "Give it a full evening and start with your favourite country zone."
    ],
    [
      "night",
      "برج المملكة — الجسر المعلق",
      "Kingdom Centre Sky Bridge",
      "الرياض",
      "Riyadh",
      4.6,
      2,
      "جسر زجاجي في الطابق 99 يطل على الرياض مضيئة بالكامل ليلاً.",
      "A glass bridge on floor 99 overlooking Riyadh fully lit at night.",
      "آخر موعد دخول قبل الإغلاق بساعة — خطط accordingly.",
      "Last entry is an hour before closing — plan ahead."
    ],
    [
      "night",
      "سهرات البجيري والدرعية",
      "Al Bujairi Night Terraces",
      "الدرعية",
      "Diriyah",
      4.8,
      2,
      "مطاعم ومقاهٍ راقية على تراسات تطل على حي البقيعة التاريخي المضيء.",
      "Upscale restaurants and cafés on terraces facing the illuminated historic quarter.",
      "الخميس والجمعة تحتاج حجزًا مؤكدًا.",
      "Thursdays and Fridays need confirmed booking."
    ],
    [
      "night",
      "واجهة جدة البحرية ليلاً",
      "Jeddah Waterfront Nights",
      "جدة",
      "Jeddah",
      4.6,
      0,
      "سهرات على البحر الأحمر: مقاهٍ وشيشة وشاورما بحرية ونسيم الليل.",
      "Red Sea nights: cafés, seafood and the night breeze.",
      "أجواء الجمعة ليلاً هي الألطف طوال الأسبوع.",
      "Friday night has the week's nicest vibe."
    ],
    [
      "night",
      "حي السفارات والمقاهي",
      "Diplomatic Quarter Cafés",
      "الرياض",
      "Riyadh",
      4.5,
      2,
      "حي هادئ راقٍ بمقاهٍ متخصصة وحدائق — سهرة الرياض الهادئة.",
      "A calm upscale quarter with specialty cafés and gardens — Riyadh's quiet night.",
      "مقاهي القهوة المختصة هناك من الأفضل في المدينة.",
      "Its specialty coffee shops are among the city's best."
    ]
  ],
  "FR": [
    [
      "tour",
      "برج إيفل",
      "Eiffel Tower",
      "باريس",
      "Paris",
      4.8,
      2,
      "رمز فرنسا من 1889: 330 مترًا ومنصات مشاهدة على 3 مستويات فوق باريس.",
      "France's icon since 1889: 330m with viewing platforms on three levels over Paris.",
      "احجز القمة أونلاين قبلها بأسابيع في الصيف.",
      "Book the summit online weeks ahead in summer."
    ],
    [
      "tour",
      "متحف اللوفر",
      "Louvre Museum",
      "باريس",
      "Paris",
      4.8,
      2,
      "أكبر متحف في العالم وبيت الموناليزا: 35 ألف عمل في قصر ملكي سابق.",
      "The world's largest museum and home of the Mona Lisa: 35,000 works in a former royal palace.",
      "ادخل من بوابة الأسد لتفادي طابور الهرم.",
      "Enter via the Lion's Gate to skip the pyramid queue."
    ],
    [
      "tour",
      "قصر فرساي",
      "Palace of Versailles",
      "فرساي",
      "Versailles",
      4.8,
      2,
      "قصر لويس الرابع عشر الأسطوري: قاعة المرايا وحدائق لا نهائية ونوافير موسيقية.",
      "Louis XIV's legendary palace: the Hall of Mirrors, endless gardens and musical fountains.",
      "خصص يومًا كاملاً وزر الحدائق بعربة غولف مستأجرة.",
      "Give it a full day and tour the gardens by rented golf cart."
    ],
    [
      "tour",
      "كاتدرائية نوتردام ومونمارتر",
      "Notre-Dame & Montmartre",
      "باريس",
      "Paris",
      4.7,
      1,
      "جزيرة المدينة وكاتدرائيتها القوطية، ثم تل مونمارتر وبازيليك القلب المقدس وفناني الشوارع.",
      "Île de la Cité and its Gothic cathedral, then Montmartre hill, Sacré-Cœur and street artists.",
      "اصعد قباب القلب المقدس لغروب بانورامي مجاني تقريبًا.",
      "Climb Sacré-Cœur's dome for a near-free panoramic sunset."
    ],
    [
      "tour",
      "قوس النصر والشانزليزيه",
      "Arc de Triomphe & Champs-Élysées",
      "باريس",
      "Paris",
      4.7,
      1,
      "أشهر شارع في العالم من قوس النصر إلى ساحة الكونكورد.",
      "The world's most famous avenue, from the Arc de Triomphe to Place de la Concorde.",
      "قمة القوس عند الغروب تعطي أجمل صورة لبرج إيفل.",
      "The Arc's rooftop at sunset gives the best Eiffel Tower photo."
    ],
    [
      "mall",
      "غاليري لافاييت",
      "Galeries Lafayette",
      "باريس",
      "Paris",
      4.7,
      2,
      "متجر باريس الأشهر تحت قبة زجاجية ملونة من 1912 وتراس سطح بإطلالة مجانية.",
      "Paris's most famous department store under a 1912 stained-glass dome, with a free rooftop terrace.",
      "التراس العلوي مجاني — لا تفوّت إطلالته على الأوبرا.",
      "The rooftop terrace is free — don't miss its Opera view."
    ],
    [
      "mall",
      "لا فالي فيلاج",
      "La Vallée Village",
      "قرب باريس",
      "Near Paris",
      4.5,
      2,
      "قرية أوتليت فاخرة بأكثر من 110 بوتيكات عالمية بخصومات طوال العام.",
      "A luxury outlet village with 110+ global boutiques at year-round discounts.",
      "اجمعها مع ديزني لاند في نفس الاتجاه واليوم.",
      "Combine it with Disneyland in the same direction and day."
    ],
    [
      "mall",
      "لو بون مارشيه",
      "Le Bon Marché",
      "باريس",
      "Paris",
      4.6,
      3,
      "أقدم متجر كبير في العالم (1852) وقاعة طعام «لا غراند إبيسري» الأسطورية.",
      "The world's oldest department store (1852) with the legendary La Grande Épicerie food hall.",
      "قاعة الطعام وحدها تستحق الزيارة لعشاق الأكل.",
      "The food hall alone is worth it for foodies."
    ],
    [
      "mall",
      "فوروم دي هال",
      "Forum des Halles",
      "باريس",
      "Paris",
      4.4,
      1,
      "مجمع تسوق ضخم تحت الأرض في قلب باريس حول حديقة نيلسون مانديلا.",
      "A huge underground shopping complex in Paris's heart around the Nelson Mandela garden.",
      "متصل بأكبر محطة مترو في أوروبا — شاتليه.",
      "Connected to Europe's biggest metro hub — Châtelet."
    ],
    [
      "mall",
      "شارع ريفولي وسانت أونوريه",
      "Rue de Rivoli & Saint-Honoré",
      "باريس",
      "Paris",
      4.6,
      3,
      "شريان التسوق الفاخر: بوتيكات الأزياء العالمية بجوار حدائق التويلري.",
      "The luxury shopping artery: global fashion boutiques beside the Tuileries Gardens.",
      "ابدأ من ساحة فاندوم وامشِ غربًا.",
      "Start at Place Vendôme and walk west."
    ],
    [
      "park",
      "حدائق لوكسمبورغ",
      "Luxembourg Gardens",
      "باريس",
      "Paris",
      4.8,
      0,
      "حديقة باريس المحبوبة: نوافير وقصر وملاعب شطرنج وقوارب شراعية للأطفال.",
      "Paris's beloved garden: fountains, a palace, chess lawns and kids' sailboats.",
      "استأجر قاربًا شراعيًا صغيرًا للنافورة — طقس باريسي أصيل.",
      "Rent a tiny sailboat for the fountain — a true Parisian ritual."
    ],
    [
      "park",
      "حديقة التويلري",
      "Tuileries Garden",
      "باريس",
      "Paris",
      4.7,
      0,
      "حديقة ملكية بين اللوفر والكونكورد بتماثيل وبرك وكراسي خضراء شهيرة.",
      "A royal garden between the Louvre and Concorde with statues, ponds and famous green chairs.",
      "أجمل مشي صباحي قبل ازدحام اللوفر.",
      "The prettiest morning walk before Louvre crowds."
    ],
    [
      "park",
      "شان دو مارس",
      "Champ de Mars",
      "باريس",
      "Paris",
      4.7,
      0,
      "المساحة الخضراء أسفل برج إيفل — نزهات نهارًا وتألق البرج ليلاً كل ساعة.",
      "The green lawn beneath the Eiffel Tower — picnics by day, the tower's hourly sparkle by night.",
      "النزهة عند الغروب ومشاهدة وميض البرج تجربة مجانية كاملة.",
      "A sunset picnic plus the tower sparkle is a full free experience."
    ],
    [
      "park",
      "غابة بولونيا",
      "Bois de Boulogne",
      "باريس",
      "Paris",
      4.5,
      0,
      "غابة باريس الكبرى: بحيرات وقوارب وشلال وحديقة أكليماتاسيون.",
      "Paris's great forest: lakes, rowing boats, a waterfall and the Jardin d'Acclimatation.",
      "استأجر قارب تجديف في بحيرة إنفيريور.",
      "Rent a rowboat on Lac Inférieur."
    ],
    [
      "park",
      "حديقة النباتات",
      "Jardin des Plantes",
      "باريس",
      "Paris",
      4.6,
      1,
      "حديقة نباتية ملكية من 1635 ببيوت زجاجية ومتحف تاريخ طبيعي وحديقة حيوان صغيرة.",
      "A royal botanical garden from 1635 with glasshouses, a natural history museum and a small zoo.",
      "البيوت الزجاجية الاستوائية ملاذ دافئ في الشتاء.",
      "The tropical glasshouses are a warm winter escape."
    ],
    [
      "play",
      "ديزني لاند باريس",
      "Disneyland Paris",
      "مارن لا فاليه",
      "Marne-la-Vallée",
      4.7,
      3,
      "أكثر وجهة سياحية زيارة في أوروبا: منتزهان وألعاب وعروض ديزني الكاملة.",
      "Europe's most visited destination: two parks with full Disney rides and shows.",
      "حمّل التطبيق لمتابعة أوقات الانتظار وحجز المطاعم.",
      "Use the app to track wait times and book restaurants."
    ],
    [
      "play",
      "بارك أستريكس",
      "Parc Astérix",
      "قرب باريس",
      "Near Paris",
      4.6,
      2,
      "مدينة ملاهٍ فرنسية بروح أستريكس وأفعوانيات من الأقوى في أوروبا.",
      "A French theme park in the spirit of Astérix with some of Europe's strongest coasters.",
      "أقل ازدحامًا من ديزني غالبًا وأرخص.",
      "Usually less crowded and cheaper than Disney."
    ],
    [
      "play",
      "حديقة حيوان باريس",
      "Paris Zoological Park",
      "باريس",
      "Paris",
      4.4,
      2,
      "حديقة حيوان حديثة في غابة فانسين بخمس مناطق حيوية عالمية.",
      "A modern zoo in the Bois de Vincennes with five global biozones.",
      "بيت الزجاج الاستوائي أجمل أقسامها.",
      "The tropical glasshouse is its finest section."
    ],
    [
      "play",
      "أكواريوم باريس",
      "Aquarium de Paris",
      "باريس",
      "Paris",
      4.4,
      2,
      "أكواريوم تاريخي في تروكاديرو يواجه برج إيفل، بأسماك قرش وسينما.",
      "A historic aquarium at Trocadéro facing the Eiffel Tower, with sharks and a cinema.",
      "اجمعه مع صور برج إيفل من ساحة تروكاديرو.",
      "Combine it with Eiffel photos from Trocadéro square."
    ],
    [
      "play",
      "مدينة العلوم — لا فيليت",
      "Cité des Sciences, La Villette",
      "باريس",
      "Paris",
      4.5,
      2,
      "أكبر متحف علوم في أوروبا: غواصة حقيقية وقبة سماوية وتجارب تفاعلية.",
      "Europe's largest science museum: a real submarine, planetarium and hands-on exhibits.",
      "مدينة الأطفال بداخلها تحتاج حجز جلسات مسبقًا.",
      "Its Cité des Enfants needs advance session booking."
    ],
    [
      "night",
      "مولان روج",
      "Moulin Rouge",
      "باريس",
      "Paris",
      4.6,
      3,
      "الكباريه الأشهر في العالم في مونمارتر منذ 1889 — عرض «فيري» الأسطوري.",
      "The world's most famous cabaret in Montmartre since 1889 — the legendary \"Féerie\" show.",
      "احجز العرض مع العشاء لتجربة كاملة، قبلها بأسابيع.",
      "Book show-with-dinner weeks ahead for the full experience."
    ],
    [
      "night",
      "رحلة السين الليلية",
      "Seine Night Cruise",
      "باريس",
      "Paris",
      4.7,
      2,
      "إبحار ساعة تحت جسور باريس المضيئة وبجوار نوتردام وبرج إيفل المتألق.",
      "A one-hour cruise under Paris's lit bridges, past Notre-Dame and the sparkling Eiffel Tower.",
      "اختر رحلة بعد الغروب مباشرة لترى المدينة تشتعل بالأضواء.",
      "Pick the sailing right after sunset to watch the city light up."
    ],
    [
      "night",
      "مونمارتر ليلاً",
      "Montmartre by Night",
      "باريس",
      "Paris",
      4.7,
      0,
      "أزقة فنية ومقاهٍ وكروم العنب الأخيرة في باريس تحت أضواء دافئة.",
      "Artistic alleys, cafés and Paris's last vineyard under warm lights.",
      "اختم السهرة على درجات القلب المقدس المطلّة على المدينة.",
      "End the night on Sacré-Cœur's steps above the city."
    ],
    [
      "night",
      "الحي اللاتيني",
      "Latin Quarter Nights",
      "باريس",
      "Paris",
      4.6,
      1,
      "مقاهي طلابية ومكتبات ونوادي جاز حول السوربون وشكسبير آند كومباني.",
      "Student cafés, bookshops and jazz clubs around the Sorbonne and Shakespeare & Company.",
      "نوادي الجاز في الأقبية تجربة باريسية أصيلة.",
      "The cellar jazz clubs are an authentic Parisian experience."
    ],
    [
      "night",
      "الشانزليزيه ليلاً",
      "Champs-Élysées by Night",
      "باريس",
      "Paris",
      4.6,
      1,
      "الشارع الأشهر مضيئًا من الكونكورد حتى قوس النصر المتوهج.",
      "The famous avenue lit from Concorde to the glowing Arc de Triomphe.",
      "امشِه صعودًا نحو القوس لصور أفضل.",
      "Walk it uphill toward the Arc for better photos."
    ]
  ],
  "IT": [
    [
      "tour",
      "الكولوسيوم",
      "Colosseum",
      "روما",
      "Rome",
      4.8,
      2,
      "أكبر مدرج روماني باقٍ في العالم (50 ألف متفرج) ورمز روما الأبدي من عام 80م.",
      "The world's largest surviving Roman amphitheatre (50,000 seats) and Rome's eternal symbol since 80 AD.",
      "تذكرة مشتركة مع المنتدى الروماني واحجز أونلاين لتفادي الطابور.",
      "The combo ticket with the Roman Forum, booked online, skips the queue."
    ],
    [
      "tour",
      "الفاتيكان وكنيسة سيستينا",
      "Vatican Museums & Sistine Chapel",
      "روما",
      "Rome",
      4.8,
      3,
      "متاحف الفاتيكان وسقف ميكيلانجيلو الأسطوري وكاتدرائية القديس بطرس الأكبر في العالم.",
      "The Vatican Museums, Michelangelo's legendary ceiling and the world's largest church, St Peter's.",
      "ادخل أول فتحة صباحية واتجه مباشرة إلى سيستينا قبل الزحام.",
      "Take the first morning entry and head straight to the Sistine Chapel."
    ],
    [
      "tour",
      "نافورة تريفي والبانثيون",
      "Trevi Fountain & Pantheon",
      "روما",
      "Rome",
      4.8,
      0,
      "أشهر نافورة باروكية في العالم، وقبة البانثيون الخرسانية الأعظم منذ 1900 عام.",
      "The world's most famous Baroque fountain, and the Pantheon's unmatched 1,900-year-old concrete dome.",
      "زر تريفي فجرًا لصور بلا زحام، وارمِ عملة بيدك اليمنى.",
      "Visit Trevi at dawn for crowd-free photos; toss the coin with your right hand."
    ],
    [
      "tour",
      "البندقية — سان ماركو والقناة الكبرى",
      "Venice — St Mark's & Grand Canal",
      "البندقية",
      "Venice",
      4.9,
      2,
      "ساحة سان ماركو وقصر الدوقات وجولة الجندول في القناة الكبرى — مدينة لا تشبه غيرها.",
      "St Mark's Square, the Doge's Palace and a gondola ride on the Grand Canal — a city like no other.",
      "ال vaporetto رقم 1 جولة رخيصة مذهلة في القناة الكبرى.",
      "Vaporetto line 1 is a cheap, stunning Grand Canal tour."
    ],
    [
      "tour",
      "كاتدرائية فلورنسا وغاليريا أوفيتسي",
      "Florence Duomo & Uffizi",
      "فلورنسا",
      "Florence",
      4.8,
      2,
      "قبة برونليسكي العبقرية ومتحف أوفيتسي بكنوز النهضة: بوتيتشيلي وليوناردو.",
      "Brunelleschi's genius dome and the Uffizi's Renaissance treasures: Botticelli and Leonardo.",
      "احجز صعود القبة والأوفيتسي معًا أونلاين قبل السفر.",
      "Book the dome climb and Uffizi together online before travelling."
    ],
    [
      "mall",
      "غاليريا فيتوريو إيمانويل الثاني",
      "Galleria Vittorio Emanuele II",
      "ميلانو",
      "Milan",
      4.8,
      2,
      "أقدم مول مغطى في العالم (1877): قبة زجاجية وبوتيكات فاخرة بجوار الدومو.",
      "The world's oldest covered mall (1877): a glass dome and luxury boutiques beside the Duomo.",
      "دوّر كعبك على ثور الفسيفساء لجلب الحظ كما يفعل المحليون.",
      "Spin your heel on the mosaic bull for luck, like locals do."
    ],
    [
      "mall",
      "أوتليت سيرافالي",
      "Serravalle Designer Outlet",
      "قرب ميلانو",
      "Near Milan",
      4.5,
      2,
      "أكبر أوتليت في أوروبا: 300 متجر مصممين بخصومات حتى 70%.",
      "Europe's largest outlet: 300 designer stores with discounts up to 70%.",
      "حافلات مباشرة من ميلانو — احجز مقعدك ذهابًا وعودة.",
      "Direct buses run from Milan — book return seats."
    ],
    [
      "mall",
      "غاليريا ألبرتو سوردي",
      "Galleria Alberto Sordi",
      "روما",
      "Rome",
      4.5,
      1,
      "غاليريا أنيقة من 1922 في فيا ديل كورسو بمتاجر ومقاهٍ تاريخية.",
      "An elegant 1922 gallery on Via del Corso with stores and historic cafés.",
      "استراحة قهوة مثالية أثناء تسوق وسط روما.",
      "A perfect coffee break during central Rome shopping."
    ],
    [
      "mall",
      "لا ريناشينتي روما",
      "La Rinascente Roma",
      "روما",
      "Rome",
      4.5,
      2,
      "متجر إيطالي فاخر يعرض قناة مائية رومانية قديمة في قاعه السفلي.",
      "An Italian luxury store displaying an ancient Roman aqueduct in its basement.",
      "لا تفوّت رؤية القناة الأثرية في الطابق السفلي — مجانًا.",
      "Don't miss the ancient aqueduct in the basement — free."
    ],
    [
      "mall",
      "سوق سان لورينزو",
      "San Lorenzo Market",
      "فلورنسا",
      "Florence",
      4.4,
      1,
      "سوق جلود وحرف توسكانية حول السوق المركزي للطعام.",
      "A leather and Tuscan crafts market around the central food market.",
      "فاصل دائمًا، واختم بغداء في الطابق العلوي للسوق المركزي.",
      "Always haggle, and finish with lunch upstairs in the Mercato Centrale."
    ],
    [
      "park",
      "حدائق فيلا بورغيزي",
      "Villa Borghese Gardens",
      "روما",
      "Rome",
      4.7,
      1,
      "حديقة روما الرومانسية: بحيرة بقوارب ومعابد وغاليريا بورغيزي للفن.",
      "Rome's romantic park: a boating lake, temples and the Borghese art gallery.",
      "استأجر دراجة أو قاربًا في البحيرة وقت العصر.",
      "Rent a bike or a lake boat in the afternoon."
    ],
    [
      "park",
      "حديقة بوبولي",
      "Boboli Gardens",
      "فلورنسا",
      "Florence",
      4.6,
      2,
      "حدائق ميديتشي الملكية خلف قصر بيتي: تماثيل وكهوف وإطلالات على فلورنسا.",
      "The Medici royal gardens behind Pitti Palace: statues, grottoes and Florence views.",
      "تذكرتها تشمل قصر بيتي غالبًا — تحقق من الباقة.",
      "Its ticket often includes Pitti Palace — check the bundle."
    ],
    [
      "park",
      "باركو سيمبيوني",
      "Parco Sempione",
      "ميلانو",
      "Milan",
      4.6,
      0,
      "حديقة ميلانو الكبرى بين قلعة سفورزا وقوس السلام ببرج برانكا للإطلالة.",
      "Milan's great park between Sforza Castle and the Arch of Peace, with the Branca Tower viewpoint.",
      "اصعد برج برانكا لغروب على أفق ميلانو.",
      "Climb Torre Branca for sunset over Milan's skyline."
    ],
    [
      "park",
      "حديقة البرتقال",
      "Orange Garden (Savello Park)",
      "روما",
      "Rome",
      4.7,
      0,
      "حديقة برتقال على تل أفنتين بأشهر إطلالة غروب على روما وقبة القديس بطرس.",
      "An orange garden on the Aventine Hill with Rome's most famous sunset view toward St Peter's.",
      "بجوارها ثقب مفتاح فرسان مالطا الشهير — مرّ عليه.",
      "The Knights of Malta keyhole is next door — stop by."
    ],
    [
      "park",
      "حدائق الفاتيكان",
      "Vatican Gardens",
      "روما",
      "Rome",
      4.7,
      2,
      "حدائق بابوية هادئة من القرن 13 لا تُزار إلا بجولات محجوزة مسبقًا.",
      "Peaceful papal gardens from the 13th century, visitable only on pre-booked tours.",
      "احجز الجولة أونلاين قبل أسابيع — الأماكن محدودة جدًا.",
      "Book the tour online weeks ahead — places are very limited."
    ],
    [
      "play",
      "غاردالاند",
      "Gardaland",
      "بحيرة غاردا",
      "Lake Garda",
      4.7,
      2,
      "أكبر مدينة ملاهٍ في إيطاليا على بحيرة غاردا مع أكواريوم سي لايف.",
      "Italy's largest theme park on Lake Garda, with a Sea Life aquarium.",
      "اجمعها مع يوم بحيرة غاردا وقرى سيرميوني.",
      "Combine it with a Lake Garda day in Sirmione."
    ],
    [
      "play",
      "تشينيتشيتا وورلد",
      "Cinecittà World",
      "روما",
      "Rome",
      4.4,
      2,
      "مدينة ملاهٍ سينمائية في استوديوهات روما الشهيرة: ديكورات أفلام وألعاب.",
      "A cinema theme park at Rome's famous studios: film sets and rides.",
      "عروض الغرب الأمريكي محبوبة للأطفال.",
      "The Wild West shows are a hit with kids."
    ],
    [
      "play",
      "بيوباركو روما",
      "Bioparco di Roma",
      "روما",
      "Rome",
      4.4,
      1,
      "حديقة حيوان روما التاريخية داخل فيلا بورغيزي منذ 1911.",
      "Rome's historic zoo inside Villa Borghese since 1911.",
      "اجمعها مع نزهة الحديقة في نفس اليوم.",
      "Combine it with a park picnic the same day."
    ],
    [
      "play",
      "أكواريوم جنوة",
      "Aquarium of Genoa",
      "جنوة",
      "Genoa",
      4.6,
      2,
      "أكبر أكواريوم في إيطاليا في ميناء جنوة القديم من تصميم رينزو بيانو.",
      "Italy's largest aquarium in Genoa's old port, designed by Renzo Piano.",
      "اشترِ تذكرة مشتركة مع سفينة القراصنة «نبتون».",
      "Get the combo ticket with the Neptune pirate ship."
    ],
    [
      "play",
      "رينبو ماجيك لاند",
      "Rainbow MagicLand",
      "قرب روما",
      "Near Rome",
      4.3,
      2,
      "مدينة ملاهٍ عائلية بأفعوانيات وعروض سحرية شرق روما.",
      "A family theme park with coasters and magic shows east of Rome.",
      "حافلات من محطة تيرميني تسهل الوصول.",
      "Buses from Termini station make it easy to reach."
    ],
    [
      "night",
      "حي تراستيفيري",
      "Trastevere by Night",
      "روما",
      "Rome",
      4.8,
      1,
      "أزقة مرصوفة ومطاعم رومانية أصيلة وسهرات شبابية عبر نهر التيبر.",
      "Cobblestone alleys, authentic Roman trattorias and youthful nights across the Tiber.",
      "احجز تراتوريا محلية وتجنب قوائم الصور السياحية.",
      "Book a local trattoria and skip the picture-menu tourist spots."
    ],
    [
      "night",
      "ساحة نافونا ليلاً",
      "Piazza Navona by Night",
      "روما",
      "Rome",
      4.8,
      0,
      "ساحة باروكية بنوافير برنيني تضيء ليلاً بمقاهٍ وفنانين.",
      "A Baroque square with Bernini fountains, lit at night with cafés and artists.",
      "جيلاتو من المقاهي الجانبية أرخص من مقاهي الساحة.",
      "Gelato from side streets is cheaper than square cafés."
    ],
    [
      "night",
      "لا سكالا ميلانو",
      "Teatro alla Scala",
      "ميلانو",
      "Milan",
      4.8,
      3,
      "أشهر دار أوبرا في العالم منذ 1778 — سهرة ميلانو الأرقى.",
      "The world's most famous opera house since 1778 — Milan's classiest night.",
      "تذاكر اللحظة الأخيرة للشباب بأسعار رمزية أحيانًا.",
      "Last-minute youth tickets are sometimes symbolic-priced."
    ],
    [
      "night",
      "حي بريرا",
      "Brera District",
      "ميلانو",
      "Milan",
      4.6,
      2,
      "حي الفن البوهيمي: غاليريات ومقاهٍ وأبيريتيفو ميلاني أصيل.",
      "The bohemian art district: galleries, cafés and authentic Milanese aperitivo.",
      "جرّب الأبيريتيفو بين 6 و9 مساءً — مشروب وبوفيه.",
      "Try aperitivo between 6 and 9pm — a drink plus buffet."
    ],
    [
      "night",
      "جندول البندقية الليلي",
      "Venice Gondola by Night",
      "البندقية",
      "Venice",
      4.7,
      3,
      "إبحار صامت في قنوات مضيئة تحت جسور عمرها قرون — رومانسية لا تُنسى.",
      "A silent glide through lit canals under centuries-old bridges — unforgettable romance.",
      "اتفق على المسار والمدة والسعر قبل الركوب دائمًا.",
      "Always agree route, duration and price before boarding."
    ]
  ],
  "TR": [
    [
      "tour",
      "آيا صوفيا",
      "Hagia Sophia",
      "إسطنبول",
      "Istanbul",
      4.9,
      1,
      "تحفة بيزنطية من 537م: كاتدرائية ثم جامع ومتحف، قبتها أعجوبة هندسية.",
      "A Byzantine masterpiece from 537 AD: cathedral, mosque and museum — its dome an engineering wonder.",
      "زرها مبكرًا واجمعها مع المسجد الأزرق في ساحة واحدة.",
      "Visit early and combine with the Blue Mosque in one square."
    ],
    [
      "tour",
      "المسجد الأزرق",
      "Blue Mosque (Sultan Ahmed)",
      "إسطنبول",
      "Istanbul",
      4.8,
      0,
      "جامع السلطان أحمد بست مآذن و20 ألف بلاطة إزنيك زرقاء.",
      "Sultan Ahmed Mosque with six minarets and 20,000 blue İznik tiles.",
      "مغلق للزوار وقت الصلوات — خطط حول المواعيد.",
      "Closed to visitors during prayers — plan around the times."
    ],
    [
      "tour",
      "قصر توبكابي",
      "Topkapi Palace",
      "إسطنبول",
      "Istanbul",
      4.8,
      2,
      "مقر سلاطين العثمانيين 400 عام: كنوز وخناجر مرصعة وإطلالات على البوسفور.",
      "Seat of Ottoman sultans for 400 years: treasures, jewelled daggers and Bosphorus views.",
      "قسم الحرملك يستحق التذكرة الإضافية.",
      "The Harem section is worth the extra ticket."
    ],
    [
      "tour",
      "البازار الكبير",
      "Grand Bazaar",
      "إسطنبول",
      "Istanbul",
      4.6,
      1,
      "أقدم سوق مغطى في العالم (1461): 61 شارعًا و4000 متجر من السجاد للمجوهرات.",
      "The world's oldest covered market (1461): 61 streets and 4,000 shops from carpets to jewellery.",
      "فاصل بابتسامة وابدأ من ثلث السعر في الحرف اليدوية.",
      "Haggle with a smile, starting at a third for handicrafts."
    ],
    [
      "tour",
      "كابادوكيا — مداخن الجنيات",
      "Cappadocia Fairy Chimneys",
      "كابادوكيا",
      "Cappadocia",
      4.9,
      3,
      "وديان صخرية بركانية ومدن تحت الأرض ومناطيد ملونة عند الفجر في غوريميه.",
      "Volcanic rock valleys, underground cities and colourful balloons at dawn in Göreme.",
      "رحلة المنطاد تُحجز قبلها بأيام وتلغى مع الرياح — اترك يومًا احتياطيًا.",
      "Book the balloon days ahead and keep a spare day for wind cancellations."
    ],
    [
      "mall",
      "إستينيا بارك",
      "Istinye Park",
      "إسطنبول",
      "Istanbul",
      4.7,
      2,
      "مول فاخر بقسم مفتوح كشارع أوروبي وبراندات عالمية ومطاعم راقية.",
      "A luxury mall with an open-air European-street section, global brands and fine dining.",
      "القسم الخارجي أجمل وقت للتصوير والتسوق معًا.",
      "The outdoor section is best for photos and shopping together."
    ],
    [
      "mall",
      "مول إسطنبول",
      "Mall of Istanbul",
      "إسطنبول",
      "Istanbul",
      4.6,
      2,
      "من أكبر مولات تركيا: تسوق ومدينة ملاهٍ داخلية «موي بارك».",
      "One of Türkiye's largest malls: shopping plus the indoor Moi Park theme park.",
      "قريب من المطار الجديد نسبيًا — مناسب ليوم أخير.",
      "Relatively near the new airport — good for a last day."
    ],
    [
      "mall",
      "زورلو سنتر",
      "Zorlu Center",
      "إسطنبول",
      "Istanbul",
      4.6,
      3,
      "مجمع فاخر بمتاجر أبل وبراندات عالمية ومركز فنون ومسرح.",
      "A luxury complex with Apple, global brands and an arts centre and theatre.",
      "تحقق من حفلات مركز زورلو للفنون أثناء زيارتك.",
      "Check Zorlu PSM concerts during your visit."
    ],
    [
      "mall",
      "جواهر مول",
      "Cevahir Mall",
      "إسطنبول",
      "Istanbul",
      4.5,
      1,
      "من أكبر مولات أوروبا في شيشلي: ستة طوابق وساعة زجاجية عملاقة.",
      "One of Europe's largest malls in Şişli: six floors and a giant glass clock.",
      "متصل مباشرة بمحطة مترو شيشلي.",
      "Directly connected to Şişli metro station."
    ],
    [
      "mall",
      "كانيون",
      "Kanyon",
      "إسطنبول",
      "Istanbul",
      4.5,
      2,
      "مول مفتوح بتصميم وادٍ منحني في حي ليفنت التجاري.",
      "An open-air mall shaped like a curving canyon in the Levent business district.",
      "مقاهيه مثالية لاستراحة عمل أو تسوق هادئ.",
      "Its cafés are perfect for a work break or calm shopping."
    ],
    [
      "park",
      "حديقة غولهانة",
      "Gülhane Park",
      "إسطنبول",
      "Istanbul",
      4.7,
      0,
      "حديقة قصر توبكابي التاريخية: أشجار عتيقة وإطلالة على البوسفور ومقاهٍ.",
      "Topkapi Palace's historic garden: ancient trees, Bosphorus views and cafés.",
      "في أبريل يغمرها مهرجان التوليب — أجمل أوقاتها.",
      "April's tulip festival is its prettiest time."
    ],
    [
      "park",
      "إميرغان بارك",
      "Emirgan Park",
      "إسطنبول",
      "Istanbul",
      4.7,
      0,
      "تلال خضراء على البوسفور تشتهر بمليون زهرة توليب في الربيع.",
      "Green hills on the Bosphorus famous for a million spring tulips.",
      "الإفطار التركي في أكشاكها الصفراء تجربة محلية محبوبة.",
      "Turkish breakfast in its yellow pavilions is a local favourite."
    ],
    [
      "park",
      "غابة بلغراد",
      "Belgrad Forest",
      "إسطنبول",
      "Istanbul",
      4.6,
      0,
      "غابة إسطنبول الكبرى: مسارات مشي وجري وبحيرات وسدود تاريخية.",
      "Istanbul's great forest: walking and running trails, lakes and historic dams.",
      "أفضل هروب من زحام المدينة في أقل من ساعة.",
      "The best escape from city crowds in under an hour."
    ],
    [
      "park",
      "شلالات دودن",
      "Düden Waterfalls",
      "أنطاليا",
      "Antalya",
      4.6,
      1,
      "شلال يسقط من جرف مباشرة في البحر المتوسط — مشهد أنطاليا الأشهر.",
      "A waterfall dropping from a cliff straight into the Mediterranean — Antalya's signature sight.",
      "شاهد الشلال السفلي من قارب لمشهد كامل.",
      "See the lower falls from a boat for the full view."
    ],
    [
      "park",
      "حديقة يلدز",
      "Yıldız Park",
      "إسطنبول",
      "Istanbul",
      4.6,
      0,
      "حديقة قصر سلطاني بين بشكتاش وأورتاكوي بجسور معلقة وبحيرات.",
      "A sultans' palace garden between Beşiktaş and Ortaköy with hanging bridges and ponds.",
      "هادئة حتى في الويك إند مقارنة بحدائق المركز.",
      "Calm even on weekends compared with central parks."
    ],
    [
      "play",
      "إسفانبول (فيالاند)",
      "Isfanbul Theme Park (Vialand)",
      "إسطنبول",
      "Istanbul",
      4.5,
      2,
      "أكبر مدينة ملاهٍ في تركيا مع مول تسوق ملحق في أيوب سلطان.",
      "Türkiye's largest theme park with an attached shopping mall in Eyüpsultan.",
      "اجمعها مع تلفريك بيير لوتي القريب.",
      "Combine it with the nearby Pierre Loti cable car."
    ],
    [
      "play",
      "أكواريوم إسطنبول",
      "Istanbul Aquarium",
      "إسطنبول",
      "Istanbul",
      4.5,
      2,
      "أكواريوم ضخم في فلوريا بـ17 منطقة عالمية ونفق أسماك قرش.",
      "A huge aquarium in Florya with 17 world zones and a shark tunnel.",
      "على البحر مباشرة — اختم بمشي على شاطئ فلوريا.",
      "Right on the sea — finish with a Florya beach walk."
    ],
    [
      "play",
      "تلفريك بيير لوتي",
      "Pierre Loti Cable Car",
      "إسطنبول",
      "Istanbul",
      4.6,
      1,
      "تلفريك قصير يصعد لتلة بيير لوتي ومقهاها المطلة على القرن الذهبي.",
      "A short cable car up to Pierre Loti hill and its café over the Golden Horn.",
      "اشرب الشاي التركي في المقهى وقت الغروب.",
      "Drink Turkish tea at the café at sunset."
    ],
    [
      "play",
      "ليغولاند ديسكفري",
      "LEGOLAND Discovery Centre",
      "إسطنبول",
      "Istanbul",
      4.3,
      2,
      "عالم ليغو داخلي للأطفال داخل فوروم إسطنبول مع إسطنبول مصغرة.",
      "An indoor LEGO world for kids inside Forum Istanbul, with a miniature Istanbul.",
      "لأعمار 3–10 سنوات أساسًا — خطط حسب أعمار أطفالك.",
      "Best for ages 3–10 — plan by your kids' ages."
    ],
    [
      "play",
      "مينيا تورك",
      "Miniatürk",
      "إسطنبول",
      "Istanbul",
      4.6,
      1,
      "حديقة مجسمات مصغرة لأشهر معالم تركيا على ضفة القرن الذهبي.",
      "A miniature park of Türkiye's famous landmarks on the Golden Horn bank.",
      "جولة سريعة تخطط منها بقية رحلتك في إسطنبول.",
      "A quick tour to plan the rest of your Istanbul trip from."
    ],
    [
      "night",
      "رحلة البوسفور الليلية",
      "Bosphorus Night Cruise",
      "إسطنبول",
      "Istanbul",
      4.7,
      2,
      "إبحار بين قارتين تحت جسور مضيئة وقصور مضيئة على الضفتين.",
      "Sailing between two continents under lit bridges and palaces on both shores.",
      "اختر رحلة العشاء مع العروض التركية لتجربة كاملة.",
      "Pick the dinner cruise with Turkish shows for the full experience."
    ],
    [
      "night",
      "شارع الاستقلال وتقسيم",
      "Istiklal Avenue & Taksim",
      "إسطنبول",
      "Istanbul",
      4.6,
      0,
      "شارع مشاة نابض ليلاً: ترام أحمر تاريخي ومتاجر وموسيقى شوارع.",
      "A buzzing pedestrian avenue at night: the historic red tram, shops and street music.",
      "ادخل الأزقة الجانبية لأفضل المطاعم والمقاهي المحلية.",
      "Duck into side alleys for the best local restaurants and cafés."
    ],
    [
      "night",
      "حي كاراكوي",
      "Karaköy Nights",
      "إسطنبول",
      "Istanbul",
      4.6,
      1,
      "حي عصري بمقاهٍ ومطاعم سمك وسهرات شبابية قرب برج غلطة.",
      "A trendy district with cafés, fish restaurants and youthful nights near Galata Tower.",
      "جرّب البقلاوة عند غول أوغلو — الأصلية منذ 1820.",
      "Try baklava at Güllüoğlu — the original since 1820."
    ],
    [
      "night",
      "برج غلطة",
      "Galata Tower",
      "إسطنبول",
      "Istanbul",
      4.7,
      1,
      "برج جنوي من 1348 بإطلالة 360 على إسطنبول والقرن الذهبي.",
      "A Genoese tower from 1348 with 360° views over Istanbul and the Golden Horn.",
      "اصعده قبل الغروب بقليل وابقَ حتى تشتعل أضواء المدينة.",
      "Go up just before sunset and stay as the city lights come on."
    ],
    [
      "night",
      "أورتاكوي تحت الجسر",
      "Ortaköy Under the Bridge",
      "إسطنبول",
      "Istanbul",
      4.6,
      1,
      "ساحة بحرية بجامع أنيق وأكشاك كومبير ووافل تحت جسر البوسفور المضيء.",
      "A seaside square with an elegant mosque and kumpir and waffle stalls under the lit Bosphorus Bridge.",
      "الكومبير المحشي طقس إلزامي هنا.",
      "The stuffed kumpir is a mandatory ritual here."
    ]
  ],
  "ES": [
    [
      "tour",
      "ساغرادا فاميليا",
      "Sagrada Família",
      "برشلونة",
      "Barcelona",
      4.9,
      2,
      "كنيسة غاودي الأسطورية قيد البناء منذ 1882 — غابة أعمدة حجرية وضوء ملوّن.",
      "Gaudí's legendary basilica, under construction since 1882 — a stone forest of columns and coloured light.",
      "احجز برج الواجهة أونلاين قبلها بأيام دائمًا.",
      "Always book a tower slot online days ahead."
    ],
    [
      "tour",
      "قصر الحمراء",
      "Alhambra",
      "غرناطة",
      "Granada",
      4.9,
      2,
      "قصر الأندلس الأشهر: قصور نصرية وحدائق جنة العريف ونقوش عربية مبهرة.",
      "Andalusia's most famous palace: Nasrid palaces, Generalife gardens and stunning Arabic inscriptions.",
      "التذاكر تنفد قبلها بأسابيع — احجز فور حجز طيرانك.",
      "Tickets sell out weeks ahead — book as soon as your flight is set."
    ],
    [
      "tour",
      "متحف البرادو",
      "Prado Museum",
      "مدريد",
      "Madrid",
      4.8,
      2,
      "كنز إسبانيا الفني: فيلاسكيز وغويا وإل غريكو في أعظم متاحف أوروبا.",
      "Spain's art treasure: Velázquez, Goya and El Greco in one of Europe's greatest museums.",
      "آخر ساعتين يوميًا دخول مجاني غالبًا — تحقق من الموقع.",
      "The last two hours daily are often free — check the site."
    ],
    [
      "tour",
      "بارك غويل",
      "Park Güell",
      "برشلونة",
      "Barcelona",
      4.7,
      2,
      "حديقة غاودي الخيالية: تنين الفسيفساء ومقعد مموّج وإطلالة على برشلونة والبحر.",
      "Gaudí's fantasy park: the mosaic dragon, a wavy bench and views over Barcelona and the sea.",
      "المنطقة الأثرية تحتاج تذكرة موقوتة — احجزها مسبقًا.",
      "The monumental zone needs a timed ticket — book ahead."
    ],
    [
      "tour",
      "ألكازار وكاتدرائية إشبيلية",
      "Seville Cathedral & Alcázar",
      "إشبيلية",
      "Seville",
      4.8,
      2,
      "أكبر كاتدرائية قوطية في العالم وقصر ملكي بأفنية أندلسية ساحرة.",
      "The world's largest Gothic cathedral and a royal palace with enchanting Andalusian courtyards.",
      "اصعد برج الخيرالدا لمنحدرات بدل الدرج — تجربة فريدة.",
      "Climb the Giralda via ramps instead of stairs — a unique experience."
    ],
    [
      "mall",
      "لا روكا فيلاج",
      "La Roca Village",
      "قرب برشلونة",
      "Near Barcelona",
      4.5,
      2,
      "قرية أوتليت فاخرة بأكثر من 150 بوتيكًا عالميًا بخصومات كبيرة.",
      "A luxury outlet village with 150+ global boutiques at big discounts.",
      "حافلة تسوق مباشرة من برشلونة طوال اليوم.",
      "A direct shopping bus runs from Barcelona all day."
    ],
    [
      "mall",
      "إل كورتي إنجليس",
      "El Corte Inglés",
      "مدريد",
      "Madrid",
      4.4,
      2,
      "سلسلة المتاجر الإسبانية الأشهر: كل شيء من الأزياء لقاعات الطعام الفاخرة.",
      "Spain's most famous department store chain: everything from fashion to gourmet food halls.",
      "مطعمه العلوي في كاستيانا يطل على مدريد.",
      "Its Castellana rooftop restaurant overlooks Madrid."
    ],
    [
      "mall",
      "غران فيا",
      "Gran Vía",
      "مدريد",
      "Madrid",
      4.6,
      1,
      "شارع مدريد الكبير: متاجر عالمية ومسارح ومبانٍ تاريخية مهيبة.",
      "Madrid's grand avenue: global stores, theatres and majestic historic buildings.",
      "اجمع التسوق مع عرض مسرحي مسائي في نفس الشارع.",
      "Combine shopping with an evening theatre show on the same street."
    ],
    [
      "mall",
      "ميركادو دي سان ميغيل",
      "Mercado de San Miguel",
      "مدريد",
      "Madrid",
      4.6,
      2,
      "سوق طعام زجاجي فاخر بجوار بلازا مايور: تاباس من كل إسبانيا.",
      "A gourmet glass food market by Plaza Mayor: tapas from all over Spain.",
      "اذهب جائعًا وجرّب أطباقًا صغيرة من أكشاك متعددة.",
      "Go hungry and sample small plates from many stalls."
    ],
    [
      "mall",
      "لاس أريناس",
      "Las Arenas de Barcelona",
      "برشلونة",
      "Barcelona",
      4.4,
      1,
      "حلبة ثيران تاريخية تحولت لمول بتراس دائري يطل على المدينة.",
      "A historic bullring turned into a mall with a circular rooftop terrace over the city.",
      "التراس العلوي مجاني وإطلالته ممتازة على ساحة إسبانيا.",
      "The rooftop terrace is free with great views over Plaça Espanya."
    ],
    [
      "park",
      "حديقة ريتيرو",
      "Retiro Park",
      "مدريد",
      "Madrid",
      4.8,
      0,
      "حديقة مدريد الملكية: بحيرة قوارب وقصر كريستال وحدائق ورد.",
      "Madrid's royal park: a rowing lake, the Crystal Palace and rose gardens.",
      "استأجر قاربًا في البحيرة الكبرى — طقس مدريدي كلاسيكي.",
      "Rent a boat on the great lake — a classic Madrid ritual."
    ],
    [
      "park",
      "حديقة سيوتاديلا",
      "Ciutadella Park",
      "برشلونة",
      "Barcelona",
      4.6,
      0,
      "حديقة برشلونة الخضراء بنافورة ضخمة وبحيرة وحديقة حيوان ملاصقة.",
      "Barcelona's green park with a monumental fountain, a lake and the adjoining zoo.",
      "النافورة صممها غاودي الشاب — ابحث عن تفاصيلها.",
      "The fountain was designed by young Gaudí — look for its details."
    ],
    [
      "park",
      "كاسا دي كامبو",
      "Casa de Campo",
      "مدريد",
      "Madrid",
      4.5,
      0,
      "أكبر حديقة في مدريد: غابات وبحيرة وتلفريك وحديقة حيوان وأكواريوم.",
      "Madrid's largest park: forests, a lake, cable car, zoo and aquarium.",
      "التلفريك من باسيو ديل بينتور أجمل طريقة للوصول.",
      "The cable car from Paseo del Pintor is the prettiest way in."
    ],
    [
      "park",
      "حدائق ساباتيني",
      "Sabatini Gardens",
      "مدريد",
      "Madrid",
      4.6,
      0,
      "حدائق هندسية أنيقة أسفل القصر الملكي — غروب مدريد الهادئ.",
      "Elegant geometric gardens below the Royal Palace — Madrid's calm sunset.",
      "أقل ازدحامًا من ريتيرو وأكثر رومانسية عند الغروب.",
      "Less crowded than Retiro and more romantic at sunset."
    ],
    [
      "park",
      "حديقة خوان كارلوس الأول",
      "Juan Carlos I Park",
      "مدريد",
      "Madrid",
      4.5,
      0,
      "حديقة عصرية ضخمة ببحيرات ومنحوتات ومسارات دراجات قرب المطار.",
      "A huge modern park with lakes, sculptures and cycle paths near the airport.",
      "مثالية لجولة دراجات صباحية قبل رحلة طيران.",
      "Perfect for a morning bike ride before a flight."
    ],
    [
      "play",
      "بورت أفينتورا",
      "PortAventura",
      "سالو",
      "Salou",
      4.7,
      2,
      "أكبر منتجع ملاهٍ في إسبانيا مع فيراري لاند وأسرع أفعوانية في أوروبا.",
      "Spain's largest theme resort with Ferrari Land and Europe's fastest coaster.",
      "الإقامة في فنادق المنتجع تمنح دخولًا مبكرًا للألعاب.",
      "Staying at resort hotels grants early ride access."
    ],
    [
      "play",
      "وارنر بارك مدريد",
      "Parque Warner Madrid",
      "مدريد",
      "Madrid",
      4.5,
      2,
      "مدينة ملاهٍ بعوالم أبطال دي سي الخارقين وشاطئ مائي صيفي.",
      "A theme park with DC superhero worlds and a summer water beach.",
      "عروض الأكشن الحية محبوبة للعائلات.",
      "The live stunt shows are a family favourite."
    ],
    [
      "play",
      "حديقة حيوان مدريد",
      "Zoo Aquarium Madrid",
      "مدريد",
      "Madrid",
      4.5,
      2,
      "حديقة حيوان وأكواريوم في كاسا دي كامبو: باندا ودولفيناريوم.",
      "A zoo and aquarium in Casa de Campo: pandas and a dolphinarium.",
      "اجمعها مع تلفريك كاسا دي كامبو في يوم واحد.",
      "Combine it with the Casa de Campo cable car in one day."
    ],
    [
      "play",
      "أكواريوم برشلونة",
      "L'Aquàrium Barcelona",
      "برشلونة",
      "Barcelona",
      4.4,
      2,
      "أكواريوم المتوسط الأكبر: نفق 80 مترًا تحت أسماك القرش في الميناء القديم.",
      "The largest Mediterranean aquarium: an 80m tunnel under sharks at the old port.",
      "اجمعه مع تلفريك الميناء وإطلالة مونتجويك.",
      "Combine it with the port cable car and Montjuïc views."
    ],
    [
      "play",
      "تيبيدابو",
      "Tibidabo Amusement Park",
      "برشلونة",
      "Barcelona",
      4.5,
      2,
      "مدينة ملاهٍ عتيقة من 1901 على قمة جبل يطل على برشلونة كلها.",
      "A vintage 1901 amusement park atop a mountain overlooking all of Barcelona.",
      "القطار الجبلي المائل جزء من التجربة — لا تفوّته.",
      "The funicular ride is part of the experience — don't skip it."
    ],
    [
      "night",
      "لا رامبلا ليلاً",
      "La Rambla by Night",
      "برشلونة",
      "Barcelona",
      4.5,
      1,
      "الممشى الأشهر ليلاً: فنانون وسوق بوكيريا ونافورة كاناليتيس.",
      "The famous boulevard at night: performers, La Boqueria market and the Canaletes fountain.",
      "انتبه لمقتنياتك في الزحام واجلس في المقاهي الجانبية.",
      "Watch your belongings in crowds and sit at side cafés."
    ],
    [
      "night",
      "حي غراسيا",
      "Gràcia District Nights",
      "برشلونة",
      "Barcelona",
      4.6,
      1,
      "ساحات حيوية بمقاهٍ محلية وسينما أصلية — برشلونة الشباب الحقيقية.",
      "Lively squares with local cafés and original-version cinemas — real young Barcelona.",
      "ساحة الشمس وساحة الثورة أجمل نقاط البداية.",
      "Plaça del Sol and Plaça de la Revolució are the best starting points."
    ],
    [
      "night",
      "سهرة فلامنكو",
      "Flamenco Night Show",
      "إشبيلية",
      "Seville",
      4.8,
      2,
      "عرض فلامنكو أصيل في تابلاو تاريخي — روح الأندلس في ساعة.",
      "An authentic flamenco show in a historic tablao — Andalusia's soul in an hour.",
      "احجز الصفوف الأمامية في التابلاوات الصغيرة لتجربة أقرب.",
      "Book front rows in small tablaos for a closer experience."
    ],
    [
      "night",
      "حي سانتا كروز",
      "Santa Cruz Quarter Nights",
      "إشبيلية",
      "Seville",
      4.7,
      0,
      "أزقة بيضاء متعرجة وساحات برتقال ومقاهي تاباس — سهرة إشبيلية الرومانسية.",
      "Winding white alleys, orange-tree squares and tapas bars — Seville's romantic night.",
      "تاهَ عمدًا في الأزقة — ستجد أجمل الساحات صدفة.",
      "Get deliberately lost — you'll find the prettiest squares by chance."
    ],
    [
      "night",
      "مالاسانيا وتشويكا",
      "Malasaña & Chueca",
      "مدريد",
      "Madrid",
      4.5,
      1,
      "حيا مدريد الشبابيان: حانات عتيقة ومقاهٍ عصرية وسهر حتى الفجر.",
      "Madrid's youthful districts: vintage bars, trendy cafés and nights until dawn.",
      "مدريد تبدأ سهرتها متأخرًا — العشاء 10 مساءً طبيعي.",
      "Madrid starts late — dinner at 10pm is normal."
    ]
  ],
  "GB": [
    [
      "tour",
      "برج لندن وجواهر التاج",
      "Tower of London & Crown Jewels",
      "لندن",
      "London",
      4.7,
      2,
      "قلعة من 1066 تحرس جواهر التاج وحراس بيفيتر بقصص ألف عام.",
      "A fortress from 1066 guarding the Crown Jewels, with Beefeater guards and a thousand years of stories.",
      "ابدأ بجولة البيفيتر المجانية فور الدخول.",
      "Start with the free Beefeater tour right at entry."
    ],
    [
      "tour",
      "المتحف البريطاني",
      "British Museum",
      "لندن",
      "London",
      4.8,
      0,
      "أعظم متاحف العالم مجانًا: حجر رشيد ومومياوات مصر ومنحوتات البارثينون.",
      "The world's greatest museum, free: the Rosetta Stone, Egyptian mummies and Parthenon sculptures.",
      "خصص ساعتين لقاعات مصر واليونان فقط لو وقتك ضيق.",
      "If short on time, give two hours to Egypt and Greece halls only."
    ],
    [
      "tour",
      "قصر باكنغهام وتبديل الحرس",
      "Buckingham Palace & Changing of the Guard",
      "لندن",
      "London",
      4.6,
      1,
      "مقر الملك ومراسم تبديل الحرس الشهيرة بالموسيقى والزي الأحمر.",
      "The King's residence and the famous Changing of the Guard with music and red tunics.",
      "تفقّد أيام المراسم مسبقًا وقف قرب بوابات القصر مبكرًا.",
      "Check ceremony days ahead and stand near the palace gates early."
    ],
    [
      "tour",
      "عين لندن",
      "London Eye",
      "لندن",
      "London",
      4.6,
      2,
      "عجلة مشاهدة 135 مترًا على التايمز بإطلالة 360 على لندن في 30 دقيقة.",
      "A 135m observation wheel on the Thames with 360° London views in 30 minutes.",
      "احجز مسارًا سريعًا في الويك إند أو اركبها عند الغروب.",
      "Book fast-track on weekends, or ride at sunset."
    ],
    [
      "tour",
      "وستمنستر وبيغ بن",
      "Westminster & Big Ben",
      "لندن",
      "London",
      4.7,
      0,
      "قصر البرلمان وبرج إليزابيث ودير وستمنستر — قلب لندن التاريخي.",
      "The Palace of Parliament, Elizabeth Tower and Westminster Abbey — London's historic heart.",
      "امشِ جسر وستمنستر فجرًا لصور خالية من الزحام.",
      "Walk Westminster Bridge at dawn for crowd-free photos."
    ],
    [
      "mall",
      "ويستفيلد لندن",
      "Westfield London",
      "لندن",
      "London",
      4.6,
      2,
      "أكبر مول في أوروبا: 450 متجرًا وسينما ومطاعم في وايت سيتي.",
      "Europe's largest mall: 450 stores, cinema and dining in White City.",
      "متصل بمحطتين مترو — خطط يومًا كاملاً للتسوق.",
      "Linked to two tube stations — plan a full shopping day."
    ],
    [
      "mall",
      "هارودز",
      "Harrods",
      "لندن",
      "London",
      4.7,
      3,
      "متجر لندن الأسطوري في نايتسبريدج: قاعات طعام فاخرة و7 طوابق من الرفاهية.",
      "London's legendary store in Knightsbridge: luxury food halls and seven floors of opulence.",
      "قاعات الطعام تستحق الزيارة حتى بلا شراء.",
      "The food halls are worth visiting even without buying."
    ],
    [
      "mall",
      "كوفنت غاردن",
      "Covent Garden",
      "لندن",
      "London",
      4.7,
      1,
      "سوق مغطى تاريخي بفناني شوارع وبوتيكات ودار الأوبرا الملكية.",
      "A historic covered market with street performers, boutiques and the Royal Opera House.",
      "عروض الشوارع في الساحة الغربية مجانية وممتعة.",
      "Street shows in the West Piazza are free and fun."
    ],
    [
      "mall",
      "سيلفريدجز وأكسفورد ستريت",
      "Selfridges & Oxford Street",
      "لندن",
      "London",
      4.5,
      2,
      "شارع التسوق الأشهر في بريطانيا ومتجر سيلفريدجز الأيقوني من 1909.",
      "Britain's most famous shopping street and the iconic Selfridges store from 1909.",
      "ابدأ من ماربل آرتش وامشِ شرقًا لتفادي ذروة الزحام.",
      "Start at Marble Arch and walk east to dodge peak crowds."
    ],
    [
      "mall",
      "بيستر فيلاج",
      "Bicester Village",
      "قرب لندن",
      "Near London",
      4.5,
      2,
      "قرية أوتليت المصممين الأشهر في بريطانيا على بعد ساعة بالقطار.",
      "Britain's most famous designer outlet village, an hour by train.",
      "قطار مباشر من ماريلبون — احجز تذكرة مبكرة رخيصة.",
      "Direct trains from Marylebone — book a cheap advance ticket."
    ],
    [
      "park",
      "هايد بارك",
      "Hyde Park",
      "لندن",
      "London",
      4.7,
      0,
      "حديقة لندن الأشهر: بحيرة سربنتين وركن الخطباء وونتر وندرلاند شتاءً.",
      "London's most famous park: the Serpentine lake, Speakers' Corner and Winter Wonderland in winter.",
      "استأجر قاربًا في السربنتين صباح الأحد.",
      "Rent a Serpentine boat on a Sunday morning."
    ],
    [
      "park",
      "حدائق كيو",
      "Kew Gardens",
      "لندن",
      "London",
      4.8,
      2,
      "أشهر حديقة نباتية في العالم: بيوت زجاجية فيكتورية وممشى قمم الأشجار.",
      "The world's most famous botanical garden: Victorian glasshouses and a treetop walkway.",
      "خصص نصف يوم على الأقل — مساحتها 132 هكتارًا.",
      "Give it at least half a day — it spans 132 hectares."
    ],
    [
      "park",
      "ريجنتس بارك",
      "Regent's Park",
      "لندن",
      "London",
      4.7,
      0,
      "حديقة ملكية بحدائق ورد وبحيرة وملاصقة لحديقة حيوان لندن.",
      "A royal park with rose gardens and a lake, adjoining London Zoo.",
      "حديقة ورد الملكة مريم أجمل في يونيو.",
      "Queen Mary's rose garden peaks in June."
    ],
    [
      "park",
      "غرينتش بارك وخط الزوال",
      "Greenwich Park & Meridian Line",
      "لندن",
      "London",
      4.7,
      1,
      "تلة بإطلالة لندن البانورامية وخط غرينتش صفر العالم والمرصد الملكي.",
      "A hill with panoramic London views, the world's Prime Meridian line and the Royal Observatory.",
      "قف بقدم على كل نصف كرة أرضية عند الخط.",
      "Stand with one foot in each hemisphere at the line."
    ],
    [
      "park",
      "هامبستيد هيث",
      "Hampstead Heath",
      "لندن",
      "London",
      4.7,
      0,
      "برية لندن البرية: تلال وبرك سباحة طبيعية وإطلالة برلمان هيل.",
      "London's wild heath: hills, natural swimming ponds and the Parliament Hill view.",
      "غروب برلمان هيل أجمل إطلالة مجانية على لندن.",
      "Parliament Hill sunset is London's best free view."
    ],
    [
      "play",
      "حديقة حيوان لندن",
      "London Zoo",
      "لندن",
      "London",
      4.5,
      2,
      "أقدم حديقة حيوان علمية في العالم (1828) في ريجنتس بارك.",
      "The world's oldest scientific zoo (1828) in Regent's Park.",
      "بيت الفراشات والبطاريق محبوبة الأطفال الأولى.",
      "The butterfly house and penguins are kids' top favourites."
    ],
    [
      "play",
      "استوديو وارنر — هاري بوتر",
      "Warner Bros. Studio Tour — Harry Potter",
      "قرب لندن",
      "Near London",
      4.9,
      3,
      "كواليس أفلام هاري بوتر الحقيقية: القاعة الكبرى وشارع دياغون والهوجوورتس إكسبريس.",
      "The real Harry Potter film sets: the Great Hall, Diagon Alley and the Hogwarts Express.",
      "التذاكر تنفد قبلها بشهور — احجز فور تحديد موعد سفرك.",
      "Tickets sell out months ahead — book as soon as your dates are set."
    ],
    [
      "play",
      "مدام توسو لندن",
      "Madame Tussauds London",
      "لندن",
      "London",
      4.5,
      2,
      "متحف الشمع الأشهر في العالم مع تجارب مارفل وستار وورز التفاعلية.",
      "The world's most famous wax museum with Marvel and Star Wars interactive experiences.",
      "ادخل أول فتحة لتفادي الطوابير الطويلة.",
      "Enter at the first slot to avoid long queues."
    ],
    [
      "play",
      "سي لايف لندن",
      "SEA LIFE London Aquarium",
      "لندن",
      "London",
      4.4,
      2,
      "أكواريوم ضخم بجوار عين لندن: نفق أسماك قرش وبطاريق جينتو.",
      "A huge aquarium beside the London Eye: a shark tunnel and gentoo penguins.",
      "تذكرة مشتركة مع عين لندن أوفر بكثير.",
      "A combo ticket with the London Eye is much better value."
    ],
    [
      "play",
      "ثورب بارك",
      "Thorpe Park",
      "قرب لندن",
      "London",
      4.6,
      2,
      "مدينة ألعاب الإثارة الأولى في بريطانيا بأفعوانيات قياسية.",
      "Britain's thrill capital with record-breaking coasters.",
      "أيام الأسبوع في غير العطل أقصر طوابير بكثير.",
      "Term-time weekdays have far shorter queues."
    ],
    [
      "night",
      "ويست إند",
      "West End Theatres",
      "لندن",
      "London",
      4.8,
      3,
      "عاصمة المسرح العالمية: موسيقايات الأسد الملك وفانتوم في مسارح تاريخية.",
      "The world's theatre capital: musicals like The Lion King and Phantom in historic theatres.",
      "أكشاك التذاكر المخفضة في ليستر سكوير لعروض نفس اليوم.",
      "The Leicester Square discount booths sell same-day deals."
    ],
    [
      "night",
      "سوهو",
      "Soho Nights",
      "لندن",
      "London",
      4.6,
      2,
      "حي السهر الأصلي: مطاعم عالمية ونوادي جاز وحانات تاريخية.",
      "The original nightlife district: world restaurants, jazz clubs and historic pubs.",
      "شارع أولد كومبتون قلب السهرة — ابدأ منه.",
      "Old Compton Street is the night's heart — start there."
    ],
    [
      "night",
      "سكاي غاردن",
      "Sky Garden",
      "لندن",
      "London",
      4.7,
      1,
      "حديقة سماوية مجانية في الطابق 35 بإطلالة 360 على لندن ليلاً ونهارًا.",
      "A free sky garden on floor 35 with 360° London views day and night.",
      "الدخول مجاني لكن الحجز المسبق إلزامي — قبلها بأسبوعين.",
      "Entry is free but booking is mandatory — two weeks ahead."
    ],
    [
      "night",
      "رحلة التايمز المسائية",
      "Thames Evening Cruise",
      "لندن",
      "London",
      4.6,
      2,
      "إبحار مسائي تحت جسور لندن المضيئة من وستمنستر حتى غرينتش.",
      "An evening cruise under London's lit bridges from Westminster to Greenwich.",
      "رحلات العشاء بالموسيقى الحية أجمل سهرة رومانسية.",
      "Dinner cruises with live music are the most romantic night."
    ],
    [
      "night",
      "كامدن ماركت",
      "Camden Market",
      "لندن",
      "London",
      4.5,
      1,
      "سوق بديل نابض: أكلات شوارع عالمية ومتاجر غريبة وموسيقى حية.",
      "A buzzing alternative market: world street food, quirky shops and live music.",
      "أكشاك الطعام العالمية على القناة أجمل جلسة مسائية.",
      "The canal-side world food stalls are the best evening hangout."
    ]
  ],
  "US": [
    [
      "tour",
      "تمثال الحرية وجزيرة إليس",
      "Statue of Liberty & Ellis Island",
      "نيويورك",
      "New York",
      4.7,
      2,
      "رمز الحرية من 1886 وبوابة ملايين المهاجرين — عبّارة من باتري بارك.",
      "The symbol of freedom since 1886 and the gateway of millions of immigrants — ferry from Battery Park.",
      "تذاكر التاج تنفد قبلها بشهور — احجز مبكرًا جدًا.",
      "Crown tickets sell out months ahead — book very early."
    ],
    [
      "tour",
      "شلالات نياجرا",
      "Niagara Falls",
      "نيويورك",
      "New York State",
      4.9,
      2,
      "ثلاث شلالات عملاقة على الحدود الكندية ورحلة قارب «ميد أوف ذا ميست» داخل الرذاذ.",
      "Three giant falls on the Canadian border and the Maid of the Mist boat into the spray.",
      "الجانب الكندي أجمل إطلالة — احمل جوازك لو ستعبر.",
      "The Canadian side has the best view — carry your passport if crossing."
    ],
    [
      "tour",
      "غراند كانيون",
      "Grand Canyon",
      "أريزونا",
      "Arizona",
      4.9,
      2,
      "وادٍ عظيم بعمق 1.8 كم نحته نهر كولورادو عبر ملايين السنين.",
      "A great gorge 1.8km deep carved by the Colorado River over millions of years.",
      "الحافة الجنوبية مفتوحة طوال العام وأسهل وصولاً.",
      "The South Rim is open year-round and easiest to reach."
    ],
    [
      "tour",
      "جسر غولدن غيت",
      "Golden Gate Bridge",
      "سان فرانسيسكو",
      "San Francisco",
      4.8,
      0,
      "الجسر الأحمر الأشهر في العالم (1937) فوق مضيق غولدن غيت.",
      "The world's most famous red bridge (1937) over the Golden Gate strait.",
      "امشِه أو اركب دراجة إلى ساوساليتو وارجع بالعبّارة.",
      "Walk or cycle it to Sausalito and ferry back."
    ],
    [
      "tour",
      "البيت الأبيض وناشونال مول",
      "White House & National Mall",
      "واشنطن",
      "Washington, D.C.",
      4.7,
      0,
      "مقر الرئاسة ونصب لينكولن وواشنطن ومتاحف سميثسونيان المجانية.",
      "The presidency's home, Lincoln and Washington memorials and free Smithsonian museums.",
      "متاحف سميثسونيان كلها مجانية — خطط يومين لها.",
      "All Smithsonian museums are free — plan two days for them."
    ],
    [
      "mall",
      "مول أوف أمريكا",
      "Mall of America",
      "مينيسوتا",
      "Minnesota",
      4.6,
      1,
      "أكبر مول في أمريكا: 520 متجرًا ومدينة ملاهٍ داخلية وأكواريوم.",
      "America's largest mall: 520 stores, an indoor theme park and an aquarium.",
      "لا ضريبة مبيعات على الملابس في مينيسوتا.",
      "There is no sales tax on clothing in Minnesota."
    ],
    [
      "mall",
      "روديو درايف",
      "Rodeo Drive",
      "بيفرلي هيلز",
      "Beverly Hills",
      4.6,
      3,
      "شارع التسوق الفاخر الأشهر في العالم في بيفرلي هيلز.",
      "The world's most famous luxury shopping street in Beverly Hills.",
      "التسوق بالنظر مجاني — والتصوير أمام البوتيكات طقس سياحي.",
      "Window shopping is free — photos at the boutiques are a tourist ritual."
    ],
    [
      "mall",
      "فيفث أفينيو",
      "Fifth Avenue",
      "نيويورك",
      "New York",
      4.7,
      3,
      "شارع الأزياء الأسطوري: متاجر أبل الزجاجية وتيفاني وساكس.",
      "The legendary fashion avenue: the glass Apple store, Tiffany and Saks.",
      "أجمل في ديسمبر مع زينة الكريسماس وشجرة روكفلر.",
      "Prettiest in December with Christmas displays and the Rockefeller tree."
    ],
    [
      "mall",
      "وودبري كومون أوتليت",
      "Woodbury Common Outlets",
      "قرب نيويورك",
      "Near New York",
      4.5,
      2,
      "أكبر أوتليت في أمريكا: 250 متجر مصممين على بعد ساعة من نيويورك.",
      "America's largest outlet: 250 designer stores an hour from New York.",
      "حافلات من مانهاتن وحقائب سفر فارغة للغنائم.",
      "Buses run from Manhattan — bring an empty suitcase for the haul."
    ],
    [
      "mall",
      "لاس فيغاس بريميوم أوتليت",
      "Las Vegas Premium Outlets",
      "لاس فيغاس",
      "Las Vegas",
      4.4,
      2,
      "أوتليت ضخم شمال الستريب بخصومات يومية على البراندات العالمية.",
      "A huge outlet north of the Strip with daily discounts on global brands.",
      "اجمعه مع يوم تسوق واترك الكازينوهات للمساء.",
      "Combine it with a shopping day and keep casinos for the evening."
    ],
    [
      "park",
      "سنترال بارك",
      "Central Park",
      "نيويورك",
      "New York",
      4.8,
      0,
      "حديقة نيويورك الخضراء الأسطورية: 341 هكتارًا ببحيرات وجسور وحديقة حيوان.",
      "New York's legendary green heart: 341 hectares of lakes, bridges and a zoo.",
      "استأجر دراجة ولفّ الحلقة الكاملة 9.7 كم.",
      "Rent a bike and ride the full 9.7km loop."
    ],
    [
      "park",
      "يلوستون",
      "Yellowstone National Park",
      "وايومنغ",
      "Wyoming",
      4.9,
      2,
      "أول حديقة وطنية في العالم (1872): ينابيع حارة و«أولد فيثفول» وبيسون حر.",
      "The world's first national park (1872): hot springs, Old Faithful and free-roaming bison.",
      "احجز الإقامة داخل الحديقة قبلها بشهور في الصيف.",
      "Book in-park lodging months ahead in summer."
    ],
    [
      "park",
      "حديقة غريفيث وعلامة هوليوود",
      "Griffith Park & Hollywood Sign",
      "لوس أنجلوس",
      "Los Angeles",
      4.7,
      0,
      "حديقة جبلية بمرصد غريفيث وإطلالات لوس أنجلوس وأقرب مشاهدة لعلامة هوليوود.",
      "A mountain park with Griffith Observatory, LA views and the closest Hollywood Sign viewpoints.",
      "المرصد مجاني وغروبه على المدينة مذهل.",
      "The observatory is free and its city sunset is stunning."
    ],
    [
      "park",
      "ميلينيوم بارك",
      "Millennium Park",
      "شيكاغو",
      "Chicago",
      4.7,
      0,
      "حديقة شيكاغو العصرية: تمثال «ذا بين» المرآوي ونافورة التاج.",
      "Chicago's modern park: the mirror \"Bean\" sculpture and Crown Fountain.",
      "صور الفجر عند «ذا بين» بلا زحام وانعكاس كامل.",
      "Dawn photos at The Bean are crowd-free with full reflections."
    ],
    [
      "park",
      "غولدن غيت بارك",
      "Golden Gate Park",
      "سان فرانسيسكو",
      "San Francisco",
      4.7,
      0,
      "حديقة أطول من سنترال بارك: حدائق يابانية وبيسون ومتاحف.",
      "A park longer than Central Park: Japanese gardens, bison and museums.",
      "حديقة الشاي اليابانية أقدم حديقة يابانية عامة في أمريكا.",
      "The Japanese Tea Garden is America's oldest public Japanese garden."
    ],
    [
      "play",
      "عالم والت ديزني",
      "Walt Disney World",
      "أورلاندو",
      "Orlando",
      4.8,
      3,
      "أكبر منتجع ترفيهي في العالم: 4 منتزهات منها مملكة السحر وقلعة سندريلا.",
      "The world's largest entertainment resort: four parks including Magic Kingdom and Cinderella Castle.",
      "أيام منتصف الأسبوع خارج العطل أقصر انتظارًا بكثير.",
      "Midweek days outside holidays have far shorter waits."
    ],
    [
      "play",
      "يونيفرسال ستوديوز",
      "Universal Studios",
      "أورلاندو",
      "Orlando",
      4.7,
      3,
      "عوالم هاري بوتر وجوراسيك بأفعوانيات سينمائية من الأقوى في العالم.",
      "Harry Potter and Jurassic worlds with some of the world's strongest cinematic coasters.",
      "تذكرة المنتزهين في يوم واحد مع هوجوورتس إكسبريس الأفضل.",
      "The park-to-park ticket with the Hogwarts Express is best."
    ],
    [
      "play",
      "حديقة حيوان سان دييغو",
      "San Diego Zoo",
      "سان دييغو",
      "San Diego",
      4.8,
      2,
      "من أفضل حدائق الحيوان في العالم: 12 ألف حيوان وتلفريك جوي.",
      "One of the world's best zoos: 12,000 animals and an aerial Skyfari.",
      "ابدأ بجولة الحافلة الإرشادية لتخطط يومك.",
      "Start with the guided bus tour to plan your day."
    ],
    [
      "play",
      "أكواريوم جورجيا",
      "Georgia Aquarium",
      "أتلانتا",
      "Atlanta",
      4.7,
      2,
      "من أكبر أحواض العالم: أسماك قرش الحوت وعروض دلافين في أتلانتا.",
      "One of the world's largest aquariums: whale sharks and dolphin shows in Atlanta.",
      "معرض «أوشن فوياجر» ونفقه هو قلب الزيارة.",
      "The Ocean Voyager gallery and its tunnel are the visit's heart."
    ],
    [
      "play",
      "سيكس فلاجز ماجيك ماونتن",
      "Six Flags Magic Mountain",
      "كاليفورنيا",
      "California",
      4.6,
      2,
      "عاصمة الأفعوانيات العالمية بأكثر من 19 أفعوانية قياسية.",
      "The world's coaster capital with 19+ record-breaking roller coasters.",
      "تصريح الفلاش باس يستحق ثمنه في الويك إند.",
      "The Flash Pass is worth it on weekends."
    ],
    [
      "night",
      "لاس فيغاس ستريب",
      "Las Vegas Strip",
      "لاس فيغاس",
      "Las Vegas",
      4.7,
      1,
      "شارع الأضواء الأشهر في العالم: كازينوهات وعروض ونوافير بيلاجيو الراقصة.",
      "The world's most famous lights boulevard: casinos, shows and the dancing Bellagio fountains.",
      "عروض النافورة مجانية كل نصف ساعة مساءً.",
      "Fountain shows are free every 30 minutes in the evening."
    ],
    [
      "night",
      "برودواي",
      "Broadway Shows",
      "نيويورك",
      "New York",
      4.8,
      3,
      "قمة المسرح العالمي في 41 مسرحًا حول تايمز سكوير.",
      "The pinnacle of world theatre in 41 theatres around Times Square.",
      "أكشاك TKTS في تايمز سكوير لتذاكر مخفضة نفس اليوم.",
      "The TKTS booth in Times Square sells same-day discounts."
    ],
    [
      "night",
      "تايمز سكوير",
      "Times Square",
      "نيويورك",
      "New York",
      4.7,
      0,
      "مفترق العالم: شاشات عملاقة وطاقة لا تنام أبدًا.",
      "The crossroads of the world: giant screens and energy that never sleeps.",
      "منتصف الليل أهدأ نسبيًا وأضواؤه أصفى للصور.",
      "Midnight is relatively calmer with cleaner light for photos."
    ],
    [
      "night",
      "بوربون ستريت",
      "Bourbon Street",
      "نيو أورلينز",
      "New Orleans",
      4.5,
      1,
      "شارع الجاز والسهر الأسطوري في الحي الفرنسي منذ قرون.",
      "The legendary jazz and nightlife street in the French Quarter for centuries.",
      "ابحث عن نوادي الجاز الأصيلة في الشوارع الجانبية الأهدأ.",
      "Seek authentic jazz clubs on the calmer side streets."
    ],
    [
      "night",
      "ساوث بيتش — أوشن درايف",
      "South Beach, Ocean Drive",
      "ميامي",
      "Miami",
      4.6,
      2,
      "مبانٍ آرت ديكو مضيئة بالنيون ومقاهٍ على المحيط — سهرة ميامي الأيقونية.",
      "Neon-lit Art Deco buildings and oceanfront cafés — Miami's iconic night.",
      "امشِه من الطرف الجنوبي مع غروب الشمس.",
      "Walk it from the south end starting at sunset."
    ]
  ],
  "JP": [
    [
      "tour",
      "معبد سينسوجي — أساكوسا",
      "Sensō-ji Temple, Asakusa",
      "طوكيو",
      "Tokyo",
      4.7,
      0,
      "أقدم معابد طوكيو (628م) وبوابة الرعد وشارع ناكاميسي للتسوق التقليدي.",
      "Tokyo's oldest temple (628 AD) with the Thunder Gate and Nakamise shopping street.",
      "زر فجرًا قبل فتح المتاجر لصور هادئة للمجمع.",
      "Visit at dawn before shops open for calm photos."
    ],
    [
      "tour",
      "طوكيو سكاي تري",
      "Tokyo Skytree",
      "طوكيو",
      "Tokyo",
      4.7,
      2,
      "أطول برج في العالم (634م) بإطلالات حتى جبل فوجي في الأيام الصافية.",
      "The world's tallest tower (634m) with views reaching Mt Fuji on clear days.",
      "احجز أونلاين واختر يومًا صافيًا بعد مطر.",
      "Book online and pick a clear post-rain day."
    ],
    [
      "tour",
      "فوشيمي إيناري",
      "Fushimi Inari Shrine",
      "كيوتو",
      "Kyoto",
      4.8,
      0,
      "آلاف بوابات توري الحمراء تصعد جبل إيناري — أشهر مشاهد اليابان.",
      "Thousands of vermilion torii gates climbing Mt Inari — Japan's most famous sight.",
      "اصعد للقمة (ساعتان) لتفادي زحام أول البوابات.",
      "Hike to the top (2 hours) to escape the first-gates crowds."
    ],
    [
      "tour",
      "جبل فوجي وبحيرة كاواغوتشي",
      "Mt Fuji & Lake Kawaguchi",
      "فوجي",
      "Fujiyoshida",
      4.9,
      2,
      "البركان المقدس ينعكس في بحيرة كاواغوتشي وباغودا تشوريتو الشهيرة.",
      "The sacred volcano mirrored in Lake Kawaguchi with the famous Chureito Pagoda.",
      "الصباح الباكر أفضل فرصة لرؤية القمة بلا غيوم.",
      "Early morning is the best chance for a cloud-free summit view."
    ],
    [
      "tour",
      "قلعة أوساكا وحديقتها",
      "Osaka Castle",
      "أوساكا",
      "Osaka",
      4.6,
      1,
      "قلعة تويوتومي العظيمة بمتحف وحدائق كرز تضيء في الربيع.",
      "Toyotomi's great castle with a museum and cherry gardens glowing in spring.",
      "موسم الكرز نهاية مارس ذروة جمالها.",
      "Cherry season in late March is its beauty peak."
    ],
    [
      "mall",
      "غينزا سيكس",
      "Ginza Six",
      "طوكيو",
      "Tokyo",
      4.6,
      3,
      "أفخم مجمع تسوق في غينزا: براندات عالمية وحديقة سطح بإطلالة طوكيو.",
      "Ginza's most luxurious shopping complex: global brands and a rooftop garden over Tokyo.",
      "حديقة السطح مجانية وهادئة وسط غينزا.",
      "The rooftop garden is free and calm amid Ginza."
    ],
    [
      "mall",
      "شيبويا باركو وسكاي",
      "Shibuya Parco & Shibuya Sky",
      "طوكيو",
      "Tokyo",
      4.6,
      2,
      "مجمع شبابي عصري ومنصة شيبويا سكاي المفتوحة فوق أشهر تقاطع في العالم.",
      "A trendy youth complex and the Shibuya Sky open deck above the world's busiest crossing.",
      "منصة سكاي تُحجز أونلاين وتنفد عند الغروب دائمًا.",
      "Sky deck slots are online-only and sunset always sells out."
    ],
    [
      "mall",
      "دايفر سيتي أودايبا",
      "DiverCity Tokyo, Odaiba",
      "طوكيو",
      "Tokyo",
      4.5,
      1,
      "مول جزيرة أودايبا بتمثال غاندام العملاق المتحرك بحجم حقيقي.",
      "An Odaiba island mall with the life-size moving Gundam statue.",
      "عروض حركة الغاندام كل ساعة — تحقق من الجدول.",
      "Gundam movement shows run hourly — check the schedule."
    ],
    [
      "mall",
      "ناكانو برودواي",
      "Nakano Broadway",
      "طوكيو",
      "Tokyo",
      4.6,
      1,
      "جنة الأنمي والمانغا والمقتنيات النادرة في أروقة ريترو من الستينيات.",
      "An anime, manga and rare-collectibles paradise in retro 1960s arcades.",
      "متجر مانداراكي وحده يحتاج ساعتين لعشاق الأنمي.",
      "Mandarake alone needs two hours for anime fans."
    ],
    [
      "mall",
      "غوتيمبا بريميوم أوتليت",
      "Gotemba Premium Outlets",
      "غوتيمبا",
      "Gotemba",
      4.5,
      2,
      "أوتليت ضخم بإطلالة مباشرة على جبل فوجي أثناء التسوق.",
      "A huge outlet with direct Mt Fuji views while you shop.",
      "اجمعه مع يوم فوجي وكاواغوتشي من طوكيو.",
      "Combine it with a Fuji and Kawaguchi day from Tokyo."
    ],
    [
      "park",
      "حديقة أوينو",
      "Ueno Park",
      "طوكيو",
      "Tokyo",
      4.6,
      0,
      "حديقة طوكيو الثقافية: متاحف وحديقة حيوان و1200 شجرة كرز.",
      "Tokyo's cultural park: museums, a zoo and 1,200 cherry trees.",
      "موسم الكرز نهاية مارس احتفال وطني — اذهب باكرًا.",
      "Cherry season in late March is a national festival — go early."
    ],
    [
      "park",
      "شينجوكو غيوين",
      "Shinjuku Gyoen",
      "طوكيو",
      "Tokyo",
      4.7,
      1,
      "حديقة إمبراطورية هادئة بثلاثة أساليب: ياباني وإنجليزي وفرنسي.",
      "A calm imperial garden in three styles: Japanese, English and French.",
      "ممنوع الكحول — ملاذ هادئ من صخب شينجوكو.",
      "Alcohol-free — a serene escape from Shinjuku's buzz."
    ],
    [
      "park",
      "حديقة نارا والغزلان",
      "Nara Park & Deer",
      "نارا",
      "Nara",
      4.8,
      1,
      "أكثر من 1200 غزال حر ينحني للزوار وبسكويت خاص لإطعامه.",
      "Over 1,200 free deer that bow to visitors, with special crackers to feed them.",
      "اخفِ البسكويت جيدًا — الغزلان ذكية وجريئة.",
      "Hide the crackers well — the deer are smart and bold."
    ],
    [
      "park",
      "كينروكوين",
      "Kenrokuen Garden",
      "كانازاوا",
      "Kanazawa",
      4.7,
      1,
      "واحدة من أعظم ثلاث حدائق في اليابان: برك وجسور وأشجار صنوبر عتيقة.",
      "One of Japan's three great gardens: ponds, bridges and ancient pines.",
      "الشتاء بأغطية الثلج الخيزرانية مشهدها الأشهر.",
      "Winter with bamboo snow guards is its most famous scene."
    ],
    [
      "park",
      "حديقة يويوغي وميجي جينغو",
      "Yoyogi Park & Meiji Jingu",
      "طوكيو",
      "Tokyo",
      4.6,
      0,
      "غابة ضريح ميجي المقدسة وحديقة يويوغي الاحتفالية بجوار هاراجوكو.",
      "The sacred Meiji shrine forest and festive Yoyogi Park beside Harajuku.",
      "صباح الأحد: عروض شوارع وروكابيلي راقصون في الحديقة.",
      "Sunday mornings bring street performers and rockabilly dancers."
    ],
    [
      "play",
      "ديزني لاند وديزني سي طوكيو",
      "Tokyo Disneyland & DisneySea",
      "طوكيو",
      "Tokyo",
      4.8,
      3,
      "ديزني سي الوحيدة في العالم بطابع بحري — تُعد أجمل منتزهات ديزني عالميًا.",
      "The world's only nautical DisneySea — often rated Disney's finest park globally.",
      "خصص يومًا كاملاً لديزني سي لو اخترت واحدًا.",
      "Give DisneySea a full day if you pick just one."
    ],
    [
      "play",
      "يونيفرسال ستوديوز اليابان",
      "Universal Studios Japan",
      "أوساكا",
      "Osaka",
      4.7,
      3,
      "موطن سوبر نينتندو وورلد وعالم هاري بوتر بأفعوانيات قياسية.",
      "Home of Super Nintendo World and the Wizarding World with record coasters.",
      "تصريح المنطقة الموقوت لنينتندو يُحجز من التطبيق فجرًا.",
      "Nintendo's timed-area pass books out via the app at dawn."
    ],
    [
      "play",
      "تيم لاب بلانيتس",
      "teamLab Planets",
      "طوكيو",
      "Tokyo",
      4.8,
      2,
      "متحف فن رقمي تمشي فيه حافيًا في ماء وحدائق ضوئية تفاعلية.",
      "A digital art museum you walk through barefoot in water and interactive light gardens.",
      "احجز قبلها بأسبوعين على الأقل — تنفد دائمًا.",
      "Book at least two weeks ahead — it always sells out."
    ],
    [
      "play",
      "أكواريوم أوساكا كايوكان",
      "Osaka Aquarium Kaiyukan",
      "أوساكا",
      "Osaka",
      4.6,
      2,
      "من أكبر أحواض العالم: قرش حوت في خزان المحيط الهادئ المركزي.",
      "One of the world's largest aquariums: a whale shark in the central Pacific tank.",
      "اجمعه مع عجلة تيمبوزان المجاورة عند الغروب.",
      "Combine it with the Tempozan wheel at sunset."
    ],
    [
      "play",
      "حديقة حيوان أوينو",
      "Ueno Zoo",
      "طوكيو",
      "Tokyo",
      4.4,
      1,
      "أقدم حدائق اليابان (1882) وبيت الباندا العملاقة الشهيرة.",
      "Japan's oldest zoo (1882), home to famous giant pandas.",
      "طابور الباندا أقصر وقت الغداء.",
      "The panda queue is shortest at lunchtime."
    ],
    [
      "night",
      "شيبويا وشينجوكو ليلاً",
      "Shibuya & Shinjuku by Night",
      "طوكيو",
      "Tokyo",
      4.8,
      0,
      "تقاطع شيبويا الأسطوري وأبراج شينجوكو النيونية — طوكيو التي لا تنام.",
      "The legendary Shibuya crossing and Shinjuku's neon towers — Tokyo that never sleeps.",
      "صور التقاطع من مقهى الطابق الثاني في محطة شيبويا.",
      "Photograph the crossing from the station's second-floor café."
    ],
    [
      "night",
      "دوتونبوري",
      "Dotonbori",
      "أوساكا",
      "Osaka",
      4.7,
      1,
      "قناة النيون وأكلات الشوارع: تاكوياكي ورامن ورجل غليكو المضيء.",
      "The neon canal of street food: takoyaki, ramen and the glowing Glico man.",
      "جرّب التاكوياكي من الأكشاك الحائزة نجمة ميشلان.",
      "Try takoyaki from the Michelin-listed stalls."
    ],
    [
      "night",
      "غولدن غاي",
      "Golden Gai, Shinjuku",
      "طوكيو",
      "Tokyo",
      4.6,
      2,
      "أزقة ضيقة بـ200 حانة صغيرة من حقبة ما بعد الحرب — طوكيو القديمة الحية.",
      "Narrow alleys of 200 tiny post-war bars — living old Tokyo.",
      "بعض الحانات للمنتظمين فقط — اختر ذات اللافتات الإنجليزية.",
      "Some bars are regulars-only — pick those with English signs."
    ],
    [
      "night",
      "روبونغي هيلز وموري تاور",
      "Roppongi Hills & Mori Tower",
      "طوكيو",
      "Tokyo",
      4.6,
      2,
      "مجمع عصري بمنصة مشاهدة ومتحف موري للفن وسهرات عالمية.",
      "A modern complex with an observation deck, Mori Art Museum and global nightlife.",
      "منصة طوكيو سيتي فيو أهدأ بديل لسكاي تري.",
      "Tokyo City View deck is a calmer Skytree alternative."
    ],
    [
      "night",
      "رحلة خليج طوكيو الليلية",
      "Tokyo Bay Night Cruise",
      "طوكيو",
      "Tokyo",
      4.6,
      2,
      "إبحار مسائي تحت جسر قوس قزح المضيء وبجوار أودايبا المتألقة.",
      "An evening cruise under the lit Rainbow Bridge past sparkling Odaiba.",
      "رحلات العشاء الياباني التقليدي «ياكاتابوني» تجربة أصيلة.",
      "Traditional yakatabune dinner boats are an authentic experience."
    ]
  ],
  "TH": [
    [
      "tour",
      "القصر الكبير ووات فو",
      "Grand Palace & Wat Pho",
      "بانكوك",
      "Bangkok",
      4.7,
      2,
      "القصر الملكي وبوذا الزمردي، وبجواره أطول بوذا متكئ ومركز المساج التايلاندي الأصلي.",
      "The royal palace and Emerald Buddha, beside the longest reclining Buddha and the original Thai massage school.",
      "اللباس المحتشم إلزامي، وتجاهل من يقول «القصر مغلق اليوم».",
      "Modest dress is mandatory; ignore anyone saying \"the palace is closed today\"."
    ],
    [
      "tour",
      "وات أرون",
      "Wat Arun",
      "بانكوك",
      "Bangkok",
      4.7,
      1,
      "معبد الفجر بأبراج خزفية على نهر تشاو فرايا — أيقونة بانكوك.",
      "The Temple of Dawn with porcelain spires on the Chao Phraya — Bangkok's icon.",
      "شاهده مضيئًا عند الغروب من مقهى عبر النهر.",
      "Watch it lit at sunset from a café across the river."
    ],
    [
      "tour",
      "أيوثايا التاريخية",
      "Ayutthaya Historical Park",
      "أيوثايا",
      "Ayutthaya",
      4.6,
      1,
      "عاصمة سيام القديمة: أطلال معابد ورأس بوذا في جذور شجرة تين.",
      "Siam's ancient capital: temple ruins and the Buddha head in banyan roots.",
      "استأجر دراجة للتنقل بين المعابد في يوم واحد من بانكوك.",
      "Rent a bike to tour the temples on a day trip from Bangkok."
    ],
    [
      "tour",
      "السوق العائم دامنون سادواك",
      "Damnoen Saduak Floating Market",
      "راتشابوري",
      "Ratchaburi",
      4.4,
      2,
      "قوارب ملونة تبيع الفاكهة والأكلات في قنوات — صورة تايلاند الكلاسيكية.",
      "Colourful boats selling fruit and food in canals — the classic Thailand picture.",
      "اذهب 7 صباحًا قبل حافلات الجولات.",
      "Go at 7am before the tour buses."
    ],
    [
      "tour",
      "شاطئ رايلي والجزر",
      "Railay Beach & Islands",
      "كرابي",
      "Krabi",
      4.8,
      2,
      "شواطئ لا تُبلغ إلا بالقارب بين جروف الحجر الجيري في كرابي.",
      "Beaches reachable only by boat between Krabi's limestone cliffs.",
      "جولة الجزر الأربع عند الغروب أجمل ختام لليوم.",
      "The four-island sunset tour is the day's best finale."
    ],
    [
      "mall",
      "أيكون سيام",
      "ICONSIAM",
      "بانكوك",
      "Bangkok",
      4.8,
      2,
      "مول نهر فاخر بسوق عائم داخلي وعروض نافورة نهرية ليلية.",
      "A luxury riverfront mall with an indoor floating market and nightly river fountain shows.",
      "عبّارة مجانية من محطة سافان تاكسين تصله.",
      "A free shuttle boat from Saphan Taksin station reaches it."
    ],
    [
      "mall",
      "سنترال وورلد",
      "CentralWorld",
      "بانكوك",
      "Bangkok",
      4.6,
      2,
      "أحد أكبر مولات آسيا في قلب منطقة التسوق راتشابراسونغ.",
      "One of Asia's largest malls in the Ratchaprasong shopping heart.",
      "متصل بسايام باراغون بجسر مشاة مكيّف.",
      "Linked to Siam Paragon by an air-conditioned skywalk."
    ],
    [
      "mall",
      "سايام باراغون",
      "Siam Paragon",
      "بانكوك",
      "Bangkok",
      4.7,
      3,
      "مول بانكوك الفاخر: براندات عالمية وأكواريوم سي لايف في القبو.",
      "Bangkok's luxury mall: global brands and the Sea Life aquarium in the basement.",
      "قاعة الطعام الذواقة من الأفضل في آسيا.",
      "Its gourmet food hall is among Asia's best."
    ],
    [
      "mall",
      "إم بي كيه",
      "MBK Center",
      "بانكوك",
      "Bangkok",
      4.4,
      1,
      "مول الشعب الأسطوري: 2000 متجر للمساومة والإلكترونيات والهدايا.",
      "The legendary people's mall: 2,000 shops for bargaining, electronics and gifts.",
      "الطابق الرابع للإلكترونيات — قارن الأسعار بين 3 متاجر.",
      "Floor four is electronics — compare three shops before buying."
    ],
    [
      "mall",
      "ترمينال 21",
      "Terminal 21",
      "بانكوك",
      "Bangkok",
      4.5,
      1,
      "مول بمفهوم مطار: كل طابق مدينة عالمية من طوكيو إلى إسطنبول.",
      "An airport-themed mall: each floor a world city from Tokyo to Istanbul.",
      "قاعة طعامه «بيير 21» أرخص أكل جيد في بانكوك.",
      "Its Pier 21 food court is Bangkok's best-value good food."
    ],
    [
      "park",
      "حديقة لومبيني",
      "Lumphini Park",
      "بانكوك",
      "Bangkok",
      4.6,
      0,
      "رئة بانكوك الخضراء: بحيرة قوارب وسحالي ماء عملاقة وتمارين صباحية.",
      "Bangkok's green lung: a boating lake, giant monitor lizards and morning exercises.",
      "انضم لتمارين الأيروبيك المجانية عند الغروب.",
      "Join the free aerobics sessions at sunset."
    ],
    [
      "park",
      "حديقة بينجاكيتي",
      "Benchakitti Park",
      "بانكوك",
      "Bangkok",
      4.7,
      0,
      "حديقة غابات وأراضي رطبة عصرية بممشى سماوي بين أبراج بانكوك.",
      "A modern forest and wetland park with a sky walkway among Bangkok's towers.",
      "الممشى السماوي عند الفجر أجمل صور لأفق المدينة.",
      "The sky walkway at dawn gives the best skyline photos."
    ],
    [
      "park",
      "حديقة الملك راما التاسع",
      "King Rama IX Park",
      "بانكوك",
      "Bangkok",
      4.6,
      1,
      "أكبر حدائق بانكوك: حدائق دولية وبحيرة ومهرجان زهور شتوي.",
      "Bangkok's largest park: international gardens, a lake and a winter flower festival.",
      "مهرجان الزهور في ديسمبر ذروة جمالها.",
      "The December flower festival is its beauty peak."
    ],
    [
      "park",
      "شلالات إيراوان",
      "Erawan Waterfalls",
      "كانشانابوري",
      "Kanchanaburi",
      4.7,
      2,
      "سبع طبقات من الشلالات الفيروزية وأسماك تدلك القدمين طبيعيًا.",
      "Seven tiers of turquoise falls with fish that nibble your feet naturally.",
      "اصعد للطبقة السابعة صباحًا قبل الزحام.",
      "Climb to the seventh tier in the morning before crowds."
    ],
    [
      "park",
      "حديقة خاو ياي الوطنية",
      "Khao Yai National Park",
      "ناخون راتشاسيما",
      "Nakhon Ratchasima",
      4.7,
      2,
      "أقدم حدائق تايلاند الوطنية: أفيال برية وشلالات وأول موقع تراث طبيعي.",
      "Thailand's oldest national park: wild elephants, waterfalls and World Heritage nature.",
      "جولة ليلية سفاري ترصد الحيوانات الليلية.",
      "A night safari tour spots nocturnal animals."
    ],
    [
      "play",
      "سفاري وورلد",
      "Safari World",
      "بانكوك",
      "Bangkok",
      4.5,
      2,
      "سفاري مفتوح بسيارتك وعروض حيوانات ودلافين — يوم عائلي كامل.",
      "A drive-through safari plus animal and dolphin shows — a full family day.",
      "قسم السفاري أولاً صباحًا والحيوانات أنشط.",
      "Do the safari zone first in the morning when animals are active."
    ],
    [
      "play",
      "دريم وورلد",
      "Dream World",
      "بانكوك",
      "Bangkok",
      4.4,
      2,
      "مدينة ملاهٍ بمدينة ثلج داخلية وألعاب مائية شمال بانكوك.",
      "A theme park with an indoor Snow Town and water rides north of Bangkok.",
      "مدينة الثلج تحتاج ملابس دافئة — تُستأجر هناك.",
      "Snow Town needs warm clothes — rentable on site."
    ],
    [
      "play",
      "سي لايف بانكوك",
      "Sea Life Bangkok",
      "بانكوك",
      "Bangkok",
      4.5,
      2,
      "أكبر أكواريوم في جنوب شرق آسيا أسفل سايام باراغون.",
      "Southeast Asia's largest aquarium beneath Siam Paragon.",
      "نفق أسماك القرش وقارب القاع الزجاجي أبرز تجاربه.",
      "The shark tunnel and glass-bottom boat are its highlights."
    ],
    [
      "play",
      "حديقة حيوان خاو خيو",
      "Khao Kheow Open Zoo",
      "تشونبوري",
      "Chonburi",
      4.5,
      1,
      "حديقة حيوان مفتوحة ضخمة تقود فيها بين الحيوانات بعربة غولف.",
      "A huge open zoo you tour by golf cart among the animals.",
      "استأجر عربة الغولف — المسافات كبيرة على الأقدام.",
      "Rent the golf cart — distances are big on foot."
    ],
    [
      "play",
      "سيام بارك سيتي",
      "Siam Park City",
      "بانكوك",
      "Bangkok",
      4.3,
      1,
      "مدينة ملاهٍ ومائية بأحد أكبر أحواض الأمواج في العالم.",
      "A theme and water park with one of the world's largest wave pools.",
      "أرخص مدن بانكوك المائية — مناسبة للميزانيات الذكية.",
      "Bangkok's best-value water park for smart budgets."
    ],
    [
      "night",
      "شارع خاو سان",
      "Khao San Road",
      "بانكوك",
      "Bangkok",
      4.5,
      1,
      "شارع الرحّالة الأسطوري: أكلات شوارع وحانات وسوق ليلي لا ينام.",
      "The legendary backpacker street: street food, bars and a night market that never sleeps.",
      "جرّب الباد تاي من العربات الحائزة تقييمات محلية.",
      "Try pad thai from the locally rated carts."
    ],
    [
      "night",
      "آسياتيك ريفر فرونت",
      "Asiatique Riverfront",
      "بانكوك",
      "Bangkok",
      4.6,
      1,
      "سوق ليلي نهري ضخم بعجلة مشاهدة ومخازن تاريخية محوّلة لمتاجر.",
      "A huge riverside night market with a Ferris wheel and historic warehouses turned shops.",
      "عبّارة مجانية من سافان تاكسين كل 15 دقيقة.",
      "A free shuttle boat from Saphan Taksin runs every 15 minutes."
    ],
    [
      "night",
      "رحلة عشاء تشاو فرايا",
      "Chao Phraya Dinner Cruise",
      "بانكوك",
      "Bangkok",
      4.6,
      2,
      "عشاء على نهر الملوك بجوار معابد مضيئة وقصر كبير متلألئ.",
      "Dinner on the River of Kings past lit temples and the glittering Grand Palace.",
      "اختر طاولة على السطح المفتوح لأفضل إطلالة.",
      "Pick an open top-deck table for the best view."
    ],
    [
      "night",
      "ووكينغ ستريت باتايا",
      "Walking Street Pattaya",
      "باتايا",
      "Pattaya",
      4.4,
      1,
      "شارع السهر الأشهر في تايلاند: مطاعم بحرية وعروض ونوادٍ حتى الفجر.",
      "Thailand's most famous nightlife street: seafood restaurants, shows and clubs until dawn.",
      "المطاعم البحرية في أول الشارع أهدأ وأفضل للعائلات.",
      "Seafood restaurants at the street's start are calmer and family-friendlier."
    ],
    [
      "night",
      "سوكومفيت وسوي 11",
      "Sukhumvit & Soi 11",
      "بانكوك",
      "Bangkok",
      4.5,
      2,
      "حي السهر العالمي: لاونجات أسطح ومطاعم دولية ومقاهٍ عصرية.",
      "The global nightlife district: rooftop lounges, world restaurants and trendy cafés.",
      "احجز لاونجات الأسطح قبلها بيوم في الويك إند.",
      "Book rooftop lounges a day ahead on weekends."
    ]
  ],
  "GR": [
    [
      "tour",
      "الأكروبوليس والبارثينون",
      "Acropolis & Parthenon",
      "أثينا",
      "Athens",
      4.8,
      2,
      "قلعة أثينا المقدسة من القرن 5 ق.م ومتحفها العالمي الحديث.",
      "Athens' sacred citadel from the 5th century BC and its world-class modern museum.",
      "ادخل 8 صباحًا من البوابة الجانبية وزر المتحف بعدها.",
      "Enter at 8am via the side gate and do the museum after."
    ],
    [
      "tour",
      "سانتوريني — أويا",
      "Santorini — Oia",
      "سانتوريني",
      "Santorini",
      4.9,
      2,
      "بيوت بيضاء وقباب زرقاء على فوهة بركان غارقة — غروب اليونان الأشهر.",
      "White houses and blue domes on a drowned volcano caldera — Greece's most famous sunset.",
      "نام ليلة في أويا لتعيشها فجرًا بلا رحلات اليوم الواحد.",
      "Sleep a night in Oia to enjoy it at dawn without day-trippers."
    ],
    [
      "tour",
      "ميتيورا",
      "Meteora Monasteries",
      "كالامباكا",
      "Kalambaka",
      4.9,
      2,
      "أديرة معلقة على أعمدة صخرية عملاقة منذ القرن 14 — مشهد من عالم آخر.",
      "Monasteries perched on giant rock pillars since the 14th century — an otherworldly sight.",
      "زر ديرين أو ثلاثة فقط وبهدوء — الجودة لا الكمية.",
      "Visit just two or three monasteries slowly — quality over quantity."
    ],
    [
      "tour",
      "قصر كنوسوس",
      "Knossos Palace",
      "كريت",
      "Crete",
      4.6,
      2,
      "عاصمة الحضارة المينوية ومتاهة المينوتور الأسطورية قبل 3700 عام.",
      "Capital of the Minoan civilisation and the legendary Minotaur labyrinth, 3,700 years old.",
      "اجمعه مع متحف هيراكليون الأثري لرؤية القطع الأصلية.",
      "Combine it with Heraklion Archaeological Museum for the original artefacts."
    ],
    [
      "tour",
      "أولمبيا القديمة",
      "Ancient Olympia",
      "أولمبيا",
      "Olympia",
      4.7,
      1,
      "مهد الألعاب الأولمبية: الاستاد الأصلي ومعبد زيوس ومتحف هيرميس.",
      "Birthplace of the Olympic Games: the original stadium, Temple of Zeus and the Hermes museum.",
      "اركض سباق الاستاد الأصلي — طقس كل زائر.",
      "Run the original stadium track — every visitor's ritual."
    ],
    [
      "mall",
      "ذا مول أثينا",
      "The Mall Athens",
      "أثينا",
      "Athens",
      4.4,
      1,
      "أكبر مولات اليونان قرب الاستاد الأولمبي بسينما ومتاجر عالمية.",
      "Greece's largest mall near the Olympic stadium with cinema and global stores.",
      "متصل بمحطة مترو نيراتزيوتيسا مباشرة.",
      "Directly linked to Neratziotissa metro station."
    ],
    [
      "mall",
      "غولدن هول",
      "Golden Hall",
      "أثينا",
      "Athens",
      4.5,
      2,
      "مول فاخر في مبنى البث الأولمبي السابق بماركات راقية.",
      "A luxury mall in the former Olympic broadcast centre with upscale brands.",
      "قريب من ذا مول — اجمعهما في يوم تسوق واحد.",
      "Near The Mall — combine both in one shopping day."
    ],
    [
      "mall",
      "شارع إرمو",
      "Ermou Street",
      "أثينا",
      "Athens",
      4.5,
      1,
      "شارع التسوق الرئيسي من سينتاغما حتى موناستيراكي.",
      "The main shopping street from Syntagma to Monastiraki.",
      "اختم التسوق بسوق موناستيراكي للأنتيك والهدايا.",
      "Finish shopping at Monastiraki flea market for antiques and gifts."
    ],
    [
      "mall",
      "ماك آرثر غلين أثينا",
      "McArthurGlen Athens",
      "أثينا",
      "Athens",
      4.4,
      2,
      "قرية أوتليت مصممين قرب المطار بخصومات طوال العام.",
      "A designer outlet village near the airport with year-round discounts.",
      "بجواره حديقة حيوان أتيكا — يوم عائلي متكامل.",
      "Attica Zoo is next door — a complete family day."
    ],
    [
      "mall",
      "أتيكا — سيتي لينك",
      "Attica, City Link",
      "أثينا",
      "Athens",
      4.4,
      2,
      "أكبر متجر كبير في اليونان في مبنى تاريخي بساحة سينتاغما.",
      "Greece's largest department store in a historic building on Syntagma Square.",
      "مقهى السطح يطل على البرلمان وحديقة النخيل.",
      "The rooftop café overlooks Parliament and the palm garden."
    ],
    [
      "park",
      "الحديقة الوطنية — أثينا",
      "National Garden of Athens",
      "أثينا",
      "Athens",
      4.6,
      0,
      "واحة ملكية من 15 هكتارًا خلف البرلمان بأشجار عتيقة وبحيرة بط.",
      "A 15-hectare royal oasis behind Parliament with ancient trees and a duck pond.",
      "أهدأ مكان في وسط أثينا — مثالية لاستراحة ظهر.",
      "The calmest spot in central Athens — perfect for a midday break."
    ],
    [
      "park",
      "تل ليكابيتوس",
      "Mount Lycabettus",
      "أثينا",
      "Athens",
      4.7,
      1,
      "أعلى نقطة في أثينا: كنيسة صغيرة وإطلالة 360 حتى البحر والأكروبوليس.",
      "Athens' highest point: a small chapel and 360° views to the sea and Acropolis.",
      "اصعد بالقطار المائل وارجع مشيًا وقت الغروب.",
      "Ride the funicular up and walk down at sunset."
    ],
    [
      "park",
      "مركز ستافروس نياركوس",
      "Stavros Niarchos Cultural Center",
      "أثينا",
      "Athens",
      4.8,
      0,
      "حديقة متوسطية ضخمة ومكتبة وطنية وأوبرا بتصميم رينزو بيانو على البحر.",
      "A huge Mediterranean park, national library and opera house by Renzo Piano on the sea.",
      "برامج مجانية كثيرة — تحقق من جدول الفعاليات.",
      "Many free programs — check the events calendar."
    ],
    [
      "park",
      "وادي الفراشات",
      "Valley of the Butterflies",
      "رودس",
      "Rhodes",
      4.5,
      1,
      "وادٍ أخضر يعج بآلاف الفراشات صيفًا بين جسور خشبية وشلالات صغيرة.",
      "A green valley swarming with thousands of butterflies in summer, with wooden bridges and small falls.",
      "زر يونيو–سبتمبر في الصباح الباكر لذروة النشاط.",
      "Visit June–September early morning for peak activity."
    ],
    [
      "park",
      "مضيق ساماريا",
      "Samaria Gorge",
      "كريت",
      "Crete",
      4.8,
      2,
      "أطول مضايق أوروبا: مشي 16 كم بين جدران صخرية حتى البحر الليبي.",
      "Europe's longest gorge: a 16km hike between rock walls to the Libyan Sea.",
      "ابدأ 7 صباحًا واحمل ماءً كافيًا — لا متاجر بالداخل.",
      "Start at 7am with plenty of water — no shops inside."
    ],
    [
      "play",
      "حديقة حيوان أتيكا",
      "Attica Zoological Park",
      "أثينا",
      "Athens",
      4.5,
      2,
      "أكبر حديقة حيوان في اليونان بـ2000 حيوان وعروض دلافين.",
      "Greece's largest zoo with 2,000 animals and dolphin shows.",
      "اجمعها مع أوتليت ماك آرثر غلين المجاور.",
      "Combine it with the neighbouring McArthurGlen outlet."
    ],
    [
      "play",
      "ألو فن بارك",
      "Allou! Fun Park",
      "أثينا",
      "Athens",
      4.3,
      1,
      "أكبر مدينة ملاهٍ في اليونان بأفعوانيات وألعاب عائلية.",
      "Greece's largest amusement park with coasters and family rides.",
      "تفتح غالبًا بعد الظهر — خطط لها مساءً.",
      "It usually opens in the afternoon — plan it for the evening."
    ],
    [
      "play",
      "أكواريوم كريت",
      "Cretaquarium",
      "كريت",
      "Crete",
      4.5,
      2,
      "أكبر أكواريوم في شرق المتوسط قرب هيراكليون بأنفاق أسماك قرش.",
      "The eastern Mediterranean's largest aquarium near Heraklion with shark tunnels.",
      "اجمعه مع يوم شاطئ غورنيس المجاور.",
      "Combine it with a Gournes beach day next door."
    ],
    [
      "play",
      "ووتر سيتي كريت",
      "Watercity Crete",
      "كريت",
      "Crete",
      4.4,
      2,
      "أكبر مدينة مائية في اليونان بمنزلقات وأحواض أمواج.",
      "Greece's largest water park with slides and wave pools.",
      "حافلات من هيراكليون وشانيا في الصيف.",
      "Summer buses run from Heraklion and Chania."
    ],
    [
      "play",
      "تلفريك سانتوريني",
      "Santorini Cable Car",
      "سانتوريني",
      "Santorini",
      4.4,
      2,
      "تلفريك من فيرا إلى الميناء القديم فوق منحدرات الكالديرا.",
      "A cable car from Fira down to the old port over the caldera cliffs.",
      "بديل مريح عن 600 درجة — لكن طابوره طويل صيفًا.",
      "A comfy alternative to 600 steps — but queues are long in summer."
    ],
    [
      "night",
      "حي بلاكا",
      "Plaka by Night",
      "أثينا",
      "Athens",
      4.7,
      1,
      "حي أثينا الأقدم تحت الأكروبوليس المضيء: حانات يونانية وموسيقى بوزوكي.",
      "Athens' oldest district under the lit Acropolis: Greek tavernas and bouzouki music.",
      "اختر حانة بسطح يطل على الأكروبوليس لعشاء لا يُنسى.",
      "Pick a rooftop taverna facing the Acropolis for an unforgettable dinner."
    ],
    [
      "night",
      "ميكونوس تاون",
      "Mykonos Town Nights",
      "ميكونوس",
      "Mykonos",
      4.7,
      2,
      "أزقة بيضاء متعرجة وطواحين مضيئة وسهرات عالمية حتى الفجر.",
      "Winding white alleys, lit windmills and world nightlife until dawn.",
      "«ليتل فينيس» أجمل مقاعد الغروب والسهرة الأولى.",
      "Little Venice has the best sunset seats and first drinks."
    ],
    [
      "night",
      "حي غازي",
      "Gazi District",
      "أثينا",
      "Athens",
      4.5,
      1,
      "حي مصنع الغاز القديم تحول لقلب سهر أثينا الشبابي بمطاعم ونوادٍ.",
      "The old gasworks district turned into Athens' youthful nightlife heart.",
      "محطة كيراميكوس تصلك مباشرة إلى قلب الحي.",
      "Kerameikos station drops you right in the district's heart."
    ],
    [
      "night",
      "ميناء بيرايوس — ميكروليمانو",
      "Piraeus Mikrolimano",
      "أثينا",
      "Athens",
      4.6,
      2,
      "مرسى يخوت دائري بمطاعم سمك راقية على الماء — سهرة أثينا البحرية.",
      "A circular yacht marina with fine seafood restaurants on the water — Athens' seaside night.",
      "احجز طاولة على حافة الماء في الويك إند.",
      "Book a waterside table on weekends."
    ],
    [
      "night",
      "أويا ليلاً",
      "Oia by Night",
      "سانتوريني",
      "Santorini",
      4.9,
      2,
      "بعد رحيل حشود الغروب: أزقة مضيئة هادئة ومطاعم رومانسية على الكالديرا.",
      "After the sunset crowds leave: calm lit alleys and romantic caldera restaurants.",
      "الساعة بعد الغروب بساعة هي سر أويا الحقيقي.",
      "The hour after sunset is Oia's real secret."
    ]
  ],
  "MA": [
    [
      "tour",
      "جامع الفنا والمدينة القديمة",
      "Jemaa el-Fnaa & Medina",
      "مراكش",
      "Marrakech",
      4.7,
      1,
      "ساحة مراكش النابضة منذ ألف عام: رواة وحلقات وأكشاك أكل ومتاهة أسواق.",
      "Marrakech's beating square for a thousand years: storytellers, circles, food stalls and a souk maze.",
      "شاهد التحول السحري من مقهى بسطح وقت الغروب.",
      "Watch the magical transformation from a rooftop café at sunset."
    ],
    [
      "tour",
      "مسجد الحسن الثاني",
      "Hassan II Mosque",
      "الدار البيضاء",
      "Casablanca",
      4.9,
      1,
      "أكبر مساجد أفريقيا على المحيط الأطلسي بمئذنة 210 أمتار — الأطول في العالم.",
      "Africa's largest mosque on the Atlantic with a 210m minaret — the world's tallest.",
      "الجولات الإرشادية لغير المسلمين في مواعيد محددة صباحًا.",
      "Guided tours for non-Muslims run at set morning times."
    ],
    [
      "tour",
      "شفشاون — المدينة الزرقاء",
      "Chefchaouen Blue City",
      "شفشاون",
      "Chefchaouen",
      4.8,
      1,
      "مدينة جبلية مصبوغة بالأزرق في الريف — أزقة فوتوغرافية لا تنتهي.",
      "A mountain town painted blue in the Rif — endless photogenic alleys.",
      "نام ليلة لتعيش أزقتها فجرًا قبل وصول رحلات اليوم.",
      "Stay overnight to enjoy its alleys at dawn before day trips arrive."
    ],
    [
      "tour",
      "قصر الباهية وحدائق مراكش",
      "Bahia Palace",
      "مراكش",
      "Marrakech",
      4.6,
      1,
      "قصر وزير من القرن 19 بزخارف زليج وأسقف أرز مرسومة وأفنية هادئة.",
      "A 19th-century vizier's palace with zellige tiles, painted cedar ceilings and calm courtyards.",
      "زر صباحًا باكرًا لتستمتع بالأفنية شبه فارغة.",
      "Visit early morning to enjoy near-empty courtyards."
    ],
    [
      "tour",
      "فاس البالي",
      "Fes el Bali",
      "فاس",
      "Fes",
      4.7,
      1,
      "أقدم مدينة إسلامية محفوظة: 9400 زقاق ومدابغ شوارة الملونة الشهيرة.",
      "The world's best-preserved old Islamic city: 9,400 alleys and the famous Chouara tanneries.",
      "خذ مرشدًا رسميًا — الضياع مؤكد بلا خريطة حية.",
      "Hire an official guide — getting lost is guaranteed without one."
    ],
    [
      "mall",
      "موروكو مول",
      "Morocco Mall",
      "الدار البيضاء",
      "Casablanca",
      4.5,
      2,
      "أكبر مولات أفريقيا على كورنيش عين الدياب بأكواريوم أسطواني عملاق.",
      "Africa's largest mall on the Ain Diab corniche with a giant cylindrical aquarium.",
      "اجمع التسوق مع غروب على الكورنيش المجاور.",
      "Combine shopping with sunset on the neighbouring corniche."
    ],
    [
      "mall",
      "منارة مول",
      "Menara Mall",
      "مراكش",
      "Marrakech",
      4.4,
      2,
      "مول عصري في هيفرناج بمتاجر عالمية وإطلالة على جبال الأطلس.",
      "A modern mall in Hivernage with global stores and Atlas Mountain views.",
      "تراسه العلوي جميل وقت العصر.",
      "Its upper terrace is lovely in the afternoon."
    ],
    [
      "mall",
      "ابن بطوطة مول",
      "Ibn Batouta Mall",
      "طنجة",
      "Tangier",
      4.3,
      1,
      "أكبر مولات طنجة بمتاجر وسينما ومنطقة مطاعم.",
      "Tangier's largest mall with stores, cinema and a food zone.",
      "مناسب ليوم ممطر في طنجة.",
      "Handy for a rainy day in Tangier."
    ],
    [
      "mall",
      "أسواق المدينة القديمة — مراكش",
      "Marrakech Souks",
      "مراكش",
      "Marrakech",
      4.6,
      1,
      "متاهة أسواق الحرف: جلد ونحاس وسجاد وبهارات بألوان المغرب.",
      "A maze of craft souks: leather, brass, carpets and spices in Morocco's colours.",
      "فاصل بمرح وابدأ من 40% من السعر الأول.",
      "Haggle cheerfully, starting at 40% of the first price."
    ],
    [
      "mall",
      "مارينا أكادير",
      "Agadir Marina",
      "أكادير",
      "Agadir",
      4.4,
      2,
      "مارينا يخوت بمتاجر ومطاعم على البحر في منتجع أكادير.",
      "A yacht marina with shops and seafront restaurants in Agadir resort.",
      "عشاء على المارينا بعد يوم الشاطئ ختام مثالي.",
      "Marina dinner after a beach day is the perfect finale."
    ],
    [
      "park",
      "حديقة ماجوريل",
      "Majorelle Garden",
      "مراكش",
      "Marrakech",
      4.7,
      2,
      "حديقة إيف سان لوران الزرقاء الشهيرة: نباتات عالمية ومتحف بربري.",
      "Yves Saint Laurent's famous blue garden: world plants and a Berber museum.",
      "التذاكر أونلاين فقط غالبًا وتنفد — احجز قبلها بيوم.",
      "Tickets are usually online-only and sell out — book a day ahead."
    ],
    [
      "park",
      "حدائق المنارة",
      "Menara Gardens",
      "مراكش",
      "Marrakech",
      4.6,
      0,
      "بحيرة زيتون تاريخية تنعكس فيها جبال الأطلس — صورة مراكش الكلاسيكية.",
      "A historic olive-grove lake mirroring the Atlas Mountains — Marrakech's classic photo.",
      "أجمل في الشتاء حين تكلل الثلوج الأطلس خلفها.",
      "Prettiest in winter when snow crowns the Atlas behind it."
    ],
    [
      "park",
      "حديقة أنيما",
      "Anima Garden",
      "قرب مراكش",
      "Near Marrakech",
      4.7,
      2,
      "حديقة فنية خيالية لأندريه هيلر: منحوتات ونباتات عالمية تحت الأطلس.",
      "André Heller's fantasy art garden: sculptures and world plants beneath the Atlas.",
      "حافلة مجانية من مراكش — تحقق من مواعيدها.",
      "A free shuttle runs from Marrakech — check its times."
    ],
    [
      "park",
      "وادي الطيور أكادير",
      "Vallée des Oiseaux, Agadir",
      "أكادير",
      "Agadir",
      4.3,
      0,
      "حديقة حيوان صغيرة وطيور في قلب أكادير قرب الشاطئ.",
      "A small zoo and bird park in Agadir's heart near the beach.",
      "استراحة عائلية سريعة بين الشاطئ والمارينا.",
      "A quick family break between beach and marina."
    ],
    [
      "park",
      "حدائق أكدال",
      "Agdal Gardens",
      "مراكش",
      "Marrakech",
      4.5,
      0,
      "بساتين سلطانية من القرن 12 ببركة ضخمة — تفتح أيامًا محددة أسبوعيًا.",
      "Sultanic orchards from the 12th century with a huge pool — open on set days weekly.",
      "تحقق من أيام الفتح (غالبًا الجمعة والأحد).",
      "Check opening days (usually Friday and Sunday)."
    ],
    [
      "play",
      "حديقة حيوان الرباط",
      "Rabat Zoo",
      "الرباط",
      "Rabat",
      4.4,
      1,
      "حديقة حيوان وطنية حديثة بأسود الأطلس المنقرضة في البرية.",
      "A modern national zoo with Atlas lions, extinct in the wild.",
      "عروض إطعام الأسود محبوبة الأطفال.",
      "The lion feeding shows are a kids' favourite."
    ],
    [
      "play",
      "أواسيريا مراكش",
      "Oasiria Marrakech",
      "مراكش",
      "Marrakech",
      4.4,
      2,
      "أكبر حديقة مائية في مراكش بمنزلقات وحدائق زيتون.",
      "Marrakech's largest water park with slides and olive gardens.",
      "حافلات مجانية من وسط مراكش في الصيف.",
      "Free shuttles run from central Marrakech in summer."
    ],
    [
      "play",
      "كروكوبارك أكادير",
      "Crocoparc Agadir",
      "أكادير",
      "Agadir",
      4.6,
      2,
      "حديقة تماسيح بوتانيكية: 300 تمساح نيلي وحدائق استوائية.",
      "A botanical crocodile park: 300 Nile crocodiles and tropical gardens.",
      "وقت إطعام التماسيح أمتع لحظات الزيارة.",
      "Feeding time is the visit's best moment."
    ],
    [
      "play",
      "تلفريك أكادير",
      "Agadir Cable Car",
      "أكادير",
      "Agadir",
      4.5,
      2,
      "أول تلفريك في المغرب يصعد لقصبة أكادير أوفلا المطلة على الخليج.",
      "Morocco's first cable car up to Agadir Oufella kasbah over the bay.",
      "اركبه عند الغروب لإطلالة ذهبية على المحيط.",
      "Ride it at sunset for a golden ocean view."
    ],
    [
      "play",
      "بالوزا لاند",
      "Palooza Land",
      "مراكش",
      "Marrakech",
      4.2,
      1,
      "مدينة ملاهٍ بديناصورات متحركة وألعاب عائلية في مراكش.",
      "A theme park with animatronic dinosaurs and family rides in Marrakech.",
      "مناسبة للأطفال الصغار أكثر من الكبار.",
      "Best suited to younger children."
    ],
    [
      "night",
      "جامع الفنا ليلاً",
      "Jemaa el-Fnaa at Night",
      "مراكش",
      "Marrakech",
      4.8,
      1,
      "مئة كشك أكل يشتعل ليلاً: مشويات وشوربات وحلزون — وليمة شعبية عظيمة.",
      "A hundred food stalls ignite at night: grills, soups and snails — a great popular feast.",
      "كل عند الأكشاك المزدحمة بالمحليين، واشرب عصير البرتقال الطازج.",
      "Eat at stalls packed with locals, and drink fresh orange juice."
    ],
    [
      "night",
      "حي هيفرناج",
      "Hivernage Nights",
      "مراكش",
      "Marrakech",
      4.5,
      3,
      "حي مراكش الفاخر: لاونجات وكازينو ومطاعم عالمية راقية.",
      "Marrakech's luxury district: lounges, a casino and fine world restaurants.",
      "احجز المطاعم الراقية قبلها بيوم على الأقل.",
      "Book the fine restaurants at least a day ahead."
    ],
    [
      "night",
      "كورنيش عين الدياب",
      "Ain Diab Corniche",
      "الدار البيضاء",
      "Casablanca",
      4.5,
      1,
      "كورنيش كازابلانكا الليلي: مقاهٍ ونوادٍ شاطئية ونسيم أطلسي.",
      "Casablanca's night corniche: cafés, beach clubs and Atlantic breeze.",
      "اختم بمشاهدة مسجد الحسن الثاني مضيئًا ليلاً.",
      "End by viewing the Hassan II Mosque lit at night."
    ],
    [
      "night",
      "مارينا أكادير ليلاً",
      "Agadir Marina Nights",
      "أكادير",
      "Agadir",
      4.4,
      1,
      "سهرات هادئة على اليخوت المضيئة ومطاعم سمك على البحر.",
      "Calm nights among lit yachts and seafront fish restaurants.",
      "أهدأ سهرات المغرب الساحلية — مناسبة للعائلات.",
      "Morocco's calmest coastal nights — family-friendly."
    ],
    [
      "night",
      "رياضات المدينة القديمة",
      "Medina Rooftops",
      "مراكش",
      "Marrakech",
      4.6,
      2,
      "أسطح رياضات ومقاهٍ تطل على الكتبية والمآذن وقت الغروب والليل.",
      "Riad rooftops and cafés overlooking the Koutoubia and minarets at sunset and night.",
      "مقهى فرنسا في جامع الفنا الزاوية الكلاسيكية.",
      "Café de France at Jemaa el-Fnaa is the classic corner."
    ]
  ]
};

export const REAL_PLACE_COUNTRIES: string[] = ["EG","AE","SA","FR","IT","TR","ES","GB","US","JP","TH","GR","MA"];

// Generated-place templates for countries without real places — verbatim from
// the preview's GEN (5 categories x 5 templates). {cap} = capital, {co} = country.
export interface GenTemplate {
  nameAr: string;
  nameEn: string;
  price: 0 | 1 | 2 | 3;
  descAr: string;
  descEn: string;
  tipAr: string;
  tipEn: string;
}

export const GEN_TEMPLATES: Record<PlaceCategory, GenTemplate[]> = {
  "mall": [
    {
      "nameAr": "مول {cap} الكبير",
      "nameEn": "{cap} Grand Mall",
      "price": 2,
      "descAr": "أكبر وجهات التسوق في {co}: مئات المتاجر العالمية والمحلية وسينما حديثة وقاعة طعام ضخمة تحت سقف واحد.",
      "descEn": "The biggest shopping destination in {co}: hundreds of global and local stores, a modern cinema and a huge food court under one roof.",
      "tipAr": "اذهب صباح أيام الأسبوع لتسوق هادئ وخصومات أفضل.",
      "tipEn": "Go on weekday mornings for calm shopping and better deals."
    },
    {
      "nameAr": "سوق {cap} المركزي",
      "nameEn": "{cap} Central Market",
      "price": 1,
      "descAr": "قلب التجارة الشعبية في {cap}: بهارات وحرف يدوية وملابس وأطعمة محلية بأسعار المساومة.",
      "descEn": "The popular trading heart of {cap}: spices, handicrafts, clothes and local food at bargaining prices.",
      "tipAr": "فاصل دائمًا واحمل نقدًا — كثير من الأكشاك لا يقبل البطاقات.",
      "tipEn": "Always haggle and carry cash — many stalls take no cards."
    },
    {
      "nameAr": "غاليريا {cap}",
      "nameEn": "{cap} Galleria",
      "price": 3,
      "descAr": "وجهة التسوق الراقية في العاصمة: بوتيكات مصممين ومقاهٍ أنيقة ومتاجر مجوهرات عالمية.",
      "descEn": "The capital's upscale shopping destination: designer boutiques, elegant cafés and world jewellery stores.",
      "tipAr": "نوافذ العرض وحدها جولة ممتعة — والقهوة في أتريومها الأجمل.",
      "tipEn": "Window shopping alone is a tour — coffee in its atrium is the highlight."
    },
    {
      "nameAr": "شارع التسوق الرئيسي — {cap}",
      "nameEn": "Main Shopping Avenue — {cap}",
      "price": 2,
      "descAr": "الشريان التجاري الأول في {cap}: متاجر عالمية ومتاجر محلية عريقة ومقاهٍ على الرصيف.",
      "descEn": "{cap}'s premier commercial artery: global stores, historic local shops and pavement cafés.",
      "tipAr": "امشِه كاملاً من طرفه لطرفه وقارن الأسعار قبل الشراء.",
      "tipEn": "Walk it end to end and compare prices before buying."
    },
    {
      "nameAr": "بازار الحرف والهدايا التذكارية",
      "nameEn": "Crafts & Souvenirs Bazaar",
      "price": 1,
      "descAr": "أفضل مكان لهدايا {co} الأصيلة: صناعات يدوية وسجاد ومنتجات طبيعية من حرفيين محليين.",
      "descEn": "The best place for authentic {co} gifts: handmade crafts, rugs and natural products by local artisans.",
      "tipAr": "اسأل عن قصة كل قطعة — الحرفيون يحبون الحكاية والسعر ينخفض معها.",
      "tipEn": "Ask for each piece's story — artisans love telling it and prices soften."
    }
  ],
  "park": [
    {
      "nameAr": "الحديقة المركزية الكبرى — {cap}",
      "nameEn": "{cap} Grand Central Park",
      "price": 0,
      "descAr": "المساحة الخضراء الأولى في {cap}: بحيرات ومماشٍ مظللة ومناطق لعب ونزهات عائلية.",
      "descEn": "{cap}'s premier green space: lakes, shaded walkways, play areas and family picnic lawns.",
      "tipAr": "الصباح الباكر أجمل وقت: هواء نقي وطيور وهدوء كامل.",
      "tipEn": "Early morning is best: fresh air, birdsong and total calm."
    },
    {
      "nameAr": "حديقة {cap} النباتية",
      "nameEn": "{cap} Botanical Garden",
      "price": 1,
      "descAr": "حديقة نباتية علمية تجمع أشجار ونباتات {co} والعالم، ببيوت زجاجية وبرك زنبق.",
      "descEn": "A scientific botanical garden gathering plants of {co} and the world, with glasshouses and lily ponds.",
      "tipAr": "موسم الإزهار الربيعي ذروة جمالها — تحقق من مواعيده.",
      "tipEn": "Spring bloom season is its peak — check its dates."
    },
    {
      "nameAr": "ممشى وكورنيش {cap}",
      "nameEn": "{cap} Promenade & Corniche",
      "price": 0,
      "descAr": "الممشى العام الأشهر في المدينة: إطلالات مفتوحة وأكشاك عصائر ومقاعد غروب.",
      "descEn": "The city's most popular public walkway: open views, juice stalls and sunset benches.",
      "tipAr": "امشِه وقت الغروب واختم بعصير طازج من الأكشاك.",
      "tipEn": "Walk it at sunset and finish with fresh juice from the stalls."
    },
    {
      "nameAr": "حديقة المدينة العامة",
      "nameEn": "City Public Park",
      "price": 0,
      "descAr": "حديقة أحياء محبوبة: ملاعب أطفال ومسارات جري ومساحات خضراء مفتوحة للجميع.",
      "descEn": "A beloved neighbourhood park: kids' playgrounds, jogging tracks and open lawns for everyone.",
      "tipAr": "عطلات نهاية الأسبوع تمتلئ بالعائلات — اذهب باكرًا لمكان ظليل.",
      "tipEn": "Weekends fill with families — go early for a shaded spot."
    },
    {
      "nameAr": "محمية وبحيرة {cap} الطبيعية",
      "nameEn": "{cap} Lake & Nature Reserve",
      "price": 1,
      "descAr": "محمية طبيعية ببحيرة وطيور مهاجرة ومسارات مشي بين الأشجار على أطراف العاصمة.",
      "descEn": "A nature reserve with a lake, migratory birds and forest walking trails at the capital's edge.",
      "tipAr": "احمل منظارًا صغيرًا لمراقبة الطيور صباحًا.",
      "tipEn": "Bring small binoculars for morning birdwatching."
    }
  ],
  "play": [
    {
      "nameAr": "مدينة ملاهي {cap}",
      "nameEn": "{cap} Theme Park",
      "price": 2,
      "descAr": "أكبر وجهة لعب في {co}: أفعوانيات وألعاب مائية وعروض حية لكل الأعمار.",
      "descEn": "The largest fun destination in {co}: roller coasters, water rides and live shows for all ages.",
      "tipAr": "ابدأ بالألعاب الأكبر فور الفتح قبل الطوابير.",
      "tipEn": "Start with the biggest rides right at opening."
    },
    {
      "nameAr": "حديقة الحيوان الوطنية",
      "nameEn": "National Zoo",
      "price": 1,
      "descAr": "حديقة الحيوان الرئيسية في {co}: حيوانات القارات الخمس وبيوت زواحف وطيور ومناطق أطفال.",
      "descEn": "{co}'s main zoo: animals of five continents, reptile and bird houses and kids' zones.",
      "tipAr": "الصباح أنشط للحيوانات وألطف جوًا للأطفال.",
      "tipEn": "Mornings are when animals are most active and weather is kindest for kids."
    },
    {
      "nameAr": "الأكواريوم وعالم البحار",
      "nameEn": "Aquarium & Ocean World",
      "price": 2,
      "descAr": "أحواض عملاقة بأنفاق تحت أسماك القرش وأشعة وعروض إطعام تفاعلية.",
      "descEn": "Giant tanks with tunnels under sharks and rays, plus interactive feeding shows.",
      "tipAr": "تحقق من مواعيد إطعام أسماك القرش — أمتع فقرات اليوم.",
      "tipEn": "Check shark feeding times — the day's best show."
    },
    {
      "nameAr": "مركز الترفيه العائلي",
      "nameEn": "Family Entertainment Center",
      "price": 2,
      "descAr": "مركز ألعاب داخلي متكامل: بولينج وأركيد وسيارات تصادم ومناطق أطفال آمنة.",
      "descEn": "A full indoor fun centre: bowling, arcades, bumper cars and safe kids' zones.",
      "tipAr": "باقات العائلات في أيام الأسبوع أوفر بكثير.",
      "tipEn": "Weekday family bundles are far better value."
    },
    {
      "nameAr": "التلفريك وإطلالة المدينة",
      "nameEn": "Cable Car & City Viewpoint",
      "price": 2,
      "descAr": "رحلة تلفريك تصعد لأعلى إطلالة على {cap} — المدينة كلها تحت قدميك.",
      "descEn": "A cable-car ride up to the highest viewpoint over {cap} — the whole city beneath you.",
      "tipAr": "اصعد قبل الغروب بساعة وابقَ حتى أضواء الليل.",
      "tipEn": "Ride up an hour before sunset and stay for the night lights."
    }
  ],
  "night": [
    {
      "nameAr": "حي المقاهي والسهر — {cap}",
      "nameEn": "{cap} Cafés & Nightlife District",
      "price": 2,
      "descAr": "حي السهر الأول في العاصمة: مقاهٍ عصرية ومطاعم عالمية وأجواء شبابية حتى منتصف الليل.",
      "descEn": "The capital's top nightlife district: trendy cafés, world restaurants and youthful vibes until midnight.",
      "tipAr": "احجز طاولتك في الويك إند — الحي يمتلئ بعد التاسعة.",
      "tipEn": "Book your table on weekends — the district fills after 9pm."
    },
    {
      "nameAr": "شارع المطاعم العالمية",
      "nameEn": "International Restaurants Street",
      "price": 2,
      "descAr": "شارع كامل من مطابخ العالم: من المشويات المحلية إلى السوشي والإيطالي الفاخر.",
      "descEn": "A whole street of world cuisines: from local grills to sushi and fine Italian.",
      "tipAr": "امشِ الشارع كاملاً واقرأ القوائم قبل اختيار مطعمك.",
      "tipEn": "Walk the full street and read menus before choosing."
    },
    {
      "nameAr": "المسرح الوطني وعروض المساء",
      "nameEn": "National Theatre & Evening Shows",
      "price": 2,
      "descAr": "حفلات موسيقية ومسرحيات وعروض ثقافية تمثل روح {co} الفنية.",
      "descEn": "Concerts, plays and cultural shows representing {co}'s artistic soul.",
      "tipAr": "تابع جدول الشهر واحجز الحفلات الكبيرة مبكرًا.",
      "tipEn": "Follow the monthly schedule and book big shows early."
    },
    {
      "nameAr": "سوق {cap} الليلي",
      "nameEn": "{cap} Night Market",
      "price": 1,
      "descAr": "سوق يشتعل بعد الغروب: أكلات شوارع وحرف وملابس وأجواء شعبية نابضة.",
      "descEn": "A market that ignites after sunset: street food, crafts, clothes and buzzing local vibes.",
      "tipAr": "كل عند الأكشاك الأكثر ازدحامًا بالمحليين دائمًا.",
      "tipEn": "Always eat at the stalls busiest with locals."
    },
    {
      "nameAr": "لاونج الإطلالة البانورامية",
      "nameEn": "Panoramic Sky Lounge",
      "price": 3,
      "descAr": "لاونج مرتفع بإطلالة 360 درجة على أضواء {cap} الليلية وموسيقى هادئة.",
      "descEn": "A high lounge with 360° views over {cap}'s night lights and mellow music.",
      "tipAr": "ساعة الغروب أجمل مقعد — احجز طاولة النافذة.",
      "tipEn": "Sunset hour is the best seat — book a window table."
    }
  ],
  "tour": [
    {
      "nameAr": "المتحف الوطني — {co}",
      "nameEn": "National Museum of {co}",
      "price": 1,
      "descAr": "بوابة تاريخ {co} وحضارتها: آثار وكنوز وقاعات تحكي قصة البلاد من القدم لليوم.",
      "descEn": "The gateway to {co}'s history and civilisation: artefacts and treasures telling the nation's story from antiquity to today.",
      "tipAr": "ابدأ به أول يوم — سيفسر لك كل ما تراه بعدها.",
      "tipEn": "Start here on day one — it explains everything you see after."
    },
    {
      "nameAr": "المدينة القديمة وأسوارها التاريخية",
      "nameEn": "Old Town & Historic Walls",
      "price": 0,
      "descAr": "قلب {cap} التاريخي: أزقة قديمة وبيوت عتيقة وأسواق ومساجد وكنائس من قرون مضت.",
      "descEn": "{cap}'s historic heart: old alleys, ancient houses, souks and centuries-old mosques and churches.",
      "tipAr": "امشِ بلا خريطة صباحًا — الضياع هنا متعة آمنة.",
      "tipEn": "Walk map-free in the morning — getting lost here is safe fun."
    },
    {
      "nameAr": "الميدان الرئيسي والمعلم الوطني",
      "nameEn": "Main Square & National Monument",
      "price": 0,
      "descAr": "ساحة البلاد الأولى ومعلمها الوطني: نقطة لقاء المدينة وبداية كل جولة.",
      "descEn": "The nation's first square and its national monument: the city's meeting point and every tour's start.",
      "tipAr": "زرها نهارًا للتصوير وليلاً للإضاءة والأجواء.",
      "tipEn": "Visit by day for photos and by night for lights and vibes."
    },
    {
      "nameAr": "القصر التاريخي الكبير",
      "nameEn": "Grand Historic Palace",
      "price": 2,
      "descAr": "قصر حكام {co} التاريخي: قاعات استقبال وحدائق وكنوز تحكي قرونًا من التاريخ.",
      "descEn": "The historic palace of {co}'s rulers: reception halls, gardens and treasures spanning centuries.",
      "tipAr": "الجولات الإرشادية تفتح قاعات لا يصلها الزائر الفردي.",
      "tipEn": "Guided tours open halls individual visitors can't reach."
    },
    {
      "nameAr": "المعلم الروحي التاريخي الأكبر",
      "nameEn": "Grand Historic Sanctuary",
      "price": 0,
      "descAr": "أعظم معالم {cap} الروحية والتاريخية: عمارة مهيبة وروحانية وهدوء يليق بالمكان.",
      "descEn": "{cap}'s greatest spiritual and historic landmark: majestic architecture, spirituality and fitting calm.",
      "tipAr": "التزم بلباس محتشم وهدوء كامل احترامًا للمكان.",
      "tipEn": "Dress modestly and keep full quiet out of respect."
    }
  ]
};

export interface CuratedPlace {
  category: PlaceCategory;
  nameAr: string;
  nameEn: string;
  cityAr: string;
  cityEn: string;
  rating: number;
  /** 0 free · 1 budget · 2 mid-range · 3 luxury */
  price: 0 | 1 | 2 | 3;
  descAr: string;
  descEn: string;
  tipAr: string;
  tipEn: string;
  hoursAr: string;
  hoursEn: string;
  durationAr: string;
  durationEn: string;
  bestAr: string;
  bestEn: string;
  /** Visitor reviews in thousands, deterministic like the preview. */
  reviewsK: number;
  /** true = one of the 325 real places; false = generated from templates. */
  real: boolean;
  mapsUrl: string;
}

function hsh(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function mapsUrlForPlace(nameEn: string, cityEn: string, countryEn: string): string {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${nameEn} ${cityEn} ${countryEn}`);
}

function enrichReal(code: string, a: RawPlace, i: number, countryEn: string): CuratedPlace {
  const meta = PLACE_CATEGORIES[a[0]];
  const h = hsh(code + i + a[2]);
  return {
    category: a[0], nameAr: a[1], nameEn: a[2], cityAr: a[3], cityEn: a[4],
    rating: a[5], price: a[6], descAr: a[7], descEn: a[8], tipAr: a[9], tipEn: a[10],
    hoursAr: meta.hoursAr, hoursEn: meta.hoursEn, durationAr: meta.durationAr,
    durationEn: meta.durationEn, bestAr: meta.bestAr, bestEn: meta.bestEn,
    reviewsK: ((h % 160) + 18) / 10, real: true,
    mapsUrl: mapsUrlForPlace(a[2], a[4], countryEn),
  };
}

function fillTemplate(s: string, cap: string, country: string): string {
  return s.split('{cap}').join(cap).split('{co}').join(country);
}

export interface CountryInfoForPlaces {
  capitalAr: string;
  capitalEn: string;
  nameAr: string;
  nameEn: string;
}

// ---------------------------------------------------------------------------
// Shared famous-places merge (round 4.1, defect 1)
// The country API route (?section=places, seeded branch) and the home page
// (atlas / hero-search counts) BOTH use these helpers, so the list the
// country pages show and the counts the atlas shows can never drift apart.
// ---------------------------------------------------------------------------

/** A seeded DB row reduced to what the dedup needs. `category` is the
 *  mapped category (see mapPlaceCategory); when absent only exact-name
 *  matches apply, never the same-category subset rule. */
export interface PlaceNameRef {
  nameAr: string;
  nameEn: string;
  category?: PlaceCategory;
}

// DB categories are the legacy seed values (tourism / museum / beach);
// the static data uses the 5 display categories. One mapping, used by
// placeRowToCurated (API route) and the home page alike.
export function mapPlaceCategory(raw: string): PlaceCategory {
  if (raw === 'mall' || raw === 'park' || raw === 'play' || raw === 'night' || raw === 'tour') return raw;
  if (raw === 'museum' || raw === 'tourism') return 'tour';
  if (raw === 'beach') return 'park';
  return 'tour';
}

// Stopwords dropped before comparing names, so "Pyramids of Giza" and
// "Giza Pyramids" compare as the same token set {giza, pyramids}.
const PLACE_NAME_STOPWORDS = new Set(['the', 'of', '&', 'and', 'a', 'an']);

function placeNameTokens(name: string): Set<string> {
  return new Set(
    String(name ?? '')
      .toLowerCase()
      // Unify Arabic alef/ta-marbuta/alef-maqsura variants, then drop
      // punctuation (hyphens, &, em-dashes, quotes) to spaces.
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((t) => t && !PLACE_NAME_STOPWORDS.has(t)),
  );
}

function tokenSetsEqual(a: Set<string>, b: Set<string>): boolean {
  return a.size > 0 && a.size === b.size && [...a].every((t) => b.has(t));
}

function tokenSetIsProperSubset(a: Set<string>, b: Set<string>): boolean {
  return a.size > 0 && a.size < b.size && [...a].every((t) => b.has(t));
}

// Two-tier near-duplicate rule, checked on BOTH the English and the Arabic
// name (the AR side catches cases the EN side misses, e.g. seeded
// "Notre-Dame Cathedral" vs "Notre-Dame & Montmartre", and seeded
// "Mount Fuji" vs "Mt Fuji & Lake Kawaguchi"):
//   Tier 1 — equal normalised token sets (EN or AR) = the same place
//     under a reworded name ("Giza Pyramids" vs "Pyramids of Giza").
//     Applies in ANY category: an exact-name match is always a dup.
//   Tier 2 — one token set a PROPER subset of the other (EN or AR) =
//     the same place under a longer name ("Cairo Citadel" vs
//     "Cairo Citadel & Mohamed Ali Mosque"). Applies ONLY within the
//     same category: a listing in another category is a different
//     offering, not a re-listing — e.g. the night tour
//     "Khan el-Khalili Night & El-Gamaleya" is not the bazaar
//     "Khan el-Khalili", and "At.mosphere, Burj Khalifa" (a restaurant)
//     is not the tower. The post-SQL seed files list each of those
//     pairs as separate rows, so they must stay separate here too.
// Verified against the real seed rows + static lists (2026-12-04):
// the literal subset rule with no tier 1 / category guard drops the
// night listings as well and leaves EG and MA at 24; this rule gives
// exactly 25 for every seeded country with no residual near-dup.
export function placesAreSameName(a: PlaceNameRef, b: PlaceNameRef): boolean {
  const enA = placeNameTokens(a.nameEn);
  const enB = placeNameTokens(b.nameEn);
  const arA = placeNameTokens(a.nameAr);
  const arB = placeNameTokens(b.nameAr);
  if (tokenSetsEqual(enA, enB) || tokenSetsEqual(arA, arB)) return true;
  if (a.category && b.category && a.category === b.category) {
    return (
      tokenSetIsProperSubset(enA, enB) ||
      tokenSetIsProperSubset(enB, enA) ||
      tokenSetIsProperSubset(arA, arB) ||
      tokenSetIsProperSubset(arB, arA)
    );
  }
  return false;
}

/** Curated description + tip for a place by name, from the preview's verbatim
 *  PLACES_REAL data (round 4.2). Used to fill DB rows that have no description
 *  stored — the old seed rows carry only {"type": ...} in tags, so their cards
 *  showed metadata only. Matching reuses placesAreSameName, so reworded names
 *  ("Giza Pyramids" vs "Pyramids of Giza") and longer names ("Cairo Citadel"
 *  vs "Cairo Citadel & Mohamed Ali Mosque") still match. Returns null when
 *  the country/place has no curated entry (non-curated countries, generated
 *  places). Callers must prefer the DB value and use this only as a fallback,
 *  so nothing changes once LIVE_DB_PLACES_*.sql has stored descriptions. */
export function curatedDescForPlace(
  code: string,
  ref: PlaceNameRef,
): { descAr: string; descEn: string; tipAr: string; tipEn: string } | null {
  const real = REAL_PLACES[code.toUpperCase()];
  if (!real) return null;
  for (const a of real) {
    const cand: PlaceNameRef = { nameAr: a[1], nameEn: a[2], category: a[0] };
    if (placesAreSameName(ref, cand)) {
      return { descAr: a[7], descEn: a[8], tipAr: a[9], tipEn: a[10] };
    }
  }
  return null;
}

/** Static top-up candidates for a country: the places from
 *  placesForCountry() that are not already covered by `seeded`, in
 *  static order, capped so seeded + top-up never exceeds 25. Real
 *  curated places top up curated countries (the old `!g.real` filter
 *  excluded all of them); generated places top up everyone else.
 *  Returns [] when the seeded rows already fill 25 (the post-SQL world),
 *  so the seeded list is returned untouched. */
export function topUpPlaces(
  seeded: PlaceNameRef[],
  code: string,
  info: CountryInfoForPlaces,
): CuratedPlace[] {
  const room = 25 - seeded.length;
  if (room <= 0) return [];
  const out: CuratedPlace[] = [];
  for (const g of placesForCountry(code, info)) {
    if (out.length >= room) break;
    if (seeded.some((s) => placesAreSameName(s, g))) continue;
    if (out.some((o) => placesAreSameName(o, g))) continue;
    out.push(g);
  }
  return out;
}

/** Merged famous-places count for a country: seeded rows first, topped
 *  up to 25 with the same helper the API route uses. */
export function toppedUpPlaceCount(
  seeded: PlaceNameRef[],
  code: string,
  info: CountryInfoForPlaces,
): number {
  return Math.min(25, seeded.length + topUpPlaces(seeded, code, info).length);
}

// All famous places for a country: the 25 real places for the 13 curated
// countries, otherwise 25 generated places (5 categories x 5 templates) filled
// with the country's capital and name — exactly like the preview's placesOf().
// Never returns an empty list for a known country.
export function placesForCountry(code: string, info: CountryInfoForPlaces): CuratedPlace[] {
  const upper = code.toUpperCase();
  const real = REAL_PLACES[upper];
  if (real) return real.map((a, i) => enrichReal(upper, a, i, info.nameEn));
  const out: CuratedPlace[] = [];
  (Object.keys(GEN_TEMPLATES) as PlaceCategory[]).forEach((cat) => {
    const meta = PLACE_CATEGORIES[cat];
    GEN_TEMPLATES[cat].forEach((g, i) => {
      const h = hsh(upper + cat + i);
      out.push({
        category: cat,
        nameAr: fillTemplate(g.nameAr, info.capitalAr, info.nameAr),
        nameEn: fillTemplate(g.nameEn, info.capitalEn, info.nameEn),
        cityAr: info.capitalAr, cityEn: info.capitalEn,
        rating: Math.round((4.2 + (h % 8) / 10) * 10) / 10,
        price: g.price,
        descAr: fillTemplate(g.descAr, info.capitalAr, info.nameAr),
        descEn: fillTemplate(g.descEn, info.capitalEn, info.nameEn),
        tipAr: fillTemplate(g.tipAr, info.capitalAr, info.nameAr),
        tipEn: fillTemplate(g.tipEn, info.capitalEn, info.nameEn),
        hoursAr: meta.hoursAr, hoursEn: meta.hoursEn, durationAr: meta.durationAr,
        durationEn: meta.durationEn, bestAr: meta.bestAr, bestEn: meta.bestEn,
        reviewsK: ((h % 90) + 6) / 10, real: false,
        mapsUrl: mapsUrlForPlace(
          fillTemplate(g.nameEn, info.capitalEn, info.nameEn), info.capitalEn, info.nameEn,
        ),
      });
    });
  });
  return out;
}
