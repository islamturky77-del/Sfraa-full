-- sfraa — seed data (demo/test mode throughout; no real payments).
-- Run AFTER supabase/schema.sql. Re-runnable: INSERT ... ON CONFLICT
-- DO NOTHING where a unique key exists; fixed UUIDs are used for the demo
-- users/experiences so later sections can reference them reliably.
-- All demo users share password `demo1234` (scrypt hashes, format
-- scrypt$<salt-hex>$<hash-hex>, generated with src/lib/auth.ts algorithm:
-- scryptSync(password, salt, 64)).
-- Views: the 11 experiences' views_count sum to exactly 12,639.
-- NOTE on count: the contract lists 2 Egypt experiences + 10 others
-- (Maldives, Paris, Istanbul x2, Santorini, Dubai, Giza, Kyoto, Bangkok,
-- Marrakech) = 12, while also requiring 11 experiences. The standalone
-- Giza experience is the one dropped (Giza is already covered by the two
-- Egypt experiences, incl. "يومان مع الأطفال في الجيزة", and Giza places
-- are seeded in places_cache). 11 experiences are seeded.
-- The gifts catalog is NOT seeded here — it lives in src/lib/money.ts.

-- ================================================================ USERS
-- Fixed UUIDs: 11111111... Islam, 22222222... Layla, 33333333... Omar,
-- 44444444... Youssef, 55555555... Kenji, 66666666... Elena, 77777777... Sara.
INSERT INTO users (id, email, password_hash, name, username, bio, nationality, city, website, role, is_admin, is_verified, avatar_url, cover_url, consult_price_cents, referral_code, referred_by, points) VALUES
('11111111-1111-1111-1111-111111111111','islam@sfraa.demo','scrypt$81fd3cf7be1e3c04b8847d9b3a0877fd$a244526839ab2b7d90aade6cef46200b4a24ee10ebb928e8447586320d60c3a330570a7e56485f56e9f30801dcd4bb3db6c639cc64a939bdada53c6438878ed1','Islam','islam','مؤسس sfraa — مسافر وكابتن كرة قدم، أحب القاهرة والبحر.','EG','القاهرة',NULL,'traveler',true,true,NULL,NULL,0,'ISLAM10',NULL,120),
('22222222-2222-2222-2222-222222222222','layla@sfraa.demo','scrypt$bd9f5d55596a6c0a091bc17fbb997978$1c0a4979d1ae55f16f5446fc6cd01e861eeba5e832c3d07bbe30f006301cc3a633b14e4e91cf3368885cbe378f441c46d4fcc66780e55914f6a2e70daf03e758','Layla Hassan','layla','مسافرة وكاتبة رحلات — القاهرة أولاً، ثم العالم.','EG','القاهرة',NULL,'traveler',false,true,NULL,NULL,0,'LAYLA10','11111111-1111-1111-1111-111111111111',85),
('33333333-3333-3333-3333-333333333333','omar@sfraa.demo','scrypt$1e9e67909d8c54d73fa512051aa91170$d680d3526fd6b39357b339418571a7e5fafa7f89121047dd514c74321863b4924a0d9f881f1bf35db6a9c13128cb65e451228a9ef13ece6569950c03bf8f85bc','Omar Khalil','omar','مرشد سياحي في إسطنبول منذ 6 سنوات، وأحب باريس.','EG','إسطنبول',NULL,'traveler',false,true,NULL,NULL,2000,'OMAR10','22222222-2222-2222-2222-222222222222',60),
('44444444-4444-4444-4444-444444444444','youssef@sfraa.demo','scrypt$6b6f7beb9948e36b413fd5fb8a54f657$99f3d36ab9b622c477618cde263e7a11b0497cf882a8b15cda277a35f7670a3cd4a9b5cda8cc242fa4ffc5b889773b3e0e71a80a14beb3fcd564dfe736af1bbe','Youssef Amin','youssef','مسافر بميزانية صغيرة وتجارب كبيرة.','EG','الجيزة',NULL,'traveler',false,false,NULL,NULL,0,'YOUSSEF10','22222222-2222-2222-2222-222222222222',40),
('55555555-5555-5555-5555-555555555555','kenji@sfraa.demo','scrypt$ce89e694222adee62af1268105d16a13$5634daef39a346f789d49bd6ab5b298b221d64dc68ffbf3ca5c2efd95ee2caebccb746d6f382501a5ac3245635a4b892095c35d1414663d90dc587cf9001dbed','Kenji Watanabe','kenji','مسافر من كيوتو — معابد، شاي، وهدوء.','JP','كيوتو',NULL,'traveler',false,true,NULL,NULL,0,'KENJI10',NULL,55),
('66666666-6666-6666-6666-666666666666','elena@sfraa.demo','scrypt$4030537469d8bbade510c4d32dcd2cfa$c2518c20c9908b1aad1f91e5de63e5b833a193a36a8a3062fd926d2c2e5dbd98c66a7c855a07c43e875a5bd5651a67b8a3a4f023705321b7b7672e0eec2917b6','Elena Papadopoulos','elena','مسافرة يونانية — سانتوريني والجزر هي بيتي الثاني.','GR','سانتوريني',NULL,'traveler',false,true,NULL,NULL,1500,'ELENA10','22222222-2222-2222-2222-222222222222',70),
('77777777-7777-7777-7777-777777777777','sara@sfraa.demo','scrypt$b55d84c134264c2a2c64c1e6e563c2a2$f7263595a49f224785f65aae2b2bd2c6ec00ce911917277456b694fc059fecf28c2d0bfd00ce27fbaf0ca5624a1690ec7b5ae692c9c3c8294f8ca02600fcb016','Sara','sara','مرشدة سياحية في دبي منذ 5 سنوات.','AE','دبي',NULL,'traveler',false,true,NULL,NULL,0,'SARA10','22222222-2222-2222-2222-222222222222',50)
ON CONFLICT (id) DO NOTHING;

