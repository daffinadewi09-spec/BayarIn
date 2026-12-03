// =====================================
// BAYARIN - PEMBAYARAN
// =====================================

// AMBIL DATA
function ambilData(nama) {
  try {
    const data = JSON.parse(localStorage.getItem(nama));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// SIMPAN DATA
function simpanData(nama, data) {
  localStorage.setItem(nama, JSON.stringify(data));
}

// FORMAT RUPIAH
function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);
}

// AMANKAN TEKS HTML
function escapeHTML(teks) {
  return String(teks).replace(
    /[&<>"']/g,
    (karakter) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[karakter],
  );
}

// DAFTAR BULAN
const bulanNama = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// FORMAT PERIODE
function formatPeriode(bulan, tahun) {
  if (String(bulan) === "00") {
    return `Tahunan (${tahun})`;
  }

  return `${bulanNama[Number(bulan) - 1] || "Tidak diketahui"} ${tahun}`;
}

// TANGGAL LOKAL
function tanggalLokal() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const tanggal = String(sekarang.getDate()).padStart(2, "0");

  return `${tahun}-${bulan}-${tanggal}`;
}

// =====================================
// PILIHAN PERIODE
// =====================================

function tampilkanPilihanPeriode() {
  const periode = ambilData("periode");
  const tagihan = ambilData("tagihan");

  const select = document.getElementById("pilihPeriode");

  select.innerHTML = `
        <option value="">Pilih periode tagihan</option>
    `;

  periode
    .filter((item) => item.statusPembayaran !== "lunas")
    .forEach((item) => {
      const dataTagihan = tagihan.find((data) => String(data.id) === String(item.tagihanId));

      if (!dataTagihan || dataTagihan.status === "nonaktif") {
        return;
      }

      const option = document.createElement("option");

      option.value = item.id;
      option.textContent = `${dataTagihan.nama} - ${formatPeriode(item.bulan, item.tahun)}`;

      select.appendChild(option);
    });
}

// =====================================
// ISI NOMINAL OTOMATIS
// =====================================

function isiNominalPembayaran() {
  const periode = ambilData("periode");
  const periodeId = document.getElementById("pilihPeriode").value;

  const item = periode.find((data) => String(data.id) === String(periodeId));

  document.getElementById("nominalPembayaran").value = item ? Number(item.nominal) : "";
}

// =====================================
// TAMPILKAN RIWAYAT PEMBAYARAN
// =====================================

function tampilkanPembayaran() {
  const pembayaran = ambilData("pembayaran");
  const periode = ambilData("periode");
  const tagihan = ambilData("tagihan");

  const tabel = document.getElementById("daftarPembayaran");

  if (pembayaran.length === 0) {
    tabel.innerHTML = `
            <tr>
                <td colspan="7">Belum ada riwayat pembayaran.</td>
            </tr>
        `;
    return;
  }

  tabel.innerHTML = pembayaran
    .map((item, index) => {
      const dataPeriode = periode.find((data) => String(data.id) === String(item.periodeId));

      const dataTagihan = dataPeriode ? tagihan.find((data) => String(data.id) === String(dataPeriode.tagihanId)) : null;

      const namaTagihan = dataTagihan ? dataTagihan.nama : "Tagihan tidak ditemukan";

      const namaPeriode = dataPeriode ? formatPeriode(dataPeriode.bulan, dataPeriode.tahun) : "-";

      return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(namaTagihan)}</td>
                <td>${escapeHTML(namaPeriode)}</td>
                <td>${formatRupiah(item.jumlah)}</td>
                <td>${escapeHTML(item.tanggal)}</td>
                <td>${escapeHTML(item.metode)}</td>
                <td>Lunas</td>
            </tr>
        `;
    })
    .join("");
}

// =====================================
// SIMPAN PEMBAYARAN
// =====================================

function simpanPembayaran(event) {
  event.preventDefault();

  const periodeId = document.getElementById("pilihPeriode").value;
  const jumlah = Number(document.getElementById("nominalPembayaran").value);
  const tanggal = document.getElementById("tanggalPembayaran").value;
  const metode = document.getElementById("metodePembayaran").value;

  if (!periodeId || !tanggal || !metode || !Number.isFinite(jumlah) || jumlah <= 0) {
    alert("Lengkapi semua data pembayaran dengan benar!");
    return;
  }

  // VALIDASI FORMAT TANGGAL
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    alert("Format tanggal pembayaran tidak valid!");
    return;
  }

  // VALIDASI TANGGAL KALENDER
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  const tanggalObjek = new Date(tahun, bulan - 1, hari);

  if (tanggalObjek.getFullYear() !== tahun || tanggalObjek.getMonth() !== bulan - 1 || tanggalObjek.getDate() !== hari) {
    alert("Tanggal pembayaran tidak valid!");
    return;
  }

  // TIDAK BOLEH MELEBIHI HARI INI
  if (tanggal > tanggalLokal()) {
    alert("Tanggal pembayaran tidak boleh melebihi hari ini!");
    return;
  }

  const periode = ambilData("periode");

  const item = periode.find((data) => String(data.id) === String(periodeId));

  if (!item || item.statusPembayaran === "lunas") {
    alert("Periode tidak tersedia atau sudah lunas!");
    tampilkanPilihanPeriode();
    isiNominalPembayaran();
    return;
  }

  if (jumlah !== Number(item.nominal)) {
    alert("Nominal pembayaran harus sama dengan nominal tagihan!");
    return;
  }

  const pembayaran = ambilData("pembayaran");

  const sudahAda = pembayaran.some((data) => String(data.periodeId) === String(periodeId));

  if (sudahAda) {
    alert("Pembayaran untuk periode ini sudah tercatat!");
    return;
  }

  // SIMPAN PEMBAYARAN
  pembayaran.push({
    id: Date.now().toString(),
    periodeId: periodeId,
    jumlah: jumlah,
    tanggal: tanggal,
    metode: metode,
  });

  // UBAH STATUS PERIODE
  item.statusPembayaran = "lunas";

  simpanData("pembayaran", pembayaran);
  simpanData("periode", periode);

  // RESET FORM
  document.getElementById("formPembayaran").reset();
  document.getElementById("tanggalPembayaran").value = tanggalLokal();

  // PERBARUI TAMPILAN
  tampilkanPilihanPeriode();
  tampilkanPembayaran();

  alert("Pembayaran berhasil dicatat!");
}

// =====================================
// JALANKAN HALAMAN
// =====================================

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("tanggalPembayaran").value = tanggalLokal();

  document.getElementById("pilihPeriode").addEventListener("change", isiNominalPembayaran);

  document.getElementById("formPembayaran").addEventListener("submit", simpanPembayaran);

  tampilkanPilihanPeriode();
  tampilkanPembayaran();
});
