'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';
import styles from './phrases.module.css';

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
}

export default function PhrasesPage() {
  const [languages, setLanguages] = useState<{ language: string; count: number }[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [phrases, setPhrases] = useState<Phrase[]>([]);
  const [language, setLanguage] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ غير متوقع');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(language, category);
  }, [load, language, category]);

  async function vote(phraseId: string) {
    try {
      const r = await fetch('/api/phrases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'votephrase', phrase_id: phraseId }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      await load(language, category);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطأ');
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

  const needle = q.trim();
  const visible = needle
    ? phrases.filter((p) =>
        [p.phrase, p.pronunciation_ar, p.meaning_ar, p.meaning_en, p.language, p.category]
          .filter(Boolean)
          .join(' ')
          .includes(needle),
      )
    : phrases;
  const topVotes = phrases.length ? Math.max(...phrases.map((p) => p.votes)) : 0;

  return (
    <Shell>
      <div className={styles.hero}>
        <h1>💬 عبارات المسافر</h1>
        <p>عبارات مفيدة بلغات العالم — اتكلم لغة البلد من أول يوم. اختر اللغة، صوّت للأفضل، أو أضف عبارتك الخاصة.</p>
      </div>
      <ErrorBox msg={error} />

      <div className={styles.chips} role="group" aria-label="اللغات">
        <button className={`${styles.chip} ${language === '' ? styles.chipOn : ''}`} onClick={() => setLanguage('')}>
          ✨ كل اللغات
        </button>
        {languages.map((l) => (
          <button key={l.language} className={`${styles.chip} ${language === l.language ? styles.chipOn : ''}`} onClick={() => setLanguage(l.language)}>
            {l.language} <span className={styles.count}>({l.count})</span>
          </button>
        ))}
      </div>

      <div className={styles.search}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في العبارات… (مثال: مترو، حساب، طبيب)" autoComplete="off" />
      </div>

      <div className={styles.chips} role="group" aria-label="التصنيفات">
        <button className={`${styles.chip} ${category === '' ? styles.chipOn : ''}`} onClick={() => setCategory('')}>
          الكل
        </button>
        {categories.map((c) => (
          <button key={c} className={`${styles.chip} ${category === c ? styles.chipOn : ''}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>

      <p className={styles.stats}>
        المكتبة فيها <b>{phrases.length} عبارة</b>
        {languages.length > 0 && (
          <>
            {' '}بـ <b>{languages.length} لغة</b>
          </>
        )}
        {language && (
          <>
            {' '}— بتشوف <b>{language}</b>
          </>
        )}
        {needle && (
          <>
            {' '}— <b>{visible.length}</b> مطابقة لبحثك
          </>
        )}
        ، والأعلى تصويتًا تطلع الأولى دايمًا.
      </p>

      {loading ? (
        <p className={styles.loading}>جارٍ التحميل…</p>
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
                {p.category && <span className={styles.cat}>{p.category}</span>}
                {p.votes === topVotes && p.votes > 0 && <span className={styles.crown}>👑 الأعلى تصويتًا</span>}
                <span className={styles.lang}>{p.language}</span>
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
                <button className={`${styles.vote} ${p.my_voted ? styles.voted : ''}`} onClick={() => vote(p.id)} aria-label="صوّت للعبارة">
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
