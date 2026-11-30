import { useEffect, useState } from 'react';
import { Language, i18nService } from '../../i18n/i18nService';
import { applyPwaUpdate } from '../../services/pwaService';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface PwaStatusProps {
  language: Language;
}

export function PwaStatus({ language }: PwaStatusProps) {
  const t = i18nService.getTranslation(language);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updateNeeded, setUpdateNeeded] = useState(false);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleOfflineReady = () => setOfflineReady(true);
    const handleUpdateNeeded = () => setUpdateNeeded(true);

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('pwa-offline-ready', handleOfflineReady);
    window.addEventListener('pwa-update-needed', handleUpdateNeeded);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('pwa-offline-ready', handleOfflineReady);
      window.removeEventListener('pwa-update-needed', handleUpdateNeeded);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  if (!installPrompt && !offlineReady && !updateNeeded) return null;

  return (
    <div className="pwa-status" role="status" aria-live="polite">
      {installPrompt && (
        <button type="button" className="pwa-status-button" onClick={installApp}>
          {t.installApp}
        </button>
      )}
      {offlineReady && <span>{t.offlineReady}</span>}
      {updateNeeded && (
        <>
          <span>{t.updateAvailable}</span>
          <button type="button" className="pwa-status-button" onClick={() => applyPwaUpdate()}>
            {t.updateNow}
          </button>
        </>
      )}
    </div>
  );
}
