export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getSessionUser } from '@/lib/auth';
import { getServerClient } from '@/lib/supabase';
import { isMissingTableError } from '@/lib/profileTasks';
import { PRIZE_SEASON, PRIZE_SEASON_TERMS } from '@/lib/prizeSeason';

const fallback=PRIZE_SEASON.prizes.map(p=>({...p,eligible_countries:[...p.eligible_countries],expires_at:null}));
export async function GET(){
 const me=await getSessionUser(); if(!me) return Response.json({ok:false,error:'سجل دخولك أولًا'},{status:401});
 const db=getServerClient();
 const [prizes,claims]=await Promise.all([
  db.from('prize_catalog').select('*').order('required_points'),
  db.from('prize_claims').select('*,prize_catalog(prize_key,title,category)').eq('user_id',me.id).order('created_at',{ascending:false}),
 ]);
 const setup=isMissingTableError(prizes.error)||isMissingTableError(claims.error);
 const season=new Date().toISOString().slice(0,7);const ledger=await Promise.resolve(db.rpc('season_points_balance',{p_user_id:me.id,p_season:season})).then(r=>r.error?null:r.data).catch(()=>null);
 return Response.json({ok:true,setup_required:setup,points:ledger??me.points??0,season_key:season,season_points:ledger,country_code:me.nationality||null,
  prizes:setup||!prizes.data?.length?fallback:prizes.data,claims:setup?[]:(claims.data||[]),
  season:PRIZE_SEASON,terms:PRIZE_SEASON_TERMS});
}
export async function POST(req:Request){
 const me=await getSessionUser(); if(!me) return Response.json({ok:false,error:'سجل دخولك أولًا'},{status:401});
 const body=await req.json().catch(()=>({})) as {prize_id?:string};
 if(!body.prize_id) return Response.json({ok:false,error:'اختر جائزة'},{status:400});
 const db=getServerClient();
 const {data,error}=await db.rpc('claim_prize',{p_user_id:me.id,p_prize_id:body.prize_id,p_country_code:me.nationality||null});
 if(error){
   const msg=error.message||'';
   const friendly=msg.includes('INSUFFICIENT')?'نقاطك مش كفاية':msg.includes('STOCK')?'الجائزة خلصت من المخزون':msg.includes('COUNTRY')?'دولتك غير مؤهلة لهذه الجائزة':msg.includes('IDENTITY')?'لازم تكمل تحقق الهوية الأول':msg.includes('GUARDIAN')?'لازم موافقة ولي الأمر تحت 18 سنة':msg.includes('BUDGET')?'ميزانية جوائز الشهر وصلت للحد الأقصى':msg.includes('SEASON')?'موسم الجوائز لسه ما بدأش':msg.includes('LIMIT')?'وصلت لحد المطالبة بهذه الجائزة':'الجائزة غير مفعلة أو تعذر إنشاء الطلب';
   return Response.json({ok:false,setup_required:isMissingTableError(error),error:friendly},{status:409});
 }
 return Response.json({ok:true,claim_id:data,status:'pending_review'});
}
