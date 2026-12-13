import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Instrument_Serif, Mona_Sans, Noto_Sans_Myanmar } from 'next/font/google';
import './globals.css';
import UIProvider from '@/components/UIProvider';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Intro from '@/components/world/Intro';
import Sky from '@/components/world/Sky';
import Lamp from '@/components/world/Lamp';
import SkipLink from '@/components/SkipLink';
import { profile } from '@/content/site';
import { introBootScript, langBootScript, themeBootScript } from '@/lib/theme-boot';

// next/font downloads fonts at build time and self-hosts them: no request to Google from visitors (GDPR-friendly).
// Mona Sans (GitHub's typeface) as one variable family for display and text; its wdth axis drives the kinetic hero.
const mona = Mona_Sans({ subsets: ['latin'], axes: ['wdth'], variable: '--font-mona', display: 'swap' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });
// The display voice: a narrow, high-contrast serif with a real italic, for the "field guide" feel.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' });
// Only used for the name in Burmese script; the browser fetches it only when that glyph range is on screen.
const myanmar = Noto_Sans_Myanmar({ subsets: ['myanmar'], weight: ['400', '600'], variable: '--font-myanmar', display: 'swap', preload: false });

const description =
  'Phyo Wai Lin: MSc Data Analytics student (Universität Hildesheim), BSc Cyber Security with Distinction. Explainable ML, anomaly detection and applied cryptography, with playable demos and every claim linked to its evidence.';

export const metadata: Metadata = {
  metadataBase: new URL(profile.site + '/'),
  title: { default: 'Phyo Wai Lin · Data Analytics × AI & Machine Learning', template: '%s · Phyo Wai Lin' },
  description,
  authors: [{ name: profile.name, url: profile.site }],
  keywords: ['Phyo Wai Lin', 'data analytics', 'machine learning', 'cybersecurity', 'explainable AI', 'Hildesheim', 'portfolio'],
  openGraph: { type: 'website', title: 'Phyo Wai Lin · A field guide to invisible things', description, url: profile.site, siteName: 'Phyo Wai Lin' },
  twitter: { card: 'summary_large_image', title: 'Phyo Wai Lin · A field guide to invisible things', description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#05060c' },
    { media: '(prefers-color-scheme: light)', color: '#05060c' },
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
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${mona.variable} ${mono.variable} ${serif.variable} ${myanmar.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript + langBootScript + introBootScript }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SkipLink />
        <Sky />
        <UIProvider>
          <Intro />
          <Nav />
          <main id="main" className="relative">
            {children}
          </main>
          <Footer />
          <Lamp />
        </UIProvider>
      </body>
    </html>
  );
}
