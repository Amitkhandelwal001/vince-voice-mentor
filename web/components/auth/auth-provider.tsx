import type { ReactNode } from 'react';
import { ClerkProvider } from '@clerk/nextjs';
import { SIGN_IN_PATH, hasPublishableKey } from '@/lib/clerk-config';

export function AuthProvider({ children }: { children: ReactNode }) {
  // Without a key, Clerk would create a temporary application for us. Skip it instead.
  if (!hasPublishableKey) return children;

  return (
    <ClerkProvider
      signInUrl={SIGN_IN_PATH}
      signInFallbackRedirectUrl="/practice"
      signUpFallbackRedirectUrl="/practice"
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}
