import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Mona_Sans } from 'next/font/google';
import './globals.css';
import UIProvider from '@/components/UIProvider';
import Nav from '@/components/film/Nav';
import SmoothScroll from '@/components/system/SmoothScroll';
import Cursor from '@/components/system/Cursor';
import Ambient from '@/components/system/Ambient';
import Leader from '@/components/film/Leader';
import Curtain from '@/components/system/Curtain';
import SkipLink from '@/components/SkipLink';
import { profile } from '@/content/site';
import { langBootScript, leaderBootScript, themeBootScript } from '@/lib/theme-boot';

// next/font downloads fonts at build time and self-hosts them: no request to Google from visitors (GDPR-friendly).
// Mona Sans (GitHub's typeface) as one variable family: expanded and heavy for display, normal width for text.
const mona = Mona_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-mona', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

const description =
  'Phyo Wai Lin: MSc Data Analytics student (Universität Hildesheim), BSc Cyber Security with Distinction. Explainable ML, anomaly detection and applied cryptography, with playable demos and every claim linked to its evidence.';

export const metadata: Metadata = {
  metadataBase: new URL(profile.site + '/'),
  title: { default: 'Phyo Wai Lin · Data Analytics × AI & Machine Learning', template: '%s · Phyo Wai Lin' },
  description,
  authors: [{ name: profile.name, url: profile.site }],
  keywords: ['Phyo Wai Lin', 'data analytics', 'machine learning', 'cybersecurity', 'explainable AI', 'Hildesheim', 'portfolio'],
  openGraph: { type: 'website', title: 'Phyo Wai Lin · Machine learning & security engineering', description, url: profile.site, siteName: 'Phyo Wai Lin' },
  twitter: { card: 'summary_large_image', title: 'Phyo Wai Lin · Machine learning & security engineering', description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#06090b' },
    { media: '(prefers-color-scheme: light)', color: '#f3f1ec' },
  ],
  colorScheme: 'dark',
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: profile.name,
  url: profile.site,
  jobTitle: profile.role,
  alumniOf: ['University of Wollongong', 'Singapore Institute of Management'],
  affiliation: 'Universität Hildesheim',
  sameAs: [profile.github, profile.linkedin],
  knowsAbout: ['Machine learning', 'Anomaly detection', 'Explainable AI', 'Applied cryptography', 'Cybersecurity'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${mona.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript + langBootScript + leaderBootScript }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SkipLink />
        <UIProvider>
          <Ambient />
          <SmoothScroll />
          <Leader />
          <Nav />
          <main id="main">{children}</main>
          <Curtain />
          <Cursor />
          <div aria-hidden className="grain" />
        </UIProvider>
      </body>
    </html>
  );
}
