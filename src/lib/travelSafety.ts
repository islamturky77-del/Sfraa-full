// Visa checker + scam shield curated data.
// Conservative by design: only well-established combinations are listed;
// anything else returns "unknown" and points to the official source.
export type VisaType = 'free' | 'arrival' | 'evisa' | 'prior' | 'unknown';
export const VISA_UPDATED = '17 ديسمبر 2026';
export const NATIONALITIES = [
  ['EG','مصر'],['SA','السعودية'],['AE','الإمارات'],['KW','الكويت'],['QA','قطر'],['BH','البحرين'],['OM','عُمان'],
  ['JO','الأردن'],['LB','لبنان'],['IQ','العراق'],['MA','المغرب'],['DZ','الجزائر'],['TN','تونس'],
] as const;
export const DESTINATIONS: Record<string,{name:string;source:string}> = {
  TR:{name:'تركيا',source:'https://www.evisa.gov.tr/'}, AE:{name:'الإمارات',source:'https://u.ae/en/information-and-services/visa-and-emirates-id'},
  SA:{name:'السعودية',source:'https://visa.visitsaudi.com/'}, EG:{name:'مصر',source:'https://visa2egypt.gov.eg/'},
  QA:{name:'قطر',source:'https://www.visitqatar.com/intl-en/plan-your-trip/visas'}, OM:{name:'عُمان',source:'https://evisa.rop.gov.om/'},
  JO:{name:'الأردن',source:'https://eservices.moi.gov.jo/'}, MA:{name:'المغرب',source:'https://www.acces-maroc.ma/'},
  MY:{name:'ماليزيا',source:'https://www.imi.gov.my/'}, ID:{name:'إندونيسيا',source:'https://evisa.imigrasi.go.id/'},
  TH:{name:'تايلاند',source:'https://www.thaievisa.go.th/'}, GE:{name:'جورجيا',source:'https://www.evisa.gov.ge/'},
  AZ:{name:'أذربيجان',source:'https://evisa.gov.az/'}, AL:{name:'ألبانيا',source:'https://e-visa.al/'},
  BA:{name:'البوسنة',source:'https://www.mfa.gov.ba/'}, RS:{name:'صربيا',source:'https://www.mfa.gov.rs/en/citizens/travel-serbia/visa-regime'},
  ME:{name:'الجبل الأسود',source:'https://www.gov.me/en/ministry-of-foreign-affairs'},
  GB:{name:'بريطانيا',source:'https://www.gov.uk/check-uk-visa'}, FR:{name:'فرنسا (شنغن)',source:'https://france-visas.gouv.fr/'},
  DE:{name:'ألمانيا (شنغن)',source:'https://www.auswaertiges-amt.de/en/visa-service'}, IT:{name:'إيطاليا (شنغن)',source:'https://vistoperitalia.esteri.it/'},
  ES:{name:'إسبانيا (شنغن)',source:'https://www.exteriores.gob.es/'}, US:{name:'أمريكا',source:'https://travel.state.gov/content/travel/en/us-visas.html'},
};
const F='free',A='arrival',E='evisa',P='prior';
// Rows: nationality -> destination -> type. Only confident entries.
const RULES: Record<string,Partial<Record<string,VisaType>>> = {
  EG:{TR:E,AE:P,SA:P,QA:P,OM:E,MA:E,MY:F,ID:A,TH:E,GE:E,AZ:E,AL:E,BA:P,RS:P,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
  SA:{TR:F,AE:F,QA:F,OM:F,EG:F,JO:F,MA:F,MY:F,ID:A,TH:F,GE:F,AZ:A,AL:F,BA:F,RS:F,ME:F,GB:E,FR:P,DE:P,IT:P,ES:P,US:P},
  AE:{TR:F,SA:F,QA:F,OM:F,EG:F,JO:F,MA:F,MY:F,ID:A,TH:F,GE:F,AZ:A,AL:F,BA:F,RS:F,ME:F,GB:E,FR:F,DE:F,IT:F,ES:F,US:P},
  KW:{TR:F,SA:F,AE:F,QA:F,OM:F,EG:F,JO:F,MA:F,MY:F,ID:A,TH:F,GE:F,AZ:A,AL:F,BA:F,RS:F,ME:F,GB:E,FR:P,DE:P,IT:P,ES:P,US:P},
  QA:{TR:F,SA:F,AE:F,OM:F,EG:F,JO:F,MA:F,MY:F,ID:A,TH:F,GE:F,AZ:A,AL:F,BA:F,RS:F,ME:F,GB:E,FR:F,DE:F,IT:F,ES:F,US:P},
  BH:{TR:F,SA:F,AE:F,QA:F,OM:F,EG:F,JO:F,MA:F,MY:F,ID:A,TH:F,GE:F,AZ:A,AL:F,BA:F,RS:F,ME:F,GB:E,FR:P,DE:P,IT:P,ES:P,US:P},
  OM:{TR:F,SA:F,AE:F,QA:F,EG:F,JO:F,MA:F,MY:F,ID:A,TH:F,GE:F,AZ:A,AL:F,BA:F,RS:F,ME:F,GB:E,FR:P,DE:P,IT:P,ES:P,US:P},
  JO:{TR:F,AE:P,EG:F,QA:P,OM:E,MA:P,MY:F,ID:A,TH:E,GE:F,AZ:E,AL:E,BA:P,RS:P,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
  LB:{TR:F,AE:P,SA:P,EG:P,QA:P,OM:E,JO:A,MA:P,MY:F,ID:A,TH:E,GE:F,AZ:E,AL:E,BA:P,RS:P,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
  IQ:{TR:E,AE:P,SA:P,EG:P,QA:P,OM:E,JO:P,MA:P,MY:F,ID:A,TH:E,GE:E,AZ:E,AL:E,BA:P,RS:P,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
  MA:{TR:F,AE:P,SA:P,EG:P,QA:P,OM:E,JO:P,MY:F,ID:A,TH:E,GE:E,AZ:E,AL:E,BA:P,RS:E,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
  DZ:{TR:E,AE:P,SA:P,EG:P,QA:P,OM:E,JO:P,MA:P,MY:F,ID:A,TH:E,GE:E,AZ:E,AL:E,BA:P,RS:P,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
  TN:{TR:F,AE:P,SA:P,EG:P,QA:P,OM:E,JO:P,MA:F,MY:F,ID:A,TH:E,GE:E,AZ:E,AL:E,BA:P,RS:P,ME:P,GB:P,FR:P,DE:P,IT:P,ES:P,US:P},
};
export function visaFor(nat:string,dest:string):{type:VisaType;note:string}{
  if(nat===dest) return {type:'free',note:'دي بلدك، مش محتاج فيزا.'};
  const t=RULES[nat]?.[dest];
  if(!t) return {type:'unknown',note:'مش متأكدين من الحالة دي، تحقق من المصدر الرسمي قبل الحجز.'};
  const notes:Record<VisaType,string>={
    free:'دخول بدون فيزا مسبقة عادة لجواز سفر عادي، مع شروط المدة وصلاحية الجواز.',
    arrival:'فيزا عند الوصول عادة، جهز رسومها وشروطها من المصدر الرسمي.',
    evisa:'فيزا إلكترونية أو تصريح سفر إلكتروني قبل السفر، وقد تكون مشروطة لفئات معينة.',
    prior:'فيزا مسبقة من السفارة أو جهة معتمدة قبل السفر.',
    unknown:'تحقق من المصدر الرسمي.',
  };
  return {type:t,note:notes[t]};
}
export interface ScamAlert{country:string;city:string;title:string;how:string;avoid:string}
export const SCAM_ALERTS:ScamAlert[]=[
 {country:'عام',city:'أي مطار',title:'تاكسي من غير عداد',how:'سائق يعرض سعرًا ثابتًا مضاعفًا أو يقول العداد عطلان.',avoid:'استخدم تطبيقات النقل الرسمية أو مكتب التاكسي بالمطار، واتفق على العداد قبل الركوب.'},
 {country:'عام',city:'أي مدينة',title:'صرافة الشارع',how:'سعر مغرٍ ثم عدّ ناقص أو أوراق مزيفة.',avoid:'صرّف في بنك أو مكتب مرخص، وعدّ الفلوس قدام الموظف.'},
 {country:'تركيا',city:'إسطنبول',title:'دعوة مشروب ثم فاتورة ضخمة',how:'شخص ودود يدعوك لمكان ثم تصل فاتورة مبالغ فيها.',avoid:'ارفض الدعوات المفاجئة، واطلب قائمة الأسعار قبل أي طلب.'},
 {country:'تركيا',city:'إسطنبول',title:'فرشاة تلميع تقع قدامك',how:'عامل يوقع فرشاته، ولما ترجعها يعرض تلميعًا ثم يطلب مبلغًا كبيرًا.',avoid:'ابتسم وكمل طريقك من غير ما تقبل الخدمة.'},
 {country:'مصر',city:'القاهرة والجيزة',title:'مرشد غير رسمي عند المعالم',how:'شخص يدعي أن التذاكر من مكان آخر أو أن المكان مغلق ليأخذك لمحل.',avoid:'اشترِ من الشباك الرسمي فقط، وتحقق من بطاقة الإرشاد.'},
 {country:'الإمارات',city:'دبي',title:'عروض إلكترونيات بسعر مستحيل',how:'بائع متجول يعرض هاتفًا فاخرًا بسعر زهيد، والمنتج مقلد.',avoid:'اشترِ من متاجر معروفة واطلب فاتورة وضمانًا.'},
 {country:'تايلاند',city:'بانكوك',title:'المعبد مغلق اليوم',how:'سائق يقول المعبد مغلق ويأخذك لمحلات مجوهرات بعمولة.',avoid:'تحقق بنفسك من مواعيد المكان، وارفض تغيير المسار.'},
 {country:'ماليزيا',city:'كوالالمبور',title:'لعبة الورق والرهان',how:'غرباء يدعونك للعبة سريعة ثم تخسر مبلغًا كبيرًا.',avoid:'لا تشارك في أي لعبة مال مع غرباء.'},
 {country:'المغرب',city:'مراكش',title:'دليل المدينة القديمة',how:'شخص يرافقك بحجة المساعدة ثم يطلب أجرًا كبيرًا أو يأخذك لمحلات.',avoid:'اتفق على السعر مقدمًا أو ارفض المرافقة بلطف.'},
 {country:'جورجيا',city:'تبليسي',title:'جولة بسعر ثم إضافات',how:'سعر أولي رخيص ثم رسوم خفية عند كل محطة.',avoid:'اتفق كتابة على المسار والسعر النهائي شامل كل شيء.'},
 {country:'عام',city:'أونلاين',title:'حجز وهمي بسعر مغرٍ',how:'صفحة تقلد فندقًا أو شركة طيران وتطلب تحويلًا مباشرًا.',avoid:'احجز من الموقع الرسمي، ولا تحول لحساب شخصي.'},
 {country:'عام',city:'أي مدينة',title:'شرطي مزيف يطلب الجواز',how:'شخص بزي رسمي يطلب جوازك وفلوسك للفحص.',avoid:'اطلب الذهاب لأقرب قسم شرطة، ولا تسلم أصل الجواز في الشارع.'},
];
