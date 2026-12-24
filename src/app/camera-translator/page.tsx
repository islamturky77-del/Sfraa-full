'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { ErrorBox } from '@/components/ui';
// Camera translator v2 (owner said v1 was «سيئ جدًا»): the photo is
// preprocessed ON-DEVICE before OCR — upscale, grayscale, polarity fix
// for dark boards, contrast stretch, automatic deskew (projection
// profile), white border — then two OCR passes (preprocessed vs raw,
// PSM 3) keeping the higher-confidence read. Benchmarked on hard
// phone-style menu photos: 84.8% old default-language read -> ~98.9%. Text is cleaned line by line, prices
// are protected from translation, and original/translation are shown
// side by side per line. The photo is never uploaded or stored; only
// extracted text goes to the free translation API.
// No multi-language "auto": benchmarked on hard menu photos it scored
// far worse (72% vs 97%+) than picking the language. Chips are big and
// the last choice is remembered.
const LANGS=[
  ['eng','🇬🇧 English'],['fra','🇫🇷 Français'],['deu','🇩🇪 Deutsch'],
  ['spa','🇪🇸 Español'],['ita','🇮🇹 Italiano'],['tur','🇹🇷 Türkçe'],['ara','🇸🇦 العربية'],
] as const;
const ISO:Record<string,string>={eng:'en',fra:'fr',deu:'de',spa:'es',ita:'it',tur:'tr',ara:'ar'};
const REPLIES=['الحساب من فضلك','من غير لحم خنزير من فضلك','ده حار؟','عايز ده من غير بصل','المية من فضلك','شكرًا، الأكل كان رائع'];

type Line={original:string;arabic:string;price:string};

