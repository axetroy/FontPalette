import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { MAX_FONTS } from '../data/presets';
import { useFontStore } from '../store/useFontStore';
import { formatFileSize, formatTime } from '../utils/format';
import styles from './UploadZone.module.css';

function UploadIcon() {
  return (
    <svg className={styles.icon} width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M9 31v6a5 5 0 0 0 5 5h20a5 5 0 0 0 5-5v-6"
        stroke="#5d4037"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M24 31V10" stroke="#5d4037" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M15 18l9-9 9 9"
        stroke="#5d4037"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 18l9-9 9 9"
        stroke="#ff8fa3"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(0 -1.5)"
      />
      <circle cx="38" cy="12" r="2.5" fill="#ffd166" />
      <circle cx="9" cy="20" r="2" fill="#87ceeb" />
    </svg>
  );
}

export function UploadZone() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = useFontStore((state) => state.addFiles);
  const fontCount = useFontStore((state) => state.fonts.length);
  const loadingCount = useFontStore((state) => state.loadingCount);
  const recent = useFontStore((state) => state.recent);
  const removeRecent = useFontStore((state) => state.removeRecent);
  const clearRecent = useFontStore((state) => state.clearRecent);

  const full = fontCount + loadingCount >= MAX_FONTS;

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = event.target.files;
    if (files && files.length > 0) addFiles(Array.from(files));
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    if (!full) setDragging(true);
  };

  const handleDragLeave = (): void => setDragging(false);

  const handleDrop = (event: DragEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    setDragging(false);
    if (full) return;
    const files = event.dataTransfer.files;
    if (files && files.length > 0) addFiles(Array.from(files));
  };

  const title = full
    ? `已达到 ${MAX_FONTS} 个字体上限`
    : dragging
      ? '松开鼠标，添加字体'
      : '拖拽字体文件到这里';

  return (
    <div>
      <input
        ref={inputRef}
        id="font-upload-input"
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
        className={`${styles.zone} ${dragging ? styles.dragging : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        disabled={full}
        aria-label="上传字体：拖拽字体文件到这里，或点击选择文件。支持 TTF、OTF、WOFF，最多 4 个"
      >
        <UploadIcon />
        <span className={styles.title}>{title}</span>
        <span className={styles.hint}>
          {full ? '移除一个字体后可继续上传' : '或点击选择文件 · 支持 TTF / OTF / WOFF · 最多 4 个'}
        </span>
        {loadingCount > 0 && (
          <span className={styles.loading} role="status">
            <span className={styles.dots} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            正在解析 {loadingCount} 个字体…
          </span>
        )}
      </button>

      {recent.length > 0 && (
        <div className={styles.recent}>
          <div className={styles.recentHead}>
            <p className={styles.recentTitle}>最近使用（仅记录元信息，不含字体文件）</p>
            <button
              type="button"
              className={styles.clearRecent}
              onClick={clearRecent}
              aria-label="清空最近使用记录"
            >
              清空
            </button>
          </div>
          <ul className={styles.recentList}>
            {recent.map((item) => (
              <li
                className={styles.recentItem}
                key={`${item.fontFamily}-${item.fileName}-${item.addedAt}`}
              >
                <span className={styles.recentName} title={item.fileName}>
                  {item.fontFamily}
                </span>
                <span className={styles.recentMeta}>
                  {formatFileSize(item.fileSize)} · {formatTime(item.addedAt)}
                </span>
                <button
                  type="button"
                  className={styles.removeRecent}
                  onClick={() => removeRecent(item)}
                  aria-label={`删除最近使用记录 「${item.fontFamily}」`}
                  title="删除这条记录"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
