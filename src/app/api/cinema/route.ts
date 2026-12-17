import { CINEMA_BOOKING } from '@/lib/cinema';
export const runtime='nodejs'; export const dynamic='force-dynamic';
// TMDB integration: set TMDB_API_KEY (v3 key) or TMDB_READ_TOKEN (v4 bearer)
// in Vercel env. Without a key we return configured:false — never fake data.
type Movie={id:number;title:string;poster:string|null;rating:number;genres:string[];runtime:number|null;release:string};
async function tmdb(path:string,key:string,token:string){
  const url=`https://api.themoviedb.org/3${path}${path.includes('?')?'&':'?'}language=ar${token?'':`&api_key=${key}`}`;
  const r=await fetch(url,{headers:token?{Authorization:`Bearer ${token}`}:{},next:{revalidate:21600}});
  if(!r.ok) throw new Error(`TMDB ${r.status}`); return r.json();
}
export async function GET(req:Request){
  const code=(new URL(req.url).searchParams.get('country')||'').toUpperCase().slice(0,2);
  const booking=CINEMA_BOOKING[code]??[];
  const key=process.env.TMDB_API_KEY||''; const token=process.env.TMDB_READ_TOKEN||'';
  if(!key&&!token) return Response.json({ok:true,configured:false,country:code,now:[],upcoming:[],booking,
    message:'قائمة الأفلام تحتاج مفتاح TMDB مجاني في إعدادات الخادم.'});
  try{
    const [nowD,upD,genreD]=await Promise.all([
      tmdb(`/movie/now_playing?region=${code}&page=1`,key,token),
      tmdb(`/movie/upcoming?region=${code}&page=1`,key,token),
      tmdb(`/genre/movie/list`,key,token),
    ]);
    const genres=new Map<number,string>((genreD.genres??[]).map((g:{id:number;name:string})=>[g.id,g.name]));
    const map=async(rows:Record<string,unknown>[]):Promise<Movie[]>=>Promise.all(rows.slice(0,10).map(async(m)=>{
      let runtime:number|null=null;
      try{ const d=await tmdb(`/movie/${m.id}`,key,token); runtime=d.runtime||null; }catch{/* optional */}
      return {id:Number(m.id),title:String(m.title||m.original_title||''),
        poster:m.poster_path?`https://image.tmdb.org/t/p/w342${m.poster_path}`:null,
        rating:Math.round(Number(m.vote_average||0)*10)/10,
        genres:((m.genre_ids as number[])??[]).map(id=>genres.get(id)).filter(Boolean) as string[],
        runtime,release:String(m.release_date||'')};
    }));
    return Response.json({ok:true,configured:true,country:code,booking,
      now:await map(nowD.results??[]),upcoming:await map(upD.results??[]),
      attribution:'بيانات الأفلام من TMDB، ومواعيد الحفلات والحجز من مواقع السينمات نفسها.'});
  }catch{
    return Response.json({ok:true,configured:true,country:code,now:[],upcoming:[],booking,
      message:'تعذر جلب قائمة الأفلام الآن، جرّب روابط الحجز المباشرة.'});
  }
}
