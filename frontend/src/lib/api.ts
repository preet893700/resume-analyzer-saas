import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

/**
 * Create an axios instance with Clerk JWT automatically attached.
 * 
 * IMPORTANT: Always use trailing slashes on API paths (e.g. '/analyses/')
 * OR rely on redirect_slashes=False on the backend. The backend now has
 * redirect_slashes=False so both '/analyses' and '/analyses/' work,
 * but the 307 redirect was previously stripping the Authorization header.
 */
export function createAuthenticatedApi(getToken: () => Promise<string | null>) {
  const authApi = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' },
  });

  authApi.interceptors.request.use(async (config) => {
    try {
      const token = await getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('Failed to get Clerk token:', e);
    }
    return config;
  });

  authApi.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        if (typeof window !== 'undefined') {
          window.location.href = '/sign-in';
        }
      }
      // Log 403s to help debug auth issues
      if (error.response?.status === 403) {
        console.error(
          `403 Forbidden: ${error.config?.method?.toUpperCase()} ${error.config?.url}`,
          '\nHas auth header:',
          !!error.config?.headers?.Authorization
        );
      }
      return Promise.reject(error);
    }
  );

  return authApi;
}

// Plain unauthenticated client (for public endpoints only)
export const api = axios.create({ baseURL: API_URL });