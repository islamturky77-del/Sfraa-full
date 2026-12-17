'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';
import { playPhrase, playMeaning, stopPhrasePlayback, preloadPhraseAudio, preloadMeaningAudio, noSpeechMessage, noVoiceMessage, deviceVoiceNote } from '@/lib/speak';
import styles from './phrases.module.css';

const LANG_LABELS: Record<string, string> = {
  ar: '🇪🇬 العربية', en: '🇬🇧 الإنجليزية', fr: '🇫🇷 الفرنسية', es: '🇪🇸 الإسبانية',
  tr: '🇹🇷 التركية', it: '🇮🇹 الإيطالية', de: '🇩🇪 الألمانية', ja: '🇯🇵 اليابانية',
  zh: '🇨🇳 الصينية', ko: '🇰🇷 الكورية', ru: '🇷🇺 الروسية', pt: '🇵🇹 البرتغالية',
  hi: '🇮🇳 الهندية', th: '🇹🇭 التايلاندية', el: '🇬🇷 اليونانية',
};
const CAT_LABELS: Record<string, string> = {
  greet: '👋 تحية', thanks: '🙏 شكر واعتذار', trans: '🚇 مواصلات', dir: '🧭 اتجاهات',
  food: '🍽️ أكل ومطاعم', price: '💰 أسعار وتسوق', emerg: '🚑 طوارئ', hotel: '🏨 فندق وحجز',
};
const langLabel = (l: string) => LANG_LABELS[l] ?? l;
const catLabel = (c: string) => CAT_LABELS[c] ?? c;

interface Phrase {
  id: string;
  language: string;
  phrase: string;
  pronunciation_ar: string | null;
  meaning_ar: string | null;
  meaning_en: string | null;
  category: string | null;
  votes: number;
  my_voted: boolean;
  audio_url?: string | null;
}

