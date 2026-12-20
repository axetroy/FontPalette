import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPrompt() {
  const { t } = useI18n();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const installedHandler = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  if (installed || !deferred) return null;

  return (
    <button
      type="button"
      style={{
        padding: '6px 14px',
        fontFamily: 'var(--font-display)',
        fontSize: 12,
        fontWeight: 700,
        color: '#fff',
        background: 'var(--accent-primary-strong, #d9578a)',
        border: '2px solid var(--accent-primary-strong, #d9578a)',
        borderRadius: 999,
        cursor: 'pointer',
        boxShadow: '0 3px 0 var(--shadow)',
      }}
      onClick={() => {
        void deferred.prompt();
        void deferred.userChoice.then(() => setDeferred(null));
      }}
    >
      {t('pwa.install')}
    </button>
  );
}
