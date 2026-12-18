import { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'U';
  if (/^\+?\d[\d\s-]+$/.test(cleaned)) {
    const digits = cleaned.replace(/\D/g, '');
    return digits.slice(-2) || 'U';
  }
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];

  if (!src || imgFailed) {
    return (
      <span
        className={`${sizeCls} inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF5B1F]/30 via-[#1C1C26] to-[#3B5BFF]/35 border border-white/15 font-display font-bold text-[#F5F5F7] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] select-none`}
        aria-hidden="true"
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeCls} shrink-0 rounded-xl object-cover border border-white/15 bg-[#1C1C26]`}
    />
  );
}
