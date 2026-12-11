
// =====================================
// BAYARIN - PERIODE TAGIHAN SUPABASE
// =====================================

(async function () {
  const supabasePeriode = window.bayarInSupabase;

  const formPeriode = document.getElementById("formPeriode");
  const pilihTagihan = document.getElementById("pilihTagihan");
  const bulanPeriode = document.getElementById("bulanPeriode");
  const tahunPeriode = document.getElementById("tahunPeriode");
  const grupBulan = document.getElementById("grupBulan");
  const daftarPeriode = document.getElementById("daftarPeriode");

  let daftarTagihan = [];
  let daftarDataPeriode = [];
  let daftarPembayaran = [];

  const namaBulan = [
    "Januari", "Februari", "Maret", "April",
    "Mei", "Juni", "Juli", "Agustus",
    "September", "Oktober", "November", "Desember"
  ];

  // =====================================
  // CEK SUPABASE DAN ELEMEN
  // =====================================

  if (!supabasePeriode) {
    alert("Supabase belum terhubung. Periksa supabase.js.");
    return;
  }

  if (
    !formPeriode ||
    !pilihTagihan ||
    !bulanPeriode ||
    !tahunPeriode ||
    !grupBulan ||
    !daftarPeriode
  ) {
    console.error("Elemen HTML periode tidak ditemukan.");
    return;
  }

  // =====================================
  // FORMAT DATA
  // =====================================

  function escapeHTML(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[karakter]);
  }

  function formatRupiah(angka) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(angka) || 0);
  }

  function formatPeriode(tanggal, jenis) {
    if (!tanggal) return "-";

    const [tahun, bulan] = tanggal.split("-").map(Number);

    if (jenis === "once") {
      return `Sekali (${tanggal.split("-").reverse().join("/")})`;
    }

    if (jenis === "yearly") {
      return `Tahunan (${tahun})`;
    }

    return `${namaBulan[bulan - 1]} ${tahun}`;
  }

  // =====================================
  // CEK LOGIN
  // =====================================

  async function ambilUserPeriode() {
    const { data, error } = await supabasePeriode.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      alert("Sesi login tidak ditemukan. Silakan login kembali.");
      window.location.href = "login.html";
      return null;
    }

    return data.user;
  }

  // =====================================
  // AMBIL DATA TAGIHAN
  // =====================================

  async function ambilDaftarTagihan(user) {
    const { data, error } = await supabasePeriode
      .from("bills")
      .select("id, name, amount, frequency, due_day, due_month, start_date, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) throw error;

    daftarTagihan = data || [];
  }

  // =====================================
  // PILIHAN TAGIHAN
  // =====================================

  function tampilkanPilihanTagihan() {
    pilihTagihan.innerHTML = `
      <option value="">Pilih tagihan</option>
      ${daftarTagihan.map(item => `
        <option value="${item.id}">
          ${escapeHTML(item.name)} - ${formatRupiah(item.amount)}
        </option>
      `).join("")}
    `;

    aturPilihanBulan();
  }

  // =====================================
  // ATUR BULAN BERDASARKAN JENIS
  // =====================================

  function aturPilihanBulan() {
    const tagihan = daftarTagihan.find(
      item => item.id === pilihTagihan.value
    );

    if (tagihan && (tagihan.frequency === "yearly" || tagihan.frequency === "once")) {
      grupBulan.style.display = "none";
      bulanPeriode.required = false;
      bulanPeriode.value = "";
    } else {
      grupBulan.style.display = "block";
      bulanPeriode.required = true;
    }

    // Untuk tagihan sekali bayar, tahun mengikuti tanggal awal tagihan.
    if (tagihan && tagihan.frequency === "once" && tagihan.start_date) {
      tahunPeriode.value = tagihan.start_date.substring(0, 4);
      tahunPeriode.disabled = true;
    } else {
      tahunPeriode.disabled = false;
    }
  }

  pilihTagihan.addEventListener("change", aturPilihanBulan);

  // =====================================
  // AMBIL DATA PERIODE DAN PEMBAYARAN
  // =====================================

  async function ambilDataPeriode(user) {
    const [hasilPeriode, hasilPembayaran] = await Promise.all([
      supabasePeriode
        .from("bill_periods")
        .select("*")
        .eq("user_id", user.id)
        .order("period_start", { ascending: false }),

      supabasePeriode
        .from("payments")
        .select("bill_id, period_start")
        .eq("user_id", user.id)
    ]);

    if (hasilPeriode.error) throw hasilPeriode.error;
    if (hasilPembayaran.error) throw hasilPembayaran.error;

    daftarDataPeriode = hasilPeriode.data || [];
    daftarPembayaran = hasilPembayaran.data || [];
  }

  // =====================================
  // TAMPILKAN DAFTAR PERIODE
  // =====================================

  function tampilkanPeriode() {
    if (daftarDataPeriode.length === 0) {
      daftarPeriode.innerHTML = `
        <tr>
          <td colspan="6">Belum ada periode tagihan.</td>
        </tr>
      `;
      return;
    }

    daftarPeriode.innerHTML = daftarDataPeriode.map((item, index) => {
      const tagihan = daftarTagihan.find(
        data => data.id === item.bill_id
      );

      const namaTagihan = tagihan
        ? tagihan.name
        : "Tagihan tidak ditemukan";

      const sudahDibayar = daftarPembayaran.some(
        pembayaran =>
          pembayaran.bill_id === item.bill_id &&
          pembayaran.period_start === item.period_start
      );

      const status = sudahDibayar ? "Lunas" : "Belum Dibayar";

      const jenis = tagihan?.frequency || "monthly";

      return `
        <tr>
          <td>${index + 1}</td>

          <td>${escapeHTML(namaTagihan)}</td>

          <td>${escapeHTML(formatPeriode(item.period_start, jenis))}</td>

          <td>${formatRupiah(item.amount)}</td>

          <td>${status}</td>

          <td>
            <button
              type="button"
              data-action="delete"
              data-id="${item.id}">
              Hapus
            </button>
          </td>
        </tr>
      `;
    }).join("");
  }

  // =====================================
  // TAMBAH PERIODE
  // =====================================

  formPeriode.addEventListener("submit", async function (event) {
    event.preventDefault();

    const tagihanId = pilihTagihan.value;
    const bulan = bulanPeriode.value;
    const tahun = Number(tahunPeriode.value);

    const tagihan = daftarTagihan.find(
      item => item.id === tagihanId
    );

    if (!tagihan) {
      alert("Pilih tagihan aktif yang valid!");
      return;
    }

    if (!Number.isInteger(tahun) || tahun < 2020 || tahun > 2100) {
      alert("Masukkan tahun antara 2020 sampai 2100!");
      return;
    }

    let periodStart;

    if (tagihan.frequency === "once") {
      periodStart = tagihan.start_date;

      if (!periodStart) {
        alert("Tanggal awal tagihan tidak ditemukan.");
        return;
      }

    } else if (tagihan.frequency === "yearly") {
      const bulanJatuhTempo = Number(tagihan.due_month);

      if (!bulanJatuhTempo || bulanJatuhTempo < 1 || bulanJatuhTempo > 12) {
        alert("Bulan jatuh tempo tahunan tidak valid.");
        return;
      }

      periodStart = `${tahun}-${String(bulanJatuhTempo).padStart(2, "0")}-01`;

    } else {
      if (!/^(0[1-9]|1[0-2])$/.test(bulan)) {
        alert("Pilih bulan yang valid!");
        return;
      }

      periodStart = `${tahun}-${bulan}-01`;
    }

    const nominal = Number(tagihan.amount);

    if (!Number.isFinite(nominal) || nominal <= 0) {
      alert("Nominal tagihan tidak valid!");
      return;
    }

    const tombolSubmit = formPeriode.querySelector(
      'button[type="submit"]'
    );

    tombolSubmit.disabled = true;
    tombolSubmit.textContent = "Menyimpan...";

    try {
      const user = await ambilUserPeriode();

      if (!user) return;

      const { error } = await supabasePeriode
        .from("bill_periods")
        .insert({
          user_id: user.id,
          bill_id: tagihanId,
          period_start: periodStart,
          amount: nominal
        });

      if (error) {
        if (error.code === "23505") {
          throw new Error("Periode tagihan ini sudah tersedia!");
        }

        throw error;
      }

      alert("Periode berhasil ditambahkan!");

      formPeriode.reset();
      tahunPeriode.value = new Date().getFullYear();
      tahunPeriode.disabled = false;

      await muatHalamanPeriode();

    } catch (error) {
      console.error("Gagal menambahkan periode:", error);
      alert("Gagal menambahkan periode: " + error.message);

    } finally {
      tombolSubmit.disabled = false;
      tombolSubmit.textContent = "Tambah Periode";
    }
  });

  // =====================================
  // HAPUS PERIODE
  // =====================================

  async function hapusPeriode(id) {
    const periode = daftarDataPeriode.find(
      item => item.id === id
    );

    if (!periode) {
      alert("Periode tidak ditemukan.");
      return;
    }

    const sudahDibayar = daftarPembayaran.some(
      pembayaran =>
        pembayaran.bill_id === periode.bill_id &&
        pembayaran.period_start === periode.period_start
    );

    if (sudahDibayar) {
      alert("Periode ini memiliki riwayat pembayaran dan tidak dapat dihapus.");
      return;
    }

    const konfirmasi = confirm("Yakin ingin menghapus periode ini?");

    if (!konfirmasi) return;

    try {
      const user = await ambilUserPeriode();

      if (!user) return;

      const { error } = await supabasePeriode
        .from("bill_periods")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      alert("Periode berhasil dihapus!");

      await muatHalamanPeriode();

    } catch (error) {
      console.error("Gagal menghapus periode:", error);
      alert("Gagal menghapus periode: " + error.message);
    }
  }

  daftarPeriode.addEventListener("click", async function (event) {
    const tombol = event.target.closest('button[data-action="delete"]');

    if (!tombol) return;

    await hapusPeriode(tombol.dataset.id);
  });

  // =====================================
  // MUAT ULANG HALAMAN
  // =====================================

  async function muatHalamanPeriode() {
    try {
      daftarPeriode.innerHTML = `
        <tr>
          <td colspan="6">Memuat data periode...</td>
        </tr>
      `;

      const user = await ambilUserPeriode();

      if (!user) return;

      await ambilDaftarTagihan(user);
      await ambilDataPeriode(user);

      tampilkanPilihanTagihan();
      tampilkanPeriode();

    } catch (error) {
      console.error("Gagal memuat halaman periode:", error);

      daftarPeriode.innerHTML = `
        <tr>
          <td colspan="6">Gagal memuat data periode.</td>
        </tr>
      `;

      alert("Gagal memuat periode: " + error.message);
    }
  }

  // =====================================
  // JALANKAN HALAMAN
  // =====================================

  tahunPeriode.value = new Date().getFullYear();

  await muatHalamanPeriode();

})();
