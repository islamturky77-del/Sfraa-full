'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import styles from './ProfileTasksCard.module.css';
import { AnimatedNumber, Reveal } from '@/components/Animated';

type Status='not_started'|'pending'|'verified'|'rejected';
interface Task{key:string;category:string;title:string;description:string;reward:number;target:number;progress:number;status:Status;verification:string;limit:string;href?:string;pageUrl?:string;evidenceLabel?:string;completion?:{reward_granted_at?:string|null;rejection_reason?:string|null}|null}
const labels:Record<Status,string>={not_started:'لم تبدأ',pending:'قيد التنفيذ/المراجعة',verified:'تم التحقق',rejected:'مرفوضة'};
interface Prize{id?:string;prize_key:string;category:string;title:string;description?:string;required_points:number;value_egp?:number;stock:number;per_user_limit:number;eligible_countries?:string[];expires_at?:string|null;terms?:string;is_active:boolean}
interface PrizeClaim{id:string;status:string;points_reserved:number;prize_catalog?:{title?:string}}
const prizeStatus:Record<string,string>={pending_review:'قيد المراجعة',approved:'تمت الموافقة',delivered:'تم التسليم',rejected:'مرفوض',cancelled:'ملغي'};
const verifyLabels:Record<string,string>={server:'تحقق تلقائي من نشاطك',referral:'تحقق من نشاط صديقك الحقيقي',webhook:'تحقق تلقائي من تعليق فيسبوك',manual:'مراجعة يدوية للدليل'};

