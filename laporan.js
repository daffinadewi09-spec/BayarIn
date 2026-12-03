// =====================================
// BAYARIN - LAPORAN KEUANGAN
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

let dataLaporan = [];

// =====================================
// PROSES DATA LAPORAN
// =====================================

function prosesLaporan() {
  const periode = ambilData("periode");
  const tagihan = ambilData("tagihan");
  const kategori = ambilData("kategori");
  const pembayaran = ambilData("pembayaran");

  const bulanFilter = document.getElementById("filterBulan").value;

  const tahunFilter = document.getElementById("filterTahun").value;

  // FILTER PERIODE
  const periodeTerpilih = periode.filter((item) => {
    const cocokBulan = !bulanFilter || String(item.bulan) === bulanFilter;

    const cocokTahun = !tahunFilter || String(item.tahun) === tahunFilter;

    return cocokBulan && cocokTahun;
  });

  // SUSUN DATA LAPORAN
  dataLaporan = periodeTerpilih
    .map((item) => {
      const dataTagihan = tagihan.find((data) => data.id === item.tagihanId);

      if (!dataTagihan) return null;

      const dataKategori = kategori.find((data) => data.id === dataTagihan.kategoriId);

      const dataPembayaran = pembayaran.find((data) => data.periodeId === item.id);

      const namaPeriode = String(item.bulan) === "00" ? `Tahunan (${item.tahun})` : `${bulanNama[Number(item.bulan) - 1] || "Tidak diketahui"} ${item.tahun}`;

      return {
        periodeId: item.id,
        nama: dataTagihan.nama,
        kategori: dataKategori ? dataKategori.nama : "-",
        periode: namaPeriode,
        nominal: Number(item.nominal) || 0,
        jumlahDibayar: dataPembayaran ? Number(dataPembayaran.jumlah) || 0 : 0,
        tanggalBayar: dataPembayaran ? dataPembayaran.tanggal : "-",
        status: dataPembayaran ? "Lunas" : "Belum Dibayar",
      };
    })
    .filter((item) => item !== null);

  tampilkanHasilLaporan();
}

// =====================================
// TAMPILKAN HASIL LAPORAN
// =====================================

function tampilkanHasilLaporan() {
  const tabel = document.getElementById("daftarLaporan");

  let totalTagihan = 0;
  let totalDibayar = 0;
  let totalBelum = 0;
  let jumlahTransaksi = 0;

  dataLaporan.forEach((item) => {
    totalTagihan += item.nominal;

    if (item.status === "Lunas") {
      totalDibayar += item.jumlahDibayar;
      jumlahTransaksi++;
    } else {
      totalBelum += item.nominal;
    }
  });

  // KARTU RINGKASAN
  document.getElementById("laporanTotalTagihan").textContent = formatRupiah(totalTagihan);

  document.getElementById("laporanDibayar").textContent = formatRupiah(totalDibayar);

  document.getElementById("laporanBelum").textContent = formatRupiah(totalBelum);

  document.getElementById("laporanTransaksi").textContent = jumlahTransaksi;

  // TABEL LAPORAN
  if (dataLaporan.length === 0) {
    tabel.innerHTML = `
            <tr>
                <td colspan="7">Tidak ada data laporan.</td>
            </tr>
        `;
    return;
  }

  tabel.innerHTML = dataLaporan
    .map(
      (item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.nama)}</td>
            <td>${escapeHTML(item.kategori)}</td>
            <td>${escapeHTML(item.periode)}</td>
            <td>${formatRupiah(item.nominal)}</td>
            <td>${escapeHTML(item.tanggalBayar)}</td>
            <td>${escapeHTML(item.status)}</td>
        </tr>
    `,
    )
    .join("");
}

// =====================================
// FILTER LAPORAN
// =====================================

document.getElementById("formFilter").addEventListener("submit", function (event) {
  event.preventDefault();
  prosesLaporan();
});

// =====================================
// RESET FILTER
// =====================================

document.getElementById("tombolReset").addEventListener("click", function () {
  document.getElementById("filterBulan").value = "";
  document.getElementById("filterTahun").value = "";

  prosesLaporan();
});

// =====================================
// EKSPOR CSV
// =====================================

document.getElementById("tombolExport").addEventListener("click", function () {
  if (dataLaporan.length === 0) {
    alert("Tidak ada data untuk diekspor!");
    return;
  }

  const baris = [["No", "Nama Tagihan", "Kategori", "Periode", "Nominal", "Tanggal Bayar", "Status"]];

  dataLaporan.forEach((item, index) => {
    baris.push([index + 1, item.nama, item.kategori, item.periode, item.nominal, item.tanggalBayar, item.status]);
  });

  const csv = "\uFEFF" + baris.map((barisData) => barisData.map((nilai) => '"' + String(nilai).replace(/"/g, '""') + '"').join(";")).join("\r\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "laporan-bayarin.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
});

// =====================================
// JALANKAN HALAMAN
// =====================================

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("filterTahun").value = "";

  prosesLaporan();
});
