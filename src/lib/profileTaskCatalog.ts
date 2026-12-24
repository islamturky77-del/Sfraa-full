export type Verification = 'server' | 'referral' | 'webhook' | 'manual';
export interface ProfileTaskDef {
  key: string; category: string; title: string; description: string;
  reward: number; target: number; verification: Verification; limit: string;
  period: 'monthly' | 'weekly'; delayHours: number; href?: string; evidenceLabel?: string;
}
const t = (x: ProfileTaskDef) => x;
export const PROFILE_TASK_CATEGORIES = [
  'دعوة الأصدقاء','المحتوى','التفاعل الحقيقي','الاكتشاف','الاستمرارية','المجتمع والبراند',
] as const;

export const PROFILE_TASKS: ProfileTaskDef[] = [
  // Invite
  t({key:'invite_5_active',category:'دعوة الأصدقاء',title:'ادعُ 5 أصدقاء نشطين',description:'كل صديق يسجل من لينكك ويعمل نشاطًا حقيقيًا: تجربة أو تعليق أو إعجاب.',reward:500,target:5,verification:'referral',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48}),
  t({key:'invite_10_active',category:'دعوة الأصدقاء',title:'ادعُ 10 أصدقاء نشطين',description:'وصّل 10 أصدقاء من لينكك لمستوى مسافر نشط.',reward:1200,target:10,verification:'referral',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48}),
  t({key:'friend_first_experience',category:'دعوة الأصدقاء',title:'صديقك ينشر أول تجربة',description:'صديق سجل من لينكك وينشر أول تجربة سفر له.',reward:300,target:1,verification:'referral',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48}),
  t({key:'team_5',category:'دعوة الأصدقاء',title:'اعمل فريق سفر من 5',description:'5 أصدقاء نشطين من دعواتك يكملوا نشاطًا حقيقيًا في سفرة.',reward:700,target:5,verification:'referral',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48}),
  t({key:'invite_new_country',category:'دعوة الأصدقاء',title:'ادعُ مسافرًا من دولة جديدة',description:'صديق نشط جنسيته دولة مش موجودة في تجاربك.',reward:250,target:1,verification:'referral',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48}),
  // Content
  t({key:'publish_complete_experience',category:'المحتوى',title:'انشر تجربة سفر كاملة',description:'تجربة بصور ونص مفصل ونصيحة أو تكلفة.',reward:300,target:1,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/publish'}),
  t({key:'short_video',category:'المحتوى',title:'اعمل فيديو قصير عن مكان زرته',description:'ارفع رابط الفيديو للمراجعة، ولازم يكون محتوى أصلي.',reward:400,target:1,verification:'manual',limit:'مرة أسبوعيًا كحد أقصى عند التفعيل',period:'monthly',delayHours:48,evidenceLabel:'رابط الفيديو'}),
  t({key:'city_day_guide',category:'المحتوى',title:'اكتب دليل مدينة في يوم واحد',description:'انشر تجربة دليل يوم كامل وحط رابطها للمراجعة.',reward:350,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/publish',evidenceLabel:'رابط التجربة داخل سفرة'}),
  t({key:'cheap_tip',category:'المحتوى',title:'شارك أرخص مطعم أو مواصلة',description:'تجربة فيها نصيحة توفير أو تكلفة اقتصادية واضحة.',reward:150,target:1,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/publish'}),
  t({key:'top5_list',category:'المحتوى',title:'قائمة 5 أماكن لازم تزورها',description:'انشر قائمة خمسة أماكن في مدينتك وحط رابطها.',reward:250,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/publish',evidenceLabel:'رابط القائمة/التجربة'}),
  t({key:'update_experience',category:'المحتوى',title:'حدّث تجربة قديمة',description:'حدّث الأسعار والمعلومات وحط رابط التجربة للمراجعة.',reward:150,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,evidenceLabel:'رابط التجربة المحدثة + ما تغير'}),
  t({key:'translate_experience',category:'المحتوى',title:'ترجم تجربتك للغة تانية',description:'تجربة منشورة بعنوان أو نص مترجم.',reward:200,target:1,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/publish'}),
  t({key:'travel_mistake',category:'المحتوى',title:'حذّر غيرك من خطأ سفر',description:'تجربة فيها قسم واضح لما يجب تجنبه.',reward:200,target:1,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/publish'}),
  // Interaction
  t({key:'follow_5_countries_comments',category:'التفاعل الحقيقي',title:'تابع 5 من دول مختلفة وعلّق',description:'تابع 5 أشخاص جنسياتهم مختلفة واكتب 5 تعليقات مفيدة.',reward:250,target:5,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/creators'}),
  t({key:'answer_5',category:'التفاعل الحقيقي',title:'رد على 5 أسئلة مسافرين',description:'5 تعليقات/ردود حقيقية داخل سفرة.',reward:150,target:5,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/search'}),
  t({key:'rate_10',category:'التفاعل الحقيقي',title:'قيّم 10 تجارب',description:'تقييمات حقيقية لتجارب قرأتها.',reward:100,target:10,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/search'}),
  t({key:'share_experience',category:'التفاعل الحقيقي',title:'شارك تجربة مفيدة',description:'شارك تجربة على صفحتك مع تعليق منك وحط الرابط.',reward:150,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,evidenceLabel:'رابط المنشور'}),
  t({key:'qa_post',category:'التفاعل الحقيقي',title:'منشور أسئلة وأجوبة',description:'اعمل استطلاع/سؤال سفر واجمع تفاعلًا حقيقيًا.',reward:200,target:1,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/polls'}),
  t({key:'vote_7_days',category:'التفاعل الحقيقي',title:'صوّت 7 أيام',description:'شارك في استطلاعات أو تحديات في 7 أيام مختلفة.',reward:200,target:7,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/polls'}),
  // Discovery
  t({key:'visit_5_countries',category:'الاكتشاف',title:'اكتشف 5 دول واقرأ تجاربها',description:'افتح تجارب من 5 دول مختلفة.',reward:100,target:5,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/search'}),
  t({key:'guess_country_5',category:'الاكتشاف',title:'خمّن الدولة صح 5 مرات',description:'إجابات صحيحة في لعبة خمّن الدولة.',reward:150,target:5,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/game'}),
  t({key:'country_map_10',category:'الاكتشاف',title:'افتح 10 أماكن في دولة',description:'احفظ/تابع أماكن ودولة من الخريطة وحط دليلًا للمراجعة حتى يتوفر حدث أماكن مباشر.',reward:150,target:10,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/map',evidenceLabel:'الدولة والأماكن اللي فتحتها'}),
  t({key:'planner_trip',category:'الاكتشاف',title:'اعمل خطة رحلة كاملة',description:'خطة محفوظة في مخطط الرحلات.',reward:150,target:1,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/planner'}),
  t({key:'learn_20_phrases',category:'الاكتشاف',title:'اتعلم 20 عبارة مسافر',description:'تفاعل/صوّت على 20 عبارة أثناء تعلمها.',reward:100,target:20,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/phrases'}),
  t({key:'use_translator',category:'الاكتشاف',title:'استخدم المترجم',description:'ترجم صورة أو محادثة وحط وصفًا قصيرًا للمراجعة.',reward:75,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/camera-translator',evidenceLabel:'إيه اللي ترجمته؟'}),
  t({key:'cultures_quiz',category:'الاكتشاف',title:'اقرأ 5 قصص ثقافات وجاوب',description:'أكمل أسئلة 5 قصص من ثقافات وحط نتيجتك للمراجعة.',reward:100,target:5,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/cultures',evidenceLabel:'القصص الخمسة ونتيجتك'}),
  // Streak
  t({key:'streak_7',category:'الاستمرارية',title:'سلسلة نشاط 7 أيام',description:'سجل حضورك ونشاطك 7 أيام متتالية.',reward:200,target:7,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/passport'}),
  t({key:'streak_14',category:'الاستمرارية',title:'سلسلة نشاط 14 يوم',description:'حافظ على السلسلة أسبوعين.',reward:500,target:14,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/passport'}),
  t({key:'weekly_challenge',category:'الاستمرارية',title:'تحدي الأسبوع',description:'3 تجارب + 5 تعليقات مفيدة + دعوة صديقين نشطين خلال الأسبوع.',reward:600,target:10,verification:'server',limit:'مرة أسبوعيًا',period:'weekly',delayHours:24}),
  t({key:'passport_level',category:'الاستمرارية',title:'اوصل لمستوى باسبور جديد',description:'اجمع 500 نقطة أو 5 أختام دول.',reward:300,target:500,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:0,href:'/passport'}),
  t({key:'stamps_10',category:'الاستمرارية',title:'اجمع أختام 10 دول',description:'تجارب منشورة من 10 دول مختلفة.',reward:800,target:10,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:24,href:'/passport'}),
  t({key:'watch_reels_complete',category:'الاكتشاف',title:'شاهد ريلز للنهاية واجمع نقاط',description:'10 نقاط عن كل ريل فيديو تشاهده للنهاية (92% على الأقل)، بحد أقصى 10 ريلز يوميًا = 100 نقطة/يوم. النقاط تتراكم في رصيد الموسم الشهري.',reward:100,target:10,verification:'server',limit:'يوميًا: 10 ريلز كحد أقصى',period:'monthly',delayHours:0,href:'/reels'}),
  // Brand/community
  t({key:'islam_turky_follow_comment',category:'المجتمع والبراند',title:'تابع صفحة Islam Turky وعلّق على فيديو اليوم',description:'مهمة مجتمع اختيارية بنقاط فقط، من غير وعد بفلوس. تابع الصفحة واكتب تعليقًا حقيقيًا؛ التحقق تلقائي عبر Webhook.',reward:50,target:1,verification:'webhook',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48}),
  t({key:'share_sfraa_post',category:'المجتمع والبراند',title:'شارك منشور سفرة بتعليقك',description:'شارك منشورًا عن سفرة على صفحتك مع تعليق شخصي.',reward:150,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,evidenceLabel:'رابط المنشور'}),
  t({key:'intro_video',category:'المجتمع والبراند',title:'فيديو تعريفي بتجربتك في سفرة',description:'فيديو أصلي قصير يحكي تجربتك، للمراجعة.',reward:500,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,evidenceLabel:'رابط الفيديو'}),
  t({key:'bring_creator',category:'المجتمع والبراند',title:'هات صانع محتوى سفر',description:'صانع محتوى يسجل من لينكك وينشر أول تجربة.',reward:800,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,evidenceLabel:'اسم صانع المحتوى ورابط حسابه/تجربته'}),
  t({key:'group_trip_5',category:'المجتمع والبراند',title:'نظم رحلة جماعية بـ5 مهتمين',description:'رحلة منظمة منك وعليها 5 طلبات/مشاركين حقيقيين.',reward:700,target:5,verification:'server',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,href:'/group-trips'}),
  t({key:'photo_contest',category:'المجتمع والبراند',title:'مسابقة صورة سفر مع أصدقائك',description:'نظم مسابقة صغيرة وحط رابطها أو دليلها للمراجعة.',reward:300,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,evidenceLabel:'رابط المسابقة أو وصفها والمشاركين'}),
  t({key:'honest_review',category:'المجتمع والبراند',title:'ابعت ملاحظاتك داخل التطبيق',description:'Feedback مفصل داخل سفرة يساعدنا نطوره. لا مكافأة على تقييم المتجر أو عدد نجوم معين.',reward:150,target:1,verification:'manual',limit:'مرة كل موسم شهري',period:'monthly',delayHours:48,evidenceLabel:'اكتب ملاحظاتك المفصلة داخل التطبيق'}),
];
export const taskByKey = (key: string) => PROFILE_TASKS.find((x) => x.key === key);
