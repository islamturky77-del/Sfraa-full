-- LIVE_DB_PHRASES.sql — apply to the already-seeded live Supabase DB (SQL Editor).
-- Replaces ONLY the builtin phrases (is_builtin = true) with the exact original
-- preview wording, pronunciations with tashkeel preserved verbatim, and original votes.
-- Safe/idempotent: re-running it deletes the same builtin rows and re-inserts them.
-- User-added phrases (is_builtin = false) are NOT touched.

DELETE FROM phrases WHERE is_builtin = true;

-- =============================================================== PHRASES
-- 13 original preview phrases x 5 languages (ar, en, fr, es, tr) = 65 builtin rows.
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
('tr','Beni bu adrese götürür müsünüz?','بِينِي بُو أَدْرِيسِيه جُوتُورُور مُوسُونُوز؟','هل تأخذني إلى هذا العنوان؟','Can you take me to this address?','trans',191,true)
ON CONFLICT DO NOTHING;
