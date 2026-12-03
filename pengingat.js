// =====================================
// BAYARIN - PENGINGAT JATUH TEMPO
// =====================================

function ambilData(nama) {
  return JSON.parse(localStorage.getItem(nama)) || [];
}

function formatRupiah(angka) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(angka);
}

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

const namaBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function tanggalLokal(tanggal) {
  const [tahun, bulan, hari] = tanggal.split("-").map(Number);
  return new Date(tahun, bulan - 1, hari);
}

function hitungSelisihHari(tanggal) {
  const sekarang = new Date();
  sekarang.setHours(0, 0, 0, 0);

  const jatuhTempo = tanggalLokal(tanggal);
  jatuhTempo.setHours(0, 0, 0, 0);

  return Math.round((jatuhTempo - sekarang) / (1000 * 60 * 60 * 24));
}

// TAMPILKAN PENGINGAT
function tampilkanPengingat() {
  const periode = ambilData("periode");
  const tagihan = ambilData("tagihan");
  const tabel = document.getElementById("daftarPengingat");

  let segera = 0;
  let terlambat = 0;
  let lunas = 0;
  let belum = 0;

  const dataPengingat = periode
    .map((item) => {
      const dataTagihan = tagihan.find((data) => data.id === item.tagihanId);

      if (!dataTagihan) return null;

      const namaPeriode = item.bulan === "00" ? `Tahun ${item.tahun}` : `${namaBulan[Number(item.bulan) - 1]} ${item.tahun}`;

      // Tentukan tanggal jatuh tempo berdasarkan tagihan.
      let tanggalJatuhTempo = dataTagihan.jatuhTempo;

      if (item.bulan !== "00") {
        const tanggalAsli = tanggalLokal(dataTagihan.jatuhTempo);
        const hari = tanggalAsli.getDate();

        const tahun = Number(item.tahun);
        const bulan = Number(item.bulan);

        const hariTerakhir = new Date(tahun, bulan, 0).getDate();
        const tanggal = Math.min(hari, hariTerakhir);

        tanggalJatuhTempo = `${tahun}-${String(bulan).padStart(2, "0")}-${String(tanggal).padStart(2, "0")}`;
      } else {
        const tanggalAsli = tanggalLokal(dataTagihan.jatuhTempo);
        tanggalJatuhTempo = `${item.tahun}-${String(tanggalAsli.getMonth() + 1).padStart(2, "0")}-${String(tanggalAsli.getDate()).padStart(2, "0")}`;
      }

      const selisih = hitungSelisihHari(tanggalJatuhTempo);
      const sudahLunas = item.statusPembayaran === "lunas";

      let status;
      let sisaWaktu;

      if (sudahLunas) {
        status = "Lunas";
        sisaWaktu = "-";
        lunas++;
      } else if (selisih < 0) {
        status = "Terlambat";
        sisaWaktu = `Terlambat ${Math.abs(selisih)} hari`;
        terlambat++;
        belum++;
      } else if (selisih <= 3) {
        status = "Segera Jatuh Tempo";
        sisaWaktu = selisih === 0 ? "Jatuh tempo hari ini" : `${selisih} hari lagi`;
        segera++;
        belum++;
      } else {
        status = "Belum Jatuh Tempo";
        sisaWaktu = `${selisih} hari lagi`;
        belum++;
      }

      return {
        nama: dataTagihan.nama,
        periode: namaPeriode,
        nominal: item.nominal,
        tanggal: tanggalJatuhTempo,
        sisaWaktu,
        status,
        selisih,
        sudahLunas,
      };
    })
    .filter((item) => item !== null);

  // URUTKAN BERDASARKAN TANGGAL JATUH TEMPO
  dataPengingat.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  document.getElementById("segeraTempo").textContent = segera;
  document.getElementById("tagihanTerlambat").textContent = terlambat;
  document.getElementById("tagihanLunas").textContent = lunas;
  document.getElementById("tagihanBelum").textContent = belum;

  if (dataPengingat.length === 0) {
    tabel.innerHTML = `
            <tr>
                <td colspan="7">Belum ada data pengingat.</td>
            </tr>
        `;
    return;
  }

  tabel.innerHTML = dataPengingat
    .map(
      (item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.nama)}</td>
            <td>${escapeHTML(item.periode)}</td>
            <td>${formatRupiah(item.nominal)}</td>
            <td>${escapeHTML(item.tanggal)}</td>
            <td>${escapeHTML(item.sisaWaktu)}</td>
            <td>${escapeHTML(item.status)}</td>
        </tr>
    `,
    )
    .join("");
}

// JALANKAN HALAMAN
document.addEventListener("DOMContentLoaded", tampilkanPengingat);
