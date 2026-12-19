import { useFontStore } from '../store/useFontStore';
import styles from './Toast.module.css';

const ICONS: Record<string, string> = {
  info: 'i',
  success: '✓',
  error: '!',
};

export function Toast() {
  const toasts = useFontStore((state) => state.toasts);
  const dismissToast = useFontStore((state) => state.dismissToast);

  return (
    <div className={styles.container} aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`${styles.toast} ${styles[toast.kind]}`}
          role={toast.kind === 'error' ? 'alert' : 'status'}
        >
          <span className={styles.icon} aria-hidden="true">
            {ICONS[toast.kind] ?? 'i'}
          </span>
          <span className={styles.message}>{toast.message}</span>
          <button
            type="button"
            className={styles.close}
            aria-label="关闭提示"
            onClick={() => dismissToast(toast.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
