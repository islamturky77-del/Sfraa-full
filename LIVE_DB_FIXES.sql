-- sfraa — live DB fixes (run in the Supabase SQL Editor).
-- Safe + idempotent: INSERTs use ON CONFLICT DO NOTHING, the DELETE targets
-- only the 18-vote duplicate row, and the UPDATEs set fixed values.
-- Run AFTER supabase/schema.sql is already applied (live DB is seeded).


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

-- 1b. Remove the duplicate 'Bonjour' (keep the 19-vote 'Hello' row).
DELETE FROM phrases WHERE language = 'fr' AND phrase = 'Bonjour' AND votes = 18;

-- 2. Greece group-trip poster (Santorini photo already served by the app).
UPDATE group_trips
SET poster_url = 'https://sfraa-full-islamturky.vercel.app/api/img/santorini.jpg'
WHERE id = '20000000-0000-0000-0000-000000000001';

-- 3. Guide / user avatars (stable randomuser.me portraits, all curl-verified 200).
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/men/32.jpg'   WHERE id = '11111111-1111-1111-1111-111111111111'; -- Islam
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/women/44.jpg' WHERE id = '22222222-2222-2222-2222-222222222222'; -- Layla Hassan
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/men/45.jpg'   WHERE id = '33333333-3333-3333-3333-333333333333'; -- Omar Khalil
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/men/22.jpg'   WHERE id = '44444444-4444-4444-4444-444444444444'; -- Youssef Amin
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/men/76.jpg'   WHERE id = '55555555-5555-5555-5555-555555555555'; -- Kenji Watanabe
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/women/65.jpg' WHERE id = '66666666-6666-6666-6666-666666666666'; -- Elena Papadopoulos
UPDATE users SET avatar_url = 'https://randomuser.me/api/portraits/women/68.jpg' WHERE id = '77777777-7777-7777-7777-777777777777'; -- Sara