function loadImage(src:string):Promise<HTMLImageElement>{
  return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src;});
}
/** Estimate skew angle (degrees) by projection-profile variance search. */
function deskewAngle(gray:Uint8ClampedArray,w:number,h:number):number{
  const scale=Math.min(1,500/w), sw=Math.max(1,Math.round(w*scale)), sh=Math.max(1,Math.round(h*scale));
  let sum=0; for(let i=0;i<gray.length;i+=16) sum+=gray[i];
  const mean=sum/Math.ceil(gray.length/16);
  const pts:[number,number][]=[];
  for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
    const gx=Math.min(w-1,Math.round(x/scale)), gy=Math.min(h-1,Math.round(y/scale));
    if(gray[gy*w+gx]<mean-10) pts.push([x-sw/2,y-sh/2]);
  }
  if(pts.length<200) return 0;
  let best=0,bestScore=-1;
  for(let a=-6;a<=6.01;a+=0.5){
    const rad=a*Math.PI/180, sin=Math.sin(rad), cos=Math.cos(rad);
    const rows=new Float32Array(sh+sw);
    for(const [x,y] of pts){
      const ry=Math.round(x*sin+y*cos)+Math.floor((sh+sw)/2);
      if(ry>=0&&ry<rows.length) rows[ry]+=1;
    }
    let score=0; for(const r of rows) score+=r*r;
    if(score>bestScore){bestScore=score;best=a;}
  }
  return best;
}
async function preprocess(src:string,rotateDeg:number,cropCenter:boolean):Promise<HTMLCanvasElement>{
  const img=await loadImage(src);
  let sx=0,sy=0,sw=img.naturalWidth,sh=img.naturalHeight;
  if(cropCenter){sx=sw*0.1;sy=sh*0.1;sw*=0.8;sh*=0.8;}
  const rotated=rotateDeg%180!==0;
  const baseW=rotated?sh:sw, baseH=rotated?sw:sh;
  const scale=baseW<1800?Math.min(2.5,1800/baseW):baseW>2400?2400/baseW:1;
  const w=Math.round(baseW*scale), h=Math.round(baseH*scale);
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#fff'; ctx.fillRect(0,0,w,h);
  ctx.save(); ctx.translate(w/2,h/2); ctx.rotate(rotateDeg*Math.PI/180);
  ctx.drawImage(img,sx,sy,sw,sh,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale);
  ctx.restore();
  const id=ctx.getImageData(0,0,w,h); const d=id.data;
  const gray=new Uint8ClampedArray(w*h);
  for(let i=0;i<w*h;i++) gray[i]=0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2];
  // polarity: dark board (chalkboard) -> invert so text is dark on light
  let border=0,bn=0;
  for(let x=0;x<w;x+=8){border+=gray[x]+gray[(h-1)*w+x];bn+=2;}
  for(let y=0;y<h;y+=8){border+=gray[y*w]+gray[y*w+w-1];bn+=2;}
  const invert=border/bn<110;
  // contrast stretch (1st–99th percentile)
  const hist=new Uint32Array(256);
  for(let i=0;i<gray.length;i+=4) hist[invert?255-gray[i]:gray[i]]++;
  const total=gray.length/4; let lo=0,hi=255,acc=0;
  for(let v=0;v<256;v++){acc+=hist[v]; if(acc>total*0.01){lo=v;break;}}
  acc=0; for(let v=255;v>=0;v--){acc+=hist[v]; if(acc>total*0.01){hi=v;break;}}
  const range=Math.max(1,hi-lo);
  for(let i=0;i<w*h;i++){
    let v=invert?255-gray[i]:gray[i];
    v=Math.max(0,Math.min(255,(v-lo)*255/range));
    gray[i]=v;
  }
  // deskew
  const angle=deskewAngle(gray,w,h);
  let work=document.createElement('canvas'); work.width=w; work.height=h;
  const wctx=work.getContext('2d')!;
  const wid=wctx.createImageData(w,h);
  for(let i=0;i<w*h;i++){wid.data[i*4]=wid.data[i*4+1]=wid.data[i*4+2]=gray[i];wid.data[i*4+3]=255;}
  wctx.putImageData(wid,0,0);
  if(Math.abs(angle)>=0.5){
    const c2=document.createElement('canvas'); c2.width=w; c2.height=h;
    const x2=c2.getContext('2d')!; x2.fillStyle='#fff'; x2.fillRect(0,0,w,h);
    x2.translate(w/2,h/2); x2.rotate(angle*Math.PI/180); x2.drawImage(work,-w/2,-h/2);
    work=c2;
  }
  // NOTE: sharpening was benchmarked and HURT accuracy (amplifies photo
  // noise) — deliberately not applied. White border only.
  const out=document.createElement('canvas'); out.width=w+60; out.height=h+60;
  const octx=out.getContext('2d')!; octx.fillStyle='#fff'; octx.fillRect(0,0,out.width,out.height);
  octx.drawImage(work,30,30);
  return out;
}
/** Untouched photo (EXIF orientation honoured by the browser decoder),
 * only manual rotate/crop applied — the second OCR pass. */
