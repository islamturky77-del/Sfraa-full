'use client';
import { useEffect, useState } from 'react';
type Movie={id:string;title:string;poster:string|null;rating:number;genres:string[];runtime:number|null;release:string;scope?:'country'|'local'|'global';sourceUrl?:string};
type Data={configured:boolean;now:Movie[];upcoming:Movie[];booking:{name:string;url:string}[];message?:string;attribution?:string};
function Row({title,movies}:{title:string;movies:Movie[]}){
  if(!movies.length) return null;
  return <><h4>{title}</h4><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(130px,1fr))',gap:'0.8rem'}}>
    {movies.map(m=><article key={m.id} style={{border:'1px solid #eee',borderRadius:14,overflow:'hidden'}}>
      {m.poster?<img src={m.poster} alt={m.title} style={{width:'100%',aspectRatio:'2/3',objectFit:'cover'}} loading="lazy" onError={(e)=>{(e.target as HTMLImageElement).style.display='none';}}/>
        :<div style={{aspectRatio:'2/3',display:'grid',placeItems:'center',fontSize:'2rem'}}>🎬</div>}
      <div style={{padding:'0.6rem'}}><strong>{m.title}</strong>
        {(m.rating>0||m.runtime)&&<div className="muted">{m.rating>0?`⭐ ${m.rating}`:''}{m.runtime?`${m.rating>0?' · ':''}${m.runtime} دقيقة`:''}</div>}
        <div className="muted">{m.genres.join('، ')}</div>
        {m.release&&<div className="muted">📅 {m.release}</div>}
        {m.scope&&<div className="muted">{m.scope==='country'?'✅ إصدار في الدولة':m.scope==='local'?'🏠 إنتاج محلي':'🌍 إصدار عالمي — تأكد من الحجز'}</div>}
      </div></article>)}
  </div></>;
}
export default function CinemaSection({code,countryName}:{code:string;countryName:string}){
  const [d,setD]=useState<Data|null>(null);
  useEffect(()=>{fetch(`/api/cinema?country=${code}`).then(r=>r.json()).then(setD).catch(()=>setD(null));},[code]);
  return <section className="card">
    <h3>🎬 سينما {countryName} دلوقتي</h3>
    {!d?<p className="muted">جارٍ تحميل الأفلام…</p>:<>
      {!d.configured&&<p>🎟️ احجز وشوف المواعيد من السينمات نفسها:</p>}
      {d.message&&d.configured&&<p className="muted">{d.message}</p>}
      <Row title="🍿 يعرض الآن" movies={d.now}/>
      <Row title="🔜 قادم قريبًا" movies={d.upcoming}/>
      {d.booking.length>0&&<><h4>🎟️ احجز من السينما نفسها</h4>
        <div style={{display:'flex',gap:'0.6rem',flexWrap:'wrap'}}>
          {d.booking.map(b=><a key={b.url} className="btn btn-gold" href={b.url} target="_blank" rel="noopener noreferrer">{b.name} ↗</a>)}
        </div></>}
      <p className="muted">{d.attribution||'مواعيد الحفلات والحجز من مواقع السينمات نفسها، مش من سفرة.'}</p>
    </>}
  </section>;
}
