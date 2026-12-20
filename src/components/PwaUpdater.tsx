import { useI18n } from '../i18n';
import { useRegisterSW } from 'virtual:pwa-register/react';
import styles from './PwaUpdater.module.css';

export function PwaUpdater() {
  const { t } = useI18n();
  const { needRefresh, updateServiceWorker } = useRegisterSW();

  if (!needRefresh[0]) return null;

  return (
    <div className={styles.banner} role="status" aria-live="polite">
      <span>{t('pwa.updateAvailable')}</span>
      <button
        type="button"
        className={styles.button}
        onClick={() => void updateServiceWorker(true)}
      >
        {t('pwa.reload')}
      </button>
    </div>
  );
}
