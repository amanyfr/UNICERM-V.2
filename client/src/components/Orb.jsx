// Orb Uni Bot: bola mengilap dengan animasi melayang, bernapas, dan pusaran warna (NFR-14: hormati reduced motion).
export default function Orb({ size = 30, glow = false, thinking = false }) {
  const n = size;
  const b = (k) => Math.max(1, Math.round(n * k));
  const big = n >= 48;
  const blur = (k) => ({ filter: `blur(${b(k)}px)` });
  return (
    <span className={`orb${glow ? ' float' : ''}${thinking ? ' thinking' : ''}`} style={{ width: n, height: n }} aria-hidden="true">
      {glow && <><span className="halo" /><span className="ring" /></>}
      {big && <span className="shadow" />}
      <span className="body">
        <span className="sw">
          {big ? <>
            <i style={{ left: '-12%', top: '-14%', width: '78%', height: '74%', background: '#FFE58A', opacity: .95, ...blur(.1) }} />
            <i style={{ right: '-18%', bottom: '-16%', width: '82%', height: '78%', background: '#E8613A', opacity: .85, ...blur(.12) }} />
            <i style={{ left: '30%', top: '34%', width: '62%', height: '40%', transform: 'rotate(-28deg)', background: '#FFB84D', opacity: .9, ...blur(.09) }} />
            <i style={{ left: '-6%', bottom: '4%', width: '54%', height: '34%', transform: 'rotate(24deg)', background: '#F48A5A', opacity: .55, ...blur(.1) }} />
            <i style={{ inset: 0, background: 'conic-gradient(from 210deg at 55% 55%, rgba(255,255,255,0) 0deg, rgba(255,240,200,0.35) 70deg, rgba(255,255,255,0) 140deg, rgba(255,170,120,0.25) 230deg, rgba(255,255,255,0) 320deg)', mixBlendMode: 'soft-light' }} />
            <i style={{ left: '-12%', bottom: '-14%', width: '58%', height: '52%', background: '#EE6F7C', opacity: .5, ...blur(.12) }} />
          </> : <>
            <i style={{ left: '-10%', top: '-12%', width: '76%', height: '72%', background: 'radial-gradient(circle, #FFE58A 0%, rgba(255,229,138,0) 70%)' }} />
            <i style={{ right: '-16%', bottom: '-14%', width: '80%', height: '76%', background: 'radial-gradient(circle, rgba(232,97,58,0.85) 0%, rgba(232,97,58,0) 70%)' }} />
          </>}
        </span>
        {big && <span className="sw2">
          <i style={{ left: '-4%', top: '30%', width: '112%', height: '74%', borderTop: `${b(.07)}px solid rgba(255,246,222,0.8)`, transform: 'rotate(-16deg)', ...blur(.035) }} />
          <i style={{ left: '10%', top: '52%', width: '96%', height: '60%', borderTop: `${b(.04)}px solid rgba(255,214,150,0.65)`, transform: 'rotate(-24deg)', ...blur(.03) }} />
        </span>}
        <i style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: `inset -${b(.07)}px -${b(.09)}px ${b(.16)}px rgba(170,55,25,0.35), inset ${b(.05)}px ${b(.05)}px ${b(.12)}px rgba(255,250,230,0.7), inset 0 0 0 1px rgba(255,255,255,0.35)` }} />
        <span className="gl">
          <i style={{ left: '20%', top: '11%', width: '36%', height: '22%', transform: 'rotate(-22deg)', background: 'linear-gradient(180deg, rgba(255,255,255,0.95), rgba(255,255,255,0))', ...blur(.012) }} />
          <i style={{ left: '25%', top: '15%', width: '9%', height: '6%', transform: 'rotate(-22deg)', background: '#FFFFFF' }} />
          <i style={{ right: '16%', bottom: '10%', width: '30%', height: '14%', transform: 'rotate(-35deg)', background: 'radial-gradient(closest-side, rgba(255,226,170,0.75), rgba(255,226,170,0))' }} />
        </span>
      </span>
    </span>
  );
}
