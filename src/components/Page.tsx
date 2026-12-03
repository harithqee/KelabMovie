import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface PageProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Hide the title and subtitle on phones (still read by screen readers) to give the content more room. */
  compactOnMobile?: boolean;
}

/** Standard page wrapper that clears the fixed navbar. */
export function Page({ title, subtitle, children, compactOnMobile = false }: PageProps) {
  return (
    <main id="main" tabIndex={-1} className="min-h-screen px-page pb-16 pt-24 focus:outline-none">
      <h1 className={`text-lg font-bold md:text-xl ${compactOnMobile ? 'max-md:sr-only' : ''}`}>{title}</h1>
      {subtitle && <p className={`mt-2 text-sm text-text-secondary ${compactOnMobile ? 'max-md:hidden' : ''}`}>{subtitle}</p>}
      <div className={compactOnMobile ? 'md:mt-8' : 'mt-8'}>{children}</div>
    </main>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: { to: string; label: string } }) {
  return (
    <div className="rounded-lg bg-surface-strong p-10 text-center">
      <h2 className="text-md font-bold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">{text}</p>
      {action && (
        <Link
          to={action.to}
          className="mt-7 inline-flex min-h-11 items-center rounded-sm bg-text-primary px-7 py-3 text-sm font-bold text-surface-base transition-colors duration-instant hover:bg-text-primary/80 active:bg-text-primary/70"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
