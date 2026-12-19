interface CartoonAProps {
  size?: number;
}

/** 带表情的卡通字母 A，用作角落装饰与品牌标识 */
export function CartoonA({ size = 44 }: CartoonAProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="FontPalette 字母 A 吉祥物">
      <ellipse cx="32" cy="58" rx="17" ry="4" fill="#ffe0b2" opacity="0.75" />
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
      <path d="M52 9 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#ffd166" />
    </svg>
  );
}
