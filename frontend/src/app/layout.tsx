import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Playfair_Display, DM_Sans, JetBrains_Mono } from 'next/font/google';
import { QueryProvider } from '../components/providers/QueryProvider';
import { ThemeProvider } from '../components/providers/ThemeProvider';
import { Toaster } from 'sonner';
import './globals.css';

const displayFont = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const sansFont = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const monoFont = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ResumeIQ — AI-Powered Resume Analyzer',
  description:
    'Get instant AI-powered feedback on your resume. Match against job descriptions, identify skill gaps, and land your next role faster.',
  keywords: 'resume analyzer, AI resume, job match, ATS score, resume feedback',
  openGraph: {
    title: 'ResumeIQ — AI-Powered Resume Analyzer',
    description: 'Get instant AI feedback on your resume match',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        suppressHydrationWarning
        className={`${displayFont.variable} ${sansFont.variable} ${monoFont.variable}`}
      >
        <body className="font-sans antialiased">
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            <QueryProvider>
              {children}
              <Toaster
                position="top-right"
                richColors
                closeButton
                toastOptions={{
                  style: {
                    fontFamily: 'var(--font-sans)',
                  },
                }}
              />
            </QueryProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}