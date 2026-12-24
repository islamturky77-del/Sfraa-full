export const runtime='nodejs'; export const dynamic='force-dynamic';
import { getServerClient } from '@/lib/supabase';
// Vercel Cron / manual admin job: expires previous month season points.
// Protect with CRON_SECRET bearer token. Idempotent in DB function.
export async function GET(req:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||req.headers.get('authorization')!==`Bearer ${secret}`)return Response.json({ok:false,error:'unauthorized'},{status:401});
 const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-1);
 const season=d.toISOString().slice(0,7);const db=getServerClient();
 const {data,error}=await db.rpc('expire_season_points',{p_season:season});
 if(error)return Response.json({ok:false,season,error:'expiry failed / migration not applied'},{status:503});
 return Response.json({ok:true,season,users_expired:data});}
