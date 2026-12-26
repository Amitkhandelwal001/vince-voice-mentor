'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from '@/components/app/theme-toggle';
import { AccountMenu } from '@/components/auth/account-menu';
import { BrandMark } from '@/components/site/brand-mark';
import { APP_NAME } from '@/lib/brand';
import { cn } from '@/lib/shadcn/utils';

const LINKS = [
  { href: '/practice', label: 'Practice' },
  { href: '/review', label: 'My code' },
  { href: '/dashboard', label: 'Progress' },
];

/** `children` sits on the right: the call timer today, the credit balance in Phase 4. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  const pathname = usePathname();

  return (
    <header className="border-border bg-background flex h-14 items-center gap-2 border-b px-4 sm:gap-6 sm:px-5">
      <Link href="/" aria-label={APP_NAME} className="flex items-center gap-2.5 rounded-sm">
        <BrandMark />
        <span className="font-display hidden text-xl font-bold tracking-tight sm:inline">
          {APP_NAME}
        </span>
      </Link>
      <nav aria-label="Main" className="flex self-stretch">
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            className={cn(
              '-mb-px flex items-center border-b-2 px-1.5 text-sm transition-colors sm:px-3',
              pathname === href
                ? 'border-voice text-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground border-transparent'
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {children}
        {/* Small screens have no room for it, and follow the device's theme. */}
        <div className="hidden sm:block">
          <ThemeToggle />
        </div>
        <AccountMenu />
      </div>
    </header>
  );
}
