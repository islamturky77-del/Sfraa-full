'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Shell, ErrorBox } from '@/components/ui';
// Camera translator: OCR runs entirely on-device (Tesseract.js, free/open
// source). The photo is never uploaded or stored; only the extracted text
// is sent to the free MyMemory translation API to render it in Arabic.
const LANGS=[['eng','English'],['fra','Français'],['deu','Deutsch'],['spa','Español'],['ita','Italiano'],['tur','Türkçe'],['ara','العربية']] as const;
const REPLIES=['الحساب من فضلك','من غير لحم خنزير من فضلك','ده حار؟','عايز ده من غير بصل','المية من فضلك','شكرًا، الأكل كان رائع'];
export default function CameraTranslator(){
  const [lang,setLang]=useState('eng'); const [img,setImg]=useState('');
  const [ocr,setOcr]=useState(''); const [ar,setAr]=useState('');
  const [busy,setBusy]=useState(''); const [err,setErr]=useState('');
  const fileRef=useRef<HTMLInputElement>(null);
  async function translate(text:string){
    const chunks=text.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,20);
    const out:string[]=[];
    for(const c of chunks){
      try{
        const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(c.slice(0,450))}&langpair=${lang==='ara'?'ar':'autodetect'}|ar`);
        const d=await r.json(); const t=d?.responseData?.translatedText||''; out.push(t.includes('MYMEMORY WARNING')?c+' (الترجمة المجانية وصلت حدها النهاردة)':t||c);
      }catch{ out.push(c); }
    }
    return out.join('\n');
  }
  async function onFile(f:File){
    setErr(''); setOcr(''); setAr(''); setImg(URL.createObjectURL(f));
    setBusy('جارٍ قراءة النص من الصورة على جهازك…');
    try{
      const Tesseract=(await import('tesseract.js')).default;
      const {data}=await Tesseract.recognize(f,lang);
      const text=(data.text||'').trim();
      if(!text){setErr('ما قدرناش نقرأ نص واضح من الصورة. قرّب الكاميرا وخلي الإضاءة كويسة وحاول تاني.');return;}
      setOcr(text); setBusy('جارٍ الترجمة للعربية…');
      setAr(lang==='ara'?text:await translate(text));
    }catch{ setErr('حصلت مشكلة أثناء القراءة. تأكد من النت وحاول تاني.'); }
    finally{ setBusy(''); }
  }
  const box={whiteSpace:'pre-wrap' as const,background:'#f8fafc',borderRadius:14,padding:'1rem',lineHeight:1.9};
  return <Shell>
    <h1>📷 مترجم الكاميرا</h1>
    <p className="muted">صوّر منيو أو يافطة، وهنقرأ النص ونترجمه للعربية. الصورة بتتقرأ على جهازك ومش بتتخزن ولا بتترفع، النص المستخرج بس هو اللي بيتبعت للترجمة.</p>
    <div className="card" style={{display:'grid',gap:'1rem'}}>
      <label>لغة النص في الصورة
        <select aria-label="لغة الصورة" value={lang} onChange={e=>setLang(e.target.value)}
          style={{width:'100%',padding:'0.8rem',borderRadius:12,border:'1px solid #ddd'}}>
          {LANGS.map(([c,n])=><option key={c} value={c}>{n}</option>)}
        </select></label>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden
        onChange={e=>{const f=e.target.files?.[0]; if(f) void onFile(f);}}/>
      <button className="btn btn-gold" onClick={()=>fileRef.current?.click()}>📸 صوّر أو ارفع صورة</button>
      <ErrorBox msg={err}/>{busy&&<p>{busy}</p>}
      {img&&<img src={img} alt="الصورة المرفوعة" style={{maxWidth:'100%',borderRadius:14}}/>}
      {ocr&&<><h3>النص المقروء</h3><div style={box} dir="auto">{ocr}</div></>}
      {ar&&<><h3>🇸🇦 الترجمة للعربية</h3><div style={box}>{ar}</div></>}
      <p className="muted">القراءة أحسن مع نص مطبوع واضح وإضاءة كويسة، والخطوط المزخرفة أو المائلة ممكن تطلع أخطاء. راجع الترجمة قبل ما تعتمد عليها في حساسية أكل أو دواء.</p>
    </div>
    <div className="card">
      <h3>💬 عبارات رد جاهزة</h3>
      <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}>
        {REPLIES.map(r=><span key={r} className="badge">{r}</span>)}
      </div>
      <p>عايز تقولها بلغة البلد وبصوتها؟ <Link href="/phrases">افتح عبارات المسافر 🗣️</Link></p>
    </div>
  </Shell>;
}
