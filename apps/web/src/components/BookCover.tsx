import { useState } from 'react';
import { cn } from '../lib/cn';

const sizeClasses = {
  sm: 'h-16 w-12 text-lg',
  md: 'h-20 w-14 text-xl',
  lg: 'h-32 w-24 text-3xl',
};

function placeholderGradient(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
  const hue = Math.abs(hash) % 360;
  return `linear-gradient(145deg, hsl(${hue} 35% 28%) 0%, hsl(${(hue + 40) % 360} 45% 18%) 100%)`;
}

function BookIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path d="M4 19.5A2.5 2.5 0 016.5 17H20" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BookCover({
  title,
  coverUrl,
  size = 'md',
  className,
}: {
  title: string;
  coverUrl?: string | null;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const sizeClass = sizeClasses[size];
  const showImage = coverUrl && !imgError;

  if (showImage) {
    return (
      <img
        src={coverUrl}
        alt=""
        onError={() => setImgError(true)}
        className={cn(
          'shrink-0 rounded-md object-cover shadow-sm ring-1 ring-zinc-200/80',
          sizeClass,
          className,
        )}
      />
    );
  }

  const initial = title.trim().charAt(0).toUpperCase() || '?';

  return (
    <div
      aria-hidden
      className={cn(
        'relative flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-md shadow-sm ring-1 ring-zinc-200/60',
        sizeClass,
        className,
      )}
      style={{ background: placeholderGradient(title) }}
    >
      <BookIcon className="absolute bottom-1 right-1 h-4 w-4 text-white/20" />
      <span className="font-serif font-semibold text-white/90 drop-shadow-sm">{initial}</span>
    </div>
  );
}
