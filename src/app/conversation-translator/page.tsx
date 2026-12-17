'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
// Live conversation translator: browser speech recognition (when available)
// + free MyMemory translation + device speech synthesis with a language-
// matched voice. Honest limits are shown in the UI; nothing is stored.
const LANGS=[['tr','التركية','tr-TR'],['fr','الفرنسية','fr-FR'],['en','الإنجليزية','en-US'],['de','الألمانية','de-DE'],['es','الإسبانية','es-ES'],['it','الإيطالية','it-IT']] as const;
const QUICK=['أهلًا، محتاج مساعدة','الحساب من فضلك','فين أقرب محطة مترو؟','بكام ده؟','شكرًا جدًا','أنا تايه، ممكن تدلني؟'];
type Msg={from:'me'|'them';original:string;translated:string};
export default function ConversationTranslator(){
  const [lang,setLang]=useState('tr'); const [dir,setDir]=useState<'ar2x'|'x2ar'>('ar2x');
  const [text,setText]=useState(''); const [msgs,setMsgs]=useState<Msg[]>([]);
  const [busy,setBusy]=useState(false); const [err,setErr]=useState(''); const [listening,setListening]=useState(false);
  const recogRef=useRef<{stop:()=>void}|null>(null);
  const locale=LANGS.find(l=>l[0]===lang)?.[2]||'en-US';
  function speak(t:string,loc:string){
    try{ const u=new SpeechSynthesisUtterance(t); u.lang=loc;
      const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith(loc.slice(0,2)));
      if(v)u.voice=v; speechSynthesis.cancel(); speechSynthesis.speak(u);
    }catch{/* ignore */}
  }
  async function send(input?:string){
    const q=(input??text).trim(); if(!q||busy) return;
    setBusy(true); setErr('');
    const pair=dir==='ar2x'?`ar|${lang}`:`${lang}|ar`;
    try{
      const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q.slice(0,450))}&langpair=${pair}`);
      const d=await r.json(); const t=d?.responseData?.translatedText||'';
      if(!t||t.includes('MYMEMORY WARNING')){setErr('خدمة الترجمة المجانية وصلت حدها النهاردة من الشبكة دي، جرّب بعد شوية أو استخدم عبارات المسافر الجاهزة.');return;}
      setMsgs(m=>[...m,{from:dir==='ar2x'?'me':'them',original:q,translated:t}]);
      setText(''); speak(t,dir==='ar2x'?locale:'ar-EG');
    }catch{ setErr('تعذرت الترجمة، تأكد من النت وحاول تاني.'); }
    finally{ setBusy(false); }
  }
  function listen(){
    const SR=(window as unknown as {webkitSpeechRecognition?:new()=>{lang:string;interimResults:boolean;onresult:(e:{results:{0:{transcript:string}}[]})=>void;onend:()=>void;onerror:()=>void;start:()=>void;stop:()=>void};
      SpeechRecognition?:new()=>never}).webkitSpeechRecognition;
    if(!SR){setErr('التعرف الصوتي مش متاح في المتصفح ده، اكتب النص أو جرّب Chrome.');return;}
    const rec=new SR(); recogRef.current=rec;
    rec.lang=dir==='ar2x'?'ar-EG':locale; rec.interimResults=false;
    rec.onresult=e=>{const t=e.results[0][0].transcript; setText(t); void send(t);};
    rec.onend=()=>setListening(false); rec.onerror=()=>{setListening(false);setErr('ما سمعناش كلام واضح، قرّب الموبايل وحاول تاني.');};
    setListening(true); rec.start();
  }
  return <Shell>
    <h1>🗣️ مترجم المحادثة الحي</h1>
    <p className="muted">اتكلم عربي وهنترجم وننطق بلغة البلد، وبدّل الاتجاه عشان تفهم الرد. المحادثة مش بتتخزن.</p>
    <div className="card" style={{display:'grid',gap:'0.9rem'}}>
      <div style={{display:'flex',gap:'0.6rem',flexWrap:'wrap',alignItems:'center'}}>
        <select aria-label="لغة البلد" value={lang} onChange={e=>setLang(e.target.value)}
          style={{padding:'0.7rem',borderRadius:12,border:'1px solid #ddd'}}>
          {LANGS.map(([c,n])=><option key={c} value={c}>{n}</option>)}
        </select>
        <strong>{dir==='ar2x'?`العربية ← ${LANGS.find(l=>l[0]===lang)?.[1]}`:`${LANGS.find(l=>l[0]===lang)?.[1]} ← العربية`}</strong>
        <button className="btn" onClick={()=>setDir(d=>d==='ar2x'?'x2ar':'ar2x')}>🔄 تبادل الاتجاه</button>
      </div>
      <div style={{display:'grid',gap:'0.6rem',maxHeight:340,overflowY:'auto'}}>
        {msgs.length===0&&<p className="muted">ابدأ بجملة أو دوس الميكروفون واتكلم.</p>}
        {msgs.map((m,i)=><div key={i} style={{justifySelf:m.from==='me'?'start':'end',background:m.from==='me'?'#eef2ff':'#fef9c3',borderRadius:14,padding:'0.7rem 1rem',maxWidth:'85%'}}>
          <div className="muted" dir="auto">{m.original}</div>
          <strong dir="auto">{m.translated}</strong>
          <div style={{display:'flex',gap:'0.4rem',marginTop:4}}>
            <button className="btn" onClick={()=>speak(m.translated,m.from==='me'?locale:'ar-EG')}>🔊 اسمع</button>
            <button className="btn" onClick={()=>navigator.clipboard?.writeText(m.translated)}>📋 نسخ</button>
          </div></div>)}
      </div>
      <ErrorBox msg={err}/>
      <div style={{display:'flex',gap:'0.5rem'}}>
        <input aria-label="النص" value={text} onChange={e=>setText(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter')void send();}}
          placeholder={dir==='ar2x'?'اكتب بالعربية…':'اكتب بلغة البلد أو خلي الطرف التاني يتكلم…'}
          style={{flex:1,padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}/>
        <button className="btn" onClick={listen}>{listening?'⏹ بيستمع…':'🎙️ اتكلم'}</button>
        <button className="btn btn-gold" disabled={busy} onClick={()=>void send()}>{busy?'…':'ترجم'}</button>
      </div>
      <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}>
        {QUICK.map(q=><button key={q} className="btn" onClick={()=>{setDir('ar2x');void send(q);}}>{q}</button>)}
      </div>
      <p className="muted">حدود بصراحة: التعرف الصوتي بيشتغل أحسن في Chrome وممكن ما يتوفرش على آيفون، والنطق بصوت جهازك فجودته حسب اللغة، والترجمة المجانية ليها حد يومي. عبارات جاهزة بصوت طبيعي في <Link href="/phrases">عبارات المسافر</Link>.</p>
    </div>
  </Shell>;
}
