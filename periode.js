// =====================================
// BAYARIN - PERIODE TAGIHAN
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
const namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// FORMAT PERIODE
function formatPeriode(bulan, tahun) {
  if (String(bulan) === "00") {
    return `Tahunan (${tahun})`;
  }

  const nama = namaBulan[Number(bulan) - 1];

  return nama ? `${nama} ${tahun}` : `Periode tidak diketahui (${tahun})`;
}

// =====================================
// PILIHAN TAGIHAN
// =====================================

function tampilkanPilihanTagihan() {
  const tagihan = ambilData("tagihan");
  const select = document.getElementById("pilihTagihan");

  select.innerHTML = '<option value="">Pilih tagihan</option>';

  tagihan
    .filter((item) => item.status !== "nonaktif")
    .forEach((item) => {
      const option = document.createElement("option");

      option.value = item.id;
      option.textContent = item.nama;

      select.appendChild(option);
    });

  aturPilihanBulan();
}

// =====================================
// ATUR PILIHAN BULAN
// =====================================

function aturPilihanBulan() {
  const tagihan = ambilData("tagihan");

  const tagihanId = document.getElementById("pilihTagihan").value;

  const dataTagihan = tagihan.find((item) => item.id === tagihanId);

  const grupBulan = document.getElementById("grupBulan");
  const bulan = document.getElementById("bulanPeriode");

  if (dataTagihan && dataTagihan.jenis === "tahunan") {
    grupBulan.style.display = "none";
    bulan.required = false;
    bulan.value = "";
  } else {
    grupBulan.style.display = "block";
    bulan.required = true;
  }
}

// =====================================
// TAMPILKAN DAFTAR PERIODE
// =====================================

function tampilkanPeriode() {
  const periode = ambilData("periode");
  const tagihan = ambilData("tagihan");

  const tabel = document.getElementById("daftarPeriode");

  if (periode.length === 0) {
    tabel.innerHTML = `
            <tr>
                <td colspan="6">Belum ada periode tagihan.</td>
            </tr>
        `;
    return;
  }

  tabel.innerHTML = periode
    .map((item, index) => {
      const dataTagihan = tagihan.find((data) => data.id === item.tagihanId);

      const namaTagihan = dataTagihan ? dataTagihan.nama : "Tagihan tidak ditemukan";

      const status = item.statusPembayaran === "lunas" ? "Lunas" : "Belum Dibayar";

      return `
            <tr>
                <td>${index + 1}</td>

                <td>${escapeHTML(namaTagihan)}</td>

                <td>
                    ${escapeHTML(formatPeriode(item.bulan, item.tahun))}
                </td>

                <td>${formatRupiah(item.nominal)}</td>

                <td>${status}</td>

                <td>
                    <button
                        type="button"
                        onclick="hapusPeriode('${escapeHTML(item.id)}')"
                    >
                        Hapus
                    </button>
                </td>
            </tr>
        `;
    })
    .join("");
}

// =====================================
// TAMBAH PERIODE
// =====================================

document.getElementById("formPeriode").addEventListener("submit", function (event) {
  event.preventDefault();

  const tagihanId = document.getElementById("pilihTagihan").value;

  const bulan = document.getElementById("bulanPeriode").value;

  const tahun = document.getElementById("tahunPeriode").value;

  const tagihan = ambilData("tagihan");

  const dataTagihan = tagihan.find((item) => item.id === tagihanId && item.status !== "nonaktif");

  if (!dataTagihan) {
    alert("Pilih tagihan aktif yang valid!");
    return;
  }

  const angkaTahun = Number(tahun);

  if (!Number.isInteger(angkaTahun) || angkaTahun < 2020 || angkaTahun > 2100) {
    alert("Masukkan tahun antara 2020 sampai 2100!");
    return;
  }

  const bulanPeriode = dataTagihan.jenis === "tahunan" ? "00" : bulan;

  if (dataTagihan.jenis !== "tahunan" && !/^(0[1-9]|1[0-2])$/.test(bulan)) {
    alert("Pilih bulan yang valid!");
    return;
  }

  const nominal = Number(dataTagihan.nominal);

  if (!Number.isFinite(nominal) || nominal <= 0) {
    alert("Nominal tagihan tidak valid!");
    return;
  }

  const periode = ambilData("periode");

  // CEK PERIODE DUPLIKAT
  const sudahAda = periode.some((item) => item.tagihanId === tagihanId && String(item.bulan) === bulanPeriode && String(item.tahun) === String(tahun));

  if (sudahAda) {
    alert("Periode tagihan ini sudah tersedia!");
    return;
  }

  // SIMPAN PERIODE BARU
  periode.push({
    id: Date.now().toString(),
    tagihanId: tagihanId,
    bulan: bulanPeriode,
    tahun: String(tahun),
    nominal: nominal,
    statusPembayaran: "belum",
  });

  simpanData("periode", periode);

  this.reset();

  document.getElementById("tahunPeriode").value = new Date().getFullYear();

  tampilkanPilihanTagihan();
  tampilkanPeriode();

  alert("Periode berhasil ditambahkan!");
});

// =====================================
// HAPUS PERIODE
// =====================================

function hapusPeriode(id) {
  const pembayaran = ambilData("pembayaran");

  const sudahDibayar = pembayaran.some((item) => item.periodeId === id);

  if (sudahDibayar) {
    alert("Periode ini memiliki riwayat pembayaran dan tidak dapat dihapus.");
    return;
  }

  const konfirmasi = confirm("Yakin ingin menghapus periode ini?");

  if (!konfirmasi) return;

  const periode = ambilData("periode");

  const dataBaru = periode.filter((item) => item.id !== id);

  simpanData("periode", dataBaru);

  tampilkanPeriode();

  alert("Periode berhasil dihapus!");
}

// =====================================
// JALANKAN HALAMAN
// =====================================

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("tahunPeriode").value = new Date().getFullYear();

  document.getElementById("pilihTagihan").addEventListener("change", aturPilihanBulan);

  tampilkanPilihanTagihan();
  tampilkanPeriode();
});
