import { config } from '../config.js';

// Lapisan AI (Google Gemini lewat REST). Tanpa GEMINI_API_KEY, dipakai mode aturan sederhana
// agar Uni Bot tetap berjalan untuk demo. NFR-07: jawaban hanya dari basis pengetahuan.

async function gemini(prompt, { json = false, timeoutMs = 5000 } = {}) {
  if (!config.geminiKey) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent?key=${config.geminiKey}`, {
      method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
    });
    if (!r.ok) throw new Error('LLM ' + r.status);
    const j = await r.json();
    const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    return json ? JSON.parse(text) : text.trim();
  } finally { clearTimeout(timer); }
}
export const llmAktif = () => Boolean(config.geminiKey);

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9\s]/g, ' ');
const STOP = new Set('yang dan di ke dari untuk apa apakah ada bisa saya aku kak min ini itu dengan atau berapa gimana bagaimana kalau mau ya tidak nggak gak sih dong kah nya the a'.split(' '));
const tokens = (s) => norm(s).split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

// Retrieval sederhana: skor tumpang tindih kata (RAG, langkah ambil konteks).
export function cariPengetahuan(pertanyaan, entries, k = 3) {
  const q = new Set(tokens(pertanyaan));
  // "berapa" tanpa konteks waktu biasanya menanyakan harga.
  const t = norm(pertanyaan);
  if (/(berapa|biaya|tarif|ongkos|budget)/.test(t) && !/(lama|hari|jam|menit|kapan)/.test(t)) q.add('harga');
  return entries
    .map((e) => {
      const words = tokens(`${e.pertanyaan} ${e.kategori} ${e.jawaban}`);
      const head = new Set(tokens(e.pertanyaan + ' ' + e.kategori));
      let score = 0;
      for (const w of q) { if (head.has(w)) score += 2; else if (words.some((x) => x.startsWith(w) || w.startsWith(x))) score += 1; }
      return { e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// Satu Uni Bot untuk dua brand: brand dikenali dari kata kunci pesan.
const SMILES_RE = /(photo ?booth|booth|foto|cetak|print|backdrop|props|properti|crew|kru|operator|fotografer|wedding|nikahan|pernikahan|wisuda|event|acara|sewa|durasi|jam sesi|unlimited|smiles)/;
const GIFT_RE = /(hampers|hamper|kado|gift|hadiah|mug|tumbler|bouquet|buket|bunga|snack|kartu ucapan|box|parsel|bingkisan|custom nama|grafir|kirim|pengiriman|ongkir|kurir|resi|paket sampai|shopee|tiktok)/;
export function deteksiBrand(teks) {
  const t = norm(teks || '');
  const sm = SMILES_RE.test(t), gf = GIFT_RE.test(t);
  if (sm && !gf) return 'UNI_SMILES';
  if (gf && !sm) return 'UNI_GIFT_STUDIO';
  if (/photo ?booth|booth/.test(t)) return 'UNI_SMILES';
  if (/hampers|kado|gift|mug|tumbler|bouquet|buket/.test(t)) return 'UNI_GIFT_STUDIO';
  return null;
}
const LABEL_BRAND = { UNI_SMILES: 'Uni-Smiles (photobooth)', UNI_GIFT_STUDIO: 'Uni Gift Studio (hampers dan kado custom)' };

const KELUHAN_RE = /(kendala|masalah|rusak|pecah|cacat|salah kirim|tidak sesuai|nggak sesuai|gak sesuai|kecewa|komplain|keluh|belum (sampai|datang|diterima|dikirim)|telat|terlambat|lama banget|refund|uang kembali|batal|hilang|kurang|penyok|sobek|luntur|error|tidak datang|ga datang|gak datang|blur|jelek)/;
const KATEGORI_RULES = [
  ['PRODUK_RUSAK', /(rusak|pecah|cacat|salah kirim|tidak sesuai|nggak sesuai|penyok|sobek|luntur|kurang|blur|jelek)/],
  ['PEMBAYARAN', /(bayar|pembayaran|refund|uang|transfer|tagihan|dana)/],
  ['PHOTOBOOTH', /(photobooth|booth|jadwal|acara|event|fotografer|operator)/],
  ['PESANAN', /(kirim|pengiriman|resi|kurir|belum (sampai|datang|diterima)|telat|terlambat|pesanan)/],
  ['POIN_AKUN', /(poin|akun|login|password|promo|voucher|kode|tier)/],
];
const URGENT_RE = /(besok|hari ini|nanti malam|lusa|segera|urgent|darurat|acara(nya)? (besok|lusa|hari ini))/;

export async function klasifikasi(pesan) {
  try {
    const r = await gemini(`Klasifikasikan pesan customer layanan Uni-Smiles (photobooth) dan Uni Gift Studio (hampers, kado custom).
Kembalikan JSON {"jenis":"PERTANYAAN"|"KELUHAN","kategori":"PRODUK_RUSAK"|"PEMBAYARAN"|"PHOTOBOOTH"|"PESANAN"|"POIN_AKUN"|"LAINNYA","mendesak":boolean,"minat":boolean}.
"mendesak" true bila ada acara photobooth ≤ 48 jam lagi atau urgensi tinggi. "minat" true bila penanya menunjukkan minat membeli.
Pesan: """${pesan}"""`, { json: true });
    if (r && r.jenis) return r;
  } catch { /* jatuh ke aturan */ }
  const t = norm(pesan);
  const jenis = KELUHAN_RE.test(t) ? 'KELUHAN' : 'PERTANYAAN';
  const kategori = (KATEGORI_RULES.find(([, re]) => re.test(t)) || ['LAINNYA'])[0];
  return { jenis, kategori, mendesak: URGENT_RE.test(t), minat: /(harga|paket|pesan|order|booking|book|beli|custom|sewa|tersedia|ready|katalog|berapa)/.test(t) };
}

export async function jawabPertanyaan(pertanyaan, entries, { nama, brand, dataCustomer } = {}) {
  // Utamakan basis pengetahuan brand yang terdeteksi; bila kosong, cari di kedua brand.
  const dariBrand = brand ? cariPengetahuan(pertanyaan, entries.filter((e) => e.brand === brand)) : [];
  const hits = dariBrand.length ? dariBrand : cariPengetahuan(pertanyaan, entries);
  const brandJawab = hits[0]?.e.brand || brand || null;
  try {
    const konteks = hits.map((h, i) => `[${i + 1}] (${LABEL_BRAND[h.e.brand] || h.e.brand}) T: ${h.e.pertanyaan}\nJ: ${h.e.jawaban}`).join('\n\n');
    const r = await gemini(`Kamu Uni Bot, asisten customer service untuk dua brand Uni Inside Media: Uni-Smiles (photobooth) dan Uni Gift Studio (hampers dan kado custom). Jawab ramah dan singkat (maks 3 kalimat) dalam bahasa Indonesia, dan sebut nama brand bila relevan.
Jawab HANYA berdasarkan basis pengetahuan dan data customer di bawah. Jika jawabannya tidak ada, katakan belum tahu dan tawarkan menghubungkan ke CS.
${nama ? `Nama customer: ${nama}.` : ''}
${dataCustomer ? `Data customer: ${dataCustomer}` : ''}
Basis pengetahuan:
${konteks || '(kosong)'}

Pertanyaan: ${pertanyaan}`);
    if (r) return { teks: r, sumber: hits.map((h) => h.e.id), ai: true, brand: brandJawab };
  } catch (e) {
    if (config.geminiKey) return { teks: 'Maaf, Uni Bot sedang mengalami gangguan. Mau aku buatkan tiket supaya CS kami yang membantu?', gangguan: true, sumber: [], brand };
  }
  if (hits.length && hits[0].score >= 2) return { teks: hits[0].e.jawaban, sumber: [hits[0].e.id], brand: brandJawab };
  if (dataCustomer && /(poin|tier|saldo)/.test(norm(pertanyaan))) return { teks: dataCustomer, sumber: [], brand };
  return { teks: 'Maaf, aku belum punya informasi tentang itu. Mau aku hubungkan ke CS kami?', sumber: [], tidakTahu: true, brand };
}

const SOLUSI = {
  PRODUK_RUSAK: 'Maaf ya, itu pasti mengecewakan. Kami bisa kirim pengganti untuk bagian yang rusak atau salah tanpa biaya dalam 2 hari kerja.',
  PEMBAYARAN: 'Maaf atas kendalanya. Pembayaran biasanya terverifikasi maksimal 1×24 jam; jika sudah lewat, dana bisa kami kembalikan penuh ke rekening asal.',
  PHOTOBOOTH: 'Maaf atas kendalanya. Jadwal photobooth bisa kami pindahkan gratis selama paling lambat 3 hari sebelum acara, sesuai ketersediaan tim.',
  PESANAN: 'Maaf pesananmu belum sampai. Biasanya paket tiba 2–4 hari kerja setelah dikirim; kami bisa bantu cek ke kurir dan mengirim ulang jika paket hilang.',
  POIN_AKUN: 'Maaf atas kendalanya. Poin dari pesanan marketplace masuk setelah kamu mengklaim nomor pesanan di menu Klaim, dan tercatat setelah data toko diimpor.',
  LAINNYA: 'Maaf atas kendalanya. Kami akan bantu sebaik mungkin.',
};
export async function usulkanSolusi(keluhan, kategori, entries, nomorPesanan, trx) {
  const hits = cariPengetahuan(keluhan + ' kebijakan', entries.filter((e) => /kebijakan|garansi|komplain|keluhan|refund|retur/i.test(e.kategori + e.pertanyaan)), 3);
  try {
    const r = await gemini(`Kamu Uni Bot. Customer mengeluh: """${keluhan}""" (kategori ${kategori}${nomorPesanan ? `, nomor pesanan ${nomorPesanan}` : ''}${trx ? `, pesanan ${trx}` : ''}).
Berdasarkan kebijakan berikut saja, tawarkan satu solusi konkret dalam 2 kalimat, lalu tanyakan apakah solusi itu sudah cukup.
Kebijakan:\n${hits.map((h) => h.e.jawaban).join('\n') || '(gunakan solusi umum: maaf dan tawarkan bantuan CS)'}`);
    if (r) return r;
  } catch { /* aturan */ }
  return `${trx ? `Pesanan ${trx}. ` : ''}${SOLUSI[kategori] || SOLUSI.LAINNYA} Apakah solusi ini sudah cukup?`;
}

const LABEL_SEGMEN = { PROSPEK: 'prospek', TIDAK_AKTIF: 'pelanggan yang sudah lama tidak belanja', BERISIKO: 'pelanggan yang mulai jarang belanja', BARU: 'pelanggan baru', LOYAL: 'pelanggan setia', REGULER: 'pelanggan reguler' };
const LABEL_JENIS = { DISKON: 'diskon', BONUS_UPGRADE: 'bonus atau upgrade', POIN_EKSTRA: 'poin ekstra', LINTAS_BRAND: 'penawaran lintas brand' };
export async function draftCampaign({ nama, segmen = [], brand, jenisPenawaran, poinEkstra, reaktivasi }) {
  const target = segmen.map((s) => LABEL_SEGMEN[s]).join(', ') || 'semua pelanggan';
  const brandLabel = brand === 'UNI_SMILES' ? 'Uni-Smiles' : brand === 'UNI_GIFT_STUDIO' ? 'Uni Gift Studio' : 'Uni-Smiles dan Uni Gift Studio';
  try {
    const r = await gemini(`Tulis materi email promo singkat untuk ${brandLabel}. Target: ${reaktivasi ? 'pelanggan yang lama tidak bertransaksi (reaktivasi)' : target}. Jenis penawaran: ${LABEL_JENIS[jenisPenawaran]}. Nama campaign: ${nama}.
${jenisPenawaran !== 'POIN_EKSTRA' ? 'Setiap pelanggan mendapat kode voucher unik setelah mengklaim penawaran; jangan tulis kode voucher apa pun.' : ''}${poinEkstra ? ` Poin ekstra: ${poinEkstra}.` : ''}
Gaya hangat, bahasa Indonesia, tanpa emoji berlebihan. Kembalikan JSON {"judul": string maks 60 karakter, "isi": string 2-4 kalimat}.`, { json: true, timeoutMs: 12000 });
    if (r?.judul) return { ...r, ai: true };
  } catch { /* aturan */ }
  const sapa = reaktivasi ? 'Kami kangen kamu!' : segmen.includes('LOYAL') ? 'Terima kasih sudah setia bersama kami.' : 'Ada kabar baik untukmu.';
  const tawar = {
    DISKON: `Nikmati diskon spesial di ${brandLabel}dengan kode voucher pribadimu.`,
    BONUS_UPGRADE: `Dapatkan bonus upgrade gratis untuk pesanan berikutnya di ${brandLabel}.`,
    POIN_EKSTRA: `Klaim penawaran ini dan dapatkan ${poinEkstra || 'tambahan'} poin ekstra di transaksi berikutnya.`,
    LINTAS_BRAND: `Coba juga layanan saudara kami: belanja di satu brand, dapat keuntungan di brand lainnya dengan kode voucher pribadimu.`,
  }[jenisPenawaran];
  return { judul: reaktivasi ? `Kami kangen, ini hadiah untukmu` : `${nama}`.slice(0, 60), isi: `${sapa} ${tawar} Penawaran berlaku terbatas, klaim sekarang di akun UNICeRM-mu.` };
}
