'use client';

import { useMemo, useRef } from 'react';
import { useAuth } from '@clerk/nextjs';
import { createAuthenticatedApi } from '../lib/api';

/**
 * Returns an axios instance with the Clerk JWT attached on every request.
 * The token is fetched fresh on each request (not cached in the interceptor).
 */
export function useApiClient() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const apiRef = useRef(
    createAuthenticatedApi(async () => {
      try {
        const token = await getToken();
        if (!token) {
          console.warn('useApiClient: getToken returned null — user may not be signed in');
        }
        return token;
      } catch (e) {
        console.error('useApiClient: getToken threw:', e);
        return null;
      }
    })
  );

  return apiRef.current;
}

/**
 * Returns true once Clerk has loaded and the user is signed in.
 * Use this to gate TanStack Query `enabled` flags so queries don't
 * fire before the auth token is available.
 */
export function useAuthReady() {
  const { isLoaded, isSignedIn } = useAuth();
  return isLoaded && isSignedIn;
}