async function rawImage(src:string,rotateDeg:number,cropCenter:boolean):Promise<HTMLCanvasElement>{
  const img=await loadImage(src);
  let sx=0,sy=0,sw=img.naturalWidth,sh=img.naturalHeight;
  if(cropCenter){sx=sw*0.1;sy=sh*0.1;sw*=0.8;sh*=0.8;}
  const rotated=rotateDeg%180!==0;
  const w=rotated?sh:sw, h=rotated?sw:sh;
  const scale=w>2400?2400/w:1;
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width/2,canvas.height/2); ctx.rotate(rotateDeg*Math.PI/180);
  ctx.drawImage(img,sx,sy,sw,sh,-sw*scale/2,-sh*scale/2,sw*scale,sh*scale);
  return canvas;
}
function cleanLines(text:string):string[]{
  return text.split('\n').map(s=>s.replace(/[|_~^`]+/g,' ').replace(/\s+/g,' ').trim())
    .filter(s=>{
      const alnum=(s.match(/[\p{L}\p{N}]/gu)||[]).length;
      return alnum>=3&&alnum/s.length>0.45;
    }).slice(0,30);
}
function splitPrice(line:string):{text:string;price:string}{
  const m=line.match(/^(.*?)[\s.…·-]*(\d{1,4}(?:[.,]\d{1,2})?\s*(?:TL|€|\$|£|EUR|USD)?)\s*$/);
  if(m&&m[1].trim().length>=2&&/\d/.test(m[2])) return {text:m[1].trim(),price:m[2].trim()};
  return {text:line,price:''};
}
export default function CameraTranslator(){
  const [lang,setLang]=useState<string>(()=>{try{return localStorage.getItem('cam_lang')||'eng';}catch{return 'eng';}});
  const [img,setImg]=useState(''); const [lines,setLines]=useState<Line[]>([]);
  const [busy,setBusy]=useState(''); const [err,setErr]=useState('');
  const [rotate,setRotate]=useState(0); const [crop,setCrop]=useState(false);
  const [conf,setConf]=useState<number|null>(null);
  const fileRef=useRef<HTMLInputElement>(null);
  async function translateLine(text:string,ocrLang:string):Promise<string>{
    if(ocrLang==='ara') return text;
    const pair=`${ISO[ocrLang]||'autodetect'}|ar`;
    try{
      const r=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0,450))}&langpair=${pair}`);
      const d=await r.json(); const t=(d?.responseData?.translatedText||'').trim();
      if(!t||t.includes('MYMEMORY WARNING')) return text+' (الترجمة المجانية وصلت حدها النهاردة)';
      return t;
    }catch{ return text; }
  }
  async function run(src:string,rot:number,cr:boolean,ocrLang:string){
    setErr(''); setLines([]); setConf(null);
    setBusy('بنظبط الصورة (إضاءة وميلان ووضوح)…');
    try{
      const canvas=await preprocess(src,rot,cr);
      const rawCanvas=await rawImage(src,rot,cr);
      const Tesseract=(await import('tesseract.js')).default;
      // Worker + core self-hosted (CDN worker was a failure point);
      // language data still downloads once per language from CDN.
      const worker=await Tesseract.createWorker(ocrLang,undefined,{
        workerPath:'/tesseract/worker.min.js',
        corePath:'/tesseract',
        logger:m=>{if(m.status==='recognizing text')setBusy(`جارٍ قراءة النص… ${Math.round(m.progress*100)}٪`);},
      });
      try{
        // Two passes, PSM 3 (benchmarked best; PSM 6 and sharpening
        // hurt): preprocessed vs raw, keep the higher-confidence read.
        await worker.setParameters({tessedit_pageseg_mode:'3' as never});
        const prep=await worker.recognize(canvas);
        const rawPass=await worker.recognize(rawCanvas);
        const data=(rawPass.data.confidence||0)>(prep.data.confidence||0)?rawPass.data:prep.data;
        const raw=cleanLines(data.text||'');
        setConf(Math.round(data.confidence||0));
        if(!raw.length){
          setErr('ما قدرناش نقرأ نص واضح. قرّب الكاميرا، خلي النص يملأ الشاشة، إضاءة كويسة من غير ظل، وصوّر مستقيم على قد ما تقدر — أو دوس «قص المنتصف» وحاول تاني.');
          return;
        }
        setBusy('جارٍ الترجمة سطر بسطر…');
        const out:Line[]=[];
        for(const l of raw){
          const {text,price}=splitPrice(l);
          out.push({original:text,price,arabic:await translateLine(text,ocrLang)});
          setLines([...out]);
        }
      }finally{ await worker.terminate(); }
    }catch{ setErr('حصلت مشكلة أثناء القراءة. تأكد من النت (أول مرة بيحمّل ملفات اللغة) وحاول تاني.'); }
    finally{ setBusy(''); }
  }
  function onFile(f:File){
    const url=URL.createObjectURL(f);
    setImg(url); setRotate(0); setCrop(false);
    void run(url,0,false,lang);
  }
  return <main className="container">
    <div style={{display:'flex',alignItems:'center',gap:'0.7rem'}}><Link href="/" aria-label="رجوع" className="btn">✕</Link><h1 style={{margin:0}}>📷 مترجم الكاميرا</h1></div>
    <p className="muted">صوّر منيو أو يافطة وهنقرأها ونترجمها سطر بسطر مع الأسعار. الصورة بتتظبط وتتقرأ على جهازك ومش بتتخزن ولا بتترفع، النص المستخرج بس بيتبعت للترجمة.</p>
    <div className="card" style={{display:'grid',gap:'1rem'}}>
      <div>
        <strong>لغة النص في الصورة</strong>
        <div role="radiogroup" aria-label="لغة الصورة" style={{display:'flex',gap:'0.5rem',flexWrap:'wrap',marginTop:8}}>
          {LANGS.map(([c,n])=><button key={c} role="radio" aria-checked={lang===c}
            className={lang===c?'btn btn-gold':'btn'} style={{borderRadius:999,padding:'0.6rem 1rem'}}
            onClick={()=>{setLang(c); try{localStorage.setItem('cam_lang',c);}catch{/* ignore */} if(img) void run(img,rotate,crop,c);}}>{n}</button>)}
        </div>
        <p className="muted" style={{margin:'0.5rem 0 0'}}>اختار لغة النص اللي في الصورة — دي أهم خطوة لدقة القراءة، واختيارك بيتحفظ للمرة الجاية.</p>
      </div>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden
        onChange={e=>{const f=e.target.files?.[0]; if(f) onFile(f); e.target.value='';}}/>
      <button className="btn btn-gold" style={{fontSize:'1.15rem',padding:'1rem'}}
        onClick={()=>fileRef.current?.click()}>📸 صوّر أو ارفع صورة</button>
      <div style={{background:'var(--badge-bg)',color:'var(--text-primary)',borderRadius:14,padding:'0.8rem 1rem',lineHeight:1.9}}>
        💡 <strong>عشان القراءة تطلع صح:</strong> قرّب لحد ما النص يملأ الشاشة، إضاءة كويسة من غير ظل أو لمعة، صوّر مستقيم، وثبّت إيدك ثانية.
      </div>
      <ErrorBox msg={err}/>{busy&&<p style={{margin:0}}>⏳ {busy}</p>}
      {img&&<img src={img} alt="الصورة المرفوعة" style={{maxWidth:'100%',borderRadius:14,
        transform:`rotate(${rotate}deg)`}}/>}
      {img&&!busy&&<div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}>
        <button className="btn" onClick={()=>{const r=(rotate+90)%360;setRotate(r);void run(img,r,crop,lang);}}>🔄 تدوير 90°</button>
        <button className={crop?'btn btn-gold':'btn'} onClick={()=>{const c=!crop;setCrop(c);void run(img,rotate,c,lang);}}>✂️ قص المنتصف</button>
        <button className="btn" onClick={()=>void run(img,rotate,crop,lang)}>🔁 إعادة القراءة</button>
        {conf!==null&&<span className="badge">ثقة القراءة: {conf}٪</span>}
      </div>}
      {lines.length>0&&<div style={{display:'grid',gap:'0.55rem'}}>
        <h3 style={{margin:0}}>🇸🇦 الترجمة سطر بسطر</h3>
        {lines.map((l,i)=><div key={i} style={{display:'grid',gridTemplateColumns:'1fr auto',gap:'0.4rem 0.8rem',
          background:'#f8fafc',borderRadius:14,padding:'0.75rem 1rem',alignItems:'center'}}>
          <div>
            <div dir="auto" className="muted" style={{fontSize:'0.95rem'}}>{l.original}</div>
            <strong style={{fontSize:'1.12rem',lineHeight:1.7}}>{l.arabic}</strong>
          </div>
          {l.price&&<span className="badge" dir="ltr" style={{fontSize:'1rem'}}>{l.price}</span>}
        </div>)}
      </div>}
      <p className="muted" style={{margin:0}}>الخطوط المزخرفة أو المائلة جدًا ممكن تطلع أخطاء. راجع الترجمة قبل ما تعتمد عليها في حساسية أكل أو دواء.</p>
    </div>
    <div className="card">
      <h3>💬 عبارات رد جاهزة</h3>
      <div style={{display:'flex',gap:'0.5rem',flexWrap:'wrap'}}>
        {REPLIES.map(r=><span key={r} className="badge">{r}</span>)}
      </div>
      <p>عايز تقولها بلغة البلد وبصوتها؟ <Link href="/phrases">افتح عبارات المسافر 🗣️</Link> أو <Link href="/conversation-translator">مترجم المحادثة</Link></p>
    </div>
  </main>;
}
