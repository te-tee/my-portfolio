import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'Phyo Wai Lin: systems that show their evidence';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Rendered once at build time into a static PNG, in the warm light theme.
export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f1e6d8', color: '#1c1612', padding: 72 }}>
        <div style={{ display: 'flex', fontSize: 52, lineHeight: 1.05, maxWidth: 820, fontWeight: 600 }}>
          I build systems that <span style={{ color: '#2337e6', marginLeft: 14 }}>show their evidence.</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 168, fontWeight: 800, letterSpacing: -7, lineHeight: 0.9 }}>Phyo Wai Lin</div>
          <div style={{ display: 'flex', marginTop: 28, paddingTop: 20, borderTop: '2px solid rgba(40,28,18,0.18)', fontSize: 26, color: '#65584b' }}>
            Data Analytics × AI & Machine Learning Engineer · MSc Hildesheim · playable project demos
          </div>
        </div>
      </div>
    ),
    size,
  );
}
