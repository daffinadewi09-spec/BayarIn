// =====================================
// BAYARIN - DASHBOARD TERINTEGRASI
// =====================================

function ambilData(nama) {
  try {
    return JSON.parse(localStorage.getItem(nama)) || [];
  } catch {
    return [];
  }
}

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(angka);
}

function tampilkanDashboard() {
  const kategori = ambilData("kategori");
  const tagihan = ambilData("tagihan");
  const periode = ambilData("periode");
  const pembayaran = ambilData("pembayaran");

  // Total kategori
  document.getElementById("totalKategori").textContent = kategori.length;

  // Total tagihan aktif
  const tagihanAktif = tagihan.filter((item) => item.status !== "nonaktif");

  document.getElementById("totalTagihan").textContent = tagihanAktif.length;

  // Periode yang belum dibayar dari tagihan aktif
  const idTagihanAktif = tagihanAktif.map((item) => item.id);

  const periodeBelumDibayar = periode.filter((item) => idTagihanAktif.includes(item.tagihanId) && item.statusPembayaran !== "lunas");

  document.getElementById("belumDibayar").textContent = periodeBelumDibayar.length;

  // Total pembayaran yang tercatat
  const totalPembayaran = pembayaran.reduce((total, item) => total + Number(item.jumlah || 0), 0);

  document.getElementById("totalPembayaran").textContent = formatRupiah(totalPembayaran);
}

document.addEventListener("DOMContentLoaded", tampilkanDashboard);
