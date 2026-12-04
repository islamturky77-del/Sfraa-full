'use client';

import { useMemo, useState } from 'react';
import { Shell, Card } from '@/components/ui';
import { coverFor } from '@/lib/images';
import TourViewer, { type Tour } from '@/components/TourViewer';

// 360° tours (round 4, Worker D) — the public preview's TOURS data, verbatim
// (Arabic + English). The full app has no real panoramas, so these tours use
// the country's cover photo panned as a strip, exactly like the preview —
// the page labels that plainly below. Each tour has 3 hotspots.
type L = { ar: string; en: string };
interface RawTour {
  c: string;
  snd: string;
  place: L;
  countryName: string;
  spots: { a: number; y: number; t: L; d: L }[];
}

const RAW_TOURS: RawTour[] = [
  {
    c: 'EG', snd: 'wind', place: { ar: 'أهرامات الجيزة', en: 'Pyramids of Giza' }, countryName: 'مصر',
    spots: [
      { a: 95, y: 36, t: { ar: 'الهرم الأكبر — خوفو', en: 'The Great Pyramid — Khufu' }, d: { ar: 'أقدم عجائب الدنيا السبع والوحيدة الباقية — بُني قبل نحو ٤٥٠٠ سنة من ٢٫٣ مليون حجر.', en: 'The oldest of the Seven Wonders and the only one still standing — built ~4,500 years ago from 2.3 million stones.' } },
      { a: 200, y: 33, t: { ar: 'هرم خفرع', en: 'Pyramid of Khafre' }, d: { ar: 'يبدو أطول من هرم خوفو لأنه يقف على أرض أعلى — وما زال يحتفظ بكسوته الجيرية عند القمة.', en: 'It looks taller than Khufu’s because it stands on higher ground — and it still keeps its limestone casing at the top.' } },
      { a: 268, y: 74, t: { ar: 'قوافل الجمال', en: 'Camel caravans' }, d: { ar: 'ركوب الجمل حول الهضبة أجمل ساعة قبل الغروب — اتفق على السعر والمدة قبل ما تتحرك.', en: 'A camel ride around the plateau is best an hour before sunset — agree the price and duration before you set off.' } },
    ],
  },
  {
    c: 'GR', snd: 'sea', place: { ar: 'أويا — سانتوريني', en: 'Oia — Santorini' }, countryName: 'اليونان',
    spots: [
      { a: 255, y: 38, t: { ar: 'القباب الزرقاء', en: 'The blue domes' }, d: { ar: 'قباب أويا الزرقاء أشهر بطاقة بريدية في اليونان — أفضل تصوير لها قبل ٩ صباحًا قبل الزحام.', en: 'Oia’s blue domes are Greece’s most famous postcard — photograph them before 9am, ahead of the crowds.' } },
      { a: 35, y: 44, t: { ar: 'الكالديرا', en: 'The caldera' }, d: { ar: 'بحيرة بركانية غارقة عمرها آلاف السنين — رحلة الكاتاماران وقت الغروب تدور حولها كاملة.', en: 'A drowned volcanic crater thousands of years old — a sunset catamaran circles it completely.' } },
      { a: 305, y: 62, t: { ar: 'بيوت الكهوف البيضاء', en: 'White cave houses' }, d: { ar: 'بيوت محفورة في الصخر البركاني تحولت لأجنحة فندقية بمسبح خاص يطل على البحر.', en: 'Homes carved into volcanic rock, now cave suites with private plunge pools over the sea.' } },
    ],
  },
  {
    c: 'FR', snd: 'city', place: { ar: 'برج إيفل — باريس', en: 'Eiffel Tower — Paris' }, countryName: 'فرنسا',
    spots: [
      { a: 180, y: 32, t: { ar: 'برج إيفل', en: 'The Eiffel Tower' }, d: { ar: 'ارتفاعه ٣٣٠ مترًا وبُني لمعرض باريس ١٨٨٩ — يلمع كل ساعة بعد الغروب بخمس دقائق من الأضواء المتلألئة.', en: '330 metres tall, built for the 1889 Paris fair — it sparkles for five minutes every hour after sunset.' } },
      { a: 180, y: 80, t: { ar: 'حدائق تروكاديرو', en: 'Trocadéro gardens' }, d: { ar: 'من هنا تلتقط أشهر صورة للبرج كاملًا — تعالَ عند الشروق لتجد المكان شبه خالٍ.', en: 'This is where the classic full-tower photo is taken — come at sunrise to find it nearly empty.' } },
      { a: 60, y: 72, t: { ar: 'شان دو مارس', en: 'Champ de Mars' }, d: { ar: 'المروج الخضراء أسفل البرج مثالية لنزهة عشاء خفيفة من مخبز قريب وقت الغروب.', en: 'The lawns below the tower are perfect for a light picnic supper from a nearby bakery at sunset.' } },
    ],
  },
  {
    c: 'JP', snd: 'garden', place: { ar: 'معبد كيوميزو-ديرا — كيوتو', en: 'Kiyomizu-dera — Kyoto' }, countryName: 'اليابان',
    spots: [
      { a: 180, y: 38, t: { ar: 'معبد كيوميزو-ديرا', en: 'Kiyomizu-dera Temple' }, d: { ar: 'معبد خشبي من القرن الثامن يقف على أعمدة ضخمة دون مسمار واحد — ادخله ٧ صباحًا قبل الزحام.', en: 'An 8th-century wooden temple standing on huge pillars without a single nail — enter at 7am before the crowds.' } },
      { a: 180, y: 82, t: { ar: 'السلالم الحجرية', en: 'The stone steps' }, d: { ar: 'الطريق الصاعد مليء بمحلات الشاي والخزف — جرّب آيس كريم الماتشا في النزول.', en: 'The climbing lane is lined with tea and pottery shops — try the matcha soft-serve on your way down.' } },
      { a: 35, y: 70, t: { ar: 'الفوانيس الحجرية', en: 'Stone lanterns' }, d: { ar: 'فوانيس حجرية عمرها قرون تضيء ممرات المعبد — وفي نوفمبر تحترق أوراق القيقب حولها بالأحمر.', en: 'Centuries-old stone lanterns light the temple paths — in November the maples around them burn red.' } },
    ],
  },
  {
    c: 'MA', snd: 'market', place: { ar: 'أسواق المدينة القديمة — مراكش', en: 'The Medina Souks — Marrakech' }, countryName: 'المغرب',
    spots: [
      { a: 180, y: 48, t: { ar: 'قلب السوق', en: 'Heart of the souk' }, d: { ar: 'متاهة أزقة من القرن الحادي عشر: فصالك يبدأ من ثلث السعر المعروض — بابتسامة وهدوء.', en: 'A maze of lanes from the 11th century: start haggling at a third of the asking price — with a smile.' } },
      { a: 40, y: 58, t: { ar: 'الحرف اليدوية', en: 'Handicrafts' }, d: { ar: 'نحاس منقوش وخشب أرز وفوانيس تُصنع أمامك في الورش الصغيرة على جانبي الزقاق.', en: 'Engraved brass, cedar wood and lanterns made in front of you in the tiny workshops along the lane.' } },
      { a: 312, y: 44, t: { ar: 'التوابل والأقمشة', en: 'Spices & textiles' }, d: { ar: 'أكوام الزعفران والكمون وأقمشة ملوّنة — اسأل قبل التصوير، واشترِ التوابل من المحلات الداخلية الأرخص.', en: 'Piles of saffron and cumin and colourful cloth — ask before photographing, and buy spices in the cheaper inner shops.' } },
    ],
  },
  {
    c: 'AE', snd: 'city', place: { ar: 'برج خليفة — دبي', en: 'Burj Khalifa — Dubai' }, countryName: 'الإمارات',
    spots: [
      { a: 160, y: 32, t: { ar: 'برج خليفة', en: 'Burj Khalifa' }, d: { ar: 'أطول مبنى في العالم: ٨٢٨ مترًا — احجز منصة المشاهدة قبل الغروب بأيام في الموسم.', en: 'The tallest building on Earth at 828 metres — book the observation deck days ahead in season, before sunset.' } },
      { a: 168, y: 68, t: { ar: 'نافورة دبي وبحيرتها', en: 'The Dubai Fountain lake' }, d: { ar: 'عروض النافورة الراقصة كل نصف ساعة مساءً — شاهدها مجانًا من ممشى السوق أو من قارب في البحيرة.', en: 'The dancing fountain plays every half hour in the evening — watch free from the souk promenade or from a lake boat.' } },
      { a: 300, y: 44, t: { ar: 'أبراج وسط البلد', en: 'Downtown towers' }, d: { ar: 'حيّ كامل بُني حول البرج: دبي مول والأوبرا وبوليفارد محمد بن راشد على بُعد مشي قصير.', en: 'A whole district built around the tower: Dubai Mall, the Opera and Mohammed Bin Rashid Boulevard are a short walk away.' } },
    ],
  },
  {
    c: 'TH', snd: 'sea', place: { ar: 'خليج مايا — جزر في في', en: 'Maya Bay — Phi Phi Islands' }, countryName: 'تايلاند',
    spots: [
      { a: 180, y: 56, t: { ar: 'خليج مايا', en: 'Maya Bay' }, d: { ar: 'اشتهر بفيلم «الشاطئ» وأُغلق سنوات للتعافي البيئي — زُره في أول قارب ٦:٣٠ صباحًا قبل الجروبات.', en: 'Made famous by “The Beach” and closed for years to recover — visit on the first 6:30am boat, before the groups.' } },
      { a: 38, y: 38, t: { ar: 'منحدرات الحجر الجيري', en: 'Limestone cliffs' }, d: { ar: 'جدران صخرية بارتفاع ١٠٠ متر تحرس الخليج — السباحة ممنوعة الآن لحماية صغار أسماك القرش التي عادت.', en: '100-metre rock walls guard the bay — swimming is now banned to protect the baby sharks that have returned.' } },
      { a: 235, y: 82, t: { ar: 'الرمال البيضاء', en: 'The white sand' }, d: { ar: 'رمل ناعم كالبودرة ومياه فيروزية ضحلة — الظل قليل، فخذ قبعة وماءً كافيًا.', en: 'Powder-soft sand and shallow turquoise water — shade is scarce, so bring a hat and enough water.' } },
    ],
  },
  {
    c: 'TR', snd: 'sea', place: { ar: 'البوسفور والقرن الذهبي — إسطنبول', en: 'Bosphorus & Golden Horn — Istanbul' }, countryName: 'تركيا',
    spots: [
      { a: 295, y: 40, t: { ar: 'المساجد العثمانية', en: 'Ottoman mosques' }, d: { ar: 'قباب ومآذن السليمانية والجامع الجديد ترسم أفق إسطنبول — أجمل إضاءة لها قبل الغروب بساعة.', en: 'The domes and minarets of Süleymaniye and the New Mosque draw Istanbul’s skyline — best light is an hour before sunset.' } },
      { a: 85, y: 72, t: { ar: 'عبّارات البوسفور', en: 'Bosphorus ferries' }, d: { ar: 'العبّارة العامة بنفس منظر الرحلات السياحية بعُشر السعر — خط إمينونو–كاديكوي هو الأجمل.', en: 'The public ferry has the same view as tour boats at a tenth of the price — the Eminönü–Kadıköy line is the prettiest.' } },
      { a: 180, y: 58, t: { ar: 'القرن الذهبي', en: 'The Golden Horn' }, d: { ar: 'خليج يقسم إسطنبول الأوروبية نصفين — اعبر جسر غلطة مشيًا عند الغروب مع صيادي السمك.', en: 'An inlet splitting European Istanbul in two — walk Galata Bridge at sunset among the fishermen.' } },
    ],
  },
];

