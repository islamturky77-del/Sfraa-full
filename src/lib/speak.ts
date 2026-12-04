// Phrase pronunciation audio — mirrors the original preview's speakPhrase().
// Web Speech API: correct TTS locale per language, rate 0.92, cancel any
// previous utterance first, graceful message when the browser can't speak.
export const PHRASE_TTS_LOCALE: Record<string, string> = {
  ar: 'ar-EG',
  en: 'en-US',
  fr: 'fr-FR',
  es: 'es-ES',
  tr: 'tr-TR',
  it: 'it-IT',
  de: 'de-DE',
  ja: 'ja-JP',
  zh: 'zh-CN',
  ko: 'ko-KR',
  ru: 'ru-RU',
  pt: 'pt-PT',
  hi: 'hi-IN',
  th: 'th-TH',
  el: 'el-GR',
};

export function speakPhraseText(phrase: string, lang: string, uiLang = 'ar'): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    let txt = String(phrase ?? '');
    const cut = txt.indexOf(' (');
    if (cut > 0) txt = txt.slice(0, cut);
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = PHRASE_TTS_LOCALE[lang] ?? 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function noSpeechMessage(uiLang = 'ar'): string {
  return uiLang === 'ar' ? 'المتصفح ده لا يدعم نطق الصوت' : 'This browser cannot speak';
}
