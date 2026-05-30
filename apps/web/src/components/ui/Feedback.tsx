import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';

export function Alert({
  variant,
  children,
}: {
  variant: 'error' | 'success';
  children: React.ReactNode;
}) {
  return (
    <p
      className={cn(
        'rounded-lg px-3.5 py-2.5 text-sm',
        variant === 'error' && 'border border-red-100 bg-red-50 text-red-800',
        variant === 'success' && 'border border-emerald-100 bg-emerald-50 text-emerald-800',
      )}
    >
      {children}
    </p>
  );
}

export function EmptyState({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <p className={cn('text-sm text-zinc-500', className)}>{children}</p>;
}

export function BackLink({
  to,
  children,
  className,
}: {
  to: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'mb-3 inline-flex items-center text-sm font-medium text-zinc-500 no-underline transition-all duration-200 ease-in-out hover:text-brand-700',
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function MutedText({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn('text-sm text-zinc-500', className)}>{children}</p>;
}
