import { cn } from '../../lib/cn';

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border border-gray-100 bg-white p-6 shadow-sm',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageContainer({
  children,
  narrow,
  className,
}: {
  children: React.ReactNode;
  narrow?: boolean;
  className?: string;
}) {
  return (
    <main
      className={cn(
        'mx-auto w-full px-4 py-8 sm:px-6 lg:px-8 pb-16',
        narrow ? 'max-w-lg' : 'max-w-4xl',
        className,
      )}
    >
      {children}
    </main>
  );
}

export function PageHeader({
  title,
  subtitle,
  backLink,
}: {
  title: string;
  subtitle?: string;
  backLink?: React.ReactNode;
}) {
  return (
    <header className="mb-8">
      {backLink}
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-2 text-base text-zinc-500 leading-relaxed">{subtitle}</p>
      )}
    </header>
  );
}

export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('mb-10', className)}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
