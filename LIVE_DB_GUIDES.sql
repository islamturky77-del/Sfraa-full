-- ============================================================
-- sfraa round 4 (Worker B): emergency + transport guides
-- Ported verbatim from the public preview (EMERG 55 countries, TRANS 18).
-- Idempotent: CREATE TABLE IF NOT EXISTS + full replace of these two tables.
-- Run in the Supabase SQL Editor. Safe to re-run.
-- ============================================================

CREATE TABLE IF NOT EXISTS emergency_guides (
  country_code char(2) primary key references countries (code) on delete cascade,
  police text not null,
  ambulance text not null,
  fire text not null,
  extra_label_ar text,
  extra_label_en text,
  extra_number text,
  note_ar text,
  note_en text
);

CREATE TABLE IF NOT EXISTS transport_guides (
  country_code char(2) primary key references countries (code) on delete cascade,
  modes jsonb not null default '[]'::jsonb,
  warning_ar text,
  warning_en text
);

ALTER TABLE emergency_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_guides ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON emergency_guides, transport_guides TO anon, authenticated, service_role;

DELETE FROM emergency_guides;
INSERT INTO emergency_guides (country_code, police, ambulance, fire, extra_label_ar, extra_label_en, extra_number, note_ar, note_en) VALUES
('EG', '122', '123', '180', 'شرطة السياحة', 'Tourist police', '126', 'احفظ رقم شرطة السياحة 126 — مخصص لمشاكل السائحين ويرد بالإنجليزية غالبًا.', 'Save the tourist police number 126 — dedicated to visitor problems and usually answers in English.'),
('MA', '19', '15', '15', NULL, NULL, NULL, NULL, NULL),
('DZ', '17', '14', '14', NULL, NULL, NULL, NULL, NULL),
('TN', '197', '190', '198', NULL, NULL, NULL, NULL, NULL),
('SA', '999', '997', '998', 'الطوارئ الموحّد (مكة والرياض)', 'Unified emergency (Makkah & Riyadh)', '911', NULL, NULL),
('AE', '999', '998', '997', NULL, NULL, NULL, 'في دبي يمكنك طلب الإسعاف والشرطة أيضًا من تطبيق DubaiNow، والغرامات على إعاقة سيارات الإسعاف صارمة جدًا.', 'In Dubai you can also request police/ambulance via the DubaiNow app; blocking ambulances is heavily fined.'),
('QA', '999', '999', '999', NULL, NULL, NULL, NULL, NULL),
('KW', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('OM', '9999', '9999', '9999', NULL, NULL, NULL, NULL, NULL),
('BH', '999', '999', '999', NULL, NULL, NULL, NULL, NULL),
('JO', '911', '911', '911', NULL, NULL, NULL, NULL, NULL),
('LB', '112', '140', '175', NULL, NULL, NULL, NULL, NULL),
('TR', '112', '112', '112', NULL, NULL, NULL, 'تركيا وحّدت كل الطوارئ في 112 — الشرطة والإسعاف والحريق من نفس الرقم.', 'Türkiye unified all emergencies into 112 — police, ambulance and fire on one number.'),
('FR', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('IT', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('ES', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('PT', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('GR', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('DE', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('AT', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('NL', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('BE', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('SE', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('DK', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('FI', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('PL', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('CZ', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('HU', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('HR', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('IE', '999', '999', '999', NULL, NULL, NULL, NULL, NULL),
('GB', '999', '999', '999', NULL, NULL, NULL, NULL, NULL),
('CH', '117', '144', '118', NULL, NULL, NULL, NULL, NULL),
('NO', '112', '113', '110', NULL, NULL, NULL, NULL, NULL),
('RU', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('US', '911', '911', '911', NULL, NULL, NULL, 'الإسعاف في أمريكا مكلف جدًا بدون تأمين — تأمين سفر طبي ليس رفاهية هناك.', 'Ambulances in the US are very expensive uninsured — medical travel insurance is not a luxury there.'),
('CA', '911', '911', '911', NULL, NULL, NULL, NULL, NULL),
('MX', '911', '911', '911', NULL, NULL, NULL, NULL, NULL),
('BR', '190', '192', '193', NULL, NULL, NULL, NULL, NULL),
('AR', '911', '107', '100', NULL, NULL, NULL, NULL, NULL),
('CL', '133', '131', '132', NULL, NULL, NULL, NULL, NULL),
('JP', '110', '119', '119', NULL, NULL, NULL, 'الشرطة 110 والإسعاف والحريق 119 — احتفظ بعنوان فندقك مكتوبًا باليابانية لتُريه لأي شخص يساعدك.', 'Police is 110, ambulance & fire 119 — keep your hotel address written in Japanese to show anyone helping you.'),
('KR', '112', '119', '119', NULL, NULL, NULL, NULL, NULL),
('CN', '110', '120', '119', NULL, NULL, NULL, NULL, NULL),
('TH', '191', '1669', '199', 'شرطة السياحة', 'Tourist police', '1155', NULL, NULL),
('ID', '110', '118', '113', NULL, NULL, NULL, NULL, NULL),
('MY', '999', '999', '999', NULL, NULL, NULL, NULL, NULL),
('SG', '999', '995', '995', NULL, NULL, NULL, NULL, NULL),
('IN', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('PK', '15', '115', '16', NULL, NULL, NULL, NULL, NULL),
('AU', '000', '000', '000', NULL, NULL, NULL, NULL, NULL),
('NZ', '111', '111', '111', NULL, NULL, NULL, NULL, NULL),
('ZA', '10111', '10177', '112', NULL, NULL, NULL, NULL, NULL),
('KE', '999', '999', '999', NULL, NULL, NULL, NULL, NULL),
('NG', '112', '112', '112', NULL, NULL, NULL, NULL, NULL),
('MV', '119', '102', '118', NULL, NULL, NULL, NULL, NULL);

DELETE FROM transport_guides;
INSERT INTO transport_guides (country_code, modes, warning_ar, warning_en) VALUES
('EG', '[{"icon":"🚇","name_ar":"مترو القاهرة (٣ خطوط)","name_en":"Cairo Metro (3 lines)","price_ar":"٨–٢٠ جنيهًا حسب عدد المحطات","price_en":"EGP 8–20 by number of stations","pay_ar":"كاش أو كارت من شباك التذاكر","pay_en":"Cash or card at the ticket window"},{"icon":"🚕","name_ar":"أوبر / كريم / ديدي","name_en":"Uber / Careem / DiDi","price_ar":"داخل المدينة نحو ٤٠–١٢٠ جنيهًا","price_en":"Around EGP 40–120 inside the city","pay_ar":"كاش أو كارت داخل التطبيق","pay_en":"Cash or card in the app"},{"icon":"🚌","name_ar":"ميكروباص وأتوبيسات النقل العام","name_en":"Microbus & public buses","price_ar":"٥–١٥ جنيهًا للمشوار","price_en":"EGP 5–15 per ride","pay_ar":"كاش فقط — جهّز فكة","pay_en":"Cash only — keep small notes"},{"icon":"⛴️","name_ar":"فلوكة في النيل (القاهرة وأسوان)","name_en":"Nile felucca (Cairo & Aswan)","price_ar":"الساعة الجماعية تبدأ من ١٥٠ جنيهًا","price_en":"A shared hour starts around EGP 150","pay_ar":"كاش بعد الاتفاق المسبق","pay_en":"Cash after agreeing first"}]'::jsonb, 'إوعى تركب تاكسي أبيض من قدام المطار أو الفندق من غير اتفاق على السعر أو تشغيل العدّاد — اتفق قبل ما تتحرك.', 'Never take a white taxi outside the airport or hotel without agreeing the fare or insisting on the meter first.'),
('JP', '[{"icon":"🚇","name_ar":"مترو طوكيو وخطوط JR","name_en":"Tokyo Metro & JR lines","price_ar":"١٨٠–٣٢٠ ينًا للمشوار داخل المدينة","price_en":"¥180–320 per ride in the city","pay_ar":"بطاقة Suica أو Pasmo الذكية — تُشحن وتُمرر","pay_en":"Suica/Pasmo IC card — top up and tap"},{"icon":"🚕","name_ar":"تاكسي رسمي","name_en":"Official taxi","price_ar":"فتح العدّاد نحو ٥٠٠ ين + ١٠٠ ين كل ٢٥٥م","price_en":"About ¥500 flag fall + ¥100 per 255m","pay_ar":"كارت أو كاش","pay_en":"Card or cash"},{"icon":"🚌","name_ar":"حافلات المدينة","name_en":"City buses","price_ar":"سعر موحد نحو ٢١٠–٢٣٠ ينًا","price_en":"Flat fare around ¥210–230","pay_ar":"بطاقة IC أو فكة دقيقة","pay_en":"IC card or exact change"}]'::jsonb, 'إوعى تتكلم في التليفون أو تأكل جوه المترو — مخالفة اجتماعية كبيرة في اليابان، والتزم بطابور الصعود.', 'Never talk on the phone or eat on the metro — a serious social offence in Japan; queue properly to board.'),
('FR', '[{"icon":"🚇","name_ar":"مترو باريس (١٤ خطًا)","name_en":"Paris Metro (14 lines)","price_ar":"التذكرة ٢٫١٥ يورو — أو بطاقة Navigo أسبوعية","price_en":"€2.15 per ticket — or a weekly Navigo pass","pay_ar":"كارت أو تطبيق أو كاش من الماكينات","pay_en":"Card, app or cash at machines"},{"icon":"🚕","name_ar":"تاكسي وVTC (أوبر وبولت)","name_en":"Taxi & ride-hailing (Uber, Bolt)","price_ar":"داخل المدينة نحو ١٥–٣٥ يورو","price_en":"Around €15–35 inside the city","pay_ar":"كارت داخل التطبيق غالبًا","pay_en":"Usually card in the app"}]'::jsonb, 'إوعى تشتري تذاكر مترو من باعة الشارع قدام المحطات — تذاكر مزيفة أو مستعملة، وغرامة الركوب بدون تذكرة ٥٠ يورو.', 'Never buy metro tickets from street sellers outside stations — fakes or used tickets; the fine for riding without one is €50.'),
('IT', '[{"icon":"🚇","name_ar":"مترو وترام روما — تذكرة BIT","name_en":"Rome metro & tram — BIT ticket","price_ar":"١٫٥٠ يورو لـ ١٠٠ دقيقة تنقّل","price_en":"€1.50 for 100 minutes of travel","pay_ar":"كارت لا تلامسي أو تطبيق أو كاش","pay_en":"Contactless card, app or cash"},{"icon":"🚕","name_ar":"تاكسي أبيض رسمي","name_en":"Official white taxi","price_ar":"فتح العدّاد ٣ يورو نهارًا داخل المدينة","price_en":"€3 daytime flag fall in the city","pay_ar":"كارت أو كاش — اطلب العدّاد","pay_en":"Card or cash — ask for the meter"}]'::jsonb, 'إوعى تنسى تختم (تفعّل) تذكرتك أول ما تركب — الركوب بتذكرة غير مفعّلة غرامته زي الركوب من غير تذكرة.', 'Never forget to validate your ticket when you board — an unvalidated ticket is fined like having none.'),
('GR', '[{"icon":"🚇","name_ar":"مترو أثينا","name_en":"Athens Metro","price_ar":"١٫٢٠ يورو لـ ٩٠ دقيقة","price_en":"€1.20 for 90 minutes","pay_ar":"بطاقة ATH.ENA أو كارت لا تلامسي","pay_en":"ATH.ENA card or contactless"},{"icon":"⛴️","name_ar":"عبّارات الجزر (بيرايوس – سانتوريني)","name_en":"Island ferries (Piraeus – Santorini)","price_ar":"نحو ٤٥–٨٥ يورو حسب السرعة والموسم","price_en":"About €45–85 by speed and season","pay_ar":"حجز أونلاين بالكارت أرخص غالبًا","pay_en":"Booking online by card is usually cheaper"}]'::jsonb, 'إوعى تعتمد على آخر عبّارة في اليوم للرجوع — الرياح تلغي رحلات الصيف فجأة، وخليك قريب من الميناء ليلة سفرك.', 'Never rely on the last ferry of the day to return — summer winds cancel sailings suddenly; stay near the port the night before you travel.'),
('TR', '[{"icon":"🚇","name_ar":"مترو وترام إسطنبول","name_en":"Istanbul metro & tram","price_ar":"نحو ٢٧ ليرة للمشوار بـIstanbulkart","price_en":"About ₺27 per ride with Istanbulkart","pay_ar":"بطاقة Istanbulkart فقط — لا كاش","pay_en":"Istanbulkart only — no cash"},{"icon":"⛴️","name_ar":"عبّارات البوسفور العامة","name_en":"Public Bosphorus ferries","price_ar":"نفس سعر مشوار المواصلات بالبطاقة","price_en":"Same fare as a transit ride on the card","pay_ar":"Istanbulkart","pay_en":"Istanbulkart"},{"icon":"🚕","name_ar":"تاكسي أصفر وتطبيق BiTaksi","name_en":"Yellow taxi & BiTaksi app","price_ar":"بالعدّاد — المشاوير القصيرة ١٠٠–٢٥٠ ليرة تقريبًا","price_en":"Metered — short rides roughly ₺100–250","pay_ar":"كاش أو كارت","pay_en":"Cash or card"}]'::jsonb, 'إوعى تركب تاكسي سياحي يعرض عليك «سعرًا خاصًا» من قدام المعالم — أصرّ على العدّاد أو اطلب من التطبيق.', 'Never take a tourist taxi offering a “special price” outside sights — insist on the meter or book through the app.'),
('AE', '[{"icon":"🚇","name_ar":"مترو دبي (الأحمر والأخضر)","name_en":"Dubai Metro (Red & Green)","price_ar":"٣–٧٫٥ درهم حسب المناطق ببطاقة نول","price_en":"AED 3–7.5 by zones with a Nol card","pay_ar":"بطاقة نول فقط","pay_en":"Nol card only"},{"icon":"🚕","name_ar":"تاكسي دبي وHala عبر كريم","name_en":"Dubai Taxi & Hala via Careem","price_ar":"فتح العدّاد ٥ دراهم + ١٫٩٧ درهم/كم تقريبًا","price_en":"About AED 5 flag fall + AED 1.97/km","pay_ar":"كارت أو كاش أو التطبيق","pay_en":"Card, cash or app"},{"icon":"⛴️","name_ar":"العبرة التراثية في خور دبي","name_en":"Traditional abra on Dubai Creek","price_ar":"درهم واحد فقط للمشوار","price_en":"Just AED 1 per crossing","pay_ar":"كاش للسائق","pay_en":"Cash to the driver"}]'::jsonb, 'إوعى تأكل أو تشرب جوه مترو دبي — غرامتها ١٠٠ درهم، وكمان ممنوع مضغ اللبان داخل المحطات.', 'Never eat or drink inside Dubai Metro — the fine is AED 100, and chewing gum is banned in stations too.'),
('TH', '[{"icon":"🚆","name_ar":"قطار BTS المعلق ومترو MRT — بانكوك","name_en":"BTS Skytrain & MRT — Bangkok","price_ar":"١٧–٦٢ باتًا حسب المسافة","price_en":"฿17–62 by distance","pay_ar":"بطاقة Rabbit أو تذاكر من الماكينات — كاش وكارت","pay_en":"Rabbit card or machine tickets — cash & card"},{"icon":"🛺","name_ar":"توك توك","name_en":"Tuk-tuk","price_ar":"المشوار القصير ٦٠–١٥٠ باتًا بعد الفصال","price_en":"Short rides ฿60–150 after haggling","pay_ar":"كاش فقط","pay_en":"Cash only"},{"icon":"🚕","name_ar":"Grab وتاكسي بالعدّاد","name_en":"Grab & metered taxi","price_ar":"فتح العدّاد ٣٥ باتًا","price_en":"฿35 flag fall","pay_ar":"كاش أو كارت داخل Grab","pay_en":"Cash or card in Grab"}]'::jsonb, 'إوعى تركب توك توك من غير ما تتفق على السعر النهائي قبل التحرك — «جولة مجانية» لمحلات عمولة هي أشهر فخ.', 'Never ride a tuk-tuk without agreeing the final price first — the “free tour” to commission shops is the classic trap.'),
('MA', '[{"icon":"🚕","name_ar":"طاكسي صغير (بيتي طاكسي)","name_en":"Petit taxi","price_ar":"بالعدّاد — مشاوير المدينة ١٠–٣٠ درهمًا غالبًا","price_en":"Metered — city rides usually MAD 10–30","pay_ar":"كاش فقط","pay_en":"Cash only"},{"icon":"🚊","name_ar":"ترام الرباط والدار البيضاء","name_en":"Rabat & Casablanca tram","price_ar":"٧ دراهم للتذكرة","price_en":"MAD 7 per ticket","pay_ar":"كاش أو كارت من الماكينات","pay_en":"Cash or card at machines"},{"icon":"🚆","name_ar":"قطارات ONCF والبراق فائق السرعة","name_en":"ONCF trains & Al Boraq high-speed","price_ar":"مراكش–الدار البيضاء نحو ١٠٠–١٥٠ درهمًا","price_en":"Marrakech–Casablanca about MAD 100–150","pay_ar":"حجز أونلاين أو من المحطة","pay_en":"Online or at the station"}]'::jsonb, 'إوعى تقبل «مرشدًا» يعرض يوصلك للسوق من قدام المحطة — جولته تنتهي بمحلات عمولة وضغط شراء.', 'Never accept a “guide” offering to walk you to the souk from the station — the tour ends in commission shops and pressure to buy.'),
('ES', '[{"icon":"🚇","name_ar":"مترو مدريد","name_en":"Madrid Metro","price_ar":"١٫٥٠–٢ يورو للمشوار","price_en":"€1.50–2 per ride","pay_ar":"بطاقة Multi أو كارت لا تلامسي","pay_en":"Multi card or contactless"}]'::jsonb, 'إوعى تستهين بنشالين مترو مدريد وبرشلونة — اقفل شنطتك وخلي تليفونك بعيد عن باب القطر.', 'Never underestimate pickpockets on Madrid & Barcelona metros — zip your bag and keep your phone away from the doors.'),
('GB', '[{"icon":"🚇","name_ar":"مترو لندن (الأندرغراوند)","name_en":"London Underground","price_ar":"٢٫٨٠ جنيهًا للمشوار بالدفع اللا تلامسي — وسقف يومي تلقائي","price_en":"£2.80 per ride contactless — with automatic daily capping","pay_ar":"كارت لا تلامسي أو Oyster — لا كاش","pay_en":"Contactless or Oyster — no cash"},{"icon":"🚌","name_ar":"حافلات لندن الحمراء","name_en":"London red buses","price_ar":"١٫٧٥ جنيهًا — وركوب ثانٍ مجاني خلال ساعة","price_en":"£1.75 — second bus free within an hour","pay_ar":"لا تلامسي فقط","pay_en":"Contactless only"}]'::jsonb, 'إوعى تدفع كاش في مواصلات لندن — مفيش كاش أصلًا، وكل مشوار بكارت أو موبايل لا تلامسي.', 'Never try to pay cash on London transport — it does not exist; every ride is contactless card or phone.'),
('US', '[{"icon":"🚇","name_ar":"مترو نيويورك (الصب واي)","name_en":"New York Subway","price_ar":"٢٫٩٠ دولارًا للمشوار","price_en":"$2.90 per ride","pay_ar":"OMNY لا تلامسي أو MetroCard","pay_en":"OMNY contactless or MetroCard"},{"icon":"🚕","name_ar":"أوبر وليفت والتاكسي الأصفر","name_en":"Uber, Lyft & yellow cabs","price_ar":"مشاوير مانهاتن نحو ١٥–٤٠ دولارًا","price_en":"Manhattan rides about $15–40","pay_ar":"كارت داخل التطبيق","pay_en":"Card in the app"}]'::jsonb, 'إوعى تركب عربية سوداء غير مرخصة تعرض عليك توصيلة قدام المطار — استخدم صف التاكسي الرسمي أو التطبيق.', 'Never take an unlicensed black car touting at the airport — use the official taxi line or the app.'),
('SA', '[{"icon":"🚇","name_ar":"مترو الرياض","name_en":"Riyadh Metro","price_ar":"٤ ريالات لساعتين تنقّل","price_en":"SAR 4 for two hours of travel","pay_ar":"بطاقة درب أو التطبيق","pay_en":"Darb card or the app"},{"icon":"🚕","name_ar":"أوبر وكريم","name_en":"Uber & Careem","price_ar":"مشاوير المدينة نحو ١٥–٤٥ ريالًا","price_en":"City rides about SAR 15–45","pay_ar":"كارت أو كاش داخل التطبيق","pay_en":"Card or cash in the app"}]'::jsonb, 'إوعى تعتمد على المشي ظهرًا في صيف الرياض — الحرارة تتجاوز ٤٥ درجة، خطط تنقلاتك بالمترو أو العربية.', 'Never rely on walking at noon in Riyadh’s summer — heat exceeds 45°C; plan moves by metro or car.'),
('QA', '[{"icon":"🚇","name_ar":"مترو الدوحة","name_en":"Doha Metro","price_ar":"ريالان للمشوار — وبطاقة يومية بـ ٦ ريالات","price_en":"QAR 2 per ride — QAR 6 day pass","pay_ar":"بطاقة تنقّل قابلة للشحن","pay_en":"Reusable travel card"}]'::jsonb, 'إوعى تصوّر داخل محطات المترو أو المنشآت الرسمية دون إذن — القوانين صارمة في قطر.', 'Never film inside metro stations or official facilities without permission — the rules in Qatar are strict.'),
('DE', '[{"icon":"🚇","name_ar":"مترو وترام برلين (BVG)","name_en":"Berlin U-Bahn & tram (BVG)","price_ar":"نحو ٣٫٥٠ يورو لتذكرة AB قصيرة الأجل","price_en":"About €3.50 for an AB short-term ticket","pay_ar":"تطبيق BVG أو ماكينات — كارت وكاش","pay_en":"BVG app or machines — card & cash"}]'::jsonb, 'إوعى تركب من غير تذكرة معتمدة على «مفيش مفتشين» — الغرامة ٦٠ يورو والمفتشون بملابس مدنية.', 'Never ride without a ticket counting on “no inspectors” — the fine is €60 and inspectors dress in plain clothes.'),
('NL', '[{"icon":"🚊","name_ar":"ترام أمستردام (GVB)","name_en":"Amsterdam tram (GVB)","price_ar":"نحو ٣٫٤٠ يورو لتذكرة الساعة","price_en":"About €3.40 for a one-hour ticket","pay_ar":"الدفع اللا تلامسي مباشرة عند الصعود (OVpay)","pay_en":"Tap contactless directly on board (OVpay)"}]'::jsonb, 'إوعى تمشي في ممرات الدراجات الحمراء — أمستردام مدينة دراجات، والممرات دي طرق سريعة للعجل مش للراجلين.', 'Never walk in the red bike lanes — Amsterdam is a cycling city; those lanes are highways for bikes, not pedestrians.'),
('KR', '[{"icon":"🚇","name_ar":"مترو سيول","name_en":"Seoul Metro","price_ar":"نحو ١٬٤٠٠ وون للمشوار الأساسي","price_en":"About ₩1,400 for a base ride","pay_ar":"بطاقة T-money — تُشحن من أي متجر","pay_en":"T-money card — top up at any convenience store"}]'::jsonb, 'إوعى تنسى تعمل تسجيل خروج ببطاقتك — من غيره هتدفع أقصى أجرة وتخسر التحويلات المجانية.', 'Never forget to tap out — without it you pay the maximum fare and lose free transfers.'),
('IN', '[{"icon":"🚇","name_ar":"مترو دلهي","name_en":"Delhi Metro","price_ar":"٢٠–٦٠ روبية حسب المسافة","price_en":"₹20–60 by distance","pay_ar":"بطاقة ذكية أو تذكرة QR","pay_en":"Smart card or QR ticket"},{"icon":"🛺","name_ar":"أوتو ريكشا","name_en":"Auto rickshaw","price_ar":"بالعدّاد رسميًا — اتفق قبل الركوب عمليًا","price_en":"Metered officially — agree first in practice","pay_ar":"كاش أو UPI","pay_en":"Cash or UPI"}]'::jsonb, 'إوعى تركب أوتو ريكشا من قدام المعالم السياحية من غير اتفاق مكتوب على السعر — السعر بيزيد ٣ أضعاف للسائح.', 'Never take an auto rickshaw outside tourist sights without an agreed price — tourists get quoted triple.');
