import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import './styles.css';
import { AuthProvider, useAuth, beranda } from './auth.jsx';
import { ToastProvider, Loading } from './components/ui.jsx';
import { RequireRole } from './components/Shells.jsx';
import Masuk from './pages/auth/Masuk.jsx';
import LengkapiProfil from './pages/auth/LengkapiProfil.jsx';
import { LupaPassword, AturUlang, BerhentiLangganan } from './pages/auth/Lainnya.jsx';
import Chat from './pages/Chat.jsx';
import Beranda from './pages/customer/Beranda.jsx';
import { TiketSaya, TiketSayaDetail } from './pages/customer/Tiket.jsx';
import Poin from './pages/customer/Poin.jsx';
import Klaim from './pages/customer/Klaim.jsx';
import Penawaran from './pages/customer/Penawaran.jsx';
import Notifikasi from './pages/Notifikasi.jsx';
import Profil from './pages/customer/Profil.jsx';
import TiketList from './pages/staff/TiketList.jsx';
import TiketDetail from './pages/staff/TiketDetail.jsx';
import CatatTiket from './pages/staff/CatatTiket.jsx';
import Verifikasi from './pages/staff/Verifikasi.jsx';
import { CustomerList, CustomerDetail } from './pages/staff/Customer.jsx';
import Transaksi from './pages/staff/Transaksi.jsx';
import DashboardTiket from './pages/staff/DashboardTiket.jsx';
import Ringkasan from './pages/staff/Ringkasan.jsx';
import Lead from './pages/staff/Lead.jsx';
import Pengetahuan from './pages/staff/Pengetahuan.jsx';
import Benefit from './pages/staff/Benefit.jsx';
import { CampaignList, CampaignDetail } from './pages/staff/Campaign.jsx';
import Akun from './pages/staff/Akun.jsx';
import Pengaturan from './pages/staff/Pengaturan.jsx';
import Log from './pages/staff/Log.jsx';

function Akar() {
  const { user } = useAuth();
  if (user === undefined) return <Loading />;
  if (user) return <Navigate to={beranda(user)} replace />;
  return <Chat />;
}
// Tautan notifikasi /cs/tiket/:id juga bisa dibuka Admin, dan sebaliknya.
function TiketStaf() {
  const { user } = useAuth();
  const { id } = useParams();
  if (user === undefined) return <Loading />;
  if (user?.kind !== 'staff') return <Navigate to={`/masuk?ke=/cs/tiket/${id}`} replace />;
  return <TiketDetail />;
}
const C = (el) => <RequireRole kind="customer">{el}</RequireRole>;
const CS = (el) => <RequireRole kind="staff" role="CS">{el}</RequireRole>;
const A = (el) => <RequireRole kind="staff" role="ADMIN">{el}</RequireRole>;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <a href="#isi" className="sr-only">Lewati ke konten</a>
          <Routes>
            <Route path="/" element={<Akar />} />
            <Route path="/masuk" element={<Masuk mode="masuk" />} />
            <Route path="/daftar" element={<Masuk mode="daftar" />} />
            <Route path="/lupa-password" element={<LupaPassword />} />
            <Route path="/atur-ulang-password/:token" element={<AturUlang />} />
            <Route path="/berhenti-langganan/:token" element={<BerhentiLangganan />} />
            <Route path="/lengkapi-profil" element={C(<LengkapiProfil />)} />
            <Route path="/beranda" element={C(<Beranda />)} />
            <Route path="/chat" element={C(<Chat />)} />
            <Route path="/tiket" element={C(<TiketSaya />)} />
            <Route path="/tiket/:id" element={C(<TiketSayaDetail />)} />
            <Route path="/poin" element={C(<Poin />)} />
            <Route path="/klaim" element={C(<Klaim />)} />
            <Route path="/penawaran" element={C(<Penawaran />)} />
            <Route path="/notifikasi" element={C(<Notifikasi />)} />
            <Route path="/profil" element={C(<Profil />)} />

            <Route path="/cs" element={CS(<TiketList />)} />
            <Route path="/cs/tiket/:id" element={<TiketStaf />} />
            <Route path="/cs/catat" element={CS(<CatatTiket />)} />
            <Route path="/cs/verifikasi" element={CS(<Verifikasi />)} />
            <Route path="/cs/customer" element={CS(<CustomerList />)} />
            <Route path="/cs/customer/:id" element={CS(<CustomerDetail />)} />
            <Route path="/cs/transaksi" element={CS(<Transaksi />)} />
            <Route path="/cs/dashboard" element={CS(<DashboardTiket />)} />
            <Route path="/cs/notifikasi" element={CS(<Notifikasi staf />)} />

            <Route path="/admin" element={A(<Ringkasan />)} />
            <Route path="/admin/tiket" element={A(<TiketList />)} />
            <Route path="/admin/tiket/:id" element={<TiketStaf />} />
            <Route path="/admin/customer" element={A(<CustomerList />)} />
            <Route path="/admin/customer/:id" element={A(<CustomerDetail />)} />
            <Route path="/admin/lead" element={A(<Lead />)} />
            <Route path="/admin/transaksi" element={A(<Transaksi />)} />
            <Route path="/admin/pengetahuan" element={A(<Pengetahuan />)} />
            <Route path="/admin/benefit" element={A(<Benefit />)} />
            <Route path="/admin/campaign" element={A(<CampaignList />)} />
            <Route path="/admin/campaign/:id" element={A(<CampaignDetail />)} />
            <Route path="/admin/reaktivasi" element={A(<CampaignList reaktivasi />)} />
            <Route path="/admin/verifikasi" element={A(<Verifikasi />)} />
            <Route path="/admin/akun" element={A(<Akun />)} />
            <Route path="/admin/pengaturan" element={A(<Pengaturan />)} />
            <Route path="/admin/log" element={A(<Log />)} />
            <Route path="/admin/notifikasi" element={A(<Notifikasi staf />)} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
