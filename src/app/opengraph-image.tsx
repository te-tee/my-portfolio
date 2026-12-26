import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { projects } from '@/content/projects';

export const dynamic = 'force-static';
export const alt = 'Phyo Wai Lin · Machine learning & security engineering';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// Rendered once at build time into a static PNG: the title card, letterboxed, in the site's grade.
export default async function OG() {
  // Mona Sans (SIL OFL 1.1), the site's display face, so the card is never set in a thin fallback
  const dir = join(process.cwd(), 'src/app/_og');
  const [heavy, regular] = await Promise.all([readFile(join(dir, 'mona-800.woff')), readFile(join(dir, 'mona-400.woff'))]);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#06090b', color: '#edf0ee', fontFamily: 'Mona' }}>
        <div style={{ height: 64, background: '#000' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '44px 72px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20, letterSpacing: 3, color: '#86918f' }}>
            <span>PORTFOLIO 2026</span>
            <span style={{ color: '#ffad42' }}>{`${projects.length} PROJECTS · 2024–2026`}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 170, fontWeight: 800, letterSpacing: -8, lineHeight: 0.9 }}>Phyo Wai Lin</div>
            <div style={{ display: 'flex', marginTop: 26, fontSize: 30, color: '#c9d0ce' }}>
              Machine learning and security systems that show their evidence.
            </div>
          </div>
          <div style={{ display: 'flex', height: 2, background: 'linear-gradient(90deg, transparent, #7fa9b5 25%, #ffad42 50%, #7fa9b5 75%, transparent)' }} />
        </div>
        <div style={{ height: 64, background: '#000' }} />
      </div>
    ),
    { ...size, fonts: [{ name: 'Mona', data: heavy, weight: 800 }, { name: 'Mona', data: regular, weight: 400 }] },
  );
}
