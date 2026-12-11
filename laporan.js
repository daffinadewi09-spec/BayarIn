
// =====================================
// BAYARIN - LAPORAN KEUANGAN SUPABASE
// =====================================

(async function () {
  const supabaseLaporan = window.bayarInSupabase;

  const formFilter = document.getElementById("formFilter");
  const filterBulan = document.getElementById("filterBulan");
  const filterTahun = document.getElementById("filterTahun");
  const tombolReset = document.getElementById("tombolReset");
  const tombolExport = document.getElementById("tombolExport");
  const tabel = document.getElementById("daftarLaporan");

  const namaBulan = [
    "Januari", "Februari", "Maret", "April",
    "Mei", "Juni", "Juli", "Agustus",
    "September", "Oktober", "November", "Desember"
  ];

  let userId = null;
  let semuaLaporan = [];
  let dataLaporan = [];

  // =====================================
  // UTILITAS
  // =====================================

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
    if (!tanggal || tanggal === "-") return "-";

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
  // AMBIL DATA USER
  // =====================================

  const { data: authData, error: authError } =
    await supabaseLaporan.auth.getUser();

  if (authError || !authData.user) {
    alert("Sesi login tidak ditemukan. Silakan login kembali.");
    window.location.href = "./login.html";
    return;
  }

  userId = authData.user.id;

  // =====================================
  // AMBIL DATA SUPABASE
  // =====================================

  async function ambilDataLaporan() {
    const [
      periodeResult,
      tagihanResult,
      kategoriResult,
      pembayaranResult
    ] = await Promise.all([
      supabaseLaporan
        .from("bill_periods")
        .select("id, bill_id, period_start, amount")
        .eq("user_id", userId),

      supabaseLaporan
        .from("bills")
        .select("id, name, category_id, frequency")
        .eq("user_id", userId),

      supabaseLaporan
        .from("categories")
        .select("id, name")
        .eq("user_id", userId),

      supabaseLaporan
        .from("payments")
        .select("id, bill_id, period_start, amount, paid_at")
        .eq("user_id", userId)
        .order("paid_at", { ascending: false })
    ]);

    if (periodeResult.error) throw periodeResult.error;
    if (tagihanResult.error) throw tagihanResult.error;
    if (kategoriResult.error) throw kategoriResult.error;
    if (pembayaranResult.error) throw pembayaranResult.error;

    const periode = periodeResult.data || [];
    const tagihan = tagihanResult.data || [];
    const kategori = kategoriResult.data || [];
    const pembayaran = pembayaranResult.data || [];

    const tagihanMap = new Map(
      tagihan.map(item => [item.id, item])
    );

    const kategoriMap = new Map(
      kategori.map(item => [item.id, item])
    );

    const pembayaranMap = new Map(
      pembayaran.map(item => [
        `${item.bill_id}_${item.period_start}`,
        item
      ])
    );

    // =====================================
    // SUSUN DATA LAPORAN
    // =====================================

    semuaLaporan = periode
      .map(item => {
        const dataTagihan = tagihanMap.get(item.bill_id);

        if (!dataTagihan) return null;

        const dataKategori = kategoriMap.get(
          dataTagihan.category_id
        );

        const kunci =
          `${item.bill_id}_${item.period_start}`;

        const dataPembayaran = pembayaranMap.get(kunci);

        return {
          periodeId: item.id,
          billId: item.bill_id,
          periodStart: item.period_start,

          nama: dataTagihan.name,

          kategori: dataKategori
            ? dataKategori.name
            : "-",

          periode: formatPeriode(
            item.period_start,
            dataTagihan.frequency
          ),

          nominal: Number(item.amount) || 0,

          jumlahDibayar: dataPembayaran
            ? Number(dataPembayaran.amount) || 0
            : 0,

          tanggalBayar: dataPembayaran
            ? dataPembayaran.paid_at
            : "-",

          status: dataPembayaran
            ? "Lunas"
            : "Belum Dibayar"
        };
      })
      .filter(item => item !== null);

    prosesLaporan();
  }

  // =====================================
  // PROSES FILTER
  // =====================================

  function prosesLaporan() {
    const bulan = filterBulan.value;
    const tahun = filterTahun.value;

    dataLaporan = semuaLaporan.filter(item => {
      const [tahunPeriode, bulanPeriode] =
        item.periodStart.split("-");

      const cocokBulan =
        !bulan || bulanPeriode === bulan;

      const cocokTahun =
        !tahun || tahunPeriode === tahun;

      return cocokBulan && cocokTahun;
    });

    // Urutkan berdasarkan periode
    dataLaporan.sort((a, b) =>
      a.periodStart.localeCompare(b.periodStart)
    );

    tampilkanHasilLaporan();
  }

  // =====================================
  // TAMPILKAN HASIL LAPORAN
  // =====================================

  function tampilkanHasilLaporan() {
    let totalTagihan = 0;
    let totalDibayar = 0;
    let totalBelum = 0;
    let jumlahTransaksi = 0;

    dataLaporan.forEach(item => {
      totalTagihan += item.nominal;

      if (item.status === "Lunas") {
        totalDibayar += item.jumlahDibayar;
        jumlahTransaksi++;
      } else {
        totalBelum += item.nominal;
      }
    });

    // Ringkasan
    document.getElementById(
      "laporanTotalTagihan"
    ).textContent = formatRupiah(totalTagihan);

    document.getElementById(
      "laporanDibayar"
    ).textContent = formatRupiah(totalDibayar);

    document.getElementById(
      "laporanBelum"
    ).textContent = formatRupiah(totalBelum);

    document.getElementById(
      "laporanTransaksi"
    ).textContent = jumlahTransaksi;

    // Tabel
    if (dataLaporan.length === 0) {
      tabel.innerHTML = `
        <tr>
          <td colspan="7">Tidak ada data laporan.</td>
        </tr>
      `;
      return;
    }

    tabel.innerHTML = dataLaporan
      .map((item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHTML(item.nama)}</td>
          <td>${escapeHTML(item.kategori)}</td>
          <td>${escapeHTML(item.periode)}</td>
          <td>${formatRupiah(item.nominal)}</td>
          <td>${escapeHTML(formatTanggal(item.tanggalBayar))}</td>
          <td>${escapeHTML(item.status)}</td>
        </tr>
      `)
      .join("");
  }

  // =====================================
  // FILTER LAPORAN
  // =====================================

  formFilter.addEventListener("submit", function (event) {
    event.preventDefault();
    prosesLaporan();
  });

  // =====================================
  // RESET FILTER
  // =====================================

  tombolReset.addEventListener("click", function () {
    filterBulan.value = "";
    filterTahun.value = "";

    prosesLaporan();
  });

  // =====================================
  // EKSPOR CSV
  // =====================================

  tombolExport.addEventListener("click", function () {
    if (dataLaporan.length === 0) {
      alert("Tidak ada data untuk diekspor!");
      return;
    }

    const baris = [
      [
        "No",
        "Nama Tagihan",
        "Kategori",
        "Periode",
        "Nominal",
        "Tanggal Bayar",
        "Status"
      ]
    ];

    dataLaporan.forEach((item, index) => {
      baris.push([
        index + 1,
        item.nama,
        item.kategori,
        item.periode,
        item.nominal,
        item.tanggalBayar === "-"
          ? "-"
          : formatTanggal(item.tanggalBayar),
        item.status
      ]);
    });

    const csv =
      "\uFEFF" +
      baris.map(barisData =>
        barisData.map(nilai =>
          '"' + String(nilai).replace(/"/g, '""') + '"'
        ).join(";")
      ).join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;"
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

  try {
    filterTahun.value = "";
    await ambilDataLaporan();
  } catch (error) {
    console.error("Gagal memuat laporan:", error);

    tabel.innerHTML = `
      <tr>
        <td colspan="7">Gagal memuat data laporan.</td>
      </tr>
    `;

    alert("Gagal mengambil data Supabase: " + error.message);
  }
})();
