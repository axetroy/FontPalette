import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import styles from './PwaUpdater.module.css';

export function PwaUpdater() {
  const { t } = useI18n();
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    let registration: ServiceWorkerRegistration | undefined;
    const register = async () => {
      try {
        const swUrl = `${import.meta.env.BASE_URL}sw.js`;
        registration = await navigator.serviceWorker.register(swUrl, {
          scope: import.meta.env.BASE_URL,
          updateViaCache: 'none',
        });
      } catch (err) {
        console.error('SW registration failed', err);
        return;
      }

      const checkWaiting = () => {
        if (registration?.waiting) setWaiting(registration.waiting);
      };
      checkWaiting();

      registration.addEventListener('updatefound', () => {
        const installing = registration?.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            setWaiting(installing);
          }
        });
      });

      // 定期检查更新
      const interval = window.setInterval(() => {
        void registration?.update();
      }, 60 * 1000);
      return () => window.clearInterval(interval);
    };

    void register();

    return () => {
      // cleanup handled inside
    };
  }, []);

  if (!waiting) return null;

  return (
    <div className={styles.banner} role="status" aria-live="polite">
      <span>{t('pwa.updateAvailable')}</span>
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          waiting.postMessage({ type: 'SKIP_WAITING' });
          // 等待 controllerchange 后刷新
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            window.location.reload();
          }, { once: true });
        }}
      >
        {t('pwa.reload')}
      </button>
    </div>
  );
}