-- ============================================================ COUNTRIES
-- 196 countries. The 9 experience countries carry full facts; the other
-- 187 carry Arabic + English names, region and approx lat/lng only —
-- population is NULL there and the backfill route fills it later.
INSERT INTO countries (code, name_ar, name_en, capital_ar, capital_en, currency, currency_symbol, population, population_year, languages, region, area_km2, calling_code, lat, lng) VALUES
('AF','أفغانستان','Afghanistan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,33.94,67.71),
('AL','ألبانيا','Albania',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,41.15,20.17),
('DZ','الجزائر','Algeria',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,28.03,1.66),
('AD','أندورا','Andorra',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,42.51,1.52),
('AO','أنغولا','Angola',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-11.2,17.87),
('AG','أنتيغوا وباربودا','Antigua and Barbuda',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,17.07,-61.8),
('AR','الأرجنتين','Argentina',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-38.42,-63.62),
('AM','أرمينيا','Armenia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,40.07,45.04),
('AU','أستراليا','Australia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-25.27,133.78),
('AT','النمسا','Austria',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,47.52,14.55),
('AZ','أذربيجان','Azerbaijan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,40.14,47.58),
('BS','جزر البهاما','Bahamas',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,25.03,-77.4),
('BH','البحرين','Bahrain',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,26.03,50.56),
('BD','بنغلاديش','Bangladesh',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,23.69,90.36),
('BB','باربادوس','Barbados',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,13.19,-59.54),
('BY','بيلاروسيا','Belarus',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,53.71,27.95),
('BE','بلجيكا','Belgium',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,50.5,4.47),
('BZ','بليز','Belize',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,17.19,-88.5),
('BJ','بنين','Benin',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,9.31,2.32),
('BT','بوتان','Bhutan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,27.51,90.43),
('BO','بوليفيا','Bolivia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-16.29,-63.59),
('BA','البوسنة والهرسك','Bosnia and Herzegovina',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,43.92,17.68),
('BW','بوتسوانا','Botswana',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-22.33,23.42),
('BR','البرازيل','Brazil',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-14.24,-51.93),
('BN','بروناي','Brunei',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,4.54,114.73),
('BG','بلغاريا','Bulgaria',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,42.73,25.49),
('BF','بوركينا فاسو','Burkina Faso',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,12.24,-1.56),
('BI','بوروندي','Burundi',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-3.37,29.92),
('KH','كمبوديا','Cambodia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,12.57,104.99),
('CM','الكاميرون','Cameroon',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,5.96,12.65),
('CA','كندا','Canada',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,56.13,-106.35),
('CV','الرأس الأخضر','Cape Verde',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,15.12,-23.61),
('CF','جمهورية أفريقيا الوسطى','Central African Republic',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,6.61,20.94),
('TD','تشاد','Chad',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,15.45,18.73),
('CL','تشيلي','Chile',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-35.68,-71.54),
('CN','الصين','China',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,35.86,104.2),
('CO','كولومبيا','Colombia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,4.57,-74.3),
('KM','جزر القمر','Comoros',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-11.65,43.33),
('CG','جمهورية الكونغو','Congo (Republic)',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-0.23,15.83),
('CD','جمهورية الكونغو الديمقراطية','Congo (DRC)',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-2.88,23.66),
('CR','كوستاريكا','Costa Rica',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,9.75,-83.75),
('HR','كرواتيا','Croatia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,45.1,15.2),
('CU','كوبا','Cuba',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,21.52,-79.46),
('CY','قبرص','Cyprus',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,35.13,33.43),
('CZ','التشيك','Czechia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,49.82,15.47),
('DK','الدنمارك','Denmark',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,56.26,9.5),
('DJ','جيبوتي','Djibouti',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,11.83,42.59),
('DM','دومينيكا','Dominica',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,15.41,-61.37),
('DO','جمهورية الدومينيكان','Dominican Republic',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,18.74,-70.16),
('EC','الإكوادور','Ecuador',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-1.83,-78.18),
('EG','مصر','Egypt','القاهرة','Cairo','EGP','E£',112716598,2024,ARRAY['العربية'],'Africa',1001450,'+20',26.82,30.8),
('SV','السلفادور','El Salvador',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,13.79,-88.9),
('GQ','غينيا الاستوائية','Equatorial Guinea',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,1.65,10.27),
('ER','إريتريا','Eritrea',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,15.18,39.78),
('EE','إستونيا','Estonia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,58.6,25.01),
('SZ','إسواتيني','Eswatini',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-26.52,31.47),
('ET','إثيوبيا','Ethiopia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,9.15,40.49),
('FJ','فيجي','Fiji',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-17.71,178.07),
('FI','فنلندا','Finland',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,61.92,25.75),
('FR','فرنسا','France','باريس','Paris','EUR','€',68401997,2024,ARRAY['الفرنسية'],'Europe',551695,'+33',46.6,2.44),
('GA','الغابون','Gabon',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-0.8,11.61),
('GM','غامبيا','Gambia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,13.44,-16.58),
('GE','جورجيا','Georgia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,42.32,43.36),
('DE','ألمانيا','Germany',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,51.17,10.45),
('GH','غانا','Ghana',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,7.95,-1.02),
('GR','اليونان','Greece','أثينا','Athens','EUR','€',10341277,2024,ARRAY['اليونانية'],'Europe',131957,'+30',39.07,22.43),
('GD','غرينادا','Grenada',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,12.12,-61.68),
('GT','غواتيمالا','Guatemala',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,15.78,-90.23),
('GN','غينيا','Guinea',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,9.95,-9.7),
('GW','غينيا بيساو','Guinea-Bissau',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,11.8,-15.18),
('GY','غيانا','Guyana',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,4.86,-58.93),
('HT','هايتي','Haiti',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,18.97,-72.29),
('HN','هندوراس','Honduras',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,15.2,-86.24),
('HU','المجر','Hungary',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,47.16,19.5),
('IS','آيسلندا','Iceland',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,64.96,-18.88),
('IN','الهند','India',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,20.59,78.96),
('ID','إندونيسيا','Indonesia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,-0.79,113.92),
('IR','إيران','Iran',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,32.43,53.69),
('IQ','العراق','Iraq',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,33.0,44.36),
('IE','أيرلندا','Ireland',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,53.41,-8.24),
('IL','إسرائيل','Israel',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,31.05,34.85),
('IT','إيطاليا','Italy',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,41.87,12.57),
('JM','جامايكا','Jamaica',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,18.11,-77.3),
('JP','اليابان','Japan','طوكيو','Tokyo','JPY','¥',124516000,2024,ARRAY['اليابانية'],'Asia',377975,'+81',36.2,138.25),
('JO','الأردن','Jordan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,31.24,36.51),
('KZ','كازاخستان','Kazakhstan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,48.02,66.92),
('KE','كينيا','Kenya',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-0.02,37.91),
('KI','كيريباتي','Kiribati',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-3.37,-168.73),
('KP','كوريا الشمالية','North Korea',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,40.34,127.51),
('KR','كوريا الجنوبية','South Korea',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,35.91,127.77),
('KW','الكويت','Kuwait',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,29.31,47.48),
('KG','قيرغيزستان','Kyrgyzstan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,41.2,74.77),
('LA','لاوس','Laos',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,19.86,102.5),
('LV','لاتفيا','Latvia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,56.88,24.6),
('LB','لبنان','Lebanon',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,33.85,35.86),
('LS','ليسوتو','Lesotho',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-29.61,28.23),
('LR','ليبيريا','Liberia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,6.43,-9.43),
('LY','ليبيا','Libya',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,26.34,17.23),
('LI','ليختنشتاين','Liechtenstein',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,47.17,9.56),
('LT','ليتوانيا','Lithuania',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,55.17,23.88),
('LU','لوكسمبورغ','Luxembourg',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,49.82,6.13),
('MG','مدغشقر','Madagascar',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-18.77,46.87),
('MW','مالاوي','Malawi',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-13.25,34.3),
('MY','ماليزيا','Malaysia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,4.21,102.0),
('MV','المالديف','Maldives','ماليه','Malé','MVR','Rf',515132,2024,ARRAY['الديفهية'],'Asia',298,'+960',3.2,73.0),
('ML','مالي','Mali',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,17.57,-3.99),
('MT','مالطا','Malta',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,35.9,14.38),
('MH','جزر مارشال','Marshall Islands',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,7.13,171.38),
('MR','موريتانيا','Mauritania',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,21.01,-10.94),
('MU','موريشيوس','Mauritius',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-20.35,57.55),
('MX','المكسيك','Mexico',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,23.63,-102.55),
('FM','ميكرونيسيا','Micronesia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,7.43,150.55),
('MD','مولدوفا','Moldova',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,47.41,28.37),
('MC','موناكو','Monaco',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,43.74,7.42),
('MN','منغوليا','Mongolia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,46.86,103.85),
('ME','الجبل الأسود','Montenegro',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,42.71,19.37),
('MA','المغرب','Morocco','الرباط','Rabat','MAD','د.م.',37840044,2024,ARRAY['العربية','الأمازيغية','الفرنسية'],'Africa',446550,'+212',31.79,-5.08),
('MZ','موزمبيق','Mozambique',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-18.67,35.53),
('MM','ميانمار','Myanmar',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,21.92,95.96),
('NA','ناميبيا','Namibia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-22.96,18.49),
('NR','ناورو','Nauru',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-0.52,166.92),
('NP','نيبال','Nepal',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,28.39,84.12),
('NL','هولندا','Netherlands',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,52.13,5.29),
('NZ','نيوزيلندا','New Zealand',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-40.9,174.89),
('NI','نيكاراغوا','Nicaragua',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,12.87,-85.21),
('NE','النيجر','Niger',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,17.61,8.08),
('NG','نيجيريا','Nigeria',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,9.08,8.68),
('MK','مقدونيا الشمالية','North Macedonia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,41.61,21.75),
('NO','النرويج','Norway',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,64.47,11.53),
('OM','عُمان','Oman',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,21.47,55.98),
('PK','باكستان','Pakistan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,30.38,69.35),
('PW','بالاو','Palau',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,7.51,134.58),
('PS','فلسطين','Palestine',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,31.95,35.23),
('PA','بنما','Panama',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,8.54,-80.78),
('PG','بابوا غينيا الجديدة','Papua New Guinea',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-6.31,143.96),
('PY','باراغواي','Paraguay',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-23.44,-58.44),
('PE','بيرو','Peru',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-9.19,-75.02),
('PH','الفلبين','Philippines',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,12.88,121.77),
('PL','بولندا','Poland',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,51.92,19.15),
('PT','البرتغال','Portugal',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,39.4,-8.22),
('QA','قطر','Qatar',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,25.35,51.18),
('RO','رومانيا','Romania',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,45.94,24.97),
('RU','روسيا','Russia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,61.52,105.32),
('RW','رواندا','Rwanda',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-1.94,29.87),
('KN','سانت كيتس ونيفيس','Saint Kitts and Nevis',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,17.36,-62.78),
('LC','سانت لوسيا','Saint Lucia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,13.91,-60.98),
('VC','سانت فينسنت والغرينادين','Saint Vincent and the Grenadines',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,12.98,-61.28),
('WS','ساموا','Samoa',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-13.76,-172.1),
('SM','سان مارينو','San Marino',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,43.94,12.46),
('ST','ساو تومي وبرينسيبي','Sao Tome and Principe',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,0.19,6.61),
('SA','السعودية','Saudi Arabia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,24.69,46.72),
('SN','السنغال','Senegal',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,14.5,-15.52),
('RS','صربيا','Serbia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,44.02,20.8),
('SC','سيشل','Seychelles',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-4.68,55.49),
('SL','سيراليون','Sierra Leone',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,8.46,-11.78),
('SG','سنغافورة','Singapore',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,1.35,103.82),
('SK','سلوفاكيا','Slovakia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,48.67,19.7),
('SI','سلوفينيا','Slovenia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,46.15,14.99),
('SB','جزر سليمان','Solomon Islands',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-9.65,160.06),
('SO','الصومال','Somalia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,5.15,46.2),
('ZA','جنوب أفريقيا','South Africa',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-30.56,22.94),
('SS','جنوب السودان','South Sudan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,6.88,31.31),
('ES','إسبانيا','Spain',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,40.46,-3.75),
('LK','سريلانكا','Sri Lanka',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,7.87,80.77),
('SD','السودان','Sudan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,12.86,30.22),
('SR','سورينام','Suriname',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,3.92,-56.03),
('SE','السويد','Sweden',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,60.13,18.64),
('CH','سويسرا','Switzerland',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,46.82,8.23),
('SY','سوريا','Syria',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,34.8,38.0),
('TW','تايوان','Taiwan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,23.7,120.96),
('TJ','طاجيكستان','Tajikistan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,38.86,71.28),
('TZ','تنزانيا','Tanzania',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-6.37,34.89),
('TH','تايلاند','Thailand','بانكوك','Bangkok','THB','฿',71756000,2024,ARRAY['التايلندية'],'Asia',513120,'+66',15.87,100.99),
('TL','تيمور الشرقية','Timor-Leste',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,-8.87,125.73),
('TG','توغو','Togo',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,8.62,0.82),
('TO','تونغا','Tonga',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-21.18,-175.2),
('TT','ترينيداد وتوباغو','Trinidad and Tobago',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,10.69,-61.22),
('TN','تونس','Tunisia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,33.89,9.54),
('TR','تركيا','Turkey','أنقرة','Ankara','TRY','₺',85372377,2024,ARRAY['التركية'],'Asia',783562,'+90',38.96,35.24),
('TM','تركمانستان','Turkmenistan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,39.0,59.38),
('TV','توفالو','Tuvalu',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-7.48,178.68),
('UG','أوغندا','Uganda',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,1.37,32.29),
('UA','أوكرانيا','Ukraine',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,48.38,31.17),
('AE','الإمارات','United Arab Emirates','أبوظبي','Abu Dhabi','AED','د.إ.',9441129,2023,ARRAY['العربية'],'Asia',83600,'+971',24.3,54.4),
('GB','المملكة المتحدة','United Kingdom',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,55.38,-3.44),
('US','الولايات المتحدة','United States',NULL,NULL,NULL,NULL,NULL,NULL,'{}','North America',NULL,NULL,37.09,-95.71),
('UY','أوروغواي','Uruguay',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,-32.52,-55.77),
('UZ','أوزبكستان','Uzbekistan',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,41.38,64.59),
('VU','فانواتو','Vanuatu',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Oceania',NULL,NULL,-15.38,166.96),
('VA','الفاتيكان','Vatican City',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,41.9,12.45),
('VE','فنزويلا','Venezuela',NULL,NULL,NULL,NULL,NULL,NULL,'{}','South America',NULL,NULL,6.42,-66.59),
('VN','فيتنام','Vietnam',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,14.06,108.28),
('YE','اليمن','Yemen',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Asia',NULL,NULL,15.55,47.53),
('ZM','زامبيا','Zambia',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-13.13,27.85),
('ZW','زيمبابوي','Zimbabwe',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Africa',NULL,NULL,-19.02,29.86),
('XK','كوسوفو','Kosovo',NULL,NULL,NULL,NULL,NULL,NULL,'{}','Europe',NULL,NULL,42.6,20.9)
ON CONFLICT (code) DO NOTHING;

-- ========================================================== EXPERIENCES
-- views_count: 2841 + 1973 + 1654 + 1420 + 1187 + 964 + 831 + 742 + 518 + 301 + 208 = 12,639
INSERT INTO experiences (id, author_id, country_code, title, title_en, body, body_en, trip_type, season, days, budget_tier, economy_total, luxury_total, economy_plan, luxury_plan, cover_image_url, images, views_count, likes_count, rating_avg, rating_count, published_at) VALUES
('10000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','EG','القاهرة لأول مرة','Cairo for the First Time','وصلت القاهرة في صباحٍ دافئ، وكانت المدينة تستيقظ على صوت الباعة وأذان الفجر. بدأت يومي في خان الخليلي، حيث رائحة التوابل والقهوة العربي تملأ الهواء، ثم صعدت إلى قلعة صلاح الدين لأرى المدينة كلها من فوق. في المساء مشيت على كورنيش النيل، وشربت شاياً بالنعناع وأنا أشاهد المراكب تلمع في الماء. القاهرة ليست مدينة تزورها مرة واحدة، بل مدينة تعيش فيك طويلاً بعد أن تغادرها.','Arriving in Cairo on a warm morning, the city wakes to vendors and the dawn call to prayer. I started in Khan el-Khalili, then climbed to the Citadel for a view over the whole city, and ended the day with mint tea on the Nile corniche.','city','spring',4,'mixed',156,980,'{"flights": 0, "hotels": 60, "food": 48, "transport": 18, "places": 30, "total": 156}'::jsonb,'{"flights": 0, "hotels": 420, "food": 210, "transport": 90, "places": 260, "total": 980}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/cairo.jpg','{}',2841,312,4.7,23,'2025-03-10 10:00:00+00'),
('10000000-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','EG','يومان مع الأطفال في الجيزة','Two Days with Kids in Giza','أخذت الأطفال إلى الجيزة في يومين لن ينسوهما أبداً. في اليوم الأول وقفنا أمام الأهرامات، وشرحت لهم كيف بنى المصريون القدماء هذه العجائب قبل آلاف السنين، وركبنا الجمل حول الهضبة. في اليوم الثاني زرنا المتحف المصري الكبير، حيث رأى الأطفال توت عنخ آمون بعيونٍ مفتوحة من الدهشة. نصيحتي للأهالي: ابدأوا مبكراً قبل حرارة الظهيرة، واحملوا ماءً وقبعات، واتركوا وقتاً للعب في الحدائق القريبة.','Two unforgettable days in Giza with the kids: the Pyramids and a camel ride on day one, the Grand Egyptian Museum on day two. Start early, bring water and hats, and leave time to play.','family','winter',2,'economy',193,441,'{"flights": 0, "hotels": 70, "food": 55, "transport": 28, "places": 40, "total": 193}'::jsonb,'{"flights": 0, "hotels": 190, "food": 120, "transport": 51, "places": 80, "total": 441}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/cairo.jpg','{}',1973,204,4.4,17,'2025-05-22 10:00:00+00'),
('10000000-0000-0000-0000-000000000003','66666666-6666-6666-6666-666666666666','MV','المالديف: جزيرة بلا ضجيج','Maldives: An Island Without Noise','في المالديف يختفي الضجيج تماماً، ويبقى صوت الموج ولون البحر الذي يتغير من الفيروزي إلى الأزرق العميق. نزلت في فيلا فوق الماء، واستيقظت كل صباح على أسماكٍ تسبح تحت قدمي. جرّبت الغطس مع السلاحف، وأكلت سمكاً مشوياً على الشاطئ عند الغروب. إنها وجهة غالية، لكن يوماً واحداً فيها يعلّمك أن البطء نفسه نوعٌ من الرفاهية.','In the Maldives the noise disappears and only the waves remain. I stayed in an overwater villa, snorkelled with turtles, and ate grilled fish on the beach at sunset. One day there teaches you that slowness itself is a luxury.','beach','winter',5,'luxury',420,1850,'{"flights": 180, "hotels": 120, "food": 60, "transport": 30, "places": 30, "total": 420}'::jsonb,'{"flights": 350, "hotels": 950, "food": 280, "transport": 120, "places": 150, "total": 1850}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/maldives.jpg','{}',1654,289,4.8,31,'2025-06-15 10:00:00+00'),
('10000000-0000-0000-0000-000000000004','33333333-3333-3333-3333-333333333333','FR','باريس في ثلاثة أيام','Paris in Three Days','باريس مدينة تُمشى ولا تُركب، فكل شارعٍ فيها لوحة. في اليوم الأول صعدت برج إيفل عند الغروب، وفي الثاني ضعت عمداً في أزقة مونمارتر وأكلت الكرواسون من مخبزٍ صغير لا يعرفه السياح. أما اليوم الثالث فكان للفن: اللوفر صباحاً، ثم قهوة على ضفاف السين. نصيحتي: اشتروا تذاكر المتاحف مسبقاً، واتركوا مساءً واحداً بلا خطة، فباريس تكافئ من يتجول بلا هدف.','Paris is a city to walk, not ride. Eiffel Tower at sunset, getting happily lost in Montmartre, the Louvre in the morning and coffee on the Seine. Buy museum tickets in advance — and leave one evening unplanned.','city','spring',3,'mixed',310,1240,'{"flights": 120, "hotels": 90, "food": 55, "transport": 20, "places": 25, "total": 310}'::jsonb,'{"flights": 320, "hotels": 480, "food": 210, "transport": 60, "places": 170, "total": 1240}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/paris.jpg','{}',1420,198,4.6,19,'2025-04-08 10:00:00+00'),
('10000000-0000-0000-0000-000000000005','33333333-3333-3333-3333-333333333333','TR','إسطنبول: مدينتان في مدينة','Istanbul: Two Cities in One','إسطنبول مدينة تقف بقدمٍ في أوروبا وأخرى في آسيا، وتشعر بذلك في كل خطوة. بدأت في السلطان أحمد: آيا صوفيا والجامع الأزرق، ثم عبرت البوسفور بالعبّارة لأشرب الشاي في الجانب الآسيوي. في المساء أكلت سمكاً في أمينونو، وسمعت الأذان يختلط بصوت النوارس. كمرشدٍ أعيش هنا، أقول لزائري: لا تستعجلوا إسطنبول، فهي مدينة تُروى على مهل.','Istanbul stands with one foot in Europe and one in Asia. Sultanahmet in the morning, the ferry across the Bosphorus for tea on the Asian side, fish in Eminönü at dusk. Do not rush Istanbul — it is a city told slowly.','city','autumn',4,'mixed',275,890,'{"flights": 90, "hotels": 80, "food": 55, "transport": 20, "places": 30, "total": 275}'::jsonb,'{"flights": 220, "hotels": 340, "food": 160, "transport": 50, "places": 120, "total": 890}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/istanbul.jpg','{}',1187,176,4.9,27,'2025-09-14 10:00:00+00'),
('10000000-0000-0000-0000-000000000006','44444444-4444-4444-4444-444444444444','TR','إسطنبول بميزانية صغيرة','Istanbul on a Small Budget','سافرت إلى إسطنبول بميزانية ضيقة، واكتشفت أن المدينة كريمة مع من يحسن التخطيط. سكنت في بيت ضيافة صغير في بيوغلو، وأكلت من عربات الشارع: سميت وبوريك ولحم بعجين. استخدمت بطاقة المواصلات، ومشيت كثيراً، ودخلت المساجد والأسواق مجاناً. أجمل لحظة كانت مجانية تماماً: غروب الشمس من تلة بيير لوتي. إسطنبول لا تحتاج مالاً كثيراً، بل فضولاً كثيراً.','I travelled to Istanbul on a tight budget and found the city generous to planners: a small guesthouse in Beyoğlu, street food, a transport card, and free mosques and markets. The best moment cost nothing — sunset from Pierre Loti hill.','city','autumn',3,'economy',145,520,'{"flights": 60, "hotels": 36, "food": 28, "transport": 12, "places": 9, "total": 145}'::jsonb,'{"flights": 150, "hotels": 180, "food": 90, "transport": 40, "places": 60, "total": 520}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/istanbul.jpg','{}',964,141,4.5,14,'2026-01-18 10:00:00+00'),
('10000000-0000-0000-0000-000000000007','66666666-6666-6666-6666-666666666666','GR','سانتوريني: الأبيض والأزرق','Santorini: White and Blue','سانتوريني ليست جزيرة، بل حلمٌ أبيض وأزرق يطفو على البحر. وصلت أويا قبل الغروب بساعتين، ووجدت مكاناً صغيراً على الدرجات الحجرية، وشاهدت الشمس تغرق في بحر إيجه بينما صفق الناس من حولي. في الصباح سبحت في الشاطئ الأحمر، وأكلت طماطم كفتيدس في قرية صغيرة بعيدة عن الزحام. نصيحتي: تجنبوا أويا وقت الغروب إن كرهتم الزحام، واذهبوا إلى إيميروفيجلي بدلاً منها.','Santorini is a white-and-blue dream floating on the sea. I watched the sun sink into the Aegean from Oia, swam at Red Beach, and ate tomato fritters in a quiet village. If you dislike crowds at sunset, go to Imerovigli instead.','beach','summer',4,'luxury',380,1420,'{"flights": 140, "hotels": 110, "food": 70, "transport": 30, "places": 30, "total": 380}'::jsonb,'{"flights": 300, "hotels": 620, "food": 240, "transport": 90, "places": 170, "total": 1420}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/santorini.jpg','{}',831,167,4.8,22,'2025-07-20 10:00:00+00'),
('10000000-0000-0000-0000-000000000008','77777777-7777-7777-7777-777777777777','AE','دبي: مدينة المستقبل','Dubai: City of the Future','دبي مدينة لا تعرف كلمة مستحيل. صعدت برج خليفة عند الفجر، فرأيت الصحراء والبحر والمدينة في مشهدٍ واحد. بعدها مشيت في دبي القديمة، حيث سوق الذهب وأبراج الرياح، فأدركت أن دبي تحفظ ماضيها كما تبني مستقبلها. في المساء أكلت في مطعمٍ لبناني على الخور، وشاهدت الأضواء تنعكس على الماء. كمرشدة أعيش هنا، أنصح زائريّ بيومٍ واحد في القديم ويومٍ في الجديد.','Dubai is a city that does not know the word impossible. Burj Khalifa at dawn, old Dubai''s gold souk and wind towers, dinner on the Creek in the evening. One day in the old city, one day in the new — that is my advice as a guide who lives here.','city','winter',3,'mixed',340,1150,'{"flights": 130, "hotels": 100, "food": 60, "transport": 25, "places": 25, "total": 340}'::jsonb,'{"flights": 280, "hotels": 450, "food": 190, "transport": 70, "places": 160, "total": 1150}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/dubai.jpg','{}',742,129,4.7,18,'2025-11-05 10:00:00+00'),
('10000000-0000-0000-0000-000000000009','55555555-5555-5555-5555-555555555555','JP','كيوتو: هدوء المعابد','Kyoto: The Calm of Temples','كيوتو مدينة تُسمَع قبل أن تُرى: رنين أجراس المعابد، وخطى الرهبان على الحصى، وهمس أوراق القيقب. بدأت يومي في معبد كيوميزو عند الفجر قبل الزحام، ثم مشيت في حي غيون ورأيت المايكو تعبر الشارع مسرعة. تعلمت حفل الشاي من معلمةٍ عجوز، وأدركت أن اليابانيين يحوّلون أبسط الأشياء إلى فن. كيوتو ليست للاستعجال، بل للتأمل.','Kyoto is a city heard before it is seen: temple bells, monks'' steps on gravel, maple leaves whispering. Kiyomizu at dawn, Gion in the afternoon, a tea ceremony with an elderly teacher. Kyoto is not for rushing — it is for contemplation.','culture','autumn',5,'mixed',520,1680,'{"flights": 260, "hotels": 120, "food": 80, "transport": 30, "places": 30, "total": 520}'::jsonb,'{"flights": 520, "hotels": 560, "food": 280, "transport": 90, "places": 230, "total": 1680}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/kyoto.jpg','{}',518,104,4.9,26,'2025-10-12 10:00:00+00'),
('10000000-0000-0000-0000-000000000010','44444444-4444-4444-4444-444444444444','TH','بانكوك: المدينة التي لا تنام','Bangkok: The City That Never Sleeps','بانكوك مدينة تضرب كل حواسك دفعة واحدة: رائحة الطعام من عربات الشارع، وألوان الأسواق العائمة، وصوت التوك توك. ركبت القارب في قناة ثونبوري صباحاً، وزرت معبد وات آرون عند الغروب، وأكلت باد تاي من بائعٍ متجول كان الأفضل في حياتي. نصيحتي: تفاوضوا دائماً قبل ركوب التوك توك، واحملوا نقوداً صغيرة، واتركوا مساءً للسوق الليلي.','Bangkok hits every sense at once: street-food smells, floating markets, tuk-tuks. A canal boat in Thonburi, Wat Arun at sunset, and the best pad thai of my life from a street vendor. Always agree the tuk-tuk price first, and save an evening for the night market.','city','winter',4,'economy',230,760,'{"flights": 90, "hotels": 60, "food": 40, "transport": 18, "places": 22, "total": 230}'::jsonb,'{"flights": 210, "hotels": 260, "food": 130, "transport": 50, "places": 110, "total": 760}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/bangkok.jpg','{}',301,58,4.6,15,'2026-02-02 10:00:00+00'),
('10000000-0000-0000-0000-000000000011','11111111-1111-1111-1111-111111111111','MA','مراكش: المدينة الحمراء','Marrakech: The Red City','مراكش مدينة حمراء تتلون مع الشمس، وتفوح منها رائحة الزعفران والجلد المدبوغ. دخلت ساحة جامع الفنا عند المغرب، فوجدت الحكواتي والموسيقيين وبائعي العصير في مشهدٍ لا يتكرر. في الصباح زرت حديقة ماجوريل الزرقاء، وفي المساء نمت في رياضٍ قديم سقفه من خشب الأرز. نصيحتي: تعلموا بضع كلمات بالدارجة، فهي تفتح الأبواب والقلوب معاً.','Marrakech is a red city that changes colour with the sun, smelling of saffron and leather. Jemaa el-Fnaa at dusk — storytellers, musicians, juice sellers — then the blue Majorelle Garden in the morning. Learn a few words of Darija; they open doors and hearts.','city','spring',4,'mixed',210,780,'{"flights": 80, "hotels": 55, "food": 40, "transport": 15, "places": 20, "total": 210}'::jsonb,'{"flights": 190, "hotels": 280, "food": 140, "transport": 60, "places": 110, "total": 780}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/marrakech.jpg','{}',208,47,4.7,12,'2025-08-25 10:00:00+00')
ON CONFLICT (id) DO NOTHING;

-- =============================================================== GUIDES
INSERT INTO guides (user_id, city, country_code, tour_types, languages, hourly_rate, years_residence, max_group, is_active, bio) VALUES
('44444444-4444-4444-4444-444444444444','مراكش','MA',ARRAY['city','food'],'{العربية,الفرنسية,الإنجليزية}',10,4,8,true,'جولات في المدينة القديمة والأسواق وأفضل أكل الشارع.'),
('55555555-5555-5555-5555-555555555555','كيوتو','JP',ARRAY['culture','temples'],'{اليابانية,الإنجليزية}',15,8,6,true,'جولات المعابد وحفل الشاي وحي غيون.'),
('66666666-6666-6666-6666-666666666666','سانتوريني','GR',ARRAY['beach','photography'],'{اليونانية,الإنجليزية,العربية}',14,5,6,true,'أجمل أماكن الغروب والتصوير في الجزيرة.'),
('11111111-1111-1111-1111-111111111111','القاهرة','EG',ARRAY['city','history'],'{العربية,الإنجليزية}',11,3,10,true,'جولات القاهرة التاريخية والأهرامات مع أهل البلد.'),
('33333333-3333-3333-3333-333333333333','إسطنبول','TR',ARRAY['city','food','history'],'{العربية,التركية,الإنجليزية}',12,6,10,true,'مرشد في إسطنبول منذ 6 سنوات — السلطان أحمد والبوسفور وأسواق المدينة.'),
('77777777-7777-7777-7777-777777777777','دبي','AE',ARRAY['city','shopping'],'{العربية,الإنجليزية}',18,5,8,true,'جولات دبي القديمة والجديدة والتسوق. ')
ON CONFLICT (user_id) DO NOTHING;

-- =========================================================== GROUP TRIPS
INSERT INTO group_trips (id, destination, title, start_date, end_date, days, price_cents, seats_total, seats_taken, program, includes, poster_url, status) VALUES
('20000000-0000-0000-0000-000000000001','Greece','رحلة اليونان: أثينا وسانتوريني','2027-03-15','2027-03-19',5,145000,12,7,'{"day1": "الوصول إلى أثينا وجولة الأكروبوليس", "day2": "أثينا القديمة وسوق موناستيراكي", "day3": "طيران إلى سانتوريني وجولة أويا", "day4": "شاطئ وشمس الغروب في سانتوريني", "day5": "عودة إلى أثينا والمغادرة"}'::jsonb,ARRAY['طيران داخلي','فنادق 4 نجوم','مرشد عربي','جولات يومية'],NULL,'open')
ON CONFLICT (id) DO NOTHING;

-- =============================================================== PHRASES
-- 16 core phrases x 5 languages (ar, en, fr, es, tr) = 80 builtin rows.
INSERT INTO phrases (language, phrase, pronunciation_ar, meaning_ar, meaning_en, category, votes, is_builtin) VALUES
('ar','مرحباً','مرحباً','مرحباً','Hello','greetings',18,true),
('en','Hello','هالو','مرحباً','Hello','greetings',21,true),
('fr','Bonjour','بونجور','مرحباً','Hello','greetings',19,true),
('es','Hola','أولا','مرحباً','Hello','greetings',19,true),
('tr','Merhaba','ميرهابا','مرحباً','Hello','greetings',19,true),
('ar','شكراً','شكراً','شكراً','Thank you','greetings',15,true),
('en','Thank you','ثانك يو','شكراً','Thank you','greetings',18,true),
('fr','Merci','ميرسي','شكراً','Thank you','greetings',16,true),
('es','Gracias','غراسياس','شكراً','Thank you','greetings',16,true),
('tr','Teşekkür ederim','تشيكور إديريم','شكراً','Thank you','greetings',16,true),
('ar','من فضلك','من فضلك','من فضلك','Please','greetings',12,true),
('en','Please','بليز','من فضلك','Please','greetings',15,true),
('fr','S''il vous plaît','سيل فو بليه','من فضلك','Please','greetings',13,true),
('es','Por favor','بور فافور','من فضلك','Please','greetings',13,true),
('tr','Lütfen','لوتفن','من فضلك','Please','greetings',13,true),
('ar','عذراً','عذراً','عذراً','Excuse me','greetings',9,true),
('en','Excuse me','إكسكيوز مي','عذراً','Excuse me','greetings',12,true),
('fr','Excusez-moi','إكسكيوزيه موا','عذراً','Excuse me','greetings',10,true),
('es','Disculpe','ديسكولبي','عذراً','Excuse me','greetings',10,true),
('tr','Affedersiniz','أفيديرسينيز','عذراً','Excuse me','greetings',10,true),
('ar','كم السعر؟','كم السعر؟','كم السعر؟','How much is it?','shopping',14,true),
('en','How much is it?','هاو ماتش إز إت؟','كم السعر؟','How much is it?','shopping',17,true),
('fr','C''est combien ?','سيه كومبيان؟','كم السعر؟','How much is it?','shopping',15,true),
('es','¿Cuánto cuesta?','كوانتو كويستا؟','كم السعر؟','How much is it?','shopping',15,true),
('tr','Ne kadar?','نيه كادار؟','كم السعر؟','How much is it?','shopping',15,true),
('ar','أين...؟','أين...؟','أين...؟','Where is...?','directions',11,true),
('en','Where is...?','وير إز...؟','أين...؟','Where is...?','directions',14,true),
('fr','Où est... ?','أو إيه...؟','أين...؟','Where is...?','directions',12,true),
('es','¿Dónde está...?','دونديه إستا...؟','أين...؟','Where is...?','directions',12,true),
('tr','... nerede?','... نيريديه؟','أين...؟','Where is...?','directions',12,true),
('ar','ماء','ماء','ماء','Water','food',16,true),
('en','Water','ووتر','ماء','Water','food',19,true),
('fr','Eau','أو','ماء','Water','food',17,true),
('es','Agua','أغوا','ماء','Water','food',17,true),
('tr','Su','سو','ماء','Water','food',17,true),
('ar','حمّام','حمّام','حمّام','Bathroom','directions',10,true),
('en','Bathroom','باثروم','حمّام','Bathroom','directions',13,true),
('fr','Toilettes','تواليت','حمّام','Bathroom','directions',11,true),
('es','Baño','بانيو','حمّام','Bathroom','directions',11,true),
('tr','Tuvalet','تواليت','حمّام','Bathroom','directions',11,true),
('ar','ساعدني','ساعدني','ساعدني','Help','help',13,true),
('en','Help','هيلب','ساعدني','Help','help',16,true),
('fr','Aidez-moi','إيديه موا','ساعدني','Help','help',14,true),
('es','Ayuda','أيودا','ساعدني','Help','help',14,true),
('tr','Yardım','يارديم','ساعدني','Help','help',14,true),
('ar','صباح الخير','صباح الخير','صباح الخير','Good morning','greetings',17,true),
('en','Good morning','غود مورنينغ','صباح الخير','Good morning','greetings',20,true),
('fr','Bonjour','بونجور','صباح الخير','Good morning','greetings',18,true),
('es','Buenos días','بوينوس دياس','صباح الخير','Good morning','greetings',18,true),
('tr','Günaydın','غونايدن','صباح الخير','Good morning','greetings',18,true),
('ar','مع السلامة','مع السلامة','مع السلامة','Goodbye','greetings',8,true),
('en','Goodbye','غودباي','مع السلامة','Goodbye','greetings',11,true),
('fr','Au revoir','أو ريفوار','مع السلامة','Goodbye','greetings',9,true),
('es','Adiós','أديوس','مع السلامة','Goodbye','greetings',9,true),
('tr','Hoşça kal','هوشتشا كال','مع السلامة','Goodbye','greetings',9,true),
('ar','نعم','نعم','نعم','Yes','basics',20,true),
('en','Yes','يس','نعم','Yes','basics',23,true),
('fr','Oui','وي','نعم','Yes','basics',21,true),
('es','Sí','سي','نعم','Yes','basics',21,true),
('tr','Evet','إفيت','نعم','Yes','basics',21,true),
('ar','لا','لا','لا','No','basics',19,true),
('en','No','نو','لا','No','basics',22,true),
('fr','Non','نون','لا','No','basics',20,true),
('es','No','نو','لا','No','basics',20,true),
('tr','Hayır','هايير','لا','No','basics',20,true),
('ar','أحب هذا المكان','أحب هذا المكان','أحب هذا المكان','I love this place','greetings',12,true),
('en','I love this place','آي لوف ذيس بليس','أحب هذا المكان','I love this place','greetings',15,true),
('fr','J''adore cet endroit','جادور سيت أندروا','أحب هذا المكان','I love this place','greetings',13,true),
('es','Me encanta este lugar','ميه إنكانتا إستيه لوغار','أحب هذا المكان','I love this place','greetings',13,true),
('tr','Bu yeri çok seviyorum','بو ييري تشوك سيفيوروم','أحب هذا المكان','I love this place','greetings',13,true),
('ar','لذيذ','لذيذ','لذيذ','Delicious','food',15,true),
('en','Delicious','ديليشس','لذيذ','Delicious','food',18,true),
('fr','Délicieux','ديليسيو','لذيذ','Delicious','food',16,true),
('es','Delicioso','ديليسيوسو','لذيذ','Delicious','food',16,true),
('tr','Lezzetli','ليزيتلي','لذيذ','Delicious','food',16,true),
('ar','كيف حالك؟','كيف حالك؟','كيف حالك؟','How are you?','greetings',11,true),
('en','How are you?','هاو آر يو؟','كيف حالك؟','How are you?','greetings',14,true),
('fr','Comment allez-vous ?','كومان أليه فو؟','كيف حالك؟','How are you?','greetings',12,true),
('es','¿Cómo estás?','كومو إستاس؟','كيف حالك؟','How are you?','greetings',12,true),
('tr','Nasılsın?','ناسيلسين؟','كيف حالك؟','How are you?','greetings',12,true)
ON CONFLICT DO NOTHING;

-- ========================================================== PLACES CACHE
-- Seeded famous places (source='seed'); never present as live-fetched.
INSERT INTO places_cache (country_code, category, name, name_en, address, lat, lng, rating, tags, source) VALUES
('EG','tourism','أهرامات الجيزة','Giza Pyramids','الجيزة',29.9792,31.1342,4.9,'{"type": "wonder"}'::jsonb,'seed'),
('EG','museum','المتحف المصري الكبير','Grand Egyptian Museum','الجيزة',29.9933,31.1197,4.8,'{"type": "museum"}'::jsonb,'seed'),
('EG','tourism','معبد الكرنك','Karnak Temple','الأقصر',25.7188,32.6573,4.9,'{"type": "temple"}'::jsonb,'seed'),
('EG','tourism','قلعة صلاح الدين','Cairo Citadel','القاهرة',30.0292,31.2615,4.7,'{"type": "historic"}'::jsonb,'seed'),
('EG','tourism','خان الخليلي','Khan el-Khalili','القاهرة',30.0478,31.2627,4.6,'{"type": "market"}'::jsonb,'seed'),
('FR','tourism','برج إيفل','Eiffel Tower','باريس',48.8584,2.2945,4.8,'{"type": "landmark"}'::jsonb,'seed'),
('FR','museum','متحف اللوفر','Louvre Museum','باريس',48.8606,2.3376,4.8,'{"type": "museum"}'::jsonb,'seed'),
('FR','tourism','كاتدرائية نوتردام','Notre-Dame Cathedral','باريس',48.8530,2.3499,4.7,'{"type": "historic"}'::jsonb,'seed'),
('FR','tourism','قوس النصر','Arc de Triomphe','باريس',48.8738,2.2950,4.7,'{"type": "landmark"}'::jsonb,'seed'),
('MV','beach','شاطئ مالي','Malé Beach','ماليه',4.1755,73.5093,4.5,'{"type": "beach"}'::jsonb,'seed'),
('MV','tourism','جزيرة مافوشي','Maafushi Island','كاافو أتول',3.9400,73.4900,4.6,'{"type": "island"}'::jsonb,'seed'),
('MV','tourism','شعاب بانانا المرجانية','Banana Reef','شمال ماليه أتول',4.2500,73.4500,4.8,'{"type": "diving"}'::jsonb,'seed'),
('GR','tourism','أكروبوليس أثينا','Acropolis of Athens','أثينا',37.9715,23.7267,4.9,'{"type": "historic"}'::jsonb,'seed'),
('GR','tourism','أويا','Oia','سانتوريني',36.4618,25.3760,4.8,'{"type": "village"}'::jsonb,'seed'),
('GR','beach','الشاطئ الأحمر','Red Beach','سانتوريني',36.3486,25.3945,4.5,'{"type": "beach"}'::jsonb,'seed'),
('GR','tourism','قصر كنوسوس','Palace of Knossos','كريت',35.2980,25.1630,4.7,'{"type": "historic"}'::jsonb,'seed'),
('TR','tourism','آيا صوفيا','Hagia Sophia','إسطنبول',41.0086,28.9802,4.9,'{"type": "historic"}'::jsonb,'seed'),
('TR','tourism','الجامع الأزرق','Blue Mosque','إسطنبول',41.0054,28.9768,4.8,'{"type": "mosque"}'::jsonb,'seed'),
('TR','tourism','البازار الكبير','Grand Bazaar','إسطنبول',41.0107,28.9680,4.6,'{"type": "market"}'::jsonb,'seed'),
('TR','tourism','كابادوكيا','Cappadocia','نوشهر',38.6431,34.8289,4.9,'{"type": "nature"}'::jsonb,'seed'),
('AE','tourism','برج خليفة','Burj Khalifa','دبي',25.1972,55.2744,4.9,'{"type": "landmark"}'::jsonb,'seed'),
('AE','tourism','سوق الذهب','Gold Souk','دبي',25.2697,55.2963,4.6,'{"type": "market"}'::jsonb,'seed'),
('AE','tourism','جامع الشيخ زايد','Sheikh Zayed Grand Mosque','أبوظبي',24.4128,54.4755,4.9,'{"type": "mosque"}'::jsonb,'seed'),
('AE','tourism','نخلة جميرا','Palm Jumeirah','دبي',25.1124,55.1390,4.6,'{"type": "landmark"}'::jsonb,'seed'),
('TH','tourism','معبد وات آرون','Wat Arun','بانكوك',13.7437,100.4887,4.8,'{"type": "temple"}'::jsonb,'seed'),
('TH','tourism','القصر الكبير','Grand Palace','بانكوك',13.7500,100.4913,4.7,'{"type": "historic"}'::jsonb,'seed'),
('TH','tourism','سوق تشاتوتشاك','Chatuchak Market','بانكوك',13.8000,100.5500,4.5,'{"type": "market"}'::jsonb,'seed'),
('TH','beach','شاطئ رايلي','Railay Beach','كرابي',8.0110,98.8390,4.7,'{"type": "beach"}'::jsonb,'seed'),
('JP','tourism','معبد كيوميزو','Kiyomizu-dera','كيوتو',34.9947,135.7850,4.8,'{"type": "temple"}'::jsonb,'seed'),
('JP','tourism','ضريح فوشيمي إيناري','Fushimi Inari Shrine','كيوتو',34.9671,135.7727,4.9,'{"type": "shrine"}'::jsonb,'seed'),
('JP','tourism','حي غيون','Gion District','كيوتو',35.0036,135.7750,4.6,'{"type": "district"}'::jsonb,'seed'),
('JP','tourism','جبل فوجي','Mount Fuji','هونشو',35.3606,138.7274,4.9,'{"type": "nature"}'::jsonb,'seed'),
('MA','tourism','ساحة جامع الفنا','Jemaa el-Fnaa','مراكش',31.6258,-7.9811,4.7,'{"type": "square"}'::jsonb,'seed'),
('MA','tourism','حديقة ماجوريل','Majorelle Garden','مراكش',31.6415,-8.0028,4.7,'{"type": "garden"}'::jsonb,'seed'),
('MA','tourism','مدينة فاس القديمة','Fes el Bali','فاس',34.0622,-4.9778,4.6,'{"type": "historic"}'::jsonb,'seed'),
('MA','tourism','شفشاون الزرقاء','Chefchaouen','شفشاون',35.1688,-5.2636,4.8,'{"type": "village"}'::jsonb,'seed')
ON CONFLICT DO NOTHING;

-- ============================================================ CHALLENGES
INSERT INTO challenges (id, title, week_start, status) VALUES
('30000000-0000-0000-0000-000000000001','تحدي الأسبوع: أجمل غروب شمس','2026-11-30','open')
ON CONFLICT (id) DO NOTHING;

INSERT INTO challenge_entries (id, challenge_id, traveler_id, experience_id) VALUES
('30000000-0000-0000-0000-000000000011','30000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','10000000-0000-0000-0000-000000000001'),
('30000000-0000-0000-0000-000000000012','30000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','10000000-0000-0000-0000-000000000005'),
('30000000-0000-0000-0000-000000000013','30000000-0000-0000-0000-000000000001','66666666-6666-6666-6666-666666666666','10000000-0000-0000-0000-000000000007')
ON CONFLICT (id) DO NOTHING;

INSERT INTO challenge_votes (user_id, challenge_id, entry_id) VALUES
('11111111-1111-1111-1111-111111111111','30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000011'),
('44444444-4444-4444-4444-444444444444','30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000013'),
('55555555-5555-5555-5555-555555555555','30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000011'),
('77777777-7777-7777-7777-777777777777','30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000012')
ON CONFLICT DO NOTHING;

-- ============================================ COMMENTS / LIKES / RATINGS
-- (rating_avg / rating_count on experiences are the original totals;
-- only a few individual rating rows are seeded here.)
INSERT INTO comments (id, experience_id, author_id, parent_id, body) VALUES
('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333',NULL,'تجربة جميلة! خان الخليلي فعلاً يستحق الزيارة الصباحية قبل الزحام.'),
('40000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','44444444-4444-4444-4444-444444444444',NULL,'كورنيش النيل بالليل أحلى حاجة في القاهرة، جربته الأسبوع اللي فات.'),
('40000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','40000000-0000-0000-0000-000000000001','شكراً عمر! فعلاً الصبح بدري هو السر.'),
('40000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000002','66666666-6666-6666-6666-666666666666',NULL,'نصيحة البدء مبكراً ذهبية مع الأطفال، سأجربها في رحلتنا القادمة.'),
('40000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000002','11111111-1111-1111-1111-111111111111',NULL,'المتحف الكبير فعلاً مبهر، الأطفال هيحبوا قاعة توت عنخ آمون.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO likes (user_id, experience_id) VALUES
('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000001'),
('33333333-3333-3333-3333-333333333333','10000000-0000-0000-0000-000000000001'),
('44444444-4444-4444-4444-444444444444','10000000-0000-0000-0000-000000000001'),
('55555555-5555-5555-5555-555555555555','10000000-0000-0000-0000-000000000002'),
('66666666-6666-6666-6666-666666666666','10000000-0000-0000-0000-000000000002'),
('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;

INSERT INTO ratings (user_id, experience_id, stars) VALUES
('33333333-3333-3333-3333-333333333333','10000000-0000-0000-0000-000000000001',5),
('44444444-4444-4444-4444-444444444444','10000000-0000-0000-0000-000000000001',5),
('55555555-5555-5555-5555-555555555555','10000000-0000-0000-0000-000000000001',4),
('11111111-1111-1111-1111-111111111111','10000000-0000-0000-0000-000000000002',5),
('66666666-6666-6666-6666-666666666666','10000000-0000-0000-0000-000000000002',4),
('33333333-3333-3333-3333-333333333333','10000000-0000-0000-0000-000000000002',4)
ON CONFLICT DO NOTHING;

-- ========================================================== NOTIFICATIONS
INSERT INTO notifications (user_id, kind, title, body, ref_id) VALUES
('22222222-2222-2222-2222-222222222222','like','إعجاب جديد بتجربتك','أعجب عمر خليل بتجربة "القاهرة لأول مرة".','10000000-0000-0000-0000-000000000001'),
('22222222-2222-2222-2222-222222222222','comment','تعليق جديد','علّق يوسف أمين على تجربة "القاهرة لأول مرة".','10000000-0000-0000-0000-000000000001'),
('22222222-2222-2222-2222-222222222222','follow','متابع جديد','بدأ Islam بمتابعتك.','11111111-1111-1111-1111-111111111111'),
('33333333-3333-3333-3333-333333333333','challenge','تحدي الأسبوع بدأ','تحدي "أجمل غروب شمس" مفتوح هذا الأسبوع — شارك بتجربتك.','30000000-0000-0000-0000-000000000001'),
('33333333-3333-3333-3333-333333333333','guide_booking','طلب جولة جديد','طلب Islam جولة في إسطنبول — راجع الحجوزات للرد.','33333333-3333-3333-3333-333333333333')
ON CONFLICT DO NOTHING;

-- ======================================================= EARNINGS LEDGER
-- Layla's view earnings: $5 per 1,000 unique views (see src/lib/money.ts
-- viewEarningsCents), applied per experience:
-- "القاهرة لأول مرة": 2,841 views -> floor(2.841 * 500) = 1,420 cents ($14.20)
-- "يومان مع الأطفال في الجيزة": 1,973 views -> floor(1.973 * 500) = 986 cents ($9.86)
-- Total: 2,406 cents ($24.06). Test mode only — no real payment.
INSERT INTO earnings_ledger (user_id, kind, amount_cents, ref_id) VALUES
('22222222-2222-2222-2222-222222222222','views',1420,'10000000-0000-0000-0000-000000000001'),
('22222222-2222-2222-2222-222222222222','views',986,'10000000-0000-0000-0000-000000000002')
ON CONFLICT DO NOTHING;

-- ==================================================== SOCIAL SEED EXTRAS
INSERT INTO follows (follower_id, following_id) VALUES
('11111111-1111-1111-1111-111111111111','22222222-2222-2222-2222-222222222222'),
('22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333'),
('22222222-2222-2222-2222-222222222222','66666666-6666-6666-6666-666666666666'),
('33333333-3333-3333-3333-333333333333','22222222-2222-2222-2222-222222222222')
ON CONFLICT DO NOTHING;

INSERT INTO country_follows (user_id, country_code) VALUES
('22222222-2222-2222-2222-222222222222','EG'),
('22222222-2222-2222-2222-222222222222','GR'),
('11111111-1111-1111-1111-111111111111','MA')
ON CONFLICT DO NOTHING;

INSERT INTO polls (id, author_id, question, question_type, options, status, linked_experience_id) VALUES
('50000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','أي وجهة تتمنى زيارتها بعد؟','single',ARRAY['سانتوريني','كيوتو','المالديف','مراكش'],'open','10000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;

INSERT INTO poll_votes (user_id, poll_id, option_index) VALUES
('11111111-1111-1111-1111-111111111111','50000000-0000-0000-0000-000000000001',1),
('33333333-3333-3333-3333-333333333333','50000000-0000-0000-0000-000000000001',0)
ON CONFLICT DO NOTHING;

INSERT INTO stories (id, author_id, caption, photo_url, country_code, expires_at) VALUES
('60000000-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','غروب النيل اليوم',NULL,'EG','2026-12-05 09:00:00+00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO trip_plans (id, user_id, country_code, days, budget_cents, tier, title, notes, plan_json) VALUES
('70000000-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','GR',5,145000,'luxury','رحلة اليونان 2027','خطة مرافقة لرحلة المجموعة — أثينا وسانتوريني.','{"days": [{"day": 1, "place": "الأكروبوليس"}, {"day": 2, "place": "موناستيراكي"}, {"day": 3, "place": "سانتوريني — أويا"}]}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Sample guide booking (seeded, pending) referenced by the Omar notification.
INSERT INTO guide_bookings (id, guide_id, client_id, tour_type, tour_date, start_time, hours, total_cents, status) VALUES
('80000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','11111111-1111-1111-1111-111111111111','city','2026-12-20','10:00',3,3600,'pending')
ON CONFLICT (id) DO NOTHING;
