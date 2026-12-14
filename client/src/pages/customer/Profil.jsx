import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import { CustomerShell } from '../../components/Shells.jsx';
import { useApi, Loading, Field, useToast, Confirm, TierBadge, Salin, SegmenBadge } from '../../components/ui.jsx';
import Icon from '../../components/Icon.jsx';
import { angka, inisial, L, tgl } from '../../format.js';

function Toggle({ checked, onChange, label, desc }) {
  return (
    <label className="row between" style={{ gap: 16, cursor: 'pointer', padding: '10px 0' }}>
      <span><strong className="small">{label}</strong><div className="small muted">{desc}</div></span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ width: 40, height: 22, accentColor: '#161616' }} />
    </label>
  );
}

// FR-A9, FR-F10, FR-G8, BR-30
export default function Profil() {
  const { data, loading, muat } = useApi('/me/profil');
  const { keluar, muat: muatAuth } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ nama: '', noWhatsapp: '' });
  const [pw, setPw] = useState({ passwordLama: '', passwordBaru: '' });
  const [hapus, setHapus] = useState(false);
  useEffect(() => { if (data) setF({ nama: data.profil.nama, noWhatsapp: data.profil.noWhatsapp ? '0' + data.profil.noWhatsapp.slice(2) : '' }); }, [data]);
  if (loading && !data) return <CustomerShell><Loading /></CustomerShell>;
  const p = data.profil;
  const simpan = async (e) => {
    e.preventDefault();
    try { const r = await api.patch('/me/profil', { nama: f.nama, noWhatsapp: f.noWhatsapp }); toast(r.terhubung?.jumlah ? `Tersimpan · ${r.terhubung.jumlah} transaksi WA terhubung` : 'Profil tersimpan'); muat(); muatAuth(); } catch (e2) { toast(e2.message, 'bad'); }
  };
  const pref = async (k, v) => { try { await api.patch('/me/preferensi', { [k]: v }); muat(); toast('Preferensi disimpan'); } catch (e) { toast(e.message, 'bad'); } };
  return (
    <CustomerShell kicker="Akun" title="Profil" actions={<button className="btn btn-light" onClick={async () => { await keluar(); nav('/masuk'); }}><Icon name="logout" size={16} />Keluar</button>}>
      <div className="grid g-side">
        <div className="stack">
          <form className="card col" style={{ gap: 14 }} onSubmit={simpan}>
            <h2 className="h2">Data diri</h2>
            <div className="grid g2">
              <Field label="Nama lengkap"><input className="input" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} required /></Field>
              <Field label="Username" hint="tidak dapat diubah"><input className="input" value={'@' + p.username} disabled /></Field>
              <Field label="Email"><input className="input" value={p.email} disabled /></Field>
              <Field label="Nomor WhatsApp" hint="untuk mencocokkan transaksi WA"><input className="input" inputMode="tel" value={f.noWhatsapp} onChange={(e) => setF({ ...f, noWhatsapp: e.target.value })} placeholder="0812xxxxxxxx" /></Field>
            </div>
            <div><button className="btn btn-dark">Simpan perubahan</button></div>
          </form>
          {p.punyaPassword && (
            <form className="card col" style={{ gap: 14 }} onSubmit={async (e) => { e.preventDefault(); try { await api.patch('/me/profil', pw); setPw({ passwordLama: '', passwordBaru: '' }); toast('Password diperbarui'); } catch (e2) { toast(e2.message, 'bad'); } }}>
              <h2 className="h2">Ganti password</h2>
              <div className="grid g2">
                <Field label="Password lama"><input className="input" type="password" autoComplete="current-password" value={pw.passwordLama} onChange={(e) => setPw({ ...pw, passwordLama: e.target.value })} required /></Field>
                <Field label="Password baru" hint="minimal 8 karakter"><input className="input" type="password" autoComplete="new-password" minLength={8} value={pw.passwordBaru} onChange={(e) => setPw({ ...pw, passwordBaru: e.target.value })} required /></Field>
              </div>
              <div><button className="btn btn-light">Perbarui password</button></div>
            </form>
          )}
          <div className="card">
            <h2 className="h2">Notifikasi email</h2>
            <Toggle checked={p.emailTransaksional} onChange={(v) => pref('emailTransaksional', v)} label="Email layanan" desc="Status tiket, klaim pesanan, kenaikan tier, kode penukaran." />
            <Toggle checked={p.berlanggananEmail} onChange={(v) => pref('berlanggananEmail', v)} label="Email promo" desc="Penawaran dan campaign dari Uni-Smiles dan Uni Gift Studio." />
            <p className="tiny muted" style={{ margin: '6px 0 0' }}>Notifikasi di aplikasi tetap muncul.</p>
          </div>
          <div className="card">
            <h2 className="h2">Hapus akun</h2>
            {p.hapusAkunDimintaPada ? <>
              <p className="muted">Permintaan dikirim {tgl(p.hapusAkunDimintaPada)}. Akun dan data pribadi akan dihapus paling lambat 14 hari setelahnya.</p>
              <button className="btn btn-light" onClick={async () => { await api.post('/me/hapus-akun/batal'); muat(); toast('Permintaan hapus akun dibatalkan'); }}>Batalkan permintaan</button>
            </> : <>
              <p className="muted">Data pribadi dan poinmu akan dihapus permanen. Riwayat transaksi disimpan tanpa identitas untuk laporan toko.</p>
              <button className="btn btn-danger" onClick={() => setHapus(true)}>Minta hapus akun</button>
            </>}
          </div>
        </div>
        <div className="stack">
          <div className="card col" style={{ alignItems: 'center', textAlign: 'center', gap: 8 }}>
            <span className="avatar" style={{ width: 72, height: 72, fontSize: 24 }}>{inisial(p.nama)}</span>
            <strong style={{ fontSize: 18 }}>{p.nama}</strong>
            <span className="small muted">@{p.username} · {p.metodeDaftar === 'GOOGLE' ? 'Google' : 'Email'}</span>
            <div className="row" style={{ gap: 6 }}><TierBadge tier={p.tier} /><SegmenBadge s={p.segmen} /></div>
            <div className="row" style={{ gap: 24, marginTop: 8 }}><div className="stat"><span className="v" style={{ fontSize: 22 }}>{angka(p.saldoPoin)}</span><span className="l">poin</span></div><div className="stat"><span className="v" style={{ fontSize: 22 }}>{data.jumlahReferral}</span><span className="l">teman diajak</span></div></div>
            <span className="tiny muted">Bergabung {tgl(p.tanggalDaftar)} · {L.status[p.statusAktivitas]}</span>
          </div>
          <div className="card">
            <p className="kicker">Kode referral</p>
            <div className="row between"><span className="mono" style={{ fontSize: 22, fontWeight: 700 }}>{p.kodeReferral}</span><Salin teks={`${location.origin}/daftar?ref=${p.kodeReferral}`} /></div>
          </div>
        </div>
      </div>
      {hapus && <Confirm title="Hapus akun?" danger yes="Ya, minta hapus" onClose={() => setHapus(false)} onYes={async () => { await api.post('/me/hapus-akun'); muat(); toast('Permintaan hapus akun dikirim'); }}>
        Admin akan memproses dalam 14 hari. Kamu masih bisa membatalkannya sebelum diproses.
      </Confirm>}
    </CustomerShell>
  );
}
