import { useRef, type ChangeEvent } from 'react';
import styles from './EmptyState.module.css';
import { useFontStore } from '../store/useFontStore';
import { useI18n } from '../i18n';

function EmptyIllustration() {
  const { t } = useI18n();
  return (
    <svg
      className={styles.illustration}
      width="220"
      height="160"
      viewBox="0 0 220 160"
      role="img"
      focusable="false"
      aria-label={t('empty.illustrationAria')}
      aria-describedby="empty-illustration-desc"
    >
      <title>{t('empty.illustrationAria')}</title>
      <desc id="empty-illustration-desc">{t('empty.desc')}</desc>
      <ellipse cx="112" cy="146" rx="76" ry="9" fill="#ffe0b2" opacity="0.65" />
      {/* 字体文件 */}
      <g transform="rotate(6 132 88)">
        <rect x="98" y="44" width="76" height="92" rx="12" fill="#fffdf5" stroke="#5d4037" strokeWidth="3" />
        <path d="M154 44 L174 64 L154 64 Z" fill="#ffe0b2" stroke="#5d4037" strokeWidth="3" strokeLinejoin="round" />
        <text
          aria-hidden="true"
          x="137"
          y="108"
          textAnchor="middle"
          fontFamily="Nunito, 'Noto Sans SC', sans-serif"
          fontWeight="800"
          fontSize="34"
          fill="#ffb7c5"
          stroke="#5d4037"
          strokeWidth="0.8"
        >
          Aa
        </text>
        <path d="M114 74 h26" stroke="#ffe0b2" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* 抱住文件的字母 A */}
      <g transform="translate(30 40)">
        <path
          d="M32 7 L53 55 H43 L39 44 H25 L21 55 H11 Z M29.5 34 H34.5 L32 25 Z"
          fill="#ffb7c5"
          stroke="#5d4037"
          strokeWidth="2.6"
          strokeLinejoin="round"
          fillRule="evenodd"
        />
        <circle cx="27.5" cy="40" r="2.2" fill="#5d4037" />
        <circle cx="36.5" cy="40" r="2.2" fill="#5d4037" />
        <circle cx="22.5" cy="44.5" r="2.4" fill="#ff8fa3" opacity="0.75" />
        <circle cx="41.5" cy="44.5" r="2.4" fill="#ff8fa3" opacity="0.75" />
        <path d="M29.5 45.5 Q32 48 34.5 45.5" fill="none" stroke="#5d4037" strokeWidth="2" strokeLinecap="round" />
        {/* 手臂 */}
        <path d="M49 38 Q66 34 78 42" fill="none" stroke="#5d4037" strokeWidth="3" strokeLinecap="round" />
        <circle cx="79" cy="42" r="4" fill="#ffb7c5" stroke="#5d4037" strokeWidth="2.4" />
        <path d="M15 48 Q6 44 2 34" fill="none" stroke="#5d4037" strokeWidth="3" strokeLinecap="round" />
        <circle cx="2" cy="33" r="4" fill="#ffb7c5" stroke="#5d4037" strokeWidth="2.4" />
      </g>
      {/* 小星星装饰 */}
      <path d="M44 28 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#ffd166" />
      <path d="M196 34 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#87ceeb" opacity="0.8" />
    </svg>
  );
}

export function EmptyState() {
  const { t } = useI18n();
  const addFiles = useFontStore((state) => state.addFiles);
  const inputRef = useRef<HTMLInputElement>(null);
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = event.target.files;
    if (files && files.length > 0) addFiles(Array.from(files));
    event.target.value = '';
  };
  return (
    <section className={styles.empty} aria-label={t('empty.title')} aria-describedby="empty-description">
      <EmptyIllustration />
      <h2 className={styles.title}>{t('empty.title')}</h2>
      <p id="empty-description" className={styles.desc}>
        {t('empty.desc')}
        <br />
        {t('empty.privacy')}
      </p>
      <input
        ref={inputRef}
        className={styles.input}
        type="file"
        accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleChange}
      />
      <button
        type="button"
        className={styles.uploadButton}
        onClick={() => inputRef.current?.click()}
        aria-label={t('upload.aria')}
        aria-describedby="empty-upload-help"
        aria-keyshortcuts="Enter Space"
        title={t('empty.keyboardHint')}
      >
        {t('empty.upload')}
      </button>
      <div className={styles.tips}>
        <span className={styles.tip}>{t('empty.hint')}</span>
        <span className={styles.tip}>{t('empty.tipCompare')}</span>
        <span className={styles.tip}>{t('empty.tipPrivacy')}</span>
      </div>
      <span id="empty-upload-help" className={styles.srOnly}>
        {t('upload.clickOrDrop')}. {t('upload.aria')} {t('empty.keyboardHint')}
      </span>
    </section>
  );
}
