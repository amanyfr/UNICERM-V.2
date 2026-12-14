// Grafik ringan tanpa pustaka tambahan.
export function Bars({ data, keys = ['masuk', 'selesai'], label = (d) => d.tanggal.slice(8), tinggi = 160 }) {
  const max = Math.max(1, ...data.flatMap((d) => keys.map((k) => d[k])));
  return (
    <div>
      <div className="bars" style={{ height: tinggi }} role="img" aria-label={`Grafik ${keys.join(' dan ')}`}>
        {data.map((d, i) => (
          <div className="bar" key={i} title={keys.map((k) => `${k}: ${d[k]}`).join(' · ')}>
            <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', width: '100%', justifyContent: 'center', flex: 1 }}>
              {keys.map((k, j) => <i key={k} className={j ? 'b' : ''} style={{ height: `${(d[k] / max) * 100}%`, minHeight: d[k] ? 3 : 0 }} />)}
            </div>
            {(data.length <= 14 || i % Math.ceil(data.length / 10) === 0) ? <em>{label(d)}</em> : <em>&nbsp;</em>}
          </div>
        ))}
      </div>
    </div>
  );
}
export function HBars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.nilai));
  return (
    <div className="col" style={{ gap: 10 }}>
      {data.map((d) => (
        <div className="hbar" key={d.label}><span className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</span><span className="track"><i style={{ width: `${(d.nilai / max) * 100}%` }} /></span><strong style={{ textAlign: 'right' }}>{d.nilai}</strong></div>
      ))}
    </div>
  );
}
const WARNA = ['#F9D02C', '#E2A44A', '#E2723A', '#161616', '#B9AF9F', '#7FA37F'];
export function Donut({ data, size = 150 }) {
  const total = data.reduce((a, d) => a + d.nilai, 0) || 1;
  let acc = 0;
  const r = 15.9155;
  return (
    <div className="row wrap" style={{ gap: 18 }}>
      <svg width={size} height={size} viewBox="0 0 42 42" role="img" aria-label={data.map((d) => `${d.label} ${d.nilai}`).join(', ')}>
        <circle cx="21" cy="21" r={r} fill="none" stroke="rgba(34,34,34,0.07)" strokeWidth="6" />
        {data.map((d, i) => {
          const pct = (d.nilai / total) * 100;
          const el = <circle key={d.label} cx="21" cy="21" r={r} fill="none" stroke={d.warna || WARNA[i % WARNA.length]} strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={25 - acc} />;
          acc += pct;
          return el;
        })}
        <text x="21" y="22.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#161616">{data.reduce((a, d) => a + d.nilai, 0)}</text>
      </svg>
      <div className="col" style={{ gap: 6 }}>
        {data.map((d, i) => <div key={d.label} className="row small" style={{ gap: 8 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: d.warna || WARNA[i % WARNA.length] }} /><span className="muted">{d.label}</span><strong>{d.nilai}</strong></div>)}
      </div>
    </div>
  );
}
