import type { Metadata } from 'next';
import { ThemeProvider } from 'next-themes';
import { Bricolage_Grotesque, Public_Sans } from 'next/font/google';
import localFont from 'next/font/local';
import { AuthProvider } from '@/components/auth/auth-provider';
import { APP_NAME } from '@/lib/brand';
import { cn } from '@/lib/shadcn/utils';
import '@/styles/globals.css';

const publicSans = Public_Sans({
  variable: '--font-public-sans',
  subsets: ['latin'],
});

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
});

// Only the characters that code and our own text need.
const commitMono = localFont({
  display: 'swap',
  variable: '--font-commit-mono',
  src: [
    { path: '../fonts/CommitMono-400-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/CommitMono-400-Italic.woff2', weight: '400', style: 'italic' },
    { path: '../fonts/CommitMono-700-Regular.woff2', weight: '700', style: 'normal' },
  ],
});

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME}: a voice mentor for coding practice`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    'Solve coding problems out loud with a mentor who reads your code, points at the right line and never gives the answer away.',
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        publicSans.variable,
        bricolage.variable,
        commitMono.variable,
        'scroll-smooth font-sans antialiased'
      )}
    >
      <body className="overflow-x-hidden">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
          disableTransitionOnChange
        >
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
