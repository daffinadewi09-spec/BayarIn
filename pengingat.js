
// =====================================
// BAYARIN - PENGINGAT SUPABASE
// =====================================

(async function () {
  const supabasePengingat = window.bayarInSupabase;

  const tabel = document.getElementById("daftarPengingat");

  const elemenSegera = document.getElementById("segeraTempo");
  const elemenTerlambat = document.getElementById("tagihanTerlambat");
  const elemenLunas = document.getElementById("tagihanLunas");
  const elemenBelum = document.getElementById("tagihanBelum");

  const namaBulan = [
    "Januari", "Februari", "Maret", "April",
    "Mei", "Juni", "Juli", "Agustus",
    "September", "Oktober", "November", "Desember"
  ];

  // =====================================
  // UTILITAS
  // =====================================

  function tanggalHariIni() {
    const sekarang = new Date();

    return [
      sekarang.getFullYear(),
      String(sekarang.getMonth() + 1).padStart(2, "0"),
      String(sekarang.getDate()).padStart(2, "0")
    ].join("-");
  }

  function tanggalLokal(tanggal) {
    const [tahun, bulan, hari] = tanggal.split("-").map(Number);

    return new Date(tahun, bulan - 1, hari);
  }

  function hitungSelisihHari(tanggal) {
    const sekarang = tanggalLokal(tanggalHariIni());
    const jatuhTempo = tanggalLokal(tanggal);

    return Math.round(
      (jatuhTempo - sekarang) / (1000 * 60 * 60 * 24)
    );
  }

  function formatRupiah(angka) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(angka) || 0);
  }

  function escapeHTML(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[karakter]);
  }

  function formatTanggal(tanggal) {
    const [tahun, bulan, hari] = tanggal.split("-").map(Number);

    return `${hari} ${namaBulan[bulan - 1]} ${tahun}`;
  }

  function formatPeriode(tanggal, frekuensi) {
    const [tahun, bulan] = tanggal.split("-").map(Number);

    if (frekuensi === "once") {
      return `Sekali (${formatTanggal(tanggal)})`;
    }

    if (frekuensi === "yearly") {
      return `Tahunan (${tahun})`;
    }

    return `${namaBulan[bulan - 1]} ${tahun}`;
  }

  // =====================================
  // HITUNG TANGGAL JATUH TEMPO
  // =====================================

  function hitungTanggalJatuhTempo(periode, tagihan) {
    const [tahunPeriode, bulanPeriode] =
      periode.period_start.split("-").map(Number);

    // Tagihan sekali bayar
    if (tagihan.frequency === "once") {
      return tagihan.start_date;
    }

    let tahun = tahunPeriode;
    let bulan = bulanPeriode;

    // Tagihan tahunan
    if (tagihan.frequency === "yearly") {
      bulan = Number(tagihan.due_month);
    }

    // Tentukan tanggal terakhir dalam bulan
    const hariTerakhir = new Date(tahun, bulan, 0).getDate();

    // Sesuaikan jika due_day melebihi jumlah hari bulan tersebut
    const hari = Math.min(
      Number(tagihan.due_day),
      hariTerakhir
    );

    return `${tahun}-${String(bulan).padStart(2, "0")}-${String(hari).padStart(2, "0")}`;
  }

  // =====================================
  // AMBIL DATA USER
  // =====================================

  const { data: authData, error: authError } =
    await supabasePengingat.auth.getUser();

  if (authError || !authData.user) {
    alert("Sesi login tidak ditemukan. Silakan login kembali.");
    window.location.href = "./login.html";
    return;
  }

  const userId = authData.user.id;

  // =====================================
  // TAMPILKAN PESAN
  // =====================================

  function tampilkanPesan(pesan) {
    tabel.innerHTML = `
      <tr>
        <td colspan="7">${escapeHTML(pesan)}</td>
      </tr>
    `;

    elemenSegera.textContent = "0";
    elemenTerlambat.textContent = "0";
    elemenLunas.textContent = "0";
    elemenBelum.textContent = "0";
  }

  // =====================================
  // AMBIL DATA SUPABASE
  // =====================================

  async function tampilkanPengingat() {
    const [periodeResult, tagihanResult, pembayaranResult] =
      await Promise.all([
        supabasePengingat
          .from("bill_periods")
          .select("id, bill_id, period_start, amount")
          .eq("user_id", userId),

        supabasePengingat
          .from("bills")
          .select("id, name, frequency, due_day, due_month, start_date, is_active")
          .eq("user_id", userId),

        supabasePengingat
          .from("payments")
          .select("bill_id, period_start")
          .eq("user_id", userId)
      ]);

    if (periodeResult.error) throw periodeResult.error;
    if (tagihanResult.error) throw tagihanResult.error;
    if (pembayaranResult.error) throw pembayaranResult.error;

    const daftarPeriode = periodeResult.data || [];
    const daftarTagihan = tagihanResult.data || [];
    const daftarPembayaran = pembayaranResult.data || [];

    const tagihanMap = new Map(
      daftarTagihan.map(item => [item.id, item])
    );

    const pembayaranMap = new Set(
      daftarPembayaran.map(item =>
        `${item.bill_id}_${item.period_start}`
      )
    );

    let segera = 0;
    let terlambat = 0;
    let lunas = 0;
    let belum = 0;

    const dataPengingat = daftarPeriode
      .map(periode => {
        const tagihan = tagihanMap.get(periode.bill_id);

        if (!tagihan || !tagihan.is_active) {
          return null;
        }

        const tanggalJatuhTempo =
          hitungTanggalJatuhTempo(periode, tagihan);

        const selisih = hitungSelisihHari(tanggalJatuhTempo);

        const kunci =
          `${periode.bill_id}_${periode.period_start}`;

        const sudahLunas = pembayaranMap.has(kunci);

        let status = "";
        let sisaWaktu = "";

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

          sisaWaktu = selisih === 0
            ? "Jatuh tempo hari ini"
            : `${selisih} hari lagi`;

          segera++;
          belum++;
        } else {
          status = "Belum Jatuh Tempo";
          sisaWaktu = `${selisih} hari lagi`;
          belum++;
        }

        return {
          nama: tagihan.name,
          periode: formatPeriode(
            periode.period_start,
            tagihan.frequency
          ),
          nominal: periode.amount,
          tanggal: tanggalJatuhTempo,
          sisaWaktu,
          status,
          selisih,
          sudahLunas
        };
      })
      .filter(item => item !== null);

    // =====================================
    // URUTKAN BERDASARKAN JATUH TEMPO
    // =====================================

    dataPengingat.sort((a, b) =>
      a.tanggal.localeCompare(b.tanggal)
    );

    // =====================================
    // PERBARUI RINGKASAN
    // =====================================

    elemenSegera.textContent = segera;
    elemenTerlambat.textContent = terlambat;
    elemenLunas.textContent = lunas;
    elemenBelum.textContent = belum;

    // =====================================
    // TAMPILKAN TABEL
    // =====================================

    if (dataPengingat.length === 0) {
      tabel.innerHTML = `
        <tr>
          <td colspan="7">Belum ada data pengingat.</td>
        </tr>
      `;
      return;
    }

    tabel.innerHTML = dataPengingat
      .map((item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHTML(item.nama)}</td>
          <td>${escapeHTML(item.periode)}</td>
          <td>${formatRupiah(item.nominal)}</td>
          <td>${escapeHTML(formatTanggal(item.tanggal))}</td>
          <td>${escapeHTML(item.sisaWaktu)}</td>
          <td>${escapeHTML(item.status)}</td>
        </tr>
      `)
      .join("");
  }

  // =====================================
  // JALANKAN HALAMAN
  // =====================================

  try {
    await tampilkanPengingat();
  } catch (error) {
    console.error("Gagal memuat pengingat:", error);

    tampilkanPesan(
      "Gagal memuat data pengingat. Silakan muat ulang halaman."
    );

    alert("Gagal mengambil data Supabase: " + error.message);
  }
})();
