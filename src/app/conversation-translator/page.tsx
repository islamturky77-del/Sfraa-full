'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ErrorBox } from '@/components/ui';
import { playPhrase, playMeaning, preloadPhraseAudio, preloadMeaningAudio } from '@/lib/speak';
// Live conversation translator, radically simplified at the owner's
// request: ONE screen, TWO big buttons. Tap «أنا أتكلم عربي» and speak —
// it translates and speaks in the other language automatically. Tap
// «هو يتكلم» and let the other person speak — it translates to Arabic
// and speaks it. Quick phrases play the natural recorded voice from
// عبارات المسافر; free sentences use the best device voice available
// (labelled honestly — device speech is not a human recording).
const LANGS=[
  ['tr','🇹🇷 التركية','tr-TR'],['fr','🇫🇷 الفرنسية','fr-FR'],['en','🇬🇧 الإنجليزية','en-US'],
  ['de','🇩🇪 الألمانية','de-DE'],['es','🇪🇸 الإسبانية','es-ES'],['it','🇮🇹 الإيطالية','it-IT'],
] as const;
// Quick phrases use the EXACT builtin phrase texts so the natural
// recorded voice plays instead of device TTS.
const QUICK:{ar:string;phrases:Record<string,string>}[]=[
  {ar:'👋 أهلًا',phrases:{tr:'Merhaba',fr:'Bonjour',en:'Hello',de:'Guten Tag',es:'Hola',it:'Buongiorno'}},
  {ar:'🧾 الحساب من فضلك',phrases:{tr:'Hesabı alabilir miyim?',fr:"L’addition, s’il vous plaît",en:'The bill, please',de:'Die Rechnung, bitte',es:'La cuenta, por favor',it:'Il conto, per favore'}},
  {ar:'🚇 فين أقرب محطة مترو؟',phrases:{tr:'En yakın metro istasyonu nerede?',fr:'Où est la station de métro la plus proche ?',en:'Where is the nearest metro station?',de:'Wo ist die nächste U-Bahn-Station?',es:'¿Dónde está la estación de metro más cercana?',it:'Dov’è la stazione della metro più vicina?'}},
  {ar:'💰 بكام ده؟',phrases:{tr:'Bu ne kadar?',fr:'Combien ça coûte ?',en:'How much is this?',de:'Wie viel kostet das?',es:'¿Cuánto cuesta?',it:'Quanto costa?'}},
  {ar:'🙏 شكرًا جدًا',phrases:{tr:'Çok teşekkür ederim',fr:'Merci beaucoup',en:'Thank you very much',de:'Vielen Dank',es:'Muchas gracias',it:'Grazie mille'}},
  {ar:'🆘 النجدة! محتاج دكتور',phrases:{tr:'Yardım edin! Doktora ihtiyacım var',fr:'Au secours ! J’ai besoin d’un médecin',en:'Help! I need a doctor',de:'Hilfe! Ich brauche einen Arzt',es:'¡Ayuda! Necesito un médico',it:'Aiuto! Ho bisogno di un medico'}},
];
type Dir='me'|'them';
type Msg={from:Dir;original:string;translated:string;voice:'natural'|'device'|''};
export default function ConversationTranslator(){
  const [lang,setLang]=useState<string>('tr');
  const [msgs,setMsgs]=useState<Msg[]>([]);
  const [busy,setBusy]=useState(false); const [err,setErr]=useState('');
  const [listening,setListening]=useState<Dir|null>(null);
  const [liveText,setLiveText]=useState('');
  const [text,setText]=useState(''); const [textDir,setTextDir]=useState<Dir>('me');
  const [srOk,setSrOk]=useState(true);
  const recogRef=useRef<{stop:()=>void}|null>(null);
  const langName=LANGS.find(l=>l[0]===lang)?.[1]||'';
  const locale=LANGS.find(l=>l[0]===lang)?.[2]||'en-US';
  useEffect(()=>{preloadPhraseAudio(lang);preloadMeaningAudio();
    const w=window as unknown as {webkitSpeechRecognition?:unknown;SpeechRecognition?:unknown};
    setSrOk(Boolean(w.webkitSpeechRecognition||w.SpeechRecognition));
  },[lang]);
  async function speakOut(translated:string,from:Dir):Promise<'natural'|'device'|''>{
    // Natural recording when the sentence matches a builtin phrase or
    // meaning; otherwise the best device voice (natural/neural/premium
    // preferred inside speak.ts), labelled in the UI.
    const r=from==='me'
      ? await playPhrase({phrase:translated,language:lang,rate:0.95})
      : await playMeaning(translated,0.95);
    return r==='audio'?'natural':r==='device'?'device':'';
  }
  async function translateAndSpeak(q:string,from:Dir){
    const clean=q.trim(); if(!clean||busy) return;
    setBusy(true); setErr(''); setLiveText('');
    const pair=from==='me'?`ar|${lang}`:`${lang}|ar`;
    try{
      const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean.slice(0,450))}&langpair=${pair}`);
      const d=await r.json(); const t=(d?.responseData?.translatedText||'').trim();
      if(!t||t.includes('MYMEMORY WARNING')){
        setErr('خدمة الترجمة المجانية وصلت حدها النهاردة من الشبكة دي. استخدم العبارات الجاهزة تحت، أو جرّب بعد شوية.');
        return;
      }
      const msg:Msg={from,original:clean,translated:t,voice:''};
      setMsgs(m=>[msg,...m].slice(0,6)); setText('');
      const voice=await speakOut(t,from);
      setMsgs(m=>m.map((x,i)=>i===0?{...x,voice}:x));
    }catch{ setErr('تعذرت الترجمة، تأكد من النت وحاول تاني.'); }
    finally{ setBusy(false); }
  }
  async function quick(q:{ar:string;phrases:Record<string,string>}){
    if(busy) return; setErr('');
    const phrase=q.phrases[lang]; if(!phrase) return;
    const msg:Msg={from:'me',original:q.ar.replace(/^\S+\s/,''),translated:phrase,voice:''};
    setMsgs(m=>[msg,...m].slice(0,6));
    const voice=await speakOut(phrase,'me');
    setMsgs(m=>m.map((x,i)=>i===0?{...x,voice}:x));
  }
  function listen(from:Dir){
    if(listening){recogRef.current?.stop();setListening(null);return;}
    const w=window as unknown as {webkitSpeechRecognition?:new()=>Rec;SpeechRecognition?:new()=>Rec};
    type Rec={lang:string;interimResults:boolean;continuous:boolean;
      onresult:(e:{results:ArrayLike<{isFinal:boolean;0:{transcript:string}}>})=>void;
      onend:()=>void;onerror:(e:{error?:string})=>void;start:()=>void;stop:()=>void};
    const SR=w.webkitSpeechRecognition||w.SpeechRecognition;
    if(!SR){setSrOk(false);setTextDir(from);
      setErr('التعرف الصوتي مش متاح في المتصفح ده (بيشتغل أحسن في Chrome). اكتب الجملة تحت ودوس «ترجم وانطق».');
      document.getElementById('conv-text')?.focus(); return;}
    const rec=new SR(); recogRef.current=rec;
    rec.lang=from==='me'?'ar-EG':locale; rec.interimResults=true; rec.continuous=false;
    let finalText='';
    rec.onresult=e=>{
      let interim='';
      for(let i=0;i<e.results.length;i++){const r=e.results[i];
        if(r.isFinal) finalText+=r[0].transcript; else interim+=r[0].transcript;}
      setLiveText((finalText+interim).trim());
    };
    rec.onend=()=>{setListening(null);
      const t=finalText.trim();
      if(t) void translateAndSpeak(t,from);
      else {setLiveText('');setErr('ما سمعناش كلام واضح، قرّب الموبايل واتكلم على مهلك وحاول تاني.');}};
    rec.onerror=e=>{setListening(null);setLiveText('');
      if(e.error==='not-allowed') setErr('المتصفح منع الميكروفون. اسمح بالميكروفون من إعدادات الموقع، أو اكتب الجملة تحت.');
      else if(e.error!=='aborted') setErr('ما سمعناش كلام واضح، حاول تاني أو اكتب الجملة تحت.');};
    setErr(''); setLiveText(''); setListening(from);
    try{rec.start();}catch{setListening(null);}
  }
  const last=msgs[0];
  const bigBtn=(from:Dir,label:string,sub:string,bg:string)=>(
    <button onClick={()=>listen(from)} disabled={busy&&listening!==from}
      aria-label={label}
      style={{minHeight:132,borderRadius:24,border:'none',cursor:'pointer',color:'#fff',background:bg,
        display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:6,padding:'1rem 0.5rem',
        boxShadow:listening===from?'0 0 0 5px rgba(245,197,66,0.85)':'0 8px 24px rgba(0,0,0,0.18)',
        transform:listening===from?'scale(0.98)':'none',transition:'all .15s'}}>
      <span style={{fontSize:'2.6rem',lineHeight:1}}>{listening===from?'⏹️':'🎙️'}</span>
      <strong style={{fontSize:'1.35rem'}}>{listening===from?'بيسمعك… دوس للإيقاف':label}</strong>
      <span style={{opacity:0.92,fontSize:'0.95rem'}}>{sub}</span>
    </button>
  );
  return <main className="container">
    <div style={{maxWidth:600,margin:'0 auto',display:'grid',gap:'0.9rem'}}>
      <div style={{display:'flex',alignItems:'center',gap:'0.7rem'}}><Link href="/" aria-label="رجوع" className="btn">✕</Link><h1 style={{margin:0}}>🗣️ مترجم المحادثة</h1></div>
      <div role="radiogroup" aria-label="لغة البلد" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(104px,1fr))',gap:'0.5rem'}}>
        {LANGS.map(([c,n])=><button key={c} role="radio" aria-checked={lang===c} onClick={()=>setLang(c)}
          className={lang===c?'btn btn-gold':'btn'}
          style={{minHeight:48,fontSize:'1.05rem',padding:'0.7rem 0.6rem',borderRadius:999}}>{n}</button>)}
      </div>
      <div className="card" style={{minHeight:190,display:'flex',flexDirection:'column',justifyContent:'center',gap:'0.5rem',textAlign:'center'}}>
        {listening
          ? <><div style={{fontSize:'2rem'}}>🎙️</div>
              <strong style={{fontSize:'1.3rem'}}>{listening==='me'?'اتكلم عربي على مهلك…':`خليه يتكلم ${langName}…`}</strong>
              {liveText&&<div dir="auto" style={{fontSize:'1.4rem'}}>{liveText}</div>}</>
          : last
          ? <><div className="muted" dir="auto" style={{fontSize:'1.05rem'}}>{last.from==='me'?'انت قلت: ':'هو قال: '}{last.original}</div>
              <strong dir="auto" style={{fontSize:'2rem',lineHeight:1.5}}>{last.translated}</strong>
              <div style={{display:'flex',gap:'0.5rem',justifyContent:'center',alignItems:'center',flexWrap:'wrap'}}>
                <button className="btn" onClick={()=>void speakOut(last.translated,last.from)}>🔊 اسمع تاني</button>
                {last.voice==='natural'&&<span className="badge">🎧 تسجيل صوتي طبيعي</span>}
                {last.voice==='device'&&<span className="badge">🔈 صوت الجهاز</span>}
              </div></>
          : <><div style={{fontSize:'2.2rem'}}>💬</div>
              <strong style={{fontSize:'1.25rem'}}>دوس الزر واتكلم، الترجمة والنطق تلقائي</strong>
              <span className="muted">مش محتاج تبدّل اتجاه ولا تدوس ترجمة.</span></>}
        {busy&&<p className="muted" style={{margin:0}}>جارٍ الترجمة…</p>}
      </div>
      <ErrorBox msg={err}/>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.8rem'}}>
        {bigBtn('me','أنا أتكلم عربي',`هيتترجم وينطق ${langName}`,'linear-gradient(150deg,#6d28d9,#4c1d95)')}
        {bigBtn('them','هو يتكلم',`يتكلم ${langName} وتسمع عربي`,'linear-gradient(150deg,#b45309,#92400e)')}
      </div>
      <div>
        <strong>عبارات جاهزة بصوت طبيعي — دوس واسمع:</strong>
        <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap',marginTop:8}}>
          {QUICK.map(q=><button key={q.ar} className="btn" style={{fontSize:'1rem',padding:'0.65rem 1rem',borderRadius:999}}
            onClick={()=>void quick(q)}>{q.ar}</button>)}
        </div>
      </div>
      <details>
        <summary style={{cursor:'pointer',fontWeight:600}}>⌨️ الكتابة بدل الصوت{srOk?'':' (التعرف الصوتي مش متاح هنا)'}</summary>
        <div style={{display:'grid',gap:'0.6rem',marginTop:10}}>
          <div style={{display:'flex',gap:'0.5rem'}}>
            <button className={textDir==='me'?'btn btn-gold':'btn'} onClick={()=>setTextDir('me')}>أنا أكتب عربي</button>
            <button className={textDir==='them'?'btn btn-gold':'btn'} onClick={()=>setTextDir('them')}>هو يكتب {langName}</button>
          </div>
          <div style={{display:'flex',gap:'0.5rem'}}>
            <input id="conv-text" aria-label="النص" value={text} onChange={e=>setText(e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter')void translateAndSpeak(text,textDir);}}
              placeholder={textDir==='me'?'اكتب بالعربية…':'اكتب بلغة البلد…'}
              style={{flex:1,padding:'0.9rem',borderRadius:14,border:'1px solid #ddd',fontSize:'1.1rem'}}/>
            <button className="btn btn-gold" disabled={busy} onClick={()=>void translateAndSpeak(text,textDir)}>ترجم وانطق</button>
          </div>
        </div>
      </details>
      {msgs.length>1&&<div className="card" style={{display:'grid',gap:'0.5rem'}}>
        <strong>آخر المحادثة</strong>
        {msgs.slice(1).map((m,i)=><div key={i} dir="auto">
          <span className="muted">{m.original}</span> ← <strong>{m.translated}</strong></div>)}
      </div>}
      <p className="muted" style={{fontSize:'0.9rem'}}>بصراحة: العبارات الجاهزة بتسجيل طبيعي، والجمل الحرة بصوت جهازك (بنختار أحسن صوت متاح) فممكن يبان آلي شوية. التعرف الصوتي أحسن في Chrome وممكن ما يتوفرش على آيفون، وساعتها الكتابة شغالة. عبارات أكتر في <Link href="/phrases">عبارات المسافر</Link>. المحادثة مش بتتخزن.</p>
    </div>
  </main>;
}
