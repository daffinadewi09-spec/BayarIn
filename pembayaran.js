
// =====================================
// BAYARIN - PEMBAYARAN SUPABASE
// =====================================

(async function () {
  const supabasePembayaran = window.bayarInSupabase;

  const form = document.getElementById("formPembayaran");
  const selectPeriode = document.getElementById("pilihPeriode");
  const inputNominal = document.getElementById("nominalPembayaran");
  const inputTanggal = document.getElementById("tanggalPembayaran");
  const selectMetode = document.getElementById("metodePembayaran");
  const tabelPembayaran = document.getElementById("daftarPembayaran");

  let userId = null;
  let daftarPeriode = [];
  let daftarTagihan = [];
  let daftarPembayaran = [];

  const bulanNama = [
    "Januari", "Februari", "Maret", "April",
    "Mei", "Juni", "Juli", "Agustus",
    "September", "Oktober", "November", "Desember"
  ];

  // =====================================
  // UTILITAS
  // =====================================

  function tanggalLokal() {
    const sekarang = new Date();
    const tahun = sekarang.getFullYear();
    const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
    const hari = String(sekarang.getDate()).padStart(2, "0");

    return `${tahun}-${bulan}-${hari}`;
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
    if (!tanggal) return "-";

    const [tahun, bulan, hari] = tanggal.split("-").map(Number);

    return `${hari} ${bulanNama[bulan - 1]} ${tahun}`;
  }

  function formatPeriode(tanggal, frekuensi) {
    if (!tanggal) return "-";

    const [tahun, bulan] = tanggal.split("-").map(Number);

    if (frekuensi === "yearly") {
      return `Tahunan (${tahun})`;
    }

    if (frekuensi === "once") {
      return `Sekali (${formatTanggal(tanggal)})`;
    }

    return `${bulanNama[bulan - 1]} ${tahun}`;
  }

  function tampilkanPesanTabel(pesan) {
    tabelPembayaran.innerHTML = `
      <tr>
        <td colspan="7">${escapeHTML(pesan)}</td>
      </tr>
    `;
  }

  // =====================================
  // AMBIL DATA USER
  // =====================================

  const { data: authData, error: authError } =
    await supabasePembayaran.auth.getUser();

  if (authError || !authData.user) {
    alert("Sesi login tidak ditemukan. Silakan login kembali.");
    window.location.href = "./login.html";
    return;
  }

  userId = authData.user.id;

  // =====================================
  // AMBIL DATA SUPABASE
  // =====================================

  async function ambilData() {
    const [periodeResult, tagihanResult, pembayaranResult] =
      await Promise.all([
        supabasePembayaran
          .from("bill_periods")
          .select("id, bill_id, period_start, amount")
          .eq("user_id", userId),

        supabasePembayaran
          .from("bills")
          .select("id, name, frequency, is_active")
          .eq("user_id", userId),

        supabasePembayaran
          .from("payments")
          .select("id, bill_id, period_start, amount, paid_at, method")
          .eq("user_id", userId)
          .order("paid_at", { ascending: false })
      ]);

    if (periodeResult.error) throw periodeResult.error;
    if (tagihanResult.error) throw tagihanResult.error;
    if (pembayaranResult.error) throw pembayaranResult.error;

    daftarPeriode = periodeResult.data || [];
    daftarTagihan = tagihanResult.data || [];
    daftarPembayaran = pembayaranResult.data || [];

    tampilkanPilihanPeriode();
    tampilkanPembayaran();
  }

  // =====================================
  // PILIHAN PERIODE YANG BELUM LUNAS
  // =====================================

  function tampilkanPilihanPeriode() {
    selectPeriode.innerHTML = `
      <option value="">Pilih periode tagihan</option>
    `;

    const tagihanMap = new Map(
      daftarTagihan.map(item => [item.id, item])
    );

    const pembayaranMap = new Set(
      daftarPembayaran.map(item =>
        `${item.bill_id}_${item.period_start}`
      )
    );

    const periodeTersedia = daftarPeriode.filter(periode => {
      const tagihan = tagihanMap.get(periode.bill_id);

      if (!tagihan || !tagihan.is_active) return false;

      const kunci = `${periode.bill_id}_${periode.period_start}`;

      return !pembayaranMap.has(kunci);
    });

    periodeTersedia.forEach(periode => {
      const tagihan = tagihanMap.get(periode.bill_id);

      const option = document.createElement("option");
      option.value = periode.id;
      option.textContent =
        `${tagihan.name} - ${formatPeriode(
          periode.period_start,
          tagihan.frequency
        )}`;

      selectPeriode.appendChild(option);
    });

    if (periodeTersedia.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Tidak ada periode yang belum lunas";
      option.disabled = true;
      selectPeriode.appendChild(option);
    }
  }

  // =====================================
  // ISI NOMINAL OTOMATIS
  // =====================================

  function isiNominalPembayaran() {
    const periode = daftarPeriode.find(
      item => item.id === selectPeriode.value
    );

    inputNominal.value = periode
      ? Number(periode.amount)
      : "";
  }

  // =====================================
  // RIWAYAT PEMBAYARAN
  // =====================================

  function tampilkanPembayaran() {
    if (daftarPembayaran.length === 0) {
      tampilkanPesanTabel("Belum ada riwayat pembayaran.");
      return;
    }

    const tagihanMap = new Map(
      daftarTagihan.map(item => [item.id, item])
    );

    tabelPembayaran.innerHTML = daftarPembayaran
      .map((item, index) => {
        const tagihan = tagihanMap.get(item.bill_id);

        const namaTagihan = tagihan
          ? tagihan.name
          : "Tagihan tidak ditemukan";

        const periode = formatPeriode(
          item.period_start,
          tagihan?.frequency
        );

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(namaTagihan)}</td>
            <td>${escapeHTML(periode)}</td>
            <td>${formatRupiah(item.amount)}</td>
            <td>${escapeHTML(formatTanggal(item.paid_at))}</td>
            <td>${escapeHTML(item.method || "Lainnya")}</td>
            <td>Lunas</td>
          </tr>
        `;
      })
      .join("");
  }

  // =====================================
  // SIMPAN PEMBAYARAN
  // =====================================

  async function simpanPembayaran(event) {
    event.preventDefault();

    const periodeId = selectPeriode.value;
    const jumlah = Number(inputNominal.value);
    const tanggal = inputTanggal.value;
    const metode = selectMetode.value;

    if (
      !periodeId ||
      !tanggal ||
      !metode ||
      !Number.isFinite(jumlah) ||
      jumlah <= 0
    ) {
      alert("Lengkapi semua data pembayaran dengan benar!");
      return;
    }

    // Validasi format tanggal
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      alert("Format tanggal pembayaran tidak valid!");
      return;
    }

    // Validasi tanggal kalender
    const [tahun, bulan, hari] = tanggal.split("-").map(Number);
    const tanggalObjek = new Date(tahun, bulan - 1, hari);

    if (
      tanggalObjek.getFullYear() !== tahun ||
      tanggalObjek.getMonth() !== bulan - 1 ||
      tanggalObjek.getDate() !== hari
    ) {
      alert("Tanggal pembayaran tidak valid!");
      return;
    }

    if (tanggal > tanggalLokal()) {
      alert("Tanggal pembayaran tidak boleh melebihi hari ini!");
      return;
    }

    const periode = daftarPeriode.find(
      item => item.id === periodeId
    );

    if (!periode) {
      alert("Periode tagihan tidak ditemukan!");
      await ambilData();
      return;
    }

    const tagihan = daftarTagihan.find(
      item => item.id === periode.bill_id
    );

    if (!tagihan || !tagihan.is_active) {
      alert("Tagihan tidak tersedia atau sudah nonaktif!");
      await ambilData();
      return;
    }

    if (jumlah !== Number(periode.amount)) {
      alert("Nominal pembayaran harus sama dengan nominal tagihan!");
      return;
    }

    const sudahAda = daftarPembayaran.some(item =>
      item.bill_id === periode.bill_id &&
      item.period_start === periode.period_start
    );

    if (sudahAda) {
      alert("Pembayaran untuk periode ini sudah tercatat!");
      await ambilData();
      return;
    }

    const tombolSimpan = form.querySelector(
      'button[type="submit"]'
    );

    tombolSimpan.disabled = true;
    tombolSimpan.textContent = "Menyimpan...";

    const { error } = await supabasePembayaran
      .from("payments")
      .insert({
        user_id: userId,
        bill_id: periode.bill_id,
        period_start: periode.period_start,
        amount: jumlah,
        paid_at: tanggal,
        method: metode
      });

    tombolSimpan.disabled = false;
    tombolSimpan.textContent = "Simpan Pembayaran";

    if (error) {
      if (error.code === "23505") {
        alert("Pembayaran untuk periode ini sudah tercatat!");
      } else {
        console.error("Gagal menyimpan pembayaran:", error);
        alert("Pembayaran gagal disimpan: " + error.message);
      }

      await ambilData();
      return;
    }

    alert("Pembayaran berhasil dicatat!");

    form.reset();
    inputTanggal.value = tanggalLokal();

    await ambilData();
  }

  // =====================================
  // JALANKAN HALAMAN
  // =====================================

  inputTanggal.value = tanggalLokal();

  selectPeriode.addEventListener(
    "change",
    isiNominalPembayaran
  );

  form.addEventListener(
    "submit",
    simpanPembayaran
  );

  try {
    await ambilData();
  } catch (error) {
    console.error("Gagal memuat pembayaran:", error);
    tampilkanPesanTabel("Gagal memuat data. Silakan muat ulang halaman.");
    alert("Gagal mengambil data dari Supabase: " + error.message);
  }
})();
