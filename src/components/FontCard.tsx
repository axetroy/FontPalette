import type { KeyboardEvent } from 'react';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';
import type { LoadedFont } from '../types/font';
import { formatFileSize } from '../utils/format';
import styles from './FontCard.module.css';

interface FontCardProps {
  font: LoadedFont;
  active: boolean;
}

export function FontCard({ font, active }: FontCardProps) {
  const { t } = useI18n();
  const selectFont = useFontStore((state) => state.selectFont);
  const removeFont = useFontStore((state) => state.removeFont);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectFont(font.id);
    }
  };

  return (
    <div
      className={`${styles.card} ${active ? styles.active : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={active}
      aria-label={t('fontCard.viewProps', { family: font.meta.fontFamily })}
      onClick={() => selectFont(font.id)}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.avatar} aria-hidden="true">
        {font.meta.fontFamily.slice(0, 1).toUpperCase()}
      </span>
      <span className={styles.info}>
        <span className={styles.name} title={font.meta.fontFamily}>
          {font.meta.fontFamily}
        </span>
        <span className={styles.meta} title={font.fileName}>
          {font.meta.subfamily} · {formatFileSize(font.fileSize)} · {font.format.toUpperCase()}
        </span>
      </span>
      <button
        type="button"
        className={styles.remove}
        aria-label={t('fontCard.removeAria', { family: font.meta.fontFamily })}
        title={t('fontCard.remove')}
        onClick={(event) => {
          event.stopPropagation();
          removeFont(font.id);
        }}
      >
        ×
      </button>
    </div>
  );
}
