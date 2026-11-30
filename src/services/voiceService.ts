import type { Language } from '../i18n/i18nService';

const LANGUAGE_TAGS: Record<Language, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  bn: 'bn-IN',
};

export type SpeakResult = 'ok' | 'no-voice' | 'unsupported';

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const voices = speechSynthesis.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);

  // Browsers load voices asynchronously; wait briefly for them.
  return new Promise((resolve) => {
    const done = () => {
      speechSynthesis.removeEventListener('voiceschanged', done);
      resolve(speechSynthesis.getVoices());
    };
    speechSynthesis.addEventListener('voiceschanged', done);
    setTimeout(done, 1500);
  });
}

async function findVoice(language: Language): Promise<SpeechSynthesisVoice | null> {
  const voices = await loadVoices();
  const tag = LANGUAGE_TAGS[language].toLowerCase();
  const prefix = language;
  const normalize = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace('_', '-');

  return (
    voices.find((v) => normalize(v) === tag) ??
    voices.find((v) => normalize(v).split('-')[0] === prefix) ??
    null
  );
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) speechSynthesis.cancel();
}

/**
 * Reads the given lines aloud in the chosen language using the browser's
 * built-in voices (free, works offline when the voice is installed).
 * Lines are spoken as separate utterances because some browsers cut off long ones.
 */
export async function speak(lines: string[], language: Language): Promise<SpeakResult> {
  if (!isSpeechSupported()) return 'unsupported';

  const voice = await findVoice(language);
  // Without a matching voice the browser would read the text in the wrong accent.
  if (!voice) return 'no-voice';

  speechSynthesis.cancel();

  return new Promise((resolve) => {
    lines.forEach((line, index) => {
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.9;
      if (index === lines.length - 1) {
        utterance.onend = () => resolve('ok');
        utterance.onerror = () => resolve('ok'); // 'canceled' when the user stops reading
      }
      speechSynthesis.speak(utterance);
    });
  });
}
