'use client';
import{useEffect,useMemo,useRef,useState}from'react';
import{defaultReelEdit,flagEmoji,reelFilterCss,REEL_FILTERS,type ReelEdit}from'@/lib/reelEdit';
import styles from'./ReelEditor.module.css';
const CATS=['شاطئ','طعام','مغامرة','ثقافي','تاريخي','عائلي','اقتصادي','فاخر','طبيعة','مدينة'];
type Meta={caption:string;country:string;category:string;tags:string};
export default function ReelEditor({onClose,onPublish,setup}:{onClose:()=>void;setup?:boolean;onPublish:(f:File,e:ReelEdit,m:Meta,poster:Blob|null,exported:boolean)=>Promise<void>}){
 const[file,setFile]=useState<File|null>(null);const[url,setUrl]=useState('');const[duration,setDuration]=useState(0);
 const[edit,setEdit]=useState<ReelEdit>(()=>{try{return{...defaultReelEdit,...JSON.parse(localStorage.getItem('sfraa-reel-draft-edit')||'{}')}}catch{return defaultReelEdit}});
 const[meta,setMeta]=useState<Meta>(()=>{try{return{caption:'',country:'EG',category:CATS[0],tags:'',...JSON.parse(localStorage.getItem('sfraa-reel-draft-meta')||'{}')}}catch{return{caption:'',country:'EG',category:CATS[0],tags:''}}});
 const[tab,setTab]=useState('trim');const[busy,setBusy]=useState('');const[progress,setProgress]=useState(0);const[note,setNote]=useState('');
 const history=useRef<ReelEdit[]>([]);const videoRef=useRef<HTMLVideoElement>(null);
 const end=edit.trimEnd??duration;const clipLen=Math.max(.1,(end-edit.trimStart)/edit.speed);
 useEffect(()=>{localStorage.setItem('sfraa-reel-draft-edit',JSON.stringify(edit))},[edit]);
 useEffect(()=>{localStorage.setItem('sfraa-reel-draft-meta',JSON.stringify(meta))},[meta]);
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 const set=(p:Partial<ReelEdit>)=>setEdit(prev=>{history.current=[...history.current.slice(-29),prev];return{...prev,...p}});
 const undo=()=>{const prev=history.current.pop();if(prev)setEdit(prev)};
 const reset=()=>{history.current.push(edit);setEdit({...defaultReelEdit,trimEnd:duration||null})};
 function pick(f:File|null){if(!f)return;setFile(f);setUrl(URL.createObjectURL(f));setNote('')}
 function onMeta(v:HTMLVideoElement){setDuration(v.duration||0);setEdit(p=>({...p,trimEnd:p.trimEnd&&p.trimEnd<=v.duration?p.trimEnd:v.duration,coverTime:Math.min(p.coverTime,v.duration||0)}))}
 function draw(ctx:CanvasRenderingContext2D,v:HTMLVideoElement,W:number,H:number){
  ctx.fillStyle='#102e30';ctx.fillRect(0,0,W,H);ctx.save();ctx.filter=reelFilterCss(edit)||'none';
  const rot=edit.rotate*Math.PI/180,swap=edit.rotate===90||edit.rotate===270;
  const vw=swap?v.videoHeight:v.videoWidth,vh=swap?v.videoWidth:v.videoHeight;
  const scale=edit.fit==='cover'?Math.max(W/vw,H/vh):Math.min(W/vw,H/vh);
  ctx.translate(W/2,H/2);ctx.rotate(rot);ctx.drawImage(v,-v.videoWidth*scale/2,-v.videoHeight*scale/2,v.videoWidth*scale,v.videoHeight*scale);ctx.restore();
  ctx.textAlign='center';ctx.shadowColor='rgba(0,0,0,.65)';ctx.shadowBlur=10;
  const badge=(t:string,y:number)=>{if(!t)return;ctx.font='700 30px sans-serif';const w=ctx.measureText(t).width+36;ctx.fillStyle='rgba(16,46,48,.82)';ctx.beginPath();ctx.roundRect((W-w)/2,y-38,w,52,26);ctx.fill();ctx.fillStyle='#fbf6ec';ctx.fillText(t,W/2,y)};
  badge([edit.showFlag?flagEmoji(meta.country):'',edit.location].filter(Boolean).join(' '),64);
  badge([edit.route,edit.distance,edit.cost].filter(Boolean).join(' · '),H-118);
  if(edit.showDate)badge(edit.date,H-52);
  if(edit.text){ctx.font=`800 ${edit.textSize*1.7}px sans-serif`;ctx.fillStyle=edit.textColor;const y=edit.textPos==='top'?130:edit.textPos==='center'?H/2:H-190;wrap(ctx,edit.text,W/2,y,W-70,edit.textSize*2)}
 }
 function wrap(ctx:CanvasRenderingContext2D,t:string,x:number,y:number,max:number,lh:number){
  const words=t.split(/\s+/);let line='',yy=y;for(const w of words){const test=line?line+' '+w:w;if(ctx.measureText(test).width>max&&line){ctx.fillText(line,x,yy);line=w;yy+=lh}else line=test}if(line)ctx.fillText(line,x,yy);
 }
 async function makePoster():Promise<Blob|null>{
  const v=videoRef.current;if(!v)return null;const was=v.currentTime,paused=v.paused;
  await seek(v,edit.coverTime);const c=document.createElement('canvas');c.width=540;c.height=960;draw(c.getContext('2d')!,v,540,960);
  const b=await new Promise<Blob|null>(r=>c.toBlob(r,'image/jpeg',.86));await seek(v,was);if(!paused)v.play().catch(()=>{});return b;
 }
 const seek=(v:HTMLVideoElement,t:number)=>new Promise<void>(res=>{const done=()=>{v.removeEventListener('seeked',done);res()};v.addEventListener('seeked',done);v.currentTime=Math.min(Math.max(0,t),Math.max(0,(v.duration||t)-.05));setTimeout(done,1200)});
 async function exportVideo():Promise<File|null>{
  const v=videoRef.current;if(!v||!file||typeof MediaRecorder==='undefined')return null;
  const mime=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>{try{return MediaRecorder.isTypeSupported(m)}catch{return false}});
  if(!mime)return null;
  const c=document.createElement('canvas');c.width=540;c.height=960;const ctx=c.getContext('2d')!;
  const stream=(c as any).captureStream?.(30) as MediaStream|undefined;if(!stream)return null;
  let audioCtx:AudioContext|null=null;
  try{if(!edit.muted&&edit.volume>0){audioCtx=new AudioContext();const src=audioCtx.createMediaElementSource(v);const gain=audioCtx.createGain();gain.gain.value=edit.volume/100;const dest=audioCtx.createMediaStreamDestination();src.connect(gain);gain.connect(dest);gain.connect(audioCtx.destination);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t))}}catch{}
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4_000_000});const chunks:Blob[]=[];
  rec.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  const stopped=new Promise<void>(r=>rec.onstop=()=>r());
  await seek(v,edit.trimStart);v.playbackRate=edit.speed;v.muted=false;v.volume=edit.muted?0:edit.volume/100;
  rec.start(250);await v.play();
  await new Promise<void>(resolve=>{const tick=()=>{draw(ctx,v,540,960);setProgress(Math.min(100,Math.max(0,(v.currentTime-edit.trimStart)/Math.max(.1,end-edit.trimStart)*100)));
    if(v.currentTime>=end-.03||v.ended){resolve()}else requestAnimationFrame(tick)};tick()});
  v.pause();rec.stop();await stopped;audioCtx?.close().catch(()=>{});
  const type=mime.split(';')[0],ext=type.includes('mp4')?'mp4':'webm';
  return new File([new Blob(chunks,{type})],`sfraa-reel-edited.${ext}`,{type});
 }
 async function publish(){
  if(!file||!meta.caption.trim()||!/^[A-Za-z]{2}$/.test(meta.country)){setNote('اختر فيديو واكتب وصفًا ورمز دولة من حرفين');return}
  setBusy('بنجهز الغلاف…');const poster=await makePoster().catch(()=>null);
  setBusy('بنصدّر الفيديو المعدّل…');setProgress(0);
  let out:File|null=null;try{out=await exportVideo()}catch{out=null}
  const exported=!!out&&out.size>0;
  if(!exported)setNote('جهازك ما دعمش التصدير هنا، هنرفع الأصل ونطبق تعديلاتك في المشغّل');
  setBusy('بنرفع للمراجعة…');
  try{await onPublish(out||file,{...edit,exported},meta,poster,exported);localStorage.removeItem('sfraa-reel-draft-edit');localStorage.removeItem('sfraa-reel-draft-meta')}
  catch(e){setNote(e instanceof Error?e.message:'تعذر الرفع')}finally{setBusy('');setProgress(0)}
 }
 const tabs=[['trim','✂️ قص'],['filter','🎨 فلاتر'],['text','✍️ نص'],['travel','🧭 سفر'],['audio','🔊 صوت وغلاف']];
 return <div className={styles.back}><div className={styles.editor} role="dialog" aria-label="محرر ريلز">
  <header><div><h2>محرر ريلز Sfraa</h2><p>عدّل بسرعة، عاين، وبعدين ارفع للمراجعة</p></div><button onClick={onClose} aria-label="إغلاق">×</button></header>
  {!file?<label className={styles.drop}>🎬 اختر فيديو سفر<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>pick(e.target.files?.[0]||null)}/><span>MP4 أو WebM أو MOV لحد 50MB</span></label>:
  <div className={styles.grid}><div className={styles.preview}>
    <video ref={videoRef} src={url} playsInline controls loop muted={edit.muted}
      style={{objectFit:edit.fit,filter:reelFilterCss(edit),transform:`rotate(${edit.rotate}deg) scale(${edit.rotate===90||edit.rotate===270?.56:1})`}}
      onLoadedMetadata={e=>onMeta(e.currentTarget)}
      onTimeUpdate={e=>{const v=e.currentTarget;v.playbackRate=edit.speed;v.volume=edit.volume/100;if(end&&v.currentTime>=end)v.currentTime=edit.trimStart}}/>
    {(edit.location||edit.showFlag)&&<span className={styles.stickerTop}>{edit.showFlag?flagEmoji(meta.country):''} {edit.location}</span>}
    {edit.text&&<span className={styles.overlayText} style={{color:edit.textColor,fontSize:edit.textSize,top:edit.textPos==='top'?'12%':edit.textPos==='center'?'46%':'72%'}}>{edit.text}</span>}
    {(edit.route||edit.distance||edit.cost)&&<span className={styles.badge}>{[edit.route,edit.distance,edit.cost].filter(Boolean).join(' · ')}</span>}
    {edit.showDate&&<span className={styles.date}>{edit.date}</span>}
    <small>{clipLen.toFixed(1)} ثانية بعد التعديل</small>
  </div>
  <div className={styles.panel}>
    <div className={styles.tabs}>{tabs.map(([k,l])=><button key={k} className={tab===k?styles.on:''} onClick={()=>setTab(k)}>{l}</button>)}</div>
    {tab==='trim'&&<div className={styles.controls}>
      <label>بداية القص {edit.trimStart.toFixed(1)}ث<input type="range" min={0} max={Math.max(0,duration-.5)} step={.1} value={edit.trimStart} onChange={e=>set({trimStart:Math.min(+e.target.value,end-.5)})}/></label>
      <label>نهاية القص {end.toFixed(1)}ث<input type="range" min={.5} max={duration||.5} step={.1} value={end} onChange={e=>set({trimEnd:Math.max(+e.target.value,edit.trimStart+.5)})}/></label>
      <div className={styles.chips}><button className={edit.fit==='cover'?styles.on:''} onClick={()=>set({fit:'cover'})}>ملء 9:16</button><button className={edit.fit==='contain'?styles.on:''} onClick={()=>set({fit:'contain'})}>احتواء كامل</button>
      <button onClick={()=>set({rotate:((edit.rotate+90)%360) as ReelEdit['rotate']})}>↻ تدوير {edit.rotate}°</button></div>
      <label>السرعة</label><div className={styles.chips}>{[.5,1,1.5,2].map(s=><button key={s} className={edit.speed===s?styles.on:''} onClick={()=>set({speed:s})}>{s}×</button>)}</div>
    </div>}
    {tab==='filter'&&<div className={styles.controls}><div className={styles.filters}>{REEL_FILTERS.map(f=><button key={f.key} className={edit.filter===f.key?styles.on:''} onClick={()=>set({filter:f.key})}><span style={{filter:f.css}}>🌅</span>{f.label}</button>)}</div>
      {[['brightness','السطوع',50,150],['contrast','التباين',50,150],['saturation','تشبع الألوان',0,200]].map(([k,l,min,max]:any)=><label key={k}>{l} {edit[k as keyof ReelEdit]}%<input type="range" min={min} max={max} value={edit[k as keyof ReelEdit] as number} onChange={e=>set({[k]:+e.target.value} as any)}/></label>)}
    </div>}
    {tab==='text'&&<div className={styles.controls}>
      <label>نص على الفيديو<input value={edit.text} maxLength={120} onChange={e=>set({text:e.target.value})} placeholder="أجمل غروب شفته"/></label>
      <div className={styles.chips}>{[['top','فوق'],['center','وسط'],['bottom','تحت']].map(([k,l])=><button key={k} className={edit.textPos===k?styles.on:''} onClick={()=>set({textPos:k as any})}>{l}</button>)}</div>
      <label>حجم النص {edit.textSize}<input type="range" min={16} max={56} value={edit.textSize} onChange={e=>set({textSize:+e.target.value})}/></label>
      <label>لون النص<input type="color" value={edit.textColor} onChange={e=>set({textColor:e.target.value})}/></label>
    </div>}
    {tab==='travel'&&<div className={styles.controls}>
      <label>المكان<input value={edit.location} maxLength={80} onChange={e=>set({location:e.target.value})} placeholder="الكورنيش، جدة"/></label>
      <label><input type="checkbox" checked={edit.showFlag} onChange={e=>set({showFlag:e.target.checked})}/> علم واسم الدولة</label>
      <label><input type="checkbox" checked={edit.showDate} onChange={e=>set({showDate:e.target.checked})}/> ختم التاريخ</label>
      {edit.showDate&&<label>التاريخ<input type="date" value={edit.date} onChange={e=>set({date:e.target.value})}/></label>}
      <label>المسار<input value={edit.route} maxLength={80} onChange={e=>set({route:e.target.value})} placeholder="القاهرة ← الإسكندرية"/></label>
      <div className={styles.two}><label>المسافة<input value={edit.distance} maxLength={30} onChange={e=>set({distance:e.target.value})} placeholder="220 كم"/></label>
      <label>التكلفة<input value={edit.cost} maxLength={30} onChange={e=>set({cost:e.target.value})} placeholder="500 جنيه"/></label></div>
    </div>}
    {tab==='audio'&&<div className={styles.controls}>
      <label><input type="checkbox" checked={edit.muted} onChange={e=>set({muted:e.target.checked})}/> كتم الصوت الأصلي</label>
      <label>مستوى الصوت {edit.volume}%<input type="range" min={0} max={100} value={edit.volume} onChange={e=>set({volume:+e.target.value,muted:false})}/></label>
      <label>لحظة الغلاف {edit.coverTime.toFixed(1)}ث<input type="range" min={0} max={duration||0} step={.1} value={edit.coverTime} onChange={e=>{set({coverTime:+e.target.value});if(videoRef.current)videoRef.current.currentTime=+e.target.value}}/></label>
      <p className={styles.note}>الغلاف هيتاخد من اللحظة دي مع الفلتر والملصقات.</p>
    </div>}
    <div className={styles.meta}>
      <label>الوصف<input value={meta.caption} maxLength={300} onChange={e=>setMeta({...meta,caption:e.target.value})} placeholder="إيه اللي بيحصل في الفيديو؟"/></label>
      <div className={styles.two}><label>رمز الدولة<input value={meta.country} maxLength={2} onChange={e=>setMeta({...meta,country:e.target.value.toUpperCase()})} placeholder="EG"/></label>
      <label>النوع<select value={meta.category} onChange={e=>setMeta({...meta,category:e.target.value})}>{CATS.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <label>هاشتاج ووسوم<input value={meta.tags} onChange={e=>setMeta({...meta,tags:e.target.value})} placeholder="#بحر، #أكل، مدينة"/></label>
    </div>
  </div></div>}
  {note&&<p className={styles.note} role="status">{note}</p>}
  {setup&&<p className={styles.note}>الرفع هيتفعل نهائيًا بعد تفعيل قاعدة بيانات الريلز.</p>}
  {busy&&<div className={styles.progress}><span style={{width:progress+'%'}}/><b>{busy} {progress?Math.round(progress)+'%':''}</b></div>}
  <footer><button onClick={undo} disabled={!history.current.length}>↩ تراجع</button><button onClick={reset}>إعادة تعيين</button>
  <button onClick={()=>{setFile(null);setUrl('')}}>فيديو آخر</button><button className={styles.publish} disabled={!file||!!busy} onClick={publish}>معاينة ورفع للمراجعة</button></footer>
 </div></div>;
}
