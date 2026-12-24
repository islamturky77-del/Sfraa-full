export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth';
import { getServerClient } from '@/lib/supabase';
import { isMissingTableError } from '@/lib/profileTasks';

const fallback=[
 {prize_key:'shopping_voucher',category:'shopping',title:'منتج تسوق أو قسيمة شراء',description:'قيمة المنتج/القسيمة تحددها الإدارة قبل التفعيل.',required_points:5000,stock:0,per_user_limit:1,eligible_countries:[],expires_at:null,terms:'شروط مؤقتة: مراجعة ضد الغش، توفر مخزون، ودولة مؤهلة.',is_active:false},
 {prize_key:'cash_amount',category:'cash',title:'مبلغ نقدي',description:'قيمة المبلغ وطريقة التسليم تحددها الإدارة قبل التفعيل.',required_points:10000,stock:0,per_user_limit:1,eligible_countries:[],expires_at:null,terms:'شروط مؤقتة: هوية/أهلية ومراجعة ضد الغش قبل أي تسليم.',is_active:false},
 {prize_key:'paid_trip',category:'trip',title:'رحلة مدفوعة',description:'وجهة الرحلة وحدودها وتواريخها تحددها الإدارة قبل التفعيل.',required_points:50000,stock:0,per_user_limit:1,eligible_countries:[],expires_at:null,terms:'شروط مؤقتة: توفر، أهلية دولة، وثائق سفر، ومراجعة نهائية.',is_active:false},
];
export async function GET(){
 const me=await getSessionUser(); if(!me) return Response.json({ok:false,error:'سجل دخولك أولًا'},{status:401});
 const db=getServerClient();
 const [prizes,claims]=await Promise.all([
  db.from('prize_catalog').select('*').order('required_points'),
  db.from('prize_claims').select('*,prize_catalog(prize_key,title,category)').eq('user_id',me.id).order('created_at',{ascending:false}),
 ]);
 const setup=isMissingTableError(prizes.error)||isMissingTableError(claims.error);
 return Response.json({ok:true,setup_required:setup,points:me.points||0,country_code:me.nationality||null,
  prizes:setup||!prizes.data?.length?fallback:prizes.data,claims:setup?[]:(claims.data||[]),
  terms:'النقاط تتحول لجوائز مادية فقط بعد اعتماد الإدارة للميزانية والقيمة والمخزون والشروط. لا يوجد وعد بمبلغ أو رحلة محددة قبل التفعيل.'});
}
export async function POST(req:Request){
 const me=await getSessionUser(); if(!me) return Response.json({ok:false,error:'سجل دخولك أولًا'},{status:401});
 const body=await req.json().catch(()=>({})) as {prize_id?:string};
 if(!body.prize_id) return Response.json({ok:false,error:'اختر جائزة'},{status:400});
 const db=getServerClient();
 const {data,error}=await db.rpc('claim_prize',{p_user_id:me.id,p_prize_id:body.prize_id,p_country_code:me.nationality||null});
 if(error){
   const msg=error.message||'';
   const friendly=msg.includes('INSUFFICIENT')?'نقاطك مش كفاية':msg.includes('STOCK')?'الجائزة خلصت من المخزون':msg.includes('COUNTRY')?'دولتك غير مؤهلة لهذه الجائزة':msg.includes('LIMIT')?'وصلت لحد المطالبة بهذه الجائزة':'الجائزة غير مفعلة أو تعذر إنشاء الطلب';
   return Response.json({ok:false,setup_required:isMissingTableError(error),error:friendly},{status:409});
 }
 return Response.json({ok:true,claim_id:data,status:'pending_review'});
}
