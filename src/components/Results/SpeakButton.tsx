import { useEffect, useState } from 'react';
import type { Translations } from '../../i18n/en';
import type { Language } from '../../i18n/i18nService';
import { speak, stopSpeaking } from '../../services/voiceService';

interface SpeakButtonProps {
  t: Translations;
  language: Language;
  lines: string[];
}

export function SpeakButton({ t, language, lines }: SpeakButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const [message, setMessage] = useState('');

  // Stop reading when leaving the screen or when the language changes.
  useEffect(() => () => stopSpeaking(), [language]);

  const handleClick = async () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    setMessage('');
    setSpeaking(true);
    const result = await speak(lines, language);
    setSpeaking(false);

    if (result === 'no-voice') setMessage(t.voiceUnavailable);
    if (result === 'unsupported') setMessage(t.voiceUnsupported);
  };

  return (
    <div className="space-y-3">
      <button
        onClick={handleClick}
        className="w-full px-8 py-5 rounded-lg bg-medical-700 hover:bg-medical-800 text-white text-2xl font-bold shadow-lg focus:outline-none focus:ring-4 focus:ring-medical-500 focus:ring-offset-2"
      >
        {speaking ? `⏹️ ${t.stopReading}` : `🔊 ${t.voiceAssistant}`}
      </button>
      {message && (
        <p role="alert" className="text-lg text-yellow-900 bg-yellow-50 border-2 border-yellow-300 rounded-lg p-3">
          {message}
        </p>
      )}
    </div>
  );
}
