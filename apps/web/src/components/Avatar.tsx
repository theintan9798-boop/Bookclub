import { cn } from '../lib/cn';

type AvatarSource = {
  display_name: string;
  avatar_url?: string | null;
};

const sizeClasses = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-xl',
  xl: 'h-24 w-24 text-2xl',
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

export default function Avatar({
  user,
  size = 'md',
  className,
}: {
  user?: AvatarSource | null;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const name = user?.display_name ?? 'Reader';
  const sizeClass = sizeClasses[size];

  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        aria-hidden
        className={cn('shrink-0 rounded-full object-cover ring-2 ring-white', sizeClass, className)}
      />
    );
  }

  return (
    <div
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800 ring-2 ring-white',
        sizeClass,
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}

export function AvatarWithName({
  user,
  size = 'sm',
  subtitle,
}: {
  user?: AvatarSource | null;
  size?: keyof typeof sizeClasses;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <Avatar user={user} size={size} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-zinc-900">
          {user?.display_name ?? 'Reader'}
        </p>
        {subtitle && <p className="truncate text-xs text-zinc-500">{subtitle}</p>}
      </div>
    </div>
  );
}
