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
('11111111-1111-1111-1111-111111111111','islam@sfraa.demo','scrypt$81fd3cf7be1e3c04b8847d9b3a0877fd$a244526839ab2b7d90aade6cef46200b4a24ee10ebb928e8447586320d60c3a330570a7e56485f56e9f30801dcd4bb3db6c639cc64a939bdada53c6438878ed1','Islam','islam','مؤسس sfraa — مسافر وكابتن كرة قدم، أحب القاهرة والبحر.','EG','القاهرة',NULL,'traveler',true,true,'https://randomuser.me/api/portraits/men/32.jpg',NULL,0,'ISLAM10',NULL,120),
('22222222-2222-2222-2222-222222222222','layla@sfraa.demo','scrypt$bd9f5d55596a6c0a091bc17fbb997978$1c0a4979d1ae55f16f5446fc6cd01e861eeba5e832c3d07bbe30f006301cc3a633b14e4e91cf3368885cbe378f441c46d4fcc66780e55914f6a2e70daf03e758','Layla Hassan','layla','مسافرة وكاتبة رحلات — القاهرة أولاً، ثم العالم.','EG','القاهرة',NULL,'traveler',false,true,'https://randomuser.me/api/portraits/women/44.jpg',NULL,0,'LAYLA10','11111111-1111-1111-1111-111111111111',85),
('33333333-3333-3333-3333-333333333333','omar@sfraa.demo','scrypt$1e9e67909d8c54d73fa512051aa91170$d680d3526fd6b39357b339418571a7e5fafa7f89121047dd514c74321863b4924a0d9f881f1bf35db6a9c13128cb65e451228a9ef13ece6569950c03bf8f85bc','Omar Khalil','omar','مرشد سياحي في إسطنبول منذ 6 سنوات، وأحب باريس.','EG','إسطنبول',NULL,'traveler',false,true,'https://randomuser.me/api/portraits/men/45.jpg',NULL,2000,'OMAR10','22222222-2222-2222-2222-222222222222',60),
('44444444-4444-4444-4444-444444444444','youssef@sfraa.demo','scrypt$6b6f7beb9948e36b413fd5fb8a54f657$99f3d36ab9b622c477618cde263e7a11b0497cf882a8b15cda277a35f7670a3cd4a9b5cda8cc242fa4ffc5b889773b3e0e71a80a14beb3fcd564dfe736af1bbe','Youssef Amin','youssef','مسافر بميزانية صغيرة وتجارب كبيرة.','EG','الجيزة',NULL,'traveler',false,false,'https://randomuser.me/api/portraits/men/22.jpg',NULL,0,'YOUSSEF10','22222222-2222-2222-2222-222222222222',40),
('55555555-5555-5555-5555-555555555555','kenji@sfraa.demo','scrypt$ce89e694222adee62af1268105d16a13$5634daef39a346f789d49bd6ab5b298b221d64dc68ffbf3ca5c2efd95ee2caebccb746d6f382501a5ac3245635a4b892095c35d1414663d90dc587cf9001dbed','Kenji Watanabe','kenji','مسافر من كيوتو — معابد، شاي، وهدوء.','JP','كيوتو',NULL,'traveler',false,true,'https://randomuser.me/api/portraits/men/76.jpg',NULL,0,'KENJI10',NULL,55),
('66666666-6666-6666-6666-666666666666','elena@sfraa.demo','scrypt$4030537469d8bbade510c4d32dcd2cfa$c2518c20c9908b1aad1f91e5de63e5b833a193a36a8a3062fd926d2c2e5dbd98c66a7c855a07c43e875a5bd5651a67b8a3a4f023705321b7b7672e0eec2917b6','Elena Papadopoulos','elena','مسافرة يونانية — سانتوريني والجزر هي بيتي الثاني.','GR','سانتوريني',NULL,'traveler',false,true,'https://randomuser.me/api/portraits/women/65.jpg',NULL,1500,'ELENA10','22222222-2222-2222-2222-222222222222',70),
('77777777-7777-7777-7777-777777777777','sara@sfraa.demo','scrypt$b55d84c134264c2a2c64c1e6e563c2a2$f7263595a49f224785f65aae2b2bd2c6ec00ce911917277456b694fc059fecf28c2d0bfd00ce27fbaf0ca5624a1690ec7b5ae692c9c3c8294f8ca02600fcb016','Sara','sara','مرشدة سياحية في دبي منذ 5 سنوات.','AE','دبي',NULL,'traveler',false,true,'https://randomuser.me/api/portraits/women/68.jpg',NULL,0,'SARA10','22222222-2222-2222-2222-222222222222',50)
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
('10000000-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','EG','القاهرة لأول مرة: أهرامات ومتحف وخان الخليلي في ٤ أيام','Cairo for first-timers: pyramids, the museum and Khan el-Khalili in 4 days','وصلت القاهرة في صباحٍ دافئ، وكانت المدينة تستيقظ على صوت الباعة وأذان الفجر. بدأت يومي في خان الخليلي، حيث رائحة التوابل والقهوة العربي تملأ الهواء، ثم صعدت إلى قلعة صلاح الدين لأرى المدينة كلها من فوق. في المساء مشيت على كورنيش النيل، وشربت شاياً بالنعناع وأنا أشاهد المراكب تلمع في الماء. القاهرة ليست مدينة تزورها مرة واحدة، بل مدينة تعيش فيك طويلاً بعد أن تغادرها.

💡 نصيحة ذهبية: من المطار: تاكسي التطبيقات إلى وسط البلد أوضح سعرًا من التفاوض. — 🗓️ أفضل وقت للزيارة: الشتاء — ديسمبر إلى فبراير — ⚠️ خطأ يجب تجنبه: لا تعتمد على المترو للوصول إلى المطار — لا يصله بعد.','Arriving in Cairo on a warm morning, the city wakes to vendors and the dawn call to prayer. I started in Khan el-Khalili, then climbed to the Citadel for a view over the whole city, and ended the day with mint tea on the Nile corniche.

💡 Golden tip: From the airport: app taxis to downtown are clearer-priced than haggling. — 🗓️ Best time to visit: Winter — December to February — ⚠️ Mistake to avoid: Do not rely on the metro to reach the airport — it does not go there yet.','family','winter',4,'mixed',156,980,'{"days":[{"day":1,"title":"الوصول واستكشاف خان الخليلي","places":["خان الخليلي","سوق النحاسين","مقهى الفيشاوي"],"notes":"سكن في نزل وسط البلد، ومترو وجولة سيراً على الأقدام."},{"day":2,"title":"قلعة صلاح الدين والقاهرة الإسلامية","places":["قلعة صلاح الدين","جامع محمد علي","شارع المعز"],"notes":"تذكرة مجمعة للقلعة، وغداء كشري من محل شعبي."},{"day":3,"title":"المتحف المصري وكورنيش النيل","places":["المتحف المصري","ميدان التحرير","كورنيش النيل"],"notes":"شاي بالنعناع على الكورنيش عند الغروب."},{"day":4,"title":"حديقة الأزهر ووداع القاهرة","places":["حديقة الأزهر","سوق التوابل","مركب نيلي"],"notes":"جولة فلوكة قصيرة قبل المغادرة."}],"costs":{"flights":0,"hotels":128,"food":14,"transport":5,"places":9,"total":156},"stay":{"ar":"Hotel du Nil Garden — وسط القاهرة","en":"Hotel du Nil Garden — downtown Cairo"},"move":{"ar":"وصول إلى مطار القاهرة + مترو وتاكسي تطبيقات","en":"Arrival at Cairo Airport + metro and app taxis"},"perks":{"ar":"أهرامات الجيزة صباحًا بدخول عام وفلوكة عامة في النيل عند الغروب","en":"Giza pyramids in the morning on a general ticket and a public Nile felucca at sunset"}}'::jsonb,'{"days":[{"day":1,"title":"الوصول والإقامة على النيل","places":["فندق 5 نجوم على النيل","خان الخليلي","مقهى الفيشاوي"],"notes":"سائق خاص من المطار وجولة مسائية بمرشد خاص."},{"day":2,"title":"القلعة بإطلالة بانورامية","places":["قلعة صلاح الدين","جامع محمد علي","قصر عابدين"],"notes":"مرشد خاص وعشاء فاخر بإطلالة على القاهرة."},{"day":3,"title":"المتحف المصري وجولة نيلية","places":["المتحف المصري","كورنيش النيل","مركب شراعي خاص"],"notes":"عشاء على مركب نيلي خاص مع موسيقى حية."},{"day":4,"title":"حديقة الأزهر ووداع راقٍ","places":["حديقة الأزهر","سوق خان الخليلي","مطعم فاخر على النيل"],"notes":"تسوق بمرافقة مرشد ثم نقل خاص إلى المطار."}],"costs":{"flights":0,"hotels":876,"food":39,"transport":17,"places":48,"total":980},"stay":{"ar":"Marriott Mena House بإطلالة الهرم أو Four Seasons Nile Plaza","en":"Marriott Mena House with pyramid view or Four Seasons Nile Plaza"},"move":{"ar":"استقبال VIP في المطار وسائق خاص طوال الإقامة","en":"VIP airport meet-and-greet and a private driver throughout"},"perks":{"ar":"جولة خاصة في المتحف الكبير قبل افتتاحه للجمهور ومركب خاص في النيل عند الغروب","en":"A private Grand Museum tour before public hours and a private Nile boat at sunset"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/cairo.jpg','{}',2317,6,4.7,23,'2025-03-10 10:00:00+00'),
('10000000-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','EG','يومان مع الأطفال في الجيزة: أهرامات بدون ملل','Two days with kids in Giza: pyramids without the boredom','أخذت الأطفال إلى الجيزة في يومين لن ينسوهما أبداً. في اليوم الأول وقفنا أمام الأهرامات، وشرحت لهم كيف بنى المصريون القدماء هذه العجائب قبل آلاف السنين، وركبنا الجمل حول الهضبة. في اليوم الثاني زرنا المتحف المصري الكبير، حيث رأى الأطفال توت عنخ آمون بعيونٍ مفتوحة من الدهشة. نصيحتي للأهالي: ابدأوا مبكراً قبل حرارة الظهيرة، واحملوا ماءً وقبعات، واتركوا وقتاً للعب في الحدائق القريبة.

💡 نصيحة ذهبية: ادخل من بوابة مينا هاوس وابدأ ٧ صباحًا قبل الحر والزحام. — 🗓️ أفضل وقت للزيارة: الخريف — أكتوبر ونوفمبر — ⚠️ خطأ يجب تجنبه: لا تنسَ الماء والظل والقبعات للأطفال — أهم من أي نشاط مدفوع.','Two unforgettable days in Giza with the kids: the Pyramids and a camel ride on day one, the Grand Egyptian Museum on day two. Start early, bring water and hats, and leave time to play.

💡 Golden tip: Enter via the Mena House gate and start at 7am, before heat and crowds. — 🗓️ Best time to visit: Autumn — October and November — ⚠️ Mistake to avoid: Never skip water, shade and hats for the kids — they matter more than any paid activity.','kids','autumn',2,'economy',193,441,'{"days":[{"day":1,"title":"الأهرامات وركوب الجمل","places":["أهرامات الجيزة","أبو الهول","هضبة الجيزة"],"notes":"ابدأوا مبكراً قبل حرارة الظهيرة واحملوا ماءً وقبعات."},{"day":2,"title":"المتحف المصري الكبير واللعب","places":["المتحف المصري الكبير","قاعة توت عنخ آمون","حدائق الجيزة"],"notes":"اتركوا وقتاً للعب الأطفال في الحدائق القريبة."}],"costs":{"flights":9,"hotels":164,"food":9,"transport":5,"places":6,"total":193},"stay":{"ar":"Steigenberger Pyramids — الجيزة","en":"Steigenberger Pyramids — Giza"},"move":{"ar":"سيارة خاصة من القاهرة (٤٥ دقيقة) وانطلاق ٧ صباحًا","en":"Private car from Cairo (45 minutes), leaving at 7am"},"perks":{"ar":"لعبة البحث عن أبو الهول للأطفال ومركب الشمس في المتحف الكبير","en":"The kids Sphinx-spotting game and the solar boat at the Grand Museum"}}'::jsonb,'{"days":[{"day":1,"title":"الأهرامات بمرشد خاص للعائلة","places":["أهرامات الجيزة","أبو الهول","ركوب الجمل حول الهضبة"],"notes":"مرشد أطفال خاص وسيارة عائلية مكيفة طوال اليوم."},{"day":2,"title":"المتحف الكبير وجناح عائلي","places":["المتحف المصري الكبير","قاعة توت عنخ آمون","مطعم عائلي راقٍ"],"notes":"جناح عائلي في فندق قريب مع نادٍ للأطفال."}],"costs":{"flights":25,"hotels":374,"food":20,"transport":9,"places":13,"total":441},"stay":{"ar":"Marriott Mena House — الأطفال يستيقظون على منظر الهرم","en":"Marriott Mena House — the kids wake up to the pyramid"},"move":{"ar":"فان خاص بسائق ومرشد عائلي طوال اليومين","en":"A private van with driver and family guide for both days"},"perks":{"ar":"فطور في الحديقة قبل زحام الجروبات وورشة هيروغليفية خاصة للأطفال","en":"Breakfast in the garden before the tour groups and a private kids hieroglyph workshop"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/cairo.jpg','{}',892,6,4.4,17,'2025-05-22 10:00:00+00'),
('10000000-0000-0000-0000-000000000003','77777777-7777-7777-7777-777777777777','MV','المالديف بميزانية أذكى: جزيرة محلية + منتجع ليومين','Maldives the smart way: a local island + two resort nights','في المالديف يختفي الضجيج تماماً، ويبقى صوت الموج ولون البحر الذي يتغير من الفيروزي إلى الأزرق العميق. نزلت في فيلا فوق الماء، واستيقظت كل صباح على أسماكٍ تسبح تحت قدمي. جرّبت الغطس مع السلاحف، وأكلت سمكاً مشوياً على الشاطئ عند الغروب. إنها وجهة غالية، لكن يوماً واحداً فيها يعلّمك أن البطء نفسه نوعٌ من الرفاهية.

💡 نصيحة ذهبية: قارب مافوشي السريع العام: ٣٥ دقيقة بـ ٢٥ دولارًا فقط. — 🗓️ أفضل وقت للزيارة: الشتاء — ديسمبر إلى فبراير — ⚠️ خطأ يجب تجنبه: لا تسافر دون تعبئة نموذج IMUGA إلكترونيًا قبل الرحلة — إلزامي.','In the Maldives the noise disappears and only the waves remain. I stayed in an overwater villa, snorkelled with turtles, and ate grilled fish on the beach at sunset. One day there teaches you that slowness itself is a luxury.

💡 Golden tip: The public speedboat to Maafushi: 35 minutes for just $25. — 🗓️ Best time to visit: Winter — December to February — ⚠️ Mistake to avoid: Never fly before filling the IMUGA form online — it is mandatory.','couple','winter',7,'luxury',1618,7630,'{"days":[{"day":1,"title":"الوصول إلى الجزيرة المحلية","places":["جزيرة مافوشي","شاطئ بيكيني","مقهى محلي"],"notes":"عبّارة عامة من ماليه وبيت ضيافة على الشاطئ."},{"day":2,"title":"الغطس مع السلاحف","places":["شعاب مرجانية","نقطة السلاحف","شاطئ رملي"],"notes":"رحلة غطس جماعية بمعدات مستأجرة."},{"day":3,"title":"رحلة إلى بنك رملي","places":["بنك رملي","بحيرة فيروزية","نقطة غطس"],"notes":"رحلة قارب جماعية مع غداء بسيط على القارب."},{"day":4,"title":"يوم بطيء وسمك مشوي","places":["شاطئ الجزيرة","مطعم شاطئي","سوق محلي"],"notes":"سمك مشوي على الشاطئ عند الغروب."},{"day":5,"title":"غطس شعاب بانانا المرجانية","places":["شعاب بانانا المرجانية","شاطئ بيكيني","مقهى محلي"],"notes":"رحلة غطس جماعية إلى أشهر شعاب مافوشي، ثم غداء سمك مشوي على الشاطئ."},{"day":6,"title":"مافوشي على مهل: سوق الجزيرة ومقاهي الشاطئ","places":["شاطئ بيكيني","سوق مافوشي المحلي","مقاهي الشاطئ"],"notes":"يوم بطيء بلا قارب: سباحة من الشاطئ، وسوق محلي، وسمك مشوي عند الغروب."},{"day":7,"title":"وداع مافوشي: سباحة أخيرة وقارب سريع إلى ماليه","places":["شاطئ بيكيني","ميناء العبّارات","مطار ماليه"],"notes":"سباحة صباحية أخيرة ثم القارب السريع العام (٣٥ دقيقة، ٢٥ دولارًا) إلى ماليه."}],"costs":{"flights":890,"hotels":518,"food":105,"transport":53,"places":52,"total":1618},"stay":{"ar":"Arena Beach Hotel أو Kaani Palm Beach — جزيرة مافوشي المحلية","en":"Arena Beach Hotel or Kaani Palm Beach — local island Maafushi"},"move":{"ar":"Qatar Airways اقتصادية + قارب سريع عام إلى مافوشي","en":"Qatar Airways economy + public speedboat to Maafushi"},"perks":{"ar":"إلغاء ليالي المنتجع خفّض التكلفة للنصف تقريبًا — البحر والرمال نفسها","en":"Dropping the resort nights cut the cost almost in half — same sea, same sand"}}'::jsonb,'{"days":[{"day":1,"title":"الوصول بالطائرة المائية إلى الفيلا","places":["فيلا فوق الماء","شاطئ خاص","مطعم المنتجع"],"notes":"نقل بالطائرة المائية واستقبال خاص على الرصيف."},{"day":2,"title":"الغطس مع السلاحف بمرشد خاص","places":["شعاب مرجانية","نقطة السلاحف","بحيرة المنتجع"],"notes":"مرشد غطس خاص وقارب خاص طوال اليوم."},{"day":3,"title":"رحلة دولفين وبنك رملي خاص","places":["بنك رملي خاص","نقطة الدلافين","شاطئ خاص"],"notes":"يخت خاص مع غداء فاخر على الرمال البيضاء."},{"day":4,"title":"سبا وغروب مع سمك مشوي","places":["سبا المنتجع","شاطئ الغروب","مطعم شاطئي فاخر"],"notes":"جلسة سبا ثم عشاء سمك مشوي على الشاطئ."},{"day":5,"title":"يوم في الفيلا المائية: أسماك تحت قدميك","places":["فيلا فوق الماء","البحيرة الفيروزية","شاطئ خاص"],"notes":"إفطار عائم في الفيلا وسباحة مباشرة من الشرفة، حيث تسبح الأسماك تحت قدميك كل صباح."},{"day":6,"title":"يوم في مرافق المنتجع: البحيرة والشاطئ الخاص","places":["البحيرة الفيروزية","شاطئ خاص","مطعم المنتجع"],"notes":"يوم بلا برنامج في المنتجع: سباحة في البحيرة، وشاطئ خاص، وعشاء في مطعم المنتجع."},{"day":7,"title":"وداع المنتجع: طائرة مائية إلى ماليه","places":["صالة المنتجع","طائرة مائية","مطار ماليه"],"notes":"إفطار أخير في الفيلا ثم الطائرة المائية إلى ماليه."}],"costs":{"flights":2100,"hotels":4550,"food":499,"transport":214,"places":267,"total":7630},"stay":{"ar":"Sun Siyam Iru Veli أو Hurawalhi — فيلا مائية فوق الماء","en":"Sun Siyam Iru Veli or Hurawalhi — overwater villa"},"move":{"ar":"Qatar Airways درجة رجال الأعمال + طائرة بحرية إلى المنتجع","en":"Qatar Airways business class + seaplane to the resort"},"perks":{"ar":"ليلتان في الجزيرة المحلية للتجربة الحقيقية ثم الفيلا المائية للذروة","en":"Two local-island nights for the real experience, then the overwater villa for the peak"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/maldives.jpg','{}',1751,0,4.8,31,'2025-06-15 10:00:00+00'),
('10000000-0000-0000-0000-000000000004','22222222-2222-2222-2222-222222222222','FR','باريس لشخصين: ٥ أيام رومانسية بدون إفلاس','Paris for two: 5 romantic days without going broke','باريس مدينة تُمشى ولا تُركب، فكل شارعٍ فيها لوحة. في اليوم الأول صعدت برج إيفل عند الغروب، وفي الثاني ضعت عمداً في أزقة مونمارتر وأكلت الكرواسون من مخبزٍ صغير لا يعرفه السياح. أما اليوم الثالث فكان للفن: اللوفر صباحاً، ثم قهوة على ضفاف السين. نصيحتي: اشتروا تذاكر المتاحف مسبقاً، واتركوا مساءً واحداً بلا خطة، فباريس تكافئ من يتجول بلا هدف.

💡 نصيحة ذهبية: اسكن في الدائرة ١١ بدل الشانزليزيه، واحجز البرج قبل شهرين. — 🗓️ أفضل وقت للزيارة: الربيع — أبريل ومايو — ⚠️ خطأ يجب تجنبه: لا تنتظر الصيف لحجز موعد الشنغن — المواعيد تمتلئ بسرعة.','Paris is a city to walk, not ride. Eiffel Tower at sunset, getting happily lost in Montmartre, the Louvre in the morning and coffee on the Seine. Buy museum tickets in advance — and leave one evening unplanned.

💡 Golden tip: Stay in the 11th instead of the Champs-Élysées, and book the tower two months ahead. — 🗓️ Best time to visit: Spring — April and May — ⚠️ Mistake to avoid: Do not wait for summer to book a Schengen appointment — slots fill fast.','couple','spring',5,'mixed',1047,5397,'{"days":[{"day":1,"title":"برج إيفل عند الغروب","places":["برج إيفل","تروكاديرو","شان دو مارس"],"notes":"تذكرة مسبقة وصعود عند الغروب، وعشاء خفيف من مخبز."},{"day":2,"title":"التجول في مونمارتر","places":["مونمارتر","كنيسة الساكري كور","مخبز محلي"],"notes":"كرواسون من مخبز صغير وجولة سيراً في الأزقة."},{"day":3,"title":"اللوفر وقهوة على السين","places":["متحف اللوفر","ضفاف السين","حي اللاتين"],"notes":"اشتروا تذاكر المتاحف مسبقاً واتركوا المساء بلا خطة."},{"day":4,"title":"حي الباستيل ولو ماريه","places":["ساحة الباستيل","حي لو ماريه","مخبز محلي"],"notes":"تجولوا سيراً من الباستيل إلى لو ماريه، وفطور من مخبز محلي وغداء من مطبخ الشقة."},{"day":5,"title":"وداع باريس: قهوة أخيرة على السين","places":["ضفاف السين","كاتدرائية نوتردام","مقهى على السين"],"notes":"قهوة صباحية أخيرة على ضفاف السين ومرور على نوتردام قبل التوجه إلى المطار."}],"costs":{"flights":227,"hotels":605,"food":118,"transport":43,"places":54,"total":1047},"stay":{"ar":"Citadines Bastille (شقة فندقية) أو Ibis Paris Bastille — الدائرة ١١","en":"Citadines Bastille aparthotel or Ibis Paris Bastille — the 11th"},"move":{"ar":"طيران منخفض التكلفة بترانزيت واحد — القاهرة إلى باريس","en":"Low-cost flight with one stop — Cairo to Paris"},"perks":{"ar":"مطبخ الشقة وفّر فطورًا وعشاءً خفيفًا يوميًا، والبرج من الحديقة مجانًا","en":"The apartment kitchen saved a daily breakfast and light dinner; the tower from the garden is free"}}'::jsonb,'{"days":[{"day":1,"title":"برج إيفل وعشاء فاخر","places":["برج إيفل","مطعم في البرج","تروكاديرو"],"notes":"حجز مسبق وعشاء فاخر بإطلالة على باريس."},{"day":2,"title":"مونمارتر بمرشد خاص","places":["مونمارتر","كنيسة الساكري كور","مطعم فرنسي راقٍ"],"notes":"مرشد خاص وسيارة مع سائق طوال اليوم."},{"day":3,"title":"اللوفر وقهوة على السين","places":["متحف اللوفر","جولة نهرية خاصة","ضفاف السين"],"notes":"دخول سريع للوفر ثم جولة نهرية خاصة عند الغروب."},{"day":4,"title":"لو ماريه وعشاء ميشلان","places":["حي لو ماريه","مطعم ميشلان","مقهى في لو ماريه"],"notes":"عشاء ميشلان محجوز قبل شهرين، وجولة في لو ماريه تبدأ من الفندق."},{"day":5,"title":"وداع باريس: إفطار في لو ماريه ونقل خاص إلى شارل ديغول","places":["حي لو ماريه","قوس النصر","مطار شارل ديغول"],"notes":"إفطار أخير قرب الفندق ثم نقل خاص إلى المطار."}],"costs":{"flights":1242,"hotels":3265,"food":425,"transport":121,"places":344,"total":5397},"stay":{"ar":"Le Pavillon de la Reine في لو ماريه أو Hôtel Le Meurice","en":"Le Pavillon de la Reine in Le Marais or Hôtel Le Meurice"},"move":{"ar":"Air France درجة رجال الأعمال — القاهرة إلى شارل ديغول مباشرة","en":"Air France business class — Cairo to Charles de Gaulle, direct"},"perks":{"ar":"عشاءان ميشلان محجوزان قبل الرحلة بشهرين وجولة خاصة في اللوفر","en":"Two Michelin dinners booked two months ahead and a private Louvre tour"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/paris.jpg','{}',1490,0,4.6,19,'2025-04-08 10:00:00+00'),
('10000000-0000-0000-0000-000000000005','22222222-2222-2222-2222-222222222222','TR','إسطنبول مع العائلة: ٦ أيام بين آيا صوفيا والبوسفور','Istanbul with family: 6 days between Hagia Sophia and the Bosphorus','إسطنبول مدينة تقف بقدمٍ في أوروبا وأخرى في آسيا، وتشعر بذلك في كل خطوة. بدأت في السلطان أحمد: آيا صوفيا والجامع الأزرق، ثم عبرت البوسفور بالعبّارة لأشرب الشاي في الجانب الآسيوي. في المساء أكلت سمكاً في أمينونو، وسمعت الأذان يختلط بصوت النوارس. كمرشدٍ أعيش هنا، أقول لزائري: لا تستعجلوا إسطنبول، فهي مدينة تُروى على مهل.

💡 نصيحة ذهبية: احجز الطيران قبل ٤٥ يومًا — السعر أقل بنحو الثلث. — 🗓️ أفضل وقت للزيارة: الربيع — أبريل ومايو — ⚠️ خطأ يجب تجنبه: لا تحجز قبل التحقق من شروط التأشيرة الإلكترونية الحالية — فهي تتغير.','Istanbul stands with one foot in Europe and one in Asia. Sultanahmet in the morning, the ferry across the Bosphorus for tea on the Asian side, fish in Eminönü at dusk. Do not rush Istanbul — it is a city told slowly.

💡 Golden tip: Book the flight 45 days ahead — about a third cheaper. — 🗓️ Best time to visit: Spring — April and May — ⚠️ Mistake to avoid: Do not book before re-checking current e-Visa conditions — they change.','family','spring',6,'mixed',896,2815,'{"days":[{"day":1,"title":"السلطان أحمد: آيا صوفيا والجامع الأزرق","places":["آيا صوفيا","الجامع الأزرق","ميدان السلطان أحمد"],"notes":"بطاقة مواصلات وجولة سيراً بين المعالم."},{"day":2,"title":"البازار الكبير وأمينونو","places":["البازار الكبير","سوق التوابل","أمينونو"],"notes":"سمك مشوي في أمينونو وشاي على البوسفور."},{"day":3,"title":"عبّارة إلى الجانب الآسيوي","places":["عبّارة البوسفور","أوسكودار","كاديكوي"],"notes":"شاي في الجانب الآسيوي وجولة في أسواق كاديكوي."},{"day":4,"title":"قصر توب كابي وجامع سليمانية","places":["قصر توب كابي","جامع سليمانية","جسر غلطة"],"notes":"جولة في القصر ثم غروب من جسر غلطة."},{"day":5,"title":"نزهة عائلية في حديقة غولهانه","places":["حديقة غولهانه","ميدان السلطان أحمد","مقهى تركي"],"notes":"نزهة مجانية في حديقة غولهانه وشاي تركي بعد الظهر."},{"day":6,"title":"وداع إسطنبول: سمك أخير في أمينونو","places":["أمينونو","جسر غلطة","مطار صبيحة كوكجن"],"notes":"سمك مشوي أخير في أمينونو ثم ترام ومترو بـ Istanbulkart إلى مطار صبيحة."}],"costs":{"flights":284,"hotels":480,"food":69,"transport":25,"places":38,"total":896},"stay":{"ar":"Hotel Amira Istanbul أو شقة عائلية بمطبخ في السلطان أحمد","en":"Hotel Amira Istanbul or a Sultanahmet family apartment with a kitchen"},"move":{"ar":"Pegasus — القاهرة إلى صبيحة كوكجن (حجز قبل ٦٠ يومًا) + ترام ومترو بـ Istanbulkart","en":"Pegasus — Cairo to Sabiha Gökçen (booked 60 days ahead) + tram and metro on Istanbulkart"},"perks":{"ar":"عبّارة البوسفور العامة بسعر رمزي ونزهة مجانية في حديقة غولهانه","en":"The public Bosphorus ferry for a token fare and a free picnic in Gülhane Park"}}'::jsonb,'{"days":[{"day":1,"title":"السلطان أحمد بمرشد خاص","places":["آيا صوفيا","الجامع الأزرق","قصر توب كابي"],"notes":"مرشد خاص وسيارة مع سائق من الفندق."},{"day":2,"title":"البازار وأمينونو برفاهية","places":["البازار الكبير","سوق التوابل","مطعم سمك فاخر في أمينونو"],"notes":"تسوق بمرافقة مرشد ثم عشاء سمك على البوسفور."},{"day":3,"title":"البوسفور بيخت خاص","places":["يخت خاص في البوسفور","أوسكودار","كاديكوي"],"notes":"جولة يخت خاصة مع شاي تركي على السطح."},{"day":4,"title":"حمام تركي وجامع سليمانية","places":["حمام تركي تاريخي","جامع سليمانية","مطعم فاخر على البوسفور"],"notes":"جلسة حمام ثم عشاء بإطلالة على البوسفور."},{"day":5,"title":"برج غلطة وحي كاراكوي","places":["برج غلطة","جسر غلطة","حي كاراكوي"],"notes":"صعود برج غلطة بإطلالة بانورامية ثم جولة في كاراكوي بمرشد خاص."},{"day":6,"title":"وداع إسطنبول: عشاء أخير على البوسفور","places":["مطعم فاخر على البوسفور","جسر غلطة","مطار إسطنبول الجديد"],"notes":"عشاء وداع أخير بإطلالة على البوسفور ثم نقل خاص إلى المطار الجديد."}],"costs":{"flights":841,"hotels":1572,"food":195,"transport":61,"places":146,"total":2815},"stay":{"ar":"White House Hotel Istanbul أو Four Seasons Sultanahmet","en":"White House Hotel Istanbul or Four Seasons Sultanahmet"},"move":{"ar":"Turkish Airlines درجة رجال الأعمال — مطار إسطنبول الجديد + استقبال خاص","en":"Turkish Airlines business class — new Istanbul Airport + private pickup"},"perks":{"ar":"يخت خاص في البوسفور عند الغروب وقصر توبكابي بمرشد خاص ودخول بدون طابور","en":"A private Bosphorus yacht at sunset and Topkapi Palace with a private guide, skip-the-line"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/istanbul.jpg','{}',1284,6,4.7,27,'2025-09-14 10:00:00+00'),
('10000000-0000-0000-0000-000000000006','33333333-3333-3333-3333-333333333333','TR','إسطنبول بـ٥٠ دولارًا في اليوم: دليل الشباب الاقتصادي','Istanbul on $50 a day: the budget youth guide','سافرت إلى إسطنبول بميزانية ضيقة، واكتشفت أن المدينة كريمة مع من يحسن التخطيط. سكنت في بيت ضيافة صغير في بيوغلو، وأكلت من عربات الشارع: سميت وبوريك ولحم بعجين. استخدمت بطاقة المواصلات، ومشيت كثيراً، ودخلت المساجد والأسواق مجاناً. أجمل لحظة كانت مجانية تماماً: غروب الشمس من تلة بيير لوتي. إسطنبول لا تحتاج مالاً كثيراً، بل فضولاً كثيراً.

💡 نصيحة ذهبية: مطار صبيحة أرخص غالبًا من المطار الجديد، وبطاقة Istanbulkart ضرورية لكل المواصلات. — 🗓️ أفضل وقت للزيارة: الصيف — يونيو إلى أغسطس — ⚠️ خطأ يجب تجنبه: لا وجبة فوق ٢٥٠ ليرة — قاعدة الرحلة الاقتصادية التي التزمت بها.','I travelled to Istanbul on a tight budget and found the city generous to planners: a small guesthouse in Beyoğlu, street food, a transport card, and free mosques and markets. The best moment cost nothing — sunset from Pierre Loti hill.

💡 Golden tip: Sabiha Airport is usually cheaper than the new airport, and an Istanbulkart is essential. — 🗓️ Best time to visit: Summer — June to August — ⚠️ Mistake to avoid: No meal over 250 lira — the budget rule I actually kept.','youth','summer',5,'economy',459,2129,'{"days":[{"day":1,"title":"بيوغلو وشارع الاستقلال","places":["شارع الاستقلال","برج غلطة","بيوغلو"],"notes":"سكن في بيت ضيافة صغير وأكل من عربات الشارع."},{"day":2,"title":"المساجد والأسواق مجاناً","places":["الجامع الأزرق","آيا صوفيا","البازار الكبير"],"notes":"دخول المساجد والأسواق مجاني، وسميت وبوريك للغداء."},{"day":3,"title":"غروب بيير لوتي","places":["تلة بيير لوتي","التلفريك","خليج القرن الذهبي"],"notes":"أجمل لحظة مجانية: غروب الشمس من تلة بيير لوتي."},{"day":4,"title":"برج غلطة فجراً وأسواق كاديكوي","places":["برج غلطة","كاديكوي","أسواق كاديكوي"],"notes":"برج غلطة فجرًا بدون طوابير، ثم عبّارة إلى كاديكوي وأكل شارع بلا وجبة فوق ٢٥٠ ليرة."},{"day":5,"title":"وداع إسطنبول: سميت أخير ومترو إلى صبيحة","places":["شارع الاستقلال","عربة سميت","مطار صبيحة كوكجن"],"notes":"سميت وبوريك أخير من عربة شارع ثم مترو وبطاقة Istanbulkart إلى مطار صبيحة."}],"costs":{"flights":284,"hotels":100,"food":43,"transport":18,"places":14,"total":459},"stay":{"ar":"Hush Hostel Kadıköy أو Cheers Hostel Sultanahmet (سرير)","en":"Hush Hostel Kadıköy or Cheers Hostel Sultanahmet (bed)"},"move":{"ar":"Pegasus — القاهرة إلى صبيحة كوكجن + مترو وبطاقة Istanbulkart","en":"Pegasus — Cairo to Sabiha Gökçen + metro and an Istanbulkart"},"perks":{"ar":"حفلات أسطح كاديكوي وبرج غلطة فجرًا بدون طوابير — بلا وجبة فوق ٢٥٠ ليرة","en":"Kadıköy rooftop nights and Galata Tower at dawn with no queues — no meal over 250 lira"}}'::jsonb,'{"days":[{"day":1,"title":"بيوغلو بفندق بوتيك","places":["شارع الاستقلال","برج غلطة","فندق بوتيك في بيوغلو"],"notes":"جناح في فندق بوتيك وعشاء في مطعم راقٍ."},{"day":2,"title":"المعالم التاريخية بمرشد خاص","places":["آيا صوفيا","الجامع الأزرق","البازار الكبير"],"notes":"مرشد خاص وسيارة مع سائق طوال اليوم."},{"day":3,"title":"بيير لوتي وغروب من التلة","places":["تلة بيير لوتي","التلفريك","خليج القرن الذهبي"],"notes":"غروب من التلة ثم عشاء فاخر على البوسفور."},{"day":4,"title":"حمّام حريم السلطان ويخت غروب من كاديكوي","places":["حمّام حريم السلطان","كاديكوي","يخت غروب"],"notes":"جلسة مسائية في الحمّام ثم يخت غروب من كاديكوي — بلا طوابير وبلا عدّ ليرات."},{"day":5,"title":"وداع إسطنبول: إفطار في بشيكتاش ونقل خاص","places":["بشيكتاش","مطعم في بشيكتاش","مطار إسطنبول الجديد"],"notes":"إفطار أخير في بشيكتاش قرب الفندق ثم نقل خاص إلى المطار الجديد."}],"costs":{"flights":754,"hotels":1100,"food":130,"transport":58,"places":87,"total":2129},"stay":{"ar":"10 Karaköy Istanbul أو W Istanbul — بشيكتاش","en":"10 Karaköy Istanbul or W Istanbul — Beşiktaş"},"move":{"ar":"Turkish Airlines درجة رجال الأعمال — مطار إسطنبول الجديد + نقل خاص","en":"Turkish Airlines business class — new Istanbul Airport + private transfer"},"perks":{"ar":"حمّام حريم السلطان بجلسة مسائية ويخت غروب من كاديكوي — بلا طوابير وبلا عدّ ليرات","en":"An evening Hürrem Sultan Hamamı session and a sunset yacht from Kadıköy — no queues, no counting lira"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/istanbul.jpg','{}',540,0,4.5,14,'2026-01-18 10:00:00+00'),
('10000000-0000-0000-0000-000000000007','66666666-6666-6666-6666-666666666666','GR','سانتوريني كما يعرفها اليونانيون: قرى بعيدًا عن زحام أويا','Santorini the Greek way: villages beyond the Oia crowds','سانتوريني ليست جزيرة، بل حلمٌ أبيض وأزرق يطفو على البحر. وصلت أويا قبل الغروب بساعتين، ووجدت مكاناً صغيراً على الدرجات الحجرية، وشاهدت الشمس تغرق في بحر إيجه بينما صفق الناس من حولي. في الصباح سبحت في الشاطئ الأحمر، وأكلت طماطم كفتيدس في قرية صغيرة بعيدة عن الزحام. نصيحتي: تجنبوا أويا وقت الغروب إن كرهتم الزحام، واذهبوا إلى إيميروفيجلي بدلاً منها.

💡 نصيحة ذهبية: العبّارة البطيئة عند الفجر أرخص وأجمل عند دخول الكالديرا. — 🗓️ أفضل وقت للزيارة: الصيف — يونيو إلى سبتمبر — ⚠️ خطأ يجب تجنبه: لا تسكن في أويا إن أردت التوفير — القرى الهادئة أرخص بكثير.','Santorini is a white-and-blue dream floating on the sea. I watched the sun sink into the Aegean from Oia, swam at Red Beach, and ate tomato fritters in a quiet village. If you dislike crowds at sunset, go to Imerovigli instead.

💡 Golden tip: The slow dawn ferry is cheaper and magical entering the caldera. — 🗓️ Best time to visit: Summer — June to September — ⚠️ Mistake to avoid: Do not stay in Oia if you want to save — the quiet villages cost far less.','couple','summer',4,'luxury',523,3184,'{"days":[{"day":1,"title":"غروب أويا","places":["أويا","درجات أويا الحجرية","قلعة أويا"],"notes":"وصول قبل الغروب بساعتين وحجز مكان على الدرجات."},{"day":2,"title":"الشاطئ الأحمر","places":["الشاطئ الأحمر","شاطئ كاماري","قرية أكروتيري"],"notes":"سباحة صباحية ثم غداء في تافيرنا محلية."},{"day":3,"title":"قرية هادئة وطماطم كفتيدس","places":["قرية ميغالوخوري","مطعم محلي","مزارع الكروم"],"notes":"طماطم كفتيدس بعيداً عن الزحام."},{"day":4,"title":"إيميروفيجلي ووداع","places":["إيميروفيجلي","طريق الكالديرا","مطعم بإطلالة"],"notes":"غروب هادئ من إيميروفيجلي بدلاً من زحام أويا."}],"costs":{"flights":59,"hotels":324,"food":76,"transport":32,"places":32,"total":523},"stay":{"ar":"Caveland Hostel (كهف محوّل) أو Villa Manos — كارتيرادوس","en":"Caveland Hostel (a converted cave) or Villa Manos — Karterados"},"move":{"ar":"عبّارة بطيئة من بيرايوس (مقعد سطح) + باصات KTEL المحلية","en":"Slow ferry from Piraeus (deck seat) + KTEL local buses"},"perks":{"ar":"النوم خارج أويا وفيرا خفّض سعر الليلة إلى الثلث، والباص يوصلك كل مكان","en":"Sleeping outside Oia and Fira cut the nightly rate to a third; the bus reaches everywhere"}}'::jsonb,'{"days":[{"day":1,"title":"غروب أويا من جناح الكالديرا","places":["جناح على الكالديرا في أويا","قلعة أويا","مطعم فاخر"],"notes":"شرفة خاصة للغروب وعشاء فاخر بإطلالة على بحر إيجه."},{"day":2,"title":"الشاطئ الأحمر بيخت خاص","places":["الشاطئ الأحمر","يخت خاص","الشاطئ الأبيض"],"notes":"يخت خاص مع سباحة وغداء على متن اليخت."},{"day":3,"title":"قرى وكروم سانتوريني","places":["قرية ميغالوخوري","مصنع نبيذ","مطعم فاخر"],"notes":"تذوق نبيذ في الكروم ثم عشاء طماطم كفتيدس راقٍ."},{"day":4,"title":"إيميروفيجلي وسبا","places":["إيميروفيجلي","سبا الفندق","مطعم على الكالديرا"],"notes":"جلسة سبا ثم غروب أخير من إيميروفيجلي."}],"costs":{"flights":184,"hotels":2504,"food":238,"transport":89,"places":169,"total":3184},"stay":{"ar":"Canaves Oia Suites أو Mystique — جناح كهفي بإطلالة الكالديرا","en":"Canaves Oia Suites or Mystique — a cave suite over the caldera"},"move":{"ar":"طيران داخلي من أثينا + نقل خاص إلى الفندق","en":"Domestic flight from Athens + private hotel transfer"},"perks":{"ar":"إطلالة الكالديرا من غرفتك وغروب بلا مئات الهواتف حولك وكاتاماران خاص","en":"The caldera view from your room, a sunset without hundreds of phones, and a private catamaran"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/santorini.jpg','{}',1122,0,4.7,22,'2025-07-20 10:00:00+00'),
('10000000-0000-0000-0000-000000000008','77777777-7777-7777-7777-777777777777','AE','دبي للشباب: برج خليفة وسفاري وسهر في ٥ أيام','Dubai for youth: Burj Khalifa, safari and nightlife in 5 days','دبي مدينة لا تعرف كلمة مستحيل. صعدت برج خليفة عند الفجر، فرأيت الصحراء والبحر والمدينة في مشهدٍ واحد. بعدها مشيت في دبي القديمة، حيث سوق الذهب وأبراج الرياح، فأدركت أن دبي تحفظ ماضيها كما تبني مستقبلها. في المساء أكلت في مطعمٍ لبناني على الخور، وشاهدت الأضواء تنعكس على الماء. كمرشدة أعيش هنا، أنصح زائريّ بيومٍ واحد في القديم ويومٍ في الجديد.

💡 نصيحة ذهبية: بطاقة نول الفضية تكفي للمترو والترام والباصات، والمترو يغطي أغلب المعالم. — 🗓️ أفضل وقت للزيارة: الشتاء — ديسمبر إلى فبراير — ⚠️ خطأ يجب تجنبه: لا تشترِ تذكرة البرج لوقت الغروب دون حجز مبكر في الموسم.','Dubai is a city that does not know the word impossible. Burj Khalifa at dawn, old Dubai''s gold souk and wind towers, dinner on the Creek in the evening. One day in the old city, one day in the new — that is my advice as a guide who lives here.

💡 Golden tip: A silver Nol card covers metro, tram and buses — and the metro reaches most sights. — 🗓️ Best time to visit: Winter — December to February — ⚠️ Mistake to avoid: Do not leave the sunset Burj ticket unbooked in season.','youth','winter',5,'mixed',737,3015,'{"days":[{"day":1,"title":"برج خليفة عند الفجر","places":["برج خليفة","دبي مول","نافورة دبي"],"notes":"تذكرة مسبقة للصعود عند الفجر ومترو طوال اليوم."},{"day":2,"title":"دبي القديمة","places":["سوق الذهب","حي الفهيدي","أبراج الرياح"],"notes":"عبّارة عبرة رخيصة عبر الخور وجولة سيراً في الأسواق."},{"day":3,"title":"الخور والمارينا","places":["خور دبي","مطعم لبناني على الخور","دبي مارينا"],"notes":"عشاء لبناني على الخور والأضواء تنعكس على الماء."},{"day":4,"title":"سفاري صحراوية جماعية عند الغروب","places":["صحراء دبي","الكثبان الرملية","مخيم صحراوي"],"notes":"سفاري جماعية: كثبان رملية وعشاء في المخيم، ثم عودة بالمترو."},{"day":5,"title":"نخلة جميرا ووداع دبي","places":["نخلة جميرا","شاطئ جميرا","مطار دبي"],"notes":"صباح أخير على نخلة جميرا ثم المترو إلى المطار."}],"costs":{"flights":242,"hotels":320,"food":95,"transport":40,"places":40,"total":737},"stay":{"ar":"Gevena Hotel Deira أو Citymax Hotel Bur Dubai","en":"Gevena Hotel Deira or Citymax Hotel Bur Dubai"},"move":{"ar":"Air Arabia — الرياض إلى الشارقة ثم باص إلى دبي (حجز مبكر)","en":"Air Arabia — Riyadh to Sharjah, then a bus to Dubai (booked early)"},"perks":{"ar":"النوم في ديرة والمترو بدل التاكسي وتذكرة برج خارج الذروة توفّر نحو الثلث","en":"Sleep in Deira, metro over taxis, and an off-peak Burj ticket saves about a third"}}'::jsonb,'{"days":[{"day":1,"title":"برج خليفة وجناح فاخر","places":["برج خليفة","فندق 5 نجوم","دبي مول"],"notes":"صعود خاص عند الفجر وسيارة مع سائق طوال اليوم."},{"day":2,"title":"دبي القديمة بمرشد خاص","places":["سوق الذهب","حي الفهيدي","عبّارة خاصة على الخور"],"notes":"مرشد خاص وتسوق ذهب بمرافقة خبير."},{"day":3,"title":"المارينا وعشاء على الخور","places":["دبي مارينا","يخت خاص","مطعم لبناني فاخر على الخور"],"notes":"جولة يخت خاصة ثم عشاء فاخر على الخور."},{"day":4,"title":"سفاري صحراوية خاصة عند الغروب","places":["صحراء دبي","مخيم صحراوي خاص","الكثبان الرملية"],"notes":"سفاري خاصة بسيارة خاصة: كثبان وعشاء خاص في المخيم عند الغروب."},{"day":5,"title":"وداع دبي: طابق ١٤٨ في برج خليفة","places":["برج خليفة — طابق ١٤٨","دبي مول","مطار دبي"],"notes":"صعود أخير إلى طابق ١٤٨ عند الغروب ثم نقل خاص إلى المطار."}],"costs":{"flights":925,"hotels":1385,"food":319,"transport":117,"places":269,"total":3015},"stay":{"ar":"25hours Hotel One Central أو Address Downtown بإطلالة البرج","en":"25hours Hotel One Central or Address Downtown with a Burj view"},"move":{"ar":"Emirates درجة رجال الأعمال — الرياض إلى دبي","en":"Emirates business class — Riyadh to Dubai"},"perks":{"ar":"طابق ١٤٨ في برج خليفة عند الغروب ويخت خاص وسفاري صحراوية خاصة","en":"Burj Khalifa level 148 at sunset, a private yacht and a private desert safari"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/dubai.jpg','{}',987,6,4.5,18,'2025-11-05 10:00:00+00'),
('10000000-0000-0000-0000-000000000009','55555555-5555-5555-5555-555555555555','JP','كيوتو منفردًا في الخريف: معابد بلا زحام وميزانية طالب','Solo Kyoto in autumn: crowd-free temples on a student budget','كيوتو مدينة تُسمَع قبل أن تُرى: رنين أجراس المعابد، وخطى الرهبان على الحصى، وهمس أوراق القيقب. بدأت يومي في معبد كيوميزو عند الفجر قبل الزحام، ثم مشيت في حي غيون ورأيت المايكو تعبر الشارع مسرعة. تعلمت حفل الشاي من معلمةٍ عجوز، وأدركت أن اليابانيين يحوّلون أبسط الأشياء إلى فن. كيوتو ليست للاستعجال، بل للتأمل.

💡 نصيحة ذهبية: فوشيمي إيناري عند الفجر، وبطاقة الباص اليومية أوفر وسيلة للتنقل. — 🗓️ أفضل وقت للزيارة: الخريف — نوفمبر لألوان القيقب — ⚠️ خطأ يجب تجنبه: لا تعتمد على المترو وحده داخل كيوتو — الباصات أوفر ببطاقة اليوم الواحد.','Kyoto is a city heard before it is seen: temple bells, monks'' steps on gravel, maple leaves whispering. Kiyomizu at dawn, Gion in the afternoon, a tea ceremony with an elderly teacher. Kyoto is not for rushing — it is for contemplation.

💡 Golden tip: Fushimi Inari at dawn, and the one-day bus pass is the cheapest way around. — 🗓️ Best time to visit: Autumn — November for the maples — ⚠️ Mistake to avoid: Do not rely on the subway alone in Kyoto — buses win with the day pass.','solo','autumn',4,'mixed',162,1263,'{"days":[{"day":1,"title":"معبد كيوميزو عند الفجر","places":["معبد كيوميزو","حي هيغاشياما","شارع سانيزاكا"],"notes":"ابدأوا عند الفجر قبل الزحام."},{"day":2,"title":"غابة الخيزران في أراشيياما","places":["غابة الخيزران","معبد تينريو","نهر كاتسورا"],"notes":"حافلة صباحية وجولة سيراً بين المعابد."},{"day":3,"title":"حي غيون والمايكو","places":["حي غيون","شارع هاناميكوجي","معبد ياساكا"],"notes":"تمشَّوا في غيون مساءً وقد ترون مايكو تعبر الشارع."},{"day":4,"title":"حفل الشاي وفوشيمي إيناري","places":["بيت شاي تقليدي","ضريح فوشيمي إيناري","سوق نيشيكي"],"notes":"تعلّموا حفل الشاي من معلمة محلية."}],"costs":{"flights":10,"hotels":100,"food":30,"transport":11,"places":11,"total":162},"stay":{"ar":"Piece Hostel Kyoto (سرير) — قرب محطة كيوتو","en":"Piece Hostel Kyoto (bed) — near Kyoto Station"},"move":{"ar":"باص ليلي من أوساكا / Haruka من مطار كانساي ثم باصات المدينة ببطاقة اليوم","en":"Night bus from Osaka / Haruka from Kansai Airport, then city buses on a day pass"},"perks":{"ar":"أجمل معابد كيوتو مجانية أو برسوم رمزية — والتوفير الحقيقي في النوم والأكل","en":"Kyoto finest temples are free or nearly so — the real saving is in sleep and food"}}'::jsonb,'{"days":[{"day":1,"title":"كيوميزو عند الفجر مع مرشد","places":["معبد كيوميزو","حي هيغاشياما","ريوكان فاخر"],"notes":"مرشد خاص عند الفجر وإقامة في ريوكان تقليدي."},{"day":2,"title":"أراشيياما بسيارة خاصة","places":["غابة الخيزران","معبد تينريو","مطعم كايسيكي"],"notes":"سيارة خاصة وعشاء كايسيكي تقليدي."},{"day":3,"title":"غيون وعشاء خاص","places":["حي غيون","بيت شاي خاص","شارع هاناميكوجي"],"notes":"حفل شاي خاص في بيت شاي تاريخي."},{"day":4,"title":"فوشيمي إيناري وحفل شاي","places":["ضريح فوشيمي إيناري","بيت شاي تقليدي","سوق نيشيكي"],"notes":"جولة خاصة في الضريح ثم حفل شاي مع معلمة عجوز."}],"costs":{"flights":35,"hotels":932,"food":138,"transport":44,"places":114,"total":1263},"stay":{"ar":"Ryokan Yadoya Kikokuso (ريوكان تقليدي) أو Hotel The Mitsui Kyoto","en":"Ryokan Yadoya Kikokuso (traditional ryokan) or Hotel The Mitsui Kyoto"},"move":{"ar":"شينكانسن الدرجة الخضراء (Green Car) + تاكسي خاص داخل المدينة","en":"Shinkansen Green Car + private taxis inside the city"},"perks":{"ar":"ريوكان بحديقة خاصة وحفل شاي لا يشاركك فيه أحد","en":"A ryokan with a private garden and a tea ceremony shared with no one"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/kyoto.jpg','{}',867,0,4.6,26,'2025-10-12 10:00:00+00'),
('10000000-0000-0000-0000-000000000010','33333333-3333-3333-3333-333333333333','TH','بانكوك للشباب: أكل شارع ومعابد وحياة ليلية بأقل من ٤٠ دولارًا','Bangkok for youth: street food, temples and nightlife under $40 a day','بانكوك مدينة تضرب كل حواسك دفعة واحدة: رائحة الطعام من عربات الشارع، وألوان الأسواق العائمة، وصوت التوك توك. ركبت القارب في قناة ثونبوري صباحاً، وزرت معبد وات آرون عند الغروب، وأكلت باد تاي من بائعٍ متجول كان الأفضل في حياتي. نصيحتي: تفاوضوا دائماً قبل ركوب التوك توك، واحملوا نقوداً صغيرة، واتركوا مساءً للسوق الليلي.

💡 نصيحة ذهبية: قطار المطار Airport Rail Link إلى Phaya Thai بـ ٤٥ بات فقط. — 🗓️ أفضل وقت للزيارة: الصيف — يونيو إلى أغسطس — ⚠️ خطأ يجب تجنبه: لا تركب سيارة أجرة ترفض تشغيل العداد.','Bangkok hits every sense at once: street-food smells, floating markets, tuk-tuks. A canal boat in Thonburi, Wat Arun at sunset, and the best pad thai of my life from a street vendor. Always agree the tuk-tuk price first, and save an evening for the night market.

💡 Golden tip: The Airport Rail Link to Phaya Thai costs only 45 baht. — 🗓️ Best time to visit: Summer — June to August — ⚠️ Mistake to avoid: Never take a taxi that refuses to use the meter.','youth','summer',6,'economy',536,2565,'{"days":[{"day":1,"title":"قارب في قناة ثونبوري","places":["قناة ثونبوري","الأسواق العائمة","معبد وات آرون"],"notes":"قارب جماعي صباحاً وتفاوضوا على السعر قبل الركوب."},{"day":2,"title":"القصر الكبير ووات فو","places":["القصر الكبير","معبد وات فو","سوق آموليت"],"notes":"احملوا نقوداً صغيرة وابدأوا مبكراً."},{"day":3,"title":"وات آرون عند الغروب","places":["معبد وات آرون","نهر تشاو فرايا","مطعم نهري"],"notes":"باد تاي من بائع متجول عند الغروب."},{"day":4,"title":"السوق الليلي وشارع كاو سان","places":["السوق الليلي","شارع كاو سان","عربات طعام الشارع"],"notes":"اتركوا مساءً كاملاً للسوق الليلي وأكشاك الطعام."},{"day":5,"title":"جولة أكل شارع: أكشاك ميشلان","places":["سوق تشاتوتشاك","أكشاك ميشلان","شارع كاو سان"],"notes":"أكشاك ميشلان بأقل من ٢٠٠ بات وباد تاي من بائع متجول."},{"day":6,"title":"وداع بانكوك: باد تاي أخير وقطار المطار","places":["شارع كاو سان","عربة باد تاي","قطار المطار"],"notes":"باد تاي أخير من بائع متجول ثم قطار المطار (٤٥ بات) إلى المطار."}],"costs":{"flights":362,"hotels":120,"food":27,"transport":12,"places":15,"total":536},"stay":{"ar":"Mad Monkey Hostel (سرير) أو Once Again Hostel — قرب خاو سان","en":"Mad Monkey Hostel (bed) or Once Again Hostel — near Khao San"},"move":{"ar":"Air Arabia — القاهرة إلى بانكوك عبر الشارقة + قطار المطار","en":"Air Arabia — Cairo to Bangkok via Sharjah + the airport rail link"},"perks":{"ar":"أكشاك ميشلان بأقل من ٢٠٠ بات وهوستلات نظيفة قرب خاو سان","en":"Michelin-listed stalls under 200 baht and clean hostels near Khao San"}}'::jsonb,'{"days":[{"day":1,"title":"قارب خاص في ثونبوري","places":["قارب خاص في قناة ثونبوري","الأسواق العائمة","معبد وات آرون"],"notes":"قارب طويل خاص مع مرشد وعشاء نهري."},{"day":2,"title":"القصر الكبير بمرشد خاص","places":["القصر الكبير","معبد وات فو","فندق 5 نجوم على النهر"],"notes":"مرشد خاص وسيارة مع سائق طوال اليوم."},{"day":3,"title":"وات آرون وعشاء فاخر","places":["معبد وات آرون","رحلة نهرية خاصة","مطعم فاخر على النهر"],"notes":"غروب من النهر ثم عشاء فاخر بإطلالة على وات آرون."},{"day":4,"title":"سبا والسوق الليلي","places":["سبا الفندق","السوق الليلي","مطعم فاخر"],"notes":"جلسة سبا ثم جولة تسوق خاصة في السوق الليلي."},{"day":5,"title":"أومليت Jay Fai وجولة أكل شارع","places":["كشك Jay Fai","سوق تشاتوتشاك","مطعم على النهر"],"notes":"أومليت Jay Fai الشهير من كشك الشارع — حتى فاخرًا، أفضل وجبة في الرحلة."},{"day":6,"title":"وداع بانكوك: إفطار على النهر ونقل خاص","places":["فندق ماندارين أورينتال","نهر تشاو فرايا","مطار بانكوك"],"notes":"إفطار أخير على ضفاف النهر ثم نقل خاص إلى المطار."}],"costs":{"flights":1131,"hotels":1140,"food":132,"transport":51,"places":111,"total":2565},"stay":{"ar":"ibis Bangkok Riverside أو Mandarin Oriental Bangkok","en":"ibis Bangkok Riverside or Mandarin Oriental Bangkok"},"move":{"ar":"Qatar Airways درجة رجال الأعمال — القاهرة إلى بانكوك عبر الدوحة","en":"Qatar Airways business class — Cairo to Bangkok via Doha"},"perks":{"ar":"حتى فاخرًا: أفضل وجبة كانت أومليت Jay Fai من كشك شارع — الفخامة في الراحة والحجوزات","en":"Even in luxury the best meal was Jay Fai street-stall omelette — luxury here is comfort and reservations"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/bangkok.jpg','{}',734,0,4.2,15,'2026-02-02 10:00:00+00'),
('10000000-0000-0000-0000-000000000011','44444444-4444-4444-4444-444444444444','MA','مراكش من ابنها: المدينة القديمة بلا متاهات ولا مبالغة في الأسعار','Marrakech from a local: the medina without the maze or the markups','مراكش مدينة حمراء تتلون مع الشمس، وتفوح منها رائحة الزعفران والجلد المدبوغ. دخلت ساحة جامع الفنا عند المغرب، فوجدت الحكواتي والموسيقيين وبائعي العصير في مشهدٍ لا يتكرر. في الصباح زرت حديقة ماجوريل الزرقاء، وفي المساء نمت في رياضٍ قديم سقفه من خشب الأرز. نصيحتي: تعلموا بضع كلمات بالدارجة، فهي تفتح الأبواب والقلوب معاً.

💡 نصيحة ذهبية: من المطار: باص رقم ١٩ بـ ٣٠ درهمًا أو تاكسي بسعر الكشك الرسمي. — 🗓️ أفضل وقت للزيارة: الخريف — أكتوبر ونوفمبر — ⚠️ خطأ يجب تجنبه: لا تتفاوض على سعر التاكسي داخل صالة المطار.','Marrakech is a red city that changes colour with the sun, smelling of saffron and leather. Jemaa el-Fnaa at dusk — storytellers, musicians, juice sellers — then the blue Majorelle Garden in the morning. Learn a few words of Darija; they open doors and hearts.

💡 Golden tip: From the airport: bus 19 for 30 MAD, or a taxi at the official kiosk price. — 🗓️ Best time to visit: Autumn — October and November — ⚠️ Mistake to avoid: Do not negotiate taxi fares inside the airport hall.','family','autumn',5,'mixed',465,1720,'{"days":[{"day":1,"title":"ساحة جامع الفنا عند المغرب","places":["ساحة جامع الفنا","الحكواتي","بائعو العصير"],"notes":"تعلّموا بضع كلمات بالدارجة، فهي تفتح الأبواب."},{"day":2,"title":"حديقة ماجوريل والأسواق","places":["حديقة ماجوريل","الأسواق القديمة","سوق الجلد"],"notes":"صباح في الحديقة الزرقاء ثم تجول في الأسواق."},{"day":3,"title":"قصر الباهية والكتبية","places":["قصر الباهية","جامع الكتبية","حي الملاح"],"notes":"جولة سيراً بين القصور والمساجد."},{"day":4,"title":"رياض قديم وحمام تقليدي","places":["رياض قديم","حمام تقليدي","مقهى على السطح"],"notes":"ليلة في رياض سقفه من خشب الأرز وحمام تقليدي."},{"day":5,"title":"وداع مراكش: طنجية أخيرة وباص ١٩ إلى المطار","places":["سوق المدينة القديمة","مطعم طنجية","مطار المنارة"],"notes":"طنجية أخيرة في السوق ثم باص رقم ١٩ (٣٠ درهمًا) إلى مطار المنارة."}],"costs":{"flights":85,"hotels":310,"food":37,"transport":14,"places":19,"total":465},"stay":{"ar":"Riad Goloboy — داخل المدينة القديمة","en":"Riad Goloboy — inside the medina"},"move":{"ar":"مطار المنارة + باص رقم ١٩ إلى المدينة القديمة","en":"Menara Airport + bus 19 to the medina"},"perks":{"ar":"اسأل عن السعر قبل الركوب أو الأكل وفاوض بابتسامة — نصف السعر الأول هو البداية فقط","en":"Ask the price before riding or eating and bargain with a smile — half the first price is only the start"}}'::jsonb,'{"days":[{"day":1,"title":"جامع الفنا بمرشد خاص","places":["ساحة جامع الفنا","مطعم على السطح","فندق رياض فاخر"],"notes":"عشاء على سطح مطل على الساحة مع مرشد خاص."},{"day":2,"title":"ماجوريل والأسواق برفاهية","places":["حديقة ماجوريل","الأسواق القديمة","متجر حرف يدوية"],"notes":"تسوق بمرافقة مرشد ثم سبا في الرياض."},{"day":3,"title":"قصور مراكش","places":["قصر الباهية","قصر البديع","جامع الكتبية"],"notes":"جولة خاصة في القصور وسيارة مع سائق."},{"day":4,"title":"حمام فاخر وطنجية السوق","places":["حمام فاخر","سوق المدينة القديمة","مطعم طنجية"],"notes":"جلسة حمام ثم طنجية السوق — بعض الأطباق لا نسخة أفخم منها."},{"day":5,"title":"وداع مراكش: إفطار في الرياض وسيارة خاصة","places":["رياض فاخر","ساحة جامع الفنا","مطار المنارة"],"notes":"إفطار أخير في الرياض ثم سيارة خاصة إلى مطار المنارة."}],"costs":{"flights":160,"hotels":1250,"food":140,"transport":60,"places":110,"total":1720},"stay":{"ar":"Riad Be Marrakech أو La Mamounia","en":"Riad Be Marrakech or La Mamounia"},"move":{"ar":"استقبال خاص في المطار وسيارة عائلية بسائق","en":"Private airport welcome and a family car with driver"},"perks":{"ar":"حتى فاخرًا أبقينا طنجية السوق في البرنامج — بعض الأطباق لا نسخة أفخم منها","en":"Even in luxury we kept the souk tangia — some dishes have no fancier version"}}'::jsonb,'https://sfraa-full-islamturky.vercel.app/api/img/marrakech.jpg','{}',655,0,4.6,12,'2025-08-25 10:00:00+00')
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
('20000000-0000-0000-0000-000000000001','Greece','رحلة اليونان: أثينا وسانتوريني','2027-03-15','2027-03-19',5,145000,12,7,'{"day1": "الوصول إلى أثينا وجولة الأكروبوليس", "day2": "أثينا القديمة وسوق موناستيراكي", "day3": "طيران إلى سانتوريني وجولة أويا", "day4": "شاطئ وشمس الغروب في سانتوريني", "day5": "عودة إلى أثينا والمغادرة"}'::jsonb,ARRAY['طيران داخلي','فنادق 4 نجوم','مرشد عربي','جولات يومية'],'https://sfraa-full-islamturky.vercel.app/api/img/santorini.jpg','open')
ON CONFLICT (id) DO NOTHING;

-- =============================================================== PHRASES
-- 13 original preview phrases x 15 languages (ar, en, fr, es, tr, it, de, ja, zh, ko, ru, pt, hi, th, el) = 195 builtin rows.
-- Exact preview wording; pronunciations keep their Arabic diacritics (tashkeel) verbatim.
-- Category values are the preview's own keys: greet, thanks, dir, food, price, emerg, hotel, trans.
INSERT INTO phrases (language, phrase, pronunciation_ar, meaning_ar, meaning_en, category, votes, is_builtin) VALUES
('ar','السلام عليكم','السَّلامُ عَلَيْكُم','مرحبًا — التحية الأساسية','Hello — the basic greeting','greet',214,true),
('ar','صباح الخير','صَبَاح الخَيْر','صباح الخير','Good morning','greet',168,true),
('ar','شكرًا جزيلًا','شُكْرًا جَزِيلًا','شكرًا جزيلًا','Thank you very much','thanks',197,true),
('ar','من فضلك / لو سمحت','مِن فَضْلِك / لَو سَمَحْت','من فضلك','Please / excuse me','thanks',183,true),
('ar','فين أقرب محطة مترو؟','فِين أَقْرَب مَحَطَّة مِتْرُو؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',176,true),
('ar','إزاي أروح لوسط البلد؟','إِزَّاي أَرُوح لِوَسَط البَلَد؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',141,true),
('ar','عايز أطلب من فضلك','عَايِز أَطْلُب مِن فَضْلِك','أود أن أطلب، من فضلك','I would like to order, please','food',158,true),
('ar','الحساب من فضلك','الحِسَاب مِن فَضْلِك','الحساب من فضلك','The bill, please','food',190,true),
('ar','ده بكام؟','دَه بِكَام؟','بكم هذا؟','How much is this?','price',205,true),
('ar','غالي أوي، ممكن تنزّل السعر شوية؟','غَالِي أَوِي، مُمْكِن تَنَزَّل السِّعْر شُوَيَّة؟','غالٍ جدًا، هل يمكنك تخفيض السعر قليلًا؟','Too expensive — can you lower the price a bit?','price',172,true),
('ar','النجدة! محتاج دكتور','النَّجْدَة! مِحْتَاج دُكْتُور','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',149,true),
('ar','عندي حجز','عِنْدِي حَجْز','عندي حجز','I have a reservation','hotel',133,true),
('ar','ودّيني للعنوان ده من فضلك','وَدِّينِي لِلعُنْوَان دَه مِن فَضْلِك','خذني إلى هذا العنوان من فضلك','Take me to this address, please','trans',161,true),
('en','Hello','هِلُّو','مرحبًا','Hello','greet',238,true),
('en','Good morning','جُود مُورْنِينج','صباح الخير','Good morning','greet',171,true),
('en','Thank you very much','ثَانْك يُو ڤِيرِي مَاتْش','شكرًا جزيلًا','Thank you very much','thanks',224,true),
('en','Excuse me, please','إِكْسْكْيُوز مِي، بْلِيز','عفوًا / من فضلك','Excuse me, please','thanks',186,true),
('en','Where is the nearest metro station?','وِير إِز ذَا نِيرِسْت مِتْرُو سْتِيشَن؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',203,true),
('en','How can I get to the city centre?','هَاو كَان آي جِت تُو ذَا سِيتِي سِينْتَر؟','كيف أصل إلى وسط المدينة؟','How can I get to the city centre?','dir',157,true),
('en','I would like to order, please','آي وُود لَايْك تُو أُورْدَر، بْلِيز','أود أن أطلب، من فضلك','I would like to order, please','food',169,true),
('en','The bill, please','ذَا بِل، بْلِيز','الحساب من فضلك','The bill, please','food',215,true),
('en','How much is this?','هَاو مَاتْش إِز ذِس؟','بكم هذا؟','How much is this?','price',231,true),
('en','That’s too expensive — can you make it cheaper?','ذَاتْس تُو إِكْسْبِينْسِڤ','غالٍ جدًا — هل يمكنك تخفيض السعر؟','That is too expensive — can you lower the price?','price',178,true),
('en','Help! I need a doctor','هِلْب! آي نِيد أَ دُكْتُور','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',164,true),
('en','I have a reservation','آي هَاڤ أَ رِيزِرْڤِيشَن','عندي حجز','I have a reservation','hotel',142,true),
('en','Please take me to this address','بْلِيز تِيك مِي تُو ذِس أَدْرِيس','خذني إلى هذا العنوان من فضلك','Please take me to this address','trans',188,true),
('fr','Bonjour','بُونْجُور','مرحبًا / صباح الخير','Hello / good morning','greet',286,true),
('fr','Bonsoir','بُونْسْوَار','مساء الخير','Good evening','greet',154,true),
('fr','Merci beaucoup','مِيرْسِي بُوكُو','شكرًا جزيلًا','Thank you very much','thanks',243,true),
('fr','S’il vous plaît / Excusez-moi','سِيل ڤُو بْلِيه / إِكْسْكُوزِيه مُوَا','من فضلك / عفوًا','Please / excuse me','thanks',198,true),
('fr','Où est la station de métro la plus proche ?','أُو إِيه لَا سْتَاسْيُون دُو مِيتْرُو لَا بْلُو بْرُوش؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',217,true),
('fr','Comment aller au centre-ville ?','كُومَّان أَلِّيه أُو سُونْتْر ڤِيل؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',176,true),
('fr','Je voudrais commander, s’il vous plaît','جُو ڤُودْرِيه كُومُونْدِيه، سِيل ڤُو بْلِيه','أود أن أطلب، من فضلك','I would like to order, please','food',189,true),
('fr','L’addition, s’il vous plaît','لَادِيسْيُون، سِيل ڤُو بْلِيه','الحساب من فضلك','The bill, please','food',262,true),
('fr','Combien ça coûte ?','كُومْبْيَان سَا كُوت؟','بكم هذا؟','How much does it cost?','price',229,true),
('fr','C’est trop cher, vous pouvez baisser le prix ?','سِيه تْرُو شِير، ڤُو بُوڤِيه بِيسِيه لُو بْرِي؟','غالٍ جدًا، هل يمكنك تخفيض السعر؟','Too expensive — can you lower the price?','price',201,true),
('fr','Au secours ! J’ai besoin d’un médecin','أُو سْكُور! جِيه بُزْوَان دَان مِيدْسَان','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',167,true),
('fr','J’ai une réservation','جِيه أُون رِيزِيرْڤَاسْيُون','عندي حجز','I have a reservation','hotel',158,true),
('fr','Emmenez-moi à cette adresse, s’il vous plaît','أُومْنِيه مُوَا آ سِيت أَدْرِيس، سِيل ڤُو بْلِيه','خذني إلى هذا العنوان من فضلك','Take me to this address, please','trans',184,true),
('es','Hola','أُولَا','مرحبًا','Hello','greet',259,true),
('es','Buenos días','بْوِينُوس دِيَاس','صباح الخير','Good morning','greet',183,true),
('es','Muchas gracias','مُوتْشَاس جْرَاثْيَاس','شكرًا جزيلًا','Thank you very much','thanks',236,true),
('es','Por favor / Perdón','بُور فَاڤُور / بِيرْدُون','من فضلك / عفوًا','Please / excuse me','thanks',192,true),
('es','¿Dónde está la estación de metro más cercana?','دُونْدِي إِسْتَا لَا إِسْتَاثْيُون دِي مِيتْرُو مَاس ثِيرْكَانَا؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',208,true),
('es','¿Cómo llego al centro?','كُومُو يِيجُو أَل ثِينْتْرُو؟','كيف أصل إلى وسط المدينة؟','How do I get to the centre?','dir',171,true),
('es','Quisiera pedir, por favor','كِيسْيِيرَا بِيدِير، بُور فَاڤُور','أود أن أطلب، من فضلك','I would like to order, please','food',180,true),
('es','La cuenta, por favor','لَا كْوِينْتَا، بُور فَاڤُور','الحساب من فضلك','The bill, please','food',247,true),
('es','¿Cuánto cuesta?','كْوَانْتُو كْوِيسْتَا؟','بكم هذا؟','How much does it cost?','price',226,true),
('es','Es muy caro, ¿me puede hacer un descuento?','إِس مُوي كَارُو، مِيه بْوِيدِي أَثِير أُون دِيسْكْوِينْتُو؟','غالٍ جدًا، هل يمكنك عمل تخفيض؟','Too expensive — can you give a discount?','price',195,true),
('es','¡Ayuda! Necesito un médico','أَيُودَا! نِيثِيسِيتُو أُون مِيدِيكُو','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',162,true),
('es','Tengo una reserva','تِينْجُو أُونَا رِيسِيرْڤَا','عندي حجز','I have a reservation','hotel',151,true),
('es','Lléveme a esta dirección, por favor','يِيڤِيمِي آ إِسْتَا دِيرِيكْثْيُون، بُور فَاڤُور','خذني إلى هذا العنوان من فضلك','Take me to this address, please','trans',179,true),
('tr','Merhaba','مِيرْهَابَا','مرحبًا','Hello','greet',274,true),
('tr','Günaydın','جُونْآيْدِين','صباح الخير','Good morning','greet',169,true),
('tr','Çok teşekkür ederim','تْشُوك تَشَكُّر إِدِيرِيم','شكرًا جزيلًا','Thank you very much','thanks',231,true),
('tr','Lütfen / Affedersiniz','لُوتْفَن / أَفِّيدِيرْسِينِيز','من فضلك / عفوًا','Please / excuse me','thanks',187,true),
('tr','En yakın metro istasyonu nerede?','إِن يَاكِين مِيتْرُو إِسْتَاسْيُونُو نِيرِيدِي؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',213,true),
('tr','Şehir merkezine nasıl gidebilirim?','شَهِير مِيرْكِيزِينِيه نَاسِيل جِيدِيبِيلِيرِيم؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',178,true),
('tr','Sipariş vermek istiyorum','سِيبَارِيش ڤِيرْمِك إِسْتِيُورُوم','أود أن أطلب','I would like to order','food',184,true),
('tr','Hesabı alabilir miyim?','حِسَابِي أَلَابِيلِير مِيِيم؟','الحساب من فضلك','Can I have the bill?','food',219,true),
('tr','Bu ne kadar?','بُو نِيه كَادَار؟','بكم هذا؟','How much is this?','price',252,true),
('tr','Çok pahalı, indirim yapar mısınız?','تْشُوك بَاهَالِي، إِنْدِيرِيم يَابَار مِيسِينِيز؟','غالٍ جدًا، هل يمكنك عمل تخفيض؟','Too expensive — can you give a discount?','price',238,true),
('tr','Yardım edin! Doktora ihtiyacım var','يَارْدِيم إِدِين! دُوكْتُورَا إِحْتِيَاجِيم ڤَار','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',166,true),
('tr','Rezervasyonum var','رِيزِيرْڤَاسْيُونُوم ڤَار','عندي حجز','I have a reservation','hotel',155,true),
('tr','Beni bu adrese götürür müsünüz?','بِينِي بُو أَدْرِيسِيه جُوتُورُور مُوسُونُوز؟','هل تأخذني إلى هذا العنوان؟','Can you take me to this address?','trans',191,true),
('it','Buongiorno','بُونْجُورْنُو','صباح الخير / مرحبًا','Good morning / hello','greet',248,true),
('it','Buonasera','بُونَا سِيرَا','مساء الخير','Good evening','greet',146,true),
('it','Grazie mille','جْرَاتْسْيِيه مِيلِّه','شكرًا جزيلًا','Thank you very much','thanks',229,true),
('it','Per favore / Mi scusi','بِير فَاڤُورِي / مِي سْكُوزِي','من فضلك / عفوًا','Please / excuse me','thanks',185,true),
('it','Dov’è la stazione della metro più vicina?','دُوڤِيه لَا سْتَاتْسْيُونِي دِيلَّا مِيتْرُو بْيُو ڤِيتْشِينَا؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',204,true),
('it','Come arrivo in centro?','كُومِيه أَرِّيڤُو إِن تْشِينْتْرُو؟','كيف أصل إلى وسط المدينة؟','How do I get to the centre?','dir',172,true),
('it','Vorrei ordinare, per favore','ڤُورِّي أُورْدِينَارِي، بِير فَاڤُورِي','أود أن أطلب، من فضلك','I would like to order, please','food',181,true),
('it','Il conto, per favore','إِل كُونْتُو، بِير فَاڤُورِي','الحساب من فضلك','The bill, please','food',241,true),
('it','Quanto costa?','كْوَانْتُو كُوسْتَا؟','بكم هذا؟','How much does it cost?','price',222,true),
('it','È troppo caro, può farmi uno sconto?','إِيه تْرُوبُّو كَارُو، بْوُ فَارْمِي أُونُو سْكُونْتُو؟','غالٍ جدًا، هل يمكنك عمل تخفيض؟','Too expensive — can you give a discount?','price',193,true),
('it','Aiuto! Ho bisogno di un medico','أَيُوتُو! أُو بِزُونْيُو دِي أُون مِيدِيكُو','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',159,true),
('it','Ho una prenotazione','أُو أُونَا بْرِينُوتَاتْسْيُونِي','عندي حجز','I have a reservation','hotel',150,true),
('it','Mi porti a questo indirizzo, per favore','مِي بُورْتِي آ كْوِيسْتُو إِنْدِيرِيتْسُو، بِير فَاڤُورِي','خذني إلى هذا العنوان من فضلك','Take me to this address, please','trans',177,true),
('de','Guten Tag','جُوتِن تَاج','مرحبًا / نهارك سعيد','Hello / good day','greet',207,true),
('de','Guten Morgen','جُوتِن مُورْجِن','صباح الخير','Good morning','greet',158,true),
('de','Vielen Dank','ڤِيلِن دَانْك','شكرًا جزيلًا','Thank you very much','thanks',214,true),
('de','Bitte / Entschuldigung','بِتِّه / إِنْتْشُولْدِيجُونْج','من فضلك / عفوًا','Please / excuse me','thanks',179,true),
('de','Wo ist die nächste U-Bahn-Station?','ڤُو إِسْت دِي نِيكْسْتِه أُو-بَان-شْتَاتْسْيُون؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',196,true),
('de','Wie komme ich ins Stadtzentrum?','ڤِي كُومِّه إِش إِنْس شْتَاتْتْسِينْتْرُوم؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',165,true),
('de','Ich möchte bestellen, bitte','إِش مُوشْتِه بِشْتِيلِّن، بِتِّه','أود أن أطلب، من فضلك','I would like to order, please','food',174,true),
('de','Die Rechnung, bitte','دِي رِيشْنُونْج، بِتِّه','الحساب من فضلك','The bill, please','food',203,true),
('de','Wie viel kostet das?','ڤِي ڤِيل كُوسْتِت دَاس؟','بكم هذا؟','How much does it cost?','price',211,true),
('de','Das ist zu teuer, geht es billiger?','دَاس إِسْت تُسو تُويَر، جِيت إِس بِلِّيجَر؟','غالٍ جدًا، هل يوجد أرخص؟','Too expensive — can it be cheaper?','price',182,true),
('de','Hilfe! Ich brauche einen Arzt','هِلْفِه! إِش بْرَاوْخِه آيْنِن آرْتْسْت','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',156,true),
('de','Ich habe eine Reservierung','إِش هَابِه آيْنِه رِيزِيرْڤِيرُونْج','عندي حجز','I have a reservation','hotel',144,true),
('de','Fahren Sie mich bitte zu dieser Adresse','فَارِن زِي مِش بِتِّه تُسو دِيزَر أَدْرِيسِّه','خذني إلى هذا العنوان من فضلك','Please drive me to this address','trans',168,true),
('ja','こんにちは (Konnichiwa)','كُونِّيتْشِيوَا','مرحبًا','Hello','greet',267,true),
('ja','おはようございます (Ohayō gozaimasu)','أُوهَايُو جُوزَايْمَاس','صباح الخير','Good morning','greet',188,true),
('ja','ありがとうございます (Arigatō gozaimasu)','أَرِيجَاتُو جُوزَايْمَاس','شكرًا جزيلًا','Thank you very much','thanks',244,true),
('ja','すみません (Sumimasen)','سُومِيمَاسِين','عفوًا / لو سمحت','Excuse me','thanks',236,true),
('ja','一番近い駅はどこですか？ (Ichiban chikai eki wa doko desu ka?)','إِيتْشِيبَان تْشِيكَاي إِيكِي وَا دُوكُو دِيس كَا؟','أين أقرب محطة؟','Where is the nearest station?','dir',209,true),
('ja','中心部へはどう行きますか？ (Chūshinbu e wa dō ikimasu ka?)','تْشُوشِينْبُو إِيه وَا دُو إِكِيمَاس كَا؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',173,true),
('ja','注文をお願いします (Chūmon o onegaishimasu)','تْشُومُون أُو أُونِيجَايْشِيمَاس','أود أن أطلب، من فضلك','I would like to order, please','food',196,true),
('ja','お会計をお願いします (Okaikei o onegaishimasu)','أُوكَايْكِي أُو أُونِيجَايْشِيمَاس','الحساب من فضلك','The bill, please','food',221,true),
('ja','これはいくらですか？ (Kore wa ikura desu ka?)','كُورِي وَا إِكُورَا دِيس كَا؟','بكم هذا؟','How much is this?','price',233,true),
('ja','高すぎます。安くなりますか？ (Takasugimasu. Yasuku narimasu ka?)','تَاكَاسُوجِيمَاس. يَاسُوكُو نَارِيمَاس كَا؟','غالٍ جدًا، هل يمكن تخفيضه؟','Too expensive — can it be cheaper?','price',187,true),
('ja','助けて！医者が必要です (Tasukete! Isha ga hitsuyō desu)','تَاسْكِيتِيه! إِشَا جَا هِيتْسُويُو دِيس','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',171,true),
('ja','予約があります (Yoyaku ga arimasu)','يُويَاكُو جَا أَرِيمَاس','عندي حجز','I have a reservation','hotel',163,true),
('ja','この住所までお願いします (Kono jūsho made onegaishimasu)','كُونُو جُوشُو مَادِي أُونِيجَايْشِيمَاس','إلى هذا العنوان من فضلك','To this address, please','trans',199,true),
('zh','你好 (Nǐ hǎo)','نِي هَاو','مرحبًا','Hello','greet',256,true),
('zh','早上好 (Zǎoshang hǎo)','زَاوْشَانْج هَاو','صباح الخير','Good morning','greet',174,true),
('zh','非常感谢 (Fēicháng gǎnxiè)','فِيتْشَانْج جَانْشْيِيه','شكرًا جزيلًا','Thank you very much','thanks',218,true),
('zh','请 / 不好意思 (Qǐng / Bù hǎoyìsi)','تْشِينْج / بُو هَاو يِيسِي','من فضلك / عفوًا','Please / excuse me','thanks',181,true),
('zh','最近的地铁站在哪里？ (Zuìjìn de dìtiě zhàn zài nǎlǐ?)','زْوِيجِين دِي دِيتْيِيه جَان زَاي نَالِي؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',202,true),
('zh','去市中心怎么走？ (Qù shì zhōngxīn zěnme zǒu?)','تْشُو شِي جُونْجْشِين زِينْمِه زُو؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',169,true),
('zh','我想点菜 (Wǒ xiǎng diǎn cài)','وُو شْيَانْج دِيَان تْسَاي','أود أن أطلب الطعام','I would like to order food','food',186,true),
('zh','买单 (Mǎidān)','مَاي دَان','الحساب من فضلك','The bill, please','food',228,true),
('zh','这个多少钱？ (Zhège duōshǎo qián?)','جِجِه دُووْشَاو تْشِيَان؟','بكم هذا؟','How much is this?','price',237,true),
('zh','太贵了，便宜一点吧 (Tài guì le, piányi yìdiǎn ba)','تَاي جْوِي لَه، بِيَان يِي يِي دِيَان بَا','غالٍ جدًا، خفّض السعر قليلًا','Too expensive — a bit cheaper, please','price',224,true),
('zh','救命！我需要医生 (Jiùmìng! Wǒ xūyào yīshēng)','جْيُو مِينْج! وُو شُويَاو يِيشِينْج','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',165,true),
('zh','我有预订 (Wǒ yǒu yùdìng)','وُو يُو يُودِينْج','عندي حجز','I have a reservation','hotel',152,true),
('zh','请带我去这个地址 (Qǐng dài wǒ qù zhège dìzhǐ)','تْشِينْج دَاي وُو تْشُو جِجِه دِيجِي','خذني إلى هذا العنوان من فضلك','Please take me to this address','trans',183,true),
('ko','안녕하세요 (Annyeonghaseyo)','أَنْيُونْج هَاسِي يُو','مرحبًا','Hello','greet',249,true),
('ko','좋은 아침입니다 (Joeun achimimnida)','جُوهُون أَتْشِيم إِمْنِيدَا','صباح الخير','Good morning','greet',167,true),
('ko','정말 감사합니다 (Jeongmal gamsahamnida)','جُونْجْمَال جَامْسَاهَامْنِيدَا','شكرًا جزيلًا','Thank you very much','thanks',226,true),
('ko','저기요 / 실례합니다 (Jeogiyo / Sillyehamnida)','جُوجِي يُو / شِيلْيِيه هَامْنِيدَا','لو سمحت / عفوًا','Excuse me','thanks',189,true),
('ko','가장 가까운 지하철역이 어디예요? (Gajang gakkaun jihacheol yeogi eodiyeyo?)','كَاجَانْج كَاكَّاوْن جِيهَاتْشُول يُوجِي أُودِي يِي يُو؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',198,true),
('ko','시내 중심까지 어떻게 가요? (Sinae jungsimkkaji eotteoke gayo?)','شِينِيه جُونْجْشِيم كَاجِي أُتُّوكِيه كَايُو؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',164,true),
('ko','주문할게요 (Jumunhalgeyo)','جُومُون هَالْجِي يُو','أود أن أطلب','I would like to order','food',192,true),
('ko','계산서 주세요 (Gyesanseo juseyo)','كِيسَانْسُو جُوسِي يُو','الحساب من فضلك','The bill, please','food',216,true),
('ko','이거 얼마예요? (Igeo eolmayeyo?)','إِيجُو أُولْمَا يِي يُو؟','بكم هذا؟','How much is this?','price',229,true),
('ko','너무 비싸요, 깎아 주세요 (Neomu bissayo, kkakka juseyo)','نُومُو بِيسَّايُو، كَاكَّا جُوسِي يُو','غالٍ جدًا، خفّض السعر من فضلك','Too expensive — please lower the price','price',201,true),
('ko','도와주세요! 의사가 필요해요 (Dowajuseyo! Uisaga piryohaeyo)','تُوَاجُوسِي يُو! أُويسَاجَا بِيرْيُو هِي يُو','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',170,true),
('ko','예약했어요 (Yeyakaesseoyo)','يِيَاك هِيسُّويُو','عندي حجز','I have a reservation','hotel',157,true),
('ko','이 주소로 가 주세요 (I jusoro ga juseyo)','إِي جُوسُورُو كَا جُوسِي يُو','خذني إلى هذا العنوان من فضلك','Please take me to this address','trans',186,true),
('ru','Здравствуйте (Zdravstvuyte)','زْدْرَاسْتْڤُويْتِيه','مرحبًا','Hello','greet',213,true),
('ru','Доброе утро (Dobroye utro)','دُوبْرُويِيه أُوتْرُو','صباح الخير','Good morning','greet',161,true),
('ru','Большое спасибо (Bolshoye spasibo)','بَالْشُويِيه سْبَاسِيبَا','شكرًا جزيلًا','Thank you very much','thanks',219,true),
('ru','Пожалуйста / Извините (Pozhaluysta / Izvinite)','بَاجَالُوسْتَا / إِزْڤِينِيتِيه','من فضلك / عفوًا','Please / excuse me','thanks',184,true),
('ru','Где ближайшая станция метро? (Gde blizhayshaya stantsiya metro?)','جْدِيه بْلِيجَايْشَايَا سْتَانْتْسِيَا مِيتْرُو؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',197,true),
('ru','Как добраться до центра? (Kak dobratsya do tsentra?)','كَاك دَابْرَاتْسَا دَا تْسِينْتْرَا؟','كيف أصل إلى وسط المدينة؟','How do I get to the centre?','dir',163,true),
('ru','Я хотел бы заказать (Ya khotel by zakazat)','يَا خَاتِيل بِي زَاكَازَات','أود أن أطلب','I would like to order','food',176,true),
('ru','Счёт, пожалуйста (Schyot, pozhaluysta)','شُوت، بَاجَالُوسْتَا','الحساب من فضلك','The bill, please','food',205,true),
('ru','Сколько это стоит? (Skolko eto stoit?)','سْكُولْكَا إِيتَا سْتُويِت؟','بكم هذا؟','How much does it cost?','price',221,true),
('ru','Это слишком дорого, можно дешевле? (Eto slishkom dorogo, mozhno deshevle?)','إِيتَا سْلِيشْكَام دُورَاجَا، مُوجْنَا دِيشِيڤْلِيه؟','غالٍ جدًا، هل يمكن أرخص؟','Too expensive — can it be cheaper?','price',189,true),
('ru','Помогите! Мне нужен врач (Pomogite! Mne nuzhen vrach)','بَامَاجِيتِيه! مْنْيِيه نُوجِن ڤْرَاتْش','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',168,true),
('ru','У меня бронь (U menya bron)','أُو مِنْيَا بْرُون','عندي حجز','I have a reservation','hotel',149,true),
('ru','Отвезите меня по этому адресу (Otvezite menya po etomu adresu)','أَتْڤِيزِيتِيه مِنْيَا بَا إِيتَامُو أَدْرِيسُو','خذني إلى هذا العنوان','Take me to this address','trans',175,true),
('pt','Olá','أُولَا','مرحبًا','Hello','greet',234,true),
('pt','Bom dia','بُون دِيَا','صباح الخير','Good morning','greet',172,true),
('pt','Muito obrigado','مُويْتُو أُوبْرِيجَادُو','شكرًا جزيلًا','Thank you very much','thanks',217,true),
('pt','Por favor / Com licença','بُور فَاڤُور / كُوم لِيسِينْسَا','من فضلك / عفوًا','Please / excuse me','thanks',180,true),
('pt','Onde fica a estação de metro mais próxima?','أُونْدِي فِيكَا آ إِسْتَاسَاو دِي مِيتْرُو مَايْس بْرُوسِيمَا؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',191,true),
('pt','Como chego ao centro da cidade?','كُومُو شِيجُو أَو سِينْتْرُو دَا سِيدَاد؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',160,true),
('pt','Eu gostaria de pedir','إِيو جُوسْتَارِيَا دِي بِيدِير','أود أن أطلب','I would like to order','food',177,true),
('pt','A conta, por favor','آ كُونْتَا، بُور فَاڤُور','الحساب من فضلك','The bill, please','food',210,true),
('pt','Quanto custa?','كْوَانْتُو كُوسْتَا؟','بكم هذا؟','How much does it cost?','price',223,true),
('pt','Está muito caro, pode fazer um desconto?','إِسْتَا مُويْتُو كَارُو، بُودِي فَازِير أُوم دِيسْكُونْتُو؟','غالٍ جدًا، هل يمكنك عمل تخفيض؟','Too expensive — can you give a discount?','price',188,true),
('pt','Socorro! Preciso de um médico','سُوكُورُو! بْرِيسِيزُو دِي أُوم مِيدِيكُو','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',161,true),
('pt','Eu tenho uma reserva','إِيو تِينْيُو أُومَا رِيزِيرْڤَا','عندي حجز','I have a reservation','hotel',148,true),
('pt','Leve-me a este endereço, por favor','لِيڤِي-مِي آ إِسْتِي إِنْدِيرِيسُو، بُور فَاڤُور','خذني إلى هذا العنوان من فضلك','Take me to this address, please','trans',176,true),
('hi','नमस्ते (Namaste)','نَامَاسْتِيه','مرحبًا','Hello','greet',241,true),
('hi','सुप्रभात (Suprabhat)','سُوبْرَابْهَات','صباح الخير','Good morning','greet',159,true),
('hi','बहुत धन्यवाद (Bahut dhanyavad)','بَاهُوت دَانْيَاڤَاد','شكرًا جزيلًا','Thank you very much','thanks',208,true),
('hi','कृपया / माफ़ कीजिए (Kripya / Maaf kijiye)','كْرِيبْيَا / مَاف كِيجِيِيه','من فضلك / عفوًا','Please / excuse me','thanks',173,true),
('hi','सबसे नज़दीकी मेट्रो स्टेशन कहाँ है? (Sabse nazdeeki metro station kahan hai?)','سَابْسِي نَازْدِيكِي مِيتْرُو سْتِيشَن كَاهَان هِي؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',194,true),
('hi','शहर के केंद्र तक कैसे पहुँचूँ? (Shahar ke kendra tak kaise pahunchoon?)','شَاهَر كِيه كِيندْرَا تَاك كَايْسِيه بَاهُونْتْشُون؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',158,true),
('hi','मैं ऑर्डर करना चाहता हूँ (Main order karna chahta hoon)','مَايْن أُورْدَر كَرْنَا تْشَاهْتَا هُون','أود أن أطلب','I would like to order','food',179,true),
('hi','बिल दीजिए (Bill dijiye)','بِل دِيجِيِيه','الحساب من فضلك','The bill, please','food',202,true),
('hi','यह कितने का है? (Yeh kitne ka hai?)','يِيه كِيتْنِيه كَا هِي؟','بكم هذا؟','How much is this?','price',216,true),
('hi','बहुत महँगा है, कुछ कम कीजिए (Bahut mahanga hai, kuch kam kijiye)','بَاهُوت مَاهَانْجَا هِي، كُوتْش كَام كِيجِيِيه','غالٍ جدًا، خفّض السعر قليلًا','Too expensive — lower it a little','price',185,true),
('hi','मदद कीजिए! मुझे डॉक्टर चाहिए (Madad kijiye! Mujhe doctor chahiye)','مَادَاد كِيجِيِيه! مُوجْهِيه دُوكْتُور تْشَاهِيِيه','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',167,true),
('hi','मेरा रिज़र्वेशन है (Mera reservation hai)','مِيرَا رِيزِيرْڤِيشَن هِي','عندي حجز','I have a reservation','hotel',146,true),
('hi','मुझे इस पते पर ले चलिए (Mujhe is pate par le chaliye)','مُوجْهِيه إِس بَاتِيه بَار لِيه تْشَالِيِيه','خذني إلى هذا العنوان','Take me to this address','trans',171,true),
('th','สวัสดี (Sawasdee)','سَاوَادِي','مرحبًا','Hello','greet',253,true),
('th','สวัสดีตอนเช้า (Sawasdee ton chao)','سَاوَادِي تُون تْشَاو','صباح الخير','Good morning','greet',166,true),
('th','ขอบคุณมาก (Khop khun mak)','خُوب خُون مَاك','شكرًا جزيلًا','Thank you very much','thanks',227,true),
('th','ขอโทษ / กรุณา (Kho thot / Karuna)','خُو ثُوت / كَارُونَا','عفوًا / من فضلك','Excuse me / please','thanks',178,true),
('th','สถานีรถไฟใต้ดินที่ใกล้ที่สุดอยู่ที่ไหน? (Sathani rotfai taidin thi klai thisut yu thinai?)','سَاتَانِي رُوتْفَاي تَايْدِين ثِي كْلَاي ثِيسُوت يُو ثِينَاي؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',199,true),
('th','ไปใจกลางเมืองอย่างไร? (Pai chai klang mueang yangrai?)','بَاي تْشَاي كْلَانْج مُوَانْج يَانْجْرَاي؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',162,true),
('th','ฉันอยากสั่งอาหาร (Chan yak sang ahan)','تْشَان يَاك سَانْج أَهَان','أود أن أطلب الطعام','I would like to order food','food',188,true),
('th','เช็คบิลด้วย (Check bin duay)','تْشِيك بِن دُوَاي','الحساب من فضلك','The bill, please','food',214,true),
('th','อันนี้เท่าไหร่? (Anni thaorai?)','أَنِّي ثَاوْرَاي؟','بكم هذا؟','How much is this?','price',235,true),
('th','แพงไปหน่อย ลดได้ไหม? (Phaeng pai noi, lot dai mai?)','فَايْنْج بَاي نُوي، لُوت دَاي مَاي؟','غالٍ قليلًا، هل يمكن التخفيض؟','A bit expensive — can you lower it?','price',206,true),
('th','ช่วยด้วย! ฉันต้องการหมอ (Chuay duay! Chan tongkan mo)','تْشُوَاي دُوَاي! تْشَان تُونْجْكَان مُو','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',174,true),
('th','ฉันจองไว้แล้ว (Chan jong wai laew)','تْشَان جُونْج وَاي لِيو','عندي حجز','I have a reservation','hotel',153,true),
('th','ไปที่อยู่นี้หน่อย (Pai thi yu ni noi)','بَاي ثِي يُو نِي نُوي','خذني إلى هذا العنوان','Take me to this address, please','trans',182,true),
('el','Γεια σας (Yia sas)','يَا سَاس','مرحبًا','Hello','greet',232,true),
('el','Καλημέρα (Kalimera)','كَالِيمِيرَا','صباح الخير','Good morning','greet',201,true),
('el','Ευχαριστώ πολύ (Efcharisto poli)','إِفْخَارِيسْتُو بُولِي','شكرًا جزيلًا','Thank you very much','thanks',215,true),
('el','Παρακαλώ / Συγγνώμη (Parakalo / Signomi)','بَارَاكَالُو / سِيجْنُومِي','من فضلك / عفوًا','Please / excuse me','thanks',177,true),
('el','Πού είναι ο πλησιέστερος σταθμός μετρό; (Pou ine o plisiesteros stathmos metro?)','بُو إِينِيه أُو بْلِيسِيِسْتِيرُوس سْتَاثْمُوس مِيتْرُو؟','أين أقرب محطة مترو؟','Where is the nearest metro station?','dir',193,true),
('el','Πώς πάω στο κέντρο της πόλης; (Pos pao sto kentro tis polis?)','بُوس بَاو سْتُو كِينْتْرُو تِيس بُولِيس؟','كيف أصل إلى وسط المدينة؟','How do I get to the city centre?','dir',161,true),
('el','Θα ήθελα να παραγγείλω (Tha ithela na parangilo)','ثَا إِيثِيلَا نَا بَارَانْجِيلُو','أود أن أطلب','I would like to order','food',178,true),
('el','Τον λογαριασμό, παρακαλώ (Ton logariasmo, parakalo)','تُون لُوجَارْيَاسْمُو، بَارَاكَالُو','الحساب من فضلك','The bill, please','food',209,true),
('el','Πόσο κοστίζει αυτό; (Poso kostizi afto?)','بُوسُو كُوسْتِيزِي أَفْتُو؟','بكم هذا؟','How much does it cost?','price',218,true),
('el','Είναι πολύ ακριβό, γίνεται έκπτωση; (Ine poli akrivo, yinete ekptosi?)','إِينِيه بُولِي أَكْرِيڤُو، يِينِيتِيه إِكْبْتُوسِي؟','غالٍ جدًا، هل يوجد تخفيض؟','Too expensive — is there a discount?','price',186,true),
('el','Βοήθεια! Χρειάζομαι γιατρό (Voithia! Chriazome yiatro)','ڤُويثْيَا! خْرِيَازُومِيه يَاتْرُو','النجدة! أحتاج طبيبًا','Help! I need a doctor','emerg',169,true),
('el','Έχω κράτηση (Echo kratisi)','إِيخُو كْرَاتِيسِي','عندي حجز','I have a reservation','hotel',147,true),
('el','Πηγαίνετέ με σε αυτή τη διεύθυνση (Pigenete me se afti ti diefthinsi)','بِيجِينِيتِيه مِيه سِيه أَفْتِي تِي دِيِيفْثِينْسِي','خذني إلى هذا العنوان','Take me to this address','trans',174,true)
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

-- =============================================================== SOUVENIRS
-- Market items, mirroring the 12 preview market pieces (idea 30).
-- Photos: app /api/img images where one fits the country, otherwise a
-- curl-verified Wikimedia Commons photo (Venice mask).
INSERT INTO souvenirs (id, seller_id, country_code, title, story, place_bought, price_cents, photo_url, category) VALUES
('c5c5ffd4-1137-4e5f-abb9-b6a2d650a102','22222222-2222-2222-2222-222222222222','JP','Vintage Japanese coin set','Found at an old vendor by Fushimi Inari shrine — every coin is from a different era, one pierced in the middle for good luck.','A small market by Fushimi Inari shrine — Kyoto',1800,'https://sfraa-full-islamturky.vercel.app/api/img/kyoto.jpg','coin'),
('d6a1c1c5-44bd-490b-ae43-3e9acf8de834','22222222-2222-2222-2222-222222222222','JP','Natural silk scarf from Kyoto','Made in a tiny family workshop in Gion, hand-dyed the colour of cherry blossoms — the last piece of the season batch.','Gion district — Kyoto',4200,'https://sfraa-full-islamturky.vercel.app/api/img/kyoto.jpg','fabric'),
('f9f8d280-7cf2-4e10-96f1-76289552ece4','33333333-3333-3333-3333-333333333333','MA','Small hand-woven Amazigh rug','The weaver explained the meaning of every symbol — the story of her family. An hour of bargaining, laughter and mint tea.','The old medina souk — Marrakech',3500,'https://sfraa-full-islamturky.vercel.app/api/img/marrakech.jpg','fabric'),
('b77f6469-f308-438a-bae1-103e61404ff3','22222222-2222-2222-2222-222222222222','TR','Engraved copper Turkish coffee set','Hand-engraved in a generations-old workshop inside the Grand Bazaar. Tried the coffee in it before buying.','The Grand Bazaar — Istanbul',2800,'https://sfraa-full-islamturky.vercel.app/api/img/istanbul.jpg','craft'),
('8c21f80a-2926-4cf9-8a0f-074deb0a9c5c','11111111-1111-1111-1111-111111111111','EG','Hand-painted papyrus — Nile journey','An artist in Khan el-Khalili painted it in front of me in twenty minutes — a felucca on the Nile at sunset, signed below.','Khan el-Khalili — Cairo',1500,'https://sfraa-full-islamturky.vercel.app/api/img/cairo.jpg','craft'),
('454d4e75-f369-45d5-9d56-35e9dd671de3','33333333-3333-3333-3333-333333333333','GR','Hand-blown glass blue eye','Made in a small glass furnace in Oia — no two pieces are exactly alike. Greeks hang it on the door for protection.','Oia — Santorini',1200,'https://sfraa-full-islamturky.vercel.app/api/img/santorini.jpg','craft'),
('868e52ab-8ff0-4675-b2f8-ab6fd6311157','33333333-3333-3333-3333-333333333333','IT','Small handmade carnival mask','This workshop has made carnival masks the same way for 200 years — hand-painted and gilded, every design with a meaning.','A traditional mask workshop — Venice',3000,'https://upload.wikimedia.org/wikipedia/commons/b/bd/22_Venice_carnival_mask_-_souvenir_from_Venice%2C_Italy.jpg','craft'),
('a2b1917f-d4f4-4435-a0ba-0c90f2b556df','77777777-7777-7777-7777-777777777777','FR','Concentrated lavender perfume from Provence','From a family lavender farm in Grasse, the perfume capital of the world — picked and distilled by the family themselves.','Farmers market — Grasse',2200,'https://sfraa-full-islamturky.vercel.app/api/img/paris.jpg','beauty'),
('c8ae4b36-02ea-4e8f-b3e2-dd0b1cf86404','11111111-1111-1111-1111-111111111111','TH','Hand-carved teak elephant','The carver sculpted it in front of me at the night bazaar and let me pick the wood myself. The elephant means luck and wisdom.','The night bazaar — Chiang Mai',1600,'https://sfraa-full-islamturky.vercel.app/api/img/bangkok.jpg','craft'),
('eaa8f68a-3c3e-48a3-9a54-14c9e0b6ba87','44444444-4444-4444-4444-444444444444','AE','Premium stuffed Sukkari dates','From the oldest date shop in Deira souk, stuffed with almonds and walnuts and packed the same day.','The old spice souk — Deira, Dubai',1400,'https://sfraa-full-islamturky.vercel.app/api/img/dubai.jpg','food'),
('9d32c500-0ac3-49c9-b8f8-12bb79a3cbc3','44444444-4444-4444-4444-444444444444','EG','Old Egyptian coins — commemorative issues','Collected from several sellers in the antiques market — commemorative issues no longer minted, each in excellent condition.','The antiques market — Downtown Cairo',900,'https://sfraa-full-islamturky.vercel.app/api/img/cairo.jpg','coin'),
('139aea6b-85c3-47b4-b62a-eed9e9f16328','77777777-7777-7777-7777-777777777777','TR','Pomegranate and pistachio Turkish delight — gift box','The most famous delight shop in the Spice Bazaar — a recipe unchanged since Ottoman times, gift-wrapped and ready.','The Spice Bazaar — Istanbul',1100,'https://sfraa-full-islamturky.vercel.app/api/img/istanbul.jpg','food')
ON CONFLICT (id) DO NOTHING;