export default function ProfileTasksCard(){
  const [tasks,setTasks]=useState<Task[]>([]);
  const [category,setCategory]=useState('الكل');
  const [referral,setReferral]=useState('');
  const [setup,setSetup]=useState(false);
  const [error,setError]=useState(''); const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState('');
  const [evidence,setEvidence]=useState<Record<string,string>>({});
  const [fbName,setFbName]=useState(''); const [fbProfile,setFbProfile]=useState('');
  const [identity,setIdentity]=useState<{status:string;country_code?:string;age_band?:string}|null>(null);const [idCountry,setIdCountry]=useState('EG');const [idAge,setIdAge]=useState('18_plus');const [guardian,setGuardian]=useState(false);const [privacyOk,setPrivacyOk]=useState(false);const [season,setSeason]=useState('');
  const [prizes,setPrizes]=useState<Prize[]>([]); const [claims,setClaims]=useState<PrizeClaim[]>([]); const [points,setPoints]=useState(0); const [prizeTerms,setPrizeTerms]=useState('');

  const load=useCallback(async()=>{
    const r=await fetch('/api/profile-tasks',{cache:'no-store'}); const d=await r.json().catch(()=>({}));
    if(!d.ok) throw new Error(d.error||'تعذر تحميل المهام');
    setTasks(d.tasks||[]); setReferral(d.referral_code||''); setSetup(Boolean(d.setup_required)); setSeason(d.season_key||''); if(typeof d.season_points==='number')setPoints(d.season_points);
  },[]);
  useEffect(()=>{load().catch((e:Error)=>setError(e.message));
    fetch('/api/identity-verification',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.ok)setIdentity(d.verification)}).catch(()=>undefined);
    fetch('/api/profile-tasks/prizes',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.ok){setPrizes(d.prizes||[]);setClaims(d.claims||[]);setPoints(d.points||0);setPrizeTerms(d.terms||'');}}).catch(()=>undefined);
  },[load]);
  const categories=useMemo(()=>['الكل',...Array.from(new Set(tasks.map(t=>t.category)))], [tasks]);
  const shown=category==='الكل'?tasks:tasks.filter(t=>t.category===category);
  const referralLink=referral && typeof window!=='undefined' ? `${window.location.origin}/auth?ref=${encodeURIComponent(referral)}` : '';

  async function act(task:Task){
    setBusy(task.key); setError(''); setNotice('');
    try{
      const body:Record<string,string>={task_key:task.key,evidence:evidence[task.key]||''};
      if(task.verification==='webhook'){body.facebook_name=fbName;body.facebook_profile=fbProfile;}
      const r=await fetch('/api/profile-tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const d=await r.json().catch(()=>({}));
      if(!d.ok) throw new Error(d.error||'تعذر تنفيذ الطلب');
      setNotice(task.verification==='manual'?'اتبعت طلبك للمراجعة اليدوية.':task.verification==='webhook'?'بدأت المهمة. علّق على فيديو اليوم وهنعرف تلقائيًا.':'تم التحقق من المهمة.');
      await load();
    }catch(e){setError(e instanceof Error?e.message:'تعذر تنفيذ الطلب')}finally{setBusy('')}
  }

  async function submitIdentity(){setBusy('identity');setError('');setNotice('');try{const r=await fetch('/api/identity-verification',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({country_code:idCountry,age_band:idAge,method:'manual_admin',guardian_consent:guardian,privacy_accepted:privacyOk})});const d=await r.json().catch(()=>({}));if(!d.ok)throw new Error(d.error||'تعذر إرسال التحقق');setIdentity(d.verification);setNotice(d.next||'اتبعت طلب التحقق.');}catch(e){setError(e instanceof Error?e.message:'تعذر إرسال التحقق')}finally{setBusy('')}}
  async function claimPrize(prize:Prize){
    if(!prize.id) return; setBusy('prize-'+prize.prize_key); setError(''); setNotice('');
    try{const r=await fetch('/api/profile-tasks/prizes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prize_id:prize.id})});const d=await r.json().catch(()=>({}));if(!d.ok)throw new Error(d.error||'تعذر طلب الجائزة');setNotice('اتبعت طلب الجائزة للمراجعة، والنقاط اتحجزت لحد القرار.');await load();}
    catch(e){setError(e instanceof Error?e.message:'تعذر طلب الجائزة')}finally{setBusy('')}
  }
  return <section className={styles.card} aria-labelledby="profile-tasks-title">
    <div className={styles.head}><div><p className={styles.kicker}>مهام البروفايل</p><h2 id="profile-tasks-title">اكسب نقاط بنشاط حقيقي</h2></div><span className={styles.count}>{tasks.filter(t=>t.status==='verified').length}/{tasks.length} مكتملة</span></div>
    <p className={styles.desc}>موسم الجوائز الشهري يبدأ بعد نشر التطبيق وتفعيل الإدارة، ونقاط الموسم تنتهي آخر الشهر.  مكافأة الدعوة بتتحسب بعد نشاط حقيقي من صديقك، مش مجرد تسجيل أو تثبيت. مفيش مكافأة على تقييم المتجر أو النجوم.</p>
    {referralLink&&<div className={styles.referral}><div><strong>لينك دعوتك</strong><span dir="ltr">{referralLink}</span></div><button type="button" className="btn btn-ghost" onClick={()=>navigator.clipboard?.writeText(referralLink).then(()=>setNotice('اتنسخ لينك الدعوة.'))}>نسخ اللينك</button></div>}
    {setup&&<p className={styles.notice}>التقدم محسوب وظاهر، لكن حفظ المطالبات محتاج تفعيل جداول قاعدة البيانات وربط Meta للمهمة الخارجية.</p>}
    {notice&&<p className={styles.success}>{notice}</p>}{error&&<p className={styles.error}>{error}</p>}
    <div className={styles.filters} role="tablist" aria-label="تصنيفات المهام">{categories.map(c=><button key={c} type="button" onClick={()=>setCategory(c)} className={category===c?styles.activeFilter:''}>{c}</button>)}</div>
    <div className={styles.grid}>
      {shown.map((task,i)=><Reveal key={task.key} delay={Math.min(i,6)*0.04}><article className={styles.task}>
        <div className={styles.taskHead}><span>{task.category}</span><span className={`${styles.status} ${styles[task.status]}`}>{labels[task.status]}</span></div>
        <h3>{task.title}</h3><p>{task.description}</p>
        <div className={styles.meta}><strong><AnimatedNumber value={task.reward} /> نقطة</strong><span>{verifyLabels[task.verification]||task.verification}</span><span>{task.limit}</span></div>
        <div className={styles.progressWrap}><div className={styles.progress}><i style={{width:`${Math.min(100,task.target?task.progress/task.target*100:0)}%`}}/></div><b>{task.progress}/{task.target}</b></div>
        {task.status==='verified'&&<p className={styles.success}>{task.completion?.reward_granted_at?'النقاط اتضافت.':'تم التحقق، والنقاط في فترة المراجعة قبل الإضافة.'}</p>}
        {task.status==='rejected'&&<p className={styles.error}>{task.completion?.rejection_reason||'اترفضت بعد المراجعة.'}</p>}
        {task.verification==='webhook'&&task.status!=='verified'&&<div className={styles.form}>
          <label>اسمك على فيسبوك<input value={fbName} onChange={e=>setFbName(e.target.value)} placeholder="زي ما بيظهر في التعليق"/></label>
          <label>رابط بروفايل فيسبوك (اختياري)<input value={fbProfile} onChange={e=>setFbProfile(e.target.value)} dir="ltr" placeholder="https://www.facebook.com/username"/></label>
          <p className={styles.privacy}>مش بنطلب كلمة سر فيسبوك أبدًا. المهمة اختيارية وبنقاط فقط.</p>
        </div>}
        {task.verification==='manual'&&task.status!=='verified'&&<label className={styles.evidence}>{task.evidenceLabel||'دليل المهمة'}<textarea value={evidence[task.key]||''} onChange={e=>setEvidence({...evidence,[task.key]:e.target.value})} rows={2}/></label>}
        <div className={styles.actions}>
          {task.href&&<a className="btn btn-ghost" href={task.href} target={task.href.startsWith('http')?'_blank':undefined} rel="noreferrer">{task.verification==='webhook'?'افتح فيديو اليوم':'افتح القسم'}</a>}
          {task.status!=='verified'&&<button type="button" className="btn" disabled={busy===task.key||setup} onClick={()=>act(task)}>{busy===task.key?'جارٍ التنفيذ…':task.verification==='manual'?'ابعت للمراجعة':task.verification==='webhook'?'ابدأ المهمة':'طالب بالنقاط'}</button>}
        </div>
      </article></Reveal>)}
    </div>
    <div className={styles.prizes}><div className={styles.prizeHead}><div><p className={styles.kicker}>تحقق الهوية للجوائز</p><h3>تحقق كامل من البداية</h3></div><strong>{identity?.status==='verified'?'موثق ✓':identity?.status==='pending'?'قيد المراجعة':identity?.status==='rejected'?'مرفوض':'لم يبدأ'}</strong></div>
      <p className={styles.desc}>للجوائز المادية في مصر والسعودية، من 16 سنة وبموافقة ولي الأمر تحت 18. ما ترفعش صورة بطاقة هنا ولا تبعتها في محادثة؛ التحقق عبر مزود آمن أو مراجعة إدارية، وبنخزن الحالة وفئة العمر فقط. <a href="/prize-terms">شروط موسم الجوائز</a>{season?` — الموسم الحالي ${season} والنقاط تنتهي آخر الشهر`:''}</p>
      {identity?.status!=='verified'&&<div className={styles.form}>
        <label>دولة الأهلية<select value={idCountry} onChange={e=>setIdCountry(e.target.value)}><option value="EG">مصر</option><option value="SA">السعودية</option></select></label>
        <label>فئة العمر<select value={idAge} onChange={e=>setIdAge(e.target.value)}><option value="18_plus">18 سنة فأكثر</option><option value="16_17">16–17 سنة</option></select></label>
        {idAge==='16_17'&&<label><input type="checkbox" checked={guardian} onChange={e=>setGuardian(e.target.checked)}/> ولي أمري موافق على مشاركتي في الجوائز</label>}
        <label><input type="checkbox" checked={privacyOk} onChange={e=>setPrivacyOk(e.target.checked)}/> أوافق على إشعار خصوصية التحقق وتخزين الحالة وفئة العمر فقط</label>
        <div className={styles.actions}><button type="button" className="btn" disabled={busy==='identity'} onClick={submitIdentity}>{busy==='identity'?'جارٍ الإرسال…':'ابعت طلب التحقق'}</button></div>
      </div>}
    </div>
    <div className={styles.prizes}>
      <div className={styles.prizeHead}><div><p className={styles.kicker}>جوائز النقاط</p><h3>حوّل نقاطك لجوائز مادية</h3></div><strong>رصيدك: <AnimatedNumber value={points} /> نقطة</strong></div>
      <p className={styles.desc}>{prizeTerms}</p>
      <div className={styles.grid}>{prizes.map(prize=><article key={prize.prize_key} className={styles.task}>
        <div className={styles.taskHead}><span>{prize.category==='shopping'?'تسوق':prize.category==='cash'?'مبلغ نقدي':'رحلة'}</span><span className={styles.status}>{prize.is_active&&prize.stock>0?'متاحة':'قريبًا'}</span></div>
        <h3>{prize.title}</h3><p>{prize.description}</p>
        <div className={styles.meta}><strong><AnimatedNumber value={prize.required_points} /> نقطة</strong>{prize.value_egp?<span>القيمة: <AnimatedNumber value={prize.value_egp} /> جنيه</span>:null}<span>عدد الجوائز الأساسي: {prize.stock}</span><span>حد لكل مستخدم: {prize.per_user_limit}</span>{prize.eligible_countries?.length?<span>دول مؤهلة: {prize.eligible_countries.map(c=>c==='EG'?'مصر':c==='SA'?'السعودية':c).join('، ')}</span>:<span>الدول تحدد قبل التفعيل</span>}</div>
        {prize.terms&&<p className={styles.privacy}>{prize.terms}</p>}
        <div className={styles.actions}><button type="button" className="btn" disabled={!prize.is_active||prize.stock<=0||points<prize.required_points||busy==='prize-'+prize.prize_key} onClick={()=>claimPrize(prize)}>{prize.is_active?'اطلب الجائزة':'لسه ما اتفعلتش'}</button></div>
      </article>)}</div>
      {claims.length>0&&<div className={styles.claims}><h3>طلبات جوائزك</h3>{claims.map(c=><p key={c.id}>{c.prize_catalog?.title||'جائزة'} — {prizeStatus[c.status]||c.status} — {c.points_reserved} نقطة محجوزة</p>)}</div>}
    </div>
  </section>;
}