export default function PhrasesPage() {
  const [languages, setLanguages] = useState<{ language: string; count: number }[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [language, setLanguage] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  // True once the first load succeeded. Until then, no count may render —
  // the initial empty arrays would otherwise show as "0 عبارة" / empty
  // chips while the fetch is still in flight.
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');
  // Shown only when the device-voice fallback plays instead of the natural
  // recording — the user must never be misled about which voice they hear.
  const [voiceNote, setVoiceNote] = useState('');
  const [playingId, setPlayingId] = useState('');
  const playSeq = useRef(0);
  const [slow, setSlow] = useState(false);
  const [sort, setSort] = useState<'votes' | 'new' | 'az'>('votes');
  const [favOnly, setFavOnly] = useState(false);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState('');
  const [votingId, setVotingId] = useState('');
  useEffect(() => {
    try { setFavs(new Set(JSON.parse(localStorage.getItem('sfraa_phrase_favs') || '[]'))); } catch { /* ignore */ }
  }, []);
  const [form, setForm] = useState({ phrase: '', language: '', pronunciation_ar: '', meaning_ar: '', meaning_en: '', category: '' });

  const load = useCallback(async (lang: string, cat: string) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ action: 'getphrases' });
      if (lang) q.set('language', lang);
      if (cat) q.set('category', cat);
      const d = await fetch('/api/phrases?' + q.toString()).then((r) => r.json());
      if (!d.ok) throw new Error(d.error || 'تعذّر تحميل العبارات');
      setLanguages(d.languages);
      setCategories(d.categories);
      setPhrases(d.phrases);
      setHasLoaded(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(language, category);
  }, [load, language, category]);

  useEffect(() => () => stopPhrasePlayback(), []);

  // Preload recordings for the languages on screen so tapping 🔊 plays
  // instantly (important for iOS, where delayed play() can be blocked).
  useEffect(() => {
    const langs = new Set(phrases.map((p) => p.language));
    langs.forEach((l) => preloadPhraseAudio(l));
    preloadMeaningAudio();
  }, [phrases]);

  // Audio pronunciation (original app feature): play the natural-voice
  // recording first; device speech only as a labelled fallback when the
  // recording is missing or fails to load.
  async function speak(p: Phrase) {
    if (playingId === p.id) { playSeq.current += 1; stopPhrasePlayback(); setPlayingId(''); return; }
    const seq = ++playSeq.current;
    setError('');
    setPlayingId(p.id);
    try {
      const res = await playPhrase({ phrase: p.phrase, language: p.language, audio_url: p.audio_url ?? null, rate: slow ? 0.75 : 1 });
      if (seq !== playSeq.current) return; // superseded by a newer tap
      if (res === 'audio') setVoiceNote('');
      else if (res === 'device') setVoiceNote(deviceVoiceNote('ar'));
      else if (res === 'novoice') setError(noVoiceMessage(langLabel(p.language)));
      else if (res === 'none' && playingId === p.id) setError(noSpeechMessage('ar'));
    } finally {
      if (seq === playSeq.current) setPlayingId('');
    }
  }

  async function speakMeaning(p: Phrase) {
    if (!p.meaning_ar) return;
    const key = 'meaning:' + p.id;
    if (playingId === key) { playSeq.current += 1; stopPhrasePlayback(); setPlayingId(''); return; }
    const seq = ++playSeq.current;
    setError('');
    setPlayingId(key);
    try {
      const res = await playMeaning(p.meaning_ar, slow ? 0.75 : 1);
      if (seq !== playSeq.current) return;
      if (res === 'audio') setVoiceNote('');
      else if (res === 'device') setVoiceNote(deviceVoiceNote('ar'));
      else if (res === 'novoice' || res === 'none') setError(noVoiceMessage('العربية'));
    } finally {
      if (seq === playSeq.current) setPlayingId('');
    }
  }

  async function copyPhrase(p: Phrase) {
    try {
      await navigator.clipboard.writeText(p.phrase);
      setCopiedId(p.id);
      window.setTimeout(() => setCopiedId(''), 1600);
    } catch { setError('تعذّر النسخ على الجهاز ده'); }
  }

  function toggleFav(id: string) {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem('sfraa_phrase_favs', JSON.stringify([...next])); } catch { /* ignore */ }
      return next;
    });
  }

  async function vote(phraseId: string) {
    if (votingId) return;
    setVotingId(phraseId);
    setError('');
    const before = phrases;
    setPhrases((prev) => prev.map((p) => p.id === phraseId
      ? { ...p, my_voted: !p.my_voted, votes: Math.max(0, p.votes + (p.my_voted ? -1 : 1)) }
      : p));
    try {
      const r = await fetch('/api/phrases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'votephrase', phrase_id: phraseId }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error || 'تعذّر التصويت');
      setPhrases((prev) => prev.map((p) => p.id === phraseId ? { ...p, my_voted: d.voted, votes: d.votes } : p));
    } catch (e) {
      setPhrases(before);
      setError(e instanceof Error ? e.message : 'تعذّر التصويت — جرّب تاني');
    } finally {
      setVotingId('');
    }
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const r = await fetch('/api/phrases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'addphrase', ...form }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setForm({ phrase: '', language: '', pronunciation_ar: '', meaning_ar: '', meaning_en: '', category: '' });
      await load(language, category);
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'خطأ');
    }
  }

  const needle = q.trim().toLowerCase();
  const visible = phrases
    .filter((p) => !favOnly || favs.has(p.id))
    .filter((p) => !needle || [p.phrase, p.pronunciation_ar, p.meaning_ar, p.meaning_en, p.language, langLabel(p.language), p.category, p.category ? catLabel(p.category) : '']
      .filter(Boolean).join(' ').toLowerCase().includes(needle))
    .slice()
    .sort((a, b) => sort === 'az' ? a.phrase.localeCompare(b.phrase) : sort === 'new' ? 0 : b.votes - a.votes);
  const topVotes = phrases.length ? Math.max(...phrases.map((p) => p.votes)) : 0;

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>💬 عبارات المسافر</h1>
        <p>عبارات مفيدة بلغات العالم — اتكلم لغة البلد من أول يوم. اختر اللغة، صوّت للأفضل، أو أضف عبارتك الخاصة.</p>
      </div>
      <ErrorBox msg={error} />
      {voiceNote && (
        <p role="status" style={{ background: '#fff7e0', border: '1px solid #e8c15a', color: '#7a5b00', borderRadius: 10, padding: '0.5rem 0.75rem', margin: '0 0 0.75rem' }}>
          {voiceNote}
        </p>
      )}

      <div className={styles.chips} role="group" aria-label="اللغات">
        <button className={`${styles.chip} ${language === '' ? styles.chipOn : ''}`} onClick={() => setLanguage('')}>
          ✨ كل اللغات
        </button>
        {loading && !hasLoaded ? (
          <>
            <span className={styles.skeletonChip} aria-hidden />
            <span className={styles.skeletonChip} aria-hidden />
            <span className={styles.skeletonChip} aria-hidden />
            <span className={styles.skeletonChip} aria-hidden />
          </>
        ) : (
          languages.map((l) => (
            <button key={l.language} className={`${styles.chip} ${language === l.language ? styles.chipOn : ''}`} onClick={() => setLanguage(l.language)}>
              {langLabel(l.language)} <span className={styles.count}>({l.count})</span>
            </button>
          ))
        )}
      </div>

      <div className={styles.search}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في العبارات… (مثال: مترو، حساب، طبيب)" autoComplete="off" />
      </div>

      <div className={styles.toolbar}>
        <label>ترتيب
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="votes">الأعلى تصويتًا</option>
            <option value="new">الأحدث</option>
            <option value="az">أبجدي</option>
          </select>
        </label>
        <button type="button" className={`${styles.toolBtn} ${slow ? styles.toolOn : ''}`} onClick={() => setSlow(!slow)} aria-pressed={slow}>🐢 نطق بطيء</button>
        <button type="button" className={`${styles.toolBtn} ${favOnly ? styles.toolOn : ''}`} onClick={() => setFavOnly(!favOnly)} aria-pressed={favOnly}>⭐ مفضلتي ({favs.size})</button>
      </div>

      <div className={styles.chips} role="group" aria-label="التصنيفات">
        <button className={`${styles.chip} ${category === '' ? styles.chipOn : ''}`} onClick={() => setCategory('')}>
          الكل
        </button>
        {loading && !hasLoaded ? (
          <>
            <span className={styles.skeletonChip} aria-hidden />
            <span className={styles.skeletonChip} aria-hidden />
            <span className={styles.skeletonChip} aria-hidden />
          </>
        ) : (
          categories.map((c) => (
            <button key={c} className={`${styles.chip} ${category === c ? styles.chipOn : ''}`} onClick={() => setCategory(c)}>
              {catLabel(c)}
            </button>
          ))
        )}
      </div>

      {!hasLoaded ? (
        loading ? <p className={styles.stats}>جارٍ تحميل العبارات…</p> : null
      ) : (
        <p className={styles.stats}>
          المكتبة فيها <b>{phrases.length} عبارة</b>
          {languages.length > 0 && (
            <>
              {' '}بـ <b>{languages.length} لغة</b>
            </>
          )}
          {language && (
            <>
              {' '}— بتشوف <b>{langLabel(language)}</b>
            </>
          )}
          {needle && (
            <>
              {' '}— <b>{visible.length}</b> مطابقة لبحثك
            </>
          )}
          ، والأعلى تصويتًا تطلع الأولى دايمًا.
        </p>
      )}

      {loading && !hasLoaded ? (
        <div className={styles.grid} aria-hidden>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={`${styles.phcard} ${styles.skeletonCard}`}>
              <div className={styles.skeletonLine} style={{ width: '40%' }} />
              <div className={styles.skeletonLine} style={{ width: '85%' }} />
              <div className={styles.skeletonLine} style={{ width: '60%' }} />
              <div className={styles.skeletonLine} style={{ width: '30%' }} />
            </div>
          ))}
        </div>
      ) : !hasLoaded ? (
        // First load failed: the ErrorBox above already explains it — do
        // not show a "no phrases" empty state as if it were real data.
        null
      ) : visible.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.icon}>🗣️</span>
          <p>
            <b>{needle || category || language ? 'مفيش عبارات مطابقة' : 'لا توجد عبارات هنا بعد.'}</b>
          </p>
          <p className={styles.hint}>جرّب كلمة أو تصنيفًا آخر، أو أضف العبارة بنفسك من النموذج بالأسفل.</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {visible.map((p) => (
            <article key={p.id} className={`${styles.phcard} ${p.votes === topVotes && p.votes > 0 ? styles.best : ''}`}>
              <div className={styles.top}>
                {p.category && <span className={styles.cat}>{catLabel(p.category)}</span>}
                {p.votes === topVotes && p.votes > 0 && <span className={styles.crown}>👑 الأعلى تصويتًا</span>}
                <span className={styles.lang}>{langLabel(p.language)}</span>
              </div>
              <p className={styles.text}>{p.phrase}</p>
              {p.pronunciation_ar && (
                <p className={styles.pron}>
                  🔊 النطق: <b>{p.pronunciation_ar}</b>
                </p>
              )}
              {p.meaning_ar && (
                <p className={styles.mean}>
                  المعنى: <b>{p.meaning_ar}</b>
                </p>
              )}
              {p.meaning_en && <p className={styles.meanEn}>{p.meaning_en}</p>}
              <div className={styles.foot}>
                <button className={`${styles.speak} ${playingId === p.id ? styles.playing : ''}`} onClick={() => speak(p)} aria-label="اسمع نطق العبارة" title="اسمع النطق">
                  {playingId === p.id ? '⏹ إيقاف' : '🔊 اسمع'}
                </button>
                {p.meaning_ar && (
                  <button className={styles.iconBtn} onClick={() => speakMeaning(p)} aria-label="اسمع المعنى بالعربية" title="اسمع المعنى بالعربية">{playingId === 'meaning:' + p.id ? '⏹' : '🗣️'}</button>
                )}
                <button className={styles.iconBtn} onClick={() => copyPhrase(p)} aria-label="انسخ العبارة" title="انسخ العبارة">{copiedId === p.id ? '✓' : '📋'}</button>
                <button className={`${styles.iconBtn} ${favs.has(p.id) ? styles.favOn : ''}`} onClick={() => toggleFav(p.id)} aria-label="مفضلة" title="مفضلة">{favs.has(p.id) ? '⭐' : '☆'}</button>
                <button className={`${styles.vote} ${p.my_voted ? styles.voted : ''}`} onClick={() => vote(p.id)} disabled={votingId === p.id} aria-label="صوّت للعبارة" aria-pressed={p.my_voted}>
                  ▲ {p.votes} {p.my_voted ? 'صوّتّ' : 'صوّت'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Card>
        <h2 className={styles.addTitle}>🗣️ أضف عبارة جديدة للمكتبة</h2>
        <p className={styles.addSub}>عبارة تعلّمتها في سفرك وأنقذتك؟ شاركها بنطقها بالعربي ومعناها، وستظهر فورًا ليصوّت عليها المجتمع.</p>
        <form onSubmit={add}>
          <div className={styles.formGrid}>
            <div>
              <label>العبارة بلغتها</label>
              <input value={form.phrase} onChange={(e) => setForm({ ...form, phrase: e.target.value })} placeholder="مثال: Bonjour" />
            </div>
            <div>
              <label>اللغة</label>
              <input value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} placeholder="مثال: الفرنسية" list="phrase-langs" />
              <datalist id="phrase-langs">
                {languages.map((l) => (
                  <option key={l.language} value={l.language} />
                ))}
              </datalist>
            </div>
            <div>
              <label>النطق بالعربية</label>
              <input value={form.pronunciation_ar} onChange={(e) => setForm({ ...form, pronunciation_ar: e.target.value })} placeholder="مثال: بونجور" />
            </div>
            <div>
              <label>المعنى بالعربية</label>
              <input value={form.meaning_ar} onChange={(e) => setForm({ ...form, meaning_ar: e.target.value })} placeholder="مثال: صباح الخير" />
            </div>
            <div>
              <label>المعنى بالإنجليزية</label>
              <input value={form.meaning_en} onChange={(e) => setForm({ ...form, meaning_en: e.target.value })} placeholder="مثال: Good morning" />
            </div>
            <div>
              <label>التصنيف</label>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="مثال: تحية" />
            </div>
          </div>
          <div style={{ marginTop: '0.75rem' }}>
            <button type="submit" className="btn btn-gold">
              🗣️ انشر العبارة في المكتبة
            </button>
          </div>
        </form>
      </Card>
    </Shell>
  );
}
