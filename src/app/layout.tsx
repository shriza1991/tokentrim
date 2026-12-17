import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const description = 'Compare LLM costs, discover cheaper models, and uncover caching and batch savings with transparent, evidence-backed estimates.';

export const metadata: Metadata = {
  title: { default: 'TokenTrim — Cut your AI bill. Keep the quality.', template: '%s | TokenTrim' },
  description,
  openGraph: { title: 'TokenTrim — Cut your AI bill. Keep the quality.', description, type: 'website', siteName: 'TokenTrim', locale: 'en_US' },
  twitter: { card: 'summary', title: 'TokenTrim — Cut your AI bill. Keep the quality.', description },
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return <html lang="en"><body><a className="skip-link" href="#main-content">Skip to content</a>{children}</body></html>;
}
