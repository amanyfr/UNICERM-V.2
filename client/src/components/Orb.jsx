import { LOGO_BUBBLE, LOGO_U, LOGO_KILAU } from './Icon.jsx';

// Avatar Uni Bot memakai logo UNICeRM: melayang pelan, kilau berkedip saat berpikir (NFR-14: hormati reduced motion).
export default function Orb({ size = 30, glow = false, thinking = false }) {
  return (
    <span className={`orb${glow ? ' float' : ''}${thinking ? ' thinking' : ''}${size >= 48 ? ' big' : ''}`} style={{ width: size, height: size }} aria-hidden="true">
      {glow && <span className="halo" />}
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <path d={LOGO_BUBBLE} fill="#F9D02C" />
        <path d={LOGO_U} fill="none" stroke="#111" strokeWidth="11.5" strokeLinecap="round" />
        <path className="kilau" d={LOGO_KILAU} fill="#111" />
      </svg>
    </span>
  );
}
