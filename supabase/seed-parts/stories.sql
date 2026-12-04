-- ============================================================ STORIES (24h)
-- Preview STORIES, verbatim (~/workspace/sfraa-deploy/index.html):
-- 3 stories x 3 captioned segments (Kenji / Elena / Islam).
--
-- The `stories` table has no place / English-caption column, so each row
-- stores the Arabic caption verbatim; the per-segment place (place_ar) and
-- English caption are preserved in the comments below AND in the home
-- viewer map STORY_PLACE in src/components/StoriesRail.tsx, keyed by the
-- same fixed UUIDs used here.
--
-- Timing: preview `h` = hours ago of each segment. created_at is set to
-- now() - h hours and expires_at = created_at + 24h, so the rail's
-- "vanishes in Xh" matches the preview. Idempotent: re-running refreshes
-- the 24h window (ON CONFLICT ... DO UPDATE).
--
-- Photo URLs are the full app's country covers (/api/img/*.jpg) — the
-- preview's segments reuse one photo per story (Kyoto / Santorini / Giza).
-- Does NOT touch the existing seed story 60000000-...-001 (Layla).
-- Run after schema.sql + seed.sql (needs the users + countries rows).

INSERT INTO stories (id, author_id, caption, photo_url, country_code, expires_at, created_at) VALUES
-- Kenji Watanabe (55555555-5555-5555-5555-555555555555) — JP / Kyoto
--  h=1  place: كيوتو — معبد كيوميزو-ديرا / Kyoto — Kiyomizu-dera
--       cap_en: Got to the temple at 7am… completely empty and the silence is magical! 🏯
('60000000-0000-0000-0000-000000000101','55555555-5555-5555-5555-555555555555','وصلت المعبد ٧ الصبح… المكان فاضي تمامًا والسكون يجنن! 🏯','/api/img/kyoto.jpg','JP', now() - interval '1 hour' + interval '24 hours', now() - interval '1 hour'),
--  h=3  place: كيوتو — سلالم المعبد الحجرية / Kyoto — the temple stone steps
--       cap_en: The climb is tiring but the view from the top is worth every step 😮‍💨
('60000000-0000-0000-0000-000000000102','55555555-5555-5555-5555-555555555555','الطالعة متعبة بس المنظر من فوق يستاهل كل خطوة 😮‍💨','/api/img/kyoto.jpg','JP', now() - interval '3 hours' + interval '24 hours', now() - interval '3 hours'),
--  h=5  place: كيوتو — فوانيس المعبد / Kyoto — temple lanterns
--       cap_en: Last shot today before heading back… Kyoto at night is another story 🌙
('60000000-0000-0000-0000-000000000103','55555555-5555-5555-5555-555555555555','آخر لقطة النهاردة قبل ما أرجع الفندق… كيوتو بالليل حكاية تانية 🌙','/api/img/kyoto.jpg','JP', now() - interval '5 hours' + interval '24 hours', now() - interval '5 hours'),
-- Elena Papadopoulos (66666666-6666-6666-6666-666666666666) — GR / Santorini
--  h=2  place: سانتوريني — قباب أويا الزرقاء / Santorini — Oia blue domes
--       cap_en: Woke up to this view from my window… not a postcard, this is real! 💙
('60000000-0000-0000-0000-000000000104','66666666-6666-6666-6666-666666666666','صحيت على المنظر ده من شباك الأوضة… دي مش بطاقة بريدية، دي الحقيقة! 💙','/api/img/santorini.jpg','GR', now() - interval '2 hours' + interval '24 hours', now() - interval '2 hours'),
--  h=6  place: سانتوريني — الكالديرا / Santorini — the caldera
--       cap_en: Booked the sunset catamaran — the sea colour here is unreal ⛵
('60000000-0000-0000-0000-000000000105','66666666-6666-6666-6666-666666666666','حجزت الكاتاماران للغروب — البحر هنا لونه مش طبيعي ⛵','/api/img/santorini.jpg','GR', now() - interval '6 hours' + interval '24 hours', now() - interval '6 hours'),
--  h=9  place: سانتوريني — أسطح أويا / Santorini — Oia rooftops
--       cap_en: Hunting for the best sunset spot… found it, wait for the next shot 🌅
('60000000-0000-0000-0000-000000000106','66666666-6666-6666-6666-666666666666','بندور على أحسن مكان للغروب… لقيناه، استنوا اللقطة الجاية 🌅','/api/img/santorini.jpg','GR', now() - interval '9 hours' + interval '24 hours', now() - interval '9 hours'),
-- Islam (11111111-1111-1111-1111-111111111111) — EG / Giza
--  h=4  place: الجيزة — الأهرامات / Giza — the Pyramids
--       cap_en: No matter how many photos you see, standing in front of them is something else entirely… 🇪🇬
('60000000-0000-0000-0000-000000000107','11111111-1111-1111-1111-111111111111','مهما شفتها في صور، الوقوف قدامها حاجة تانية خالص… 🇪🇬','/api/img/cairo.jpg','EG', now() - interval '4 hours' + interval '24 hours', now() - interval '4 hours'),
--  h=7  place: الجيزة — قافلة الجمال / Giza — the camel caravan
--       cap_en: Booked a camel ride for sunset — check the prices in my published experience 🐪
('60000000-0000-0000-0000-000000000108','11111111-1111-1111-1111-111111111111','اتفقت على جولة جمل ساعة الغروب — اتفرجوا على الأسعار في تجربتي المنشورة 🐪','/api/img/cairo.jpg','EG', now() - interval '7 hours' + interval '24 hours', now() - interval '7 hours')
ON CONFLICT (id) DO UPDATE SET
  caption = EXCLUDED.caption,
  photo_url = EXCLUDED.photo_url,
  country_code = EXCLUDED.country_code,
  expires_at = EXCLUDED.expires_at,
  created_at = EXCLUDED.created_at;
