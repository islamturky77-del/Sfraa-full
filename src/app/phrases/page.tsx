'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell, Card, ErrorBox } from '@/components/ui';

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

  return (
    <Shell>
      <h1>💬 عبارات المسافر</h1>
      <p className="muted">عبارات مفيدة بلغات العالم — مرتّبة حسب الأصوات، وأضف عبارتك الخاصة.</p>
      <ErrorBox msg={error} />

      <Card>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} style={{ width: 'auto' }}>
            <option value="">كل اللغات</option>
            {languages.map((l) => (
              <option key={l.language} value={l.language}>
                {l.language} ({l.count})
              </option>
            ))}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 'auto' }}>
            <option value="">كل التصنيفات</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <p>جارٍ التحميل…</p>
      ) : phrases.length === 0 ? (
        <Card>
          <p>لا توجد عبارات هنا بعد.</p>
        </Card>
      ) : (
        <div className="grid">
          {phrases.map((p) => (
            <div key={p.id} className="card" style={{ margin: 0 }}>
              <strong style={{ fontSize: '1.15rem' }}>{p.phrase}</strong>
              <p className="muted">
                {p.language}
                {p.category ? ` · ${p.category}` : ''}
              </p>
              {p.pronunciation_ar && <p>🔊 النطق: {p.pronunciation_ar}</p>}
              {p.meaning_ar && <p>المعنى: {p.meaning_ar}</p>}
              {p.meaning_en && <p className="muted">{p.meaning_en}</p>}
              <button className="btn btn-gold" onClick={() => vote(p.id)}>
                {p.my_voted ? '👍 صوّتّ' : '👍 صوّت'} ({p.votes})
              </button>
            </div>
          ))}
        </div>
      )}

      <Card>
        <h2>أضف عبارة جديدة</h2>
        <form onSubmit={add}>
          <label>العبارة</label>
          <input value={form.phrase} onChange={(e) => setForm({ ...form, phrase: e.target.value })} placeholder="مثال: Bonjour" />
          <label>اللغة</label>
          <input value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} placeholder="مثال: الفرنسية" list="phrase-langs" />
          <datalist id="phrase-langs">
            {languages.map((l) => (
              <option key={l.language} value={l.language} />
            ))}
          </datalist>
          <label>النطق بالعربية</label>
          <input value={form.pronunciation_ar} onChange={(e) => setForm({ ...form, pronunciation_ar: e.target.value })} placeholder="مثال: بونجور" />
          <label>المعنى بالعربية</label>
          <input value={form.meaning_ar} onChange={(e) => setForm({ ...form, meaning_ar: e.target.value })} placeholder="مثال: صباح الخير" />
          <label>المعنى بالإنجليزية</label>
          <input value={form.meaning_en} onChange={(e) => setForm({ ...form, meaning_en: e.target.value })} placeholder="مثال: Good morning" />
          <label>التصنيف</label>
          <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="مثال: تحية" />
          <div style={{ marginTop: '0.75rem' }}>
            <button type="submit" className="btn">
              إضافة العبارة
            </button>
          </div>
        </form>
      </Card>
    </Shell>
  );
}
