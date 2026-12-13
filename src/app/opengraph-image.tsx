import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'Phyo Wai Lin: a field guide to invisible things';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const lanterns = [
  [760, 470, 16], [880, 500, 22], [1010, 455, 12], [660, 520, 26], [1100, 520, 30], [940, 420, 9], [820, 430, 8], [1060, 400, 7],
];

// Rendered once at build time into a static PNG: the lake at night.
export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: 'linear-gradient(180deg,#03040a 0%,#0e0c26 48%,#3a1a26 60%,#08090f 61%,#05060c 100%)', color: '#f4ecdc', padding: 72 }}>
        <div style={{ position: 'absolute', left: 980, top: 90, width: 34, height: 34, borderRadius: 34, background: '#fff3de', boxShadow: '0 0 60px 20px rgba(200,210,255,0.25)' }} />
        {lanterns.map(([x, y, s], i) => (
          <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s * 1.2, borderRadius: s / 4, background: 'linear-gradient(180deg,#ffdca0,#ff8a45)', boxShadow: `0 0 ${s * 2}px ${s / 2}px rgba(255,140,60,0.45)` }} />
        ))}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
          <div style={{ display: 'flex', fontSize: 22, letterSpacing: 6, color: '#aaa5b8', textTransform: 'uppercase' }}>A field guide to invisible things</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 150, lineHeight: 0.9, letterSpacing: -5 }}>
              Phyo Wai <span style={{ color: '#ffb65c', marginLeft: 30 }}>Lin.</span>
            </div>
            <div style={{ display: 'flex', marginTop: 30, fontSize: 28, color: '#cfc8d8' }}>ML & security systems that make invisible things visible · MSc Data Analytics, Hildesheim</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