function toTour(raw: RawTour): Tour {
  return {
    c: raw.c,
    img: coverFor(raw.c, null) ?? '',
    snd: raw.snd,
    place: raw.place.ar,
    countryName: raw.countryName,
    spots: raw.spots.map((s) => ({ a: s.a, y: s.y, t: s.t.ar, d: s.d.ar })),
  };
}

export default function ToursPage() {
  const [idx, setIdx] = useState(0);
  // Memoized: a fresh object on every parent render used to retrigger
  // TourViewer's [tour] reset effect and wipe an open hotspot card.
  const tour = useMemo(() => toTour(RAW_TOURS[idx]), [idx]);
  const step = (d: number) => setIdx((i) => (i + d + RAW_TOURS.length) % RAW_TOURS.length);

  return (
    <Shell>
      <div style={{ marginBottom: '1rem' }}>
        <h1>🧭 جولات 360°</h1>
        <p className="muted">
          ٨ جولات افتراضية، كل جولة فيها ٣ نقاط ذهبية بمعلومات عن المكان — مع بوصلة وصوت المكان.
          ملاحظة صريحة: هذه الجولات مبنية على صور فوتوغرافية عادية تُسحَب بانوراميًا، وليست صور 360° حقيقية بعد.
        </p>
      </div>

      <Card>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          {RAW_TOURS.map((t, i) => (
            <button
              key={t.c}
              onClick={() => setIdx(i)}
              className={`btn ${i === idx ? 'btn-gold' : 'btn-ghost'}`}
            >
              🧭 {t.place.ar}
            </button>
          ))}
        </div>

        <TourViewer tour={tour} />

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
          <button className="btn" onClick={() => step(-1)}>← الجولة السابقة</button>
          <button className="btn" onClick={() => step(1)}>الجولة التالية →</button>
          <span className="muted" style={{ alignSelf: 'center' }}>
            {idx + 1} / {RAW_TOURS.length} · {tour.spots.length} نقاط في هذه الجولة
          </span>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          🔊 صوت المكان في كل جولة مذكور كوصف (مثلاً: أمواج البحر في سانتوريني) — لا يوجد تشغيل صوتي حقيقي بعد.
        </p>
      </Card>
    </Shell>
  );
}
