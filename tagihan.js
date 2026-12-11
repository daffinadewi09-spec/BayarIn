
// =====================================
// BAYARIN - CRUD TAGIHAN SUPABASE
// =====================================

(async function () {
  const supabaseTagihan = window.bayarInSupabase;

  const formTagihan = document.getElementById("formTagihan");
  const inputNama = document.getElementById("namaTagihan");
  const selectKategori = document.getElementById("kategoriTagihan");
  const inputNominal = document.getElementById("nominalTagihan");
  const inputJatuhTempo = document.getElementById("jatuhTempo");
  const selectJenis = document.getElementById("jenisTagihan");
  const tabelTagihan = document.getElementById("daftarTagihan");
  const tombolSimpan = document.getElementById("tombolSimpan");
  const tombolBatal = document.getElementById("tombolBatal");

  let daftarDataTagihan = [];
  let daftarDataKategori = [];

  // =====================================
  // CEK ELEMEN DAN SUPABASE
  // =====================================

  if (!supabaseTagihan) {
    alert("Supabase belum terhubung. Periksa supabase.js.");
    return;
  }

  if (
    !formTagihan ||
    !inputNama ||
    !selectKategori ||
    !inputNominal ||
    !inputJatuhTempo ||
    !selectJenis ||
    !tabelTagihan ||
    !tombolSimpan ||
    !tombolBatal
  ) {
    console.error("Elemen HTML tagihan tidak ditemukan.");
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

  function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const [tahun, bulan, hari] = tanggal.split("-");
    return `${hari}/${bulan}/${tahun}`;
  }

  function jenisLabel(jenis) {
    const label = {
      once: "Sekali",
      monthly: "Bulanan",
      yearly: "Tahunan"
    };

    return label[jenis] || jenis;
  }

  // =====================================
  // CEK LOGIN
  // =====================================

  async function ambilUserLogin() {
    const { data, error } = await supabaseTagihan.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      alert("Sesi login tidak ditemukan. Silakan login kembali.");
      window.location.href = "login.html";
      return null;
    }

    return data.user;
  }

  // =====================================
  // TAMPILKAN PILIHAN KATEGORI
  // =====================================

  async function tampilkanPilihanKategori() {
    selectKategori.innerHTML = `
      <option value="">Memuat kategori...</option>
    `;

    try {
      const user = await ambilUserLogin();

      if (!user) return;

      const { data, error } = await supabaseTagihan
        .from("categories")
        .select("id, name, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      daftarDataKategori = data || [];

      if (daftarDataKategori.length === 0) {
        selectKategori.innerHTML = `
          <option value="">Belum ada kategori</option>
        `;
        return;
      }

      selectKategori.innerHTML = `
        <option value="">Pilih kategori</option>
        ${daftarDataKategori.map(item => `
          <option value="${item.id}">
            ${escapeHTML(item.name)}
          </option>
        `).join("")}
      `;

    } catch (error) {
      console.error("Gagal memuat kategori:", error);

      selectKategori.innerHTML = `
        <option value="">Gagal memuat kategori</option>
      `;

      alert("Gagal memuat kategori: " + error.message);
    }
  }

  // =====================================
  // TAMPILKAN DAFTAR TAGIHAN
  // =====================================

  async function tampilkanTagihan() {
    tabelTagihan.innerHTML = `
      <tr>
        <td colspan="8">Memuat data tagihan...</td>
      </tr>
    `;

    try {
      const user = await ambilUserLogin();

      if (!user) return;

      const { data, error } = await supabaseTagihan
        .from("bills")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      daftarDataTagihan = data || [];

      if (daftarDataTagihan.length === 0) {
        tabelTagihan.innerHTML = `
          <tr>
            <td colspan="8">Belum ada tagihan.</td>
          </tr>
        `;
        return;
      }

      tabelTagihan.innerHTML = daftarDataTagihan.map((item, index) => {
        const kategori = daftarDataKategori.find(
          dataKategori => dataKategori.id === item.category_id
        );

        const statusAktif = item.is_active !== false;

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(kategori?.name || "Kategori tidak ditemukan")}</td>
            <td>${formatRupiah(item.amount)}</td>
            <td>${formatTanggal(item.start_date)}</td>
            <td>${jenisLabel(item.frequency)}</td>
            <td>
              <span>${statusAktif ? "Aktif" : "Nonaktif"}</span>
            </td>
            <td>
              <button
                type="button"
                data-action="edit"
                data-id="${item.id}">
                Edit
              </button>

              <button
                type="button"
                data-action="delete"
                data-id="${item.id}">
                Hapus
              </button>

              <button
                type="button"
                data-action="status"
                data-id="${item.id}">
                ${statusAktif ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (error) {
      console.error("Gagal mengambil tagihan:", error);

      tabelTagihan.innerHTML = `
        <tr>
          <td colspan="8">Gagal memuat data tagihan.</td>
        </tr>
      `;

      alert("Gagal mengambil tagihan: " + error.message);
    }
  }

  // =====================================
  // RESET FORM
  // =====================================

  function resetForm() {
    formTagihan.reset();
    formTagihan.removeAttribute("data-edit-id");

    tombolSimpan.textContent = "Tambah Tagihan";
    tombolBatal.style.display = "none";
  }

  // =====================================
  // TAMBAH DAN EDIT TAGIHAN
  // =====================================

  formTagihan.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nama = inputNama.value.trim();
    const kategoriId = selectKategori.value;
    const nominal = Number(inputNominal.value);
    const tanggal = inputJatuhTempo.value;
    const jenisInput = selectJenis.value;
    const editId = formTagihan.getAttribute("data-edit-id");

    if (
      !nama ||
      !kategoriId ||
      !Number.isFinite(nominal) ||
      nominal <= 0 ||
      !tanggal ||
      !jenisInput
    ) {
      alert("Lengkapi semua data tagihan dengan benar!");
      return;
    }

    const kategoriValid = daftarDataKategori.some(
      item => item.id === kategoriId
    );

    if (!kategoriValid) {
      alert("Kategori tidak ditemukan. Silakan pilih kategori lain.");
      return;
    }

    const frequencyMap = {
      sekali: "once",
      bulanan: "monthly",
      tahunan: "yearly"
    };

    const frequency = frequencyMap[jenisInput];

    if (!frequency) {
      alert("Jenis tagihan tidak valid.");
      return;
    }

    const [tahun, bulan, hari] = tanggal.split("-").map(Number);

    const dataTagihan = {
      name: nama,
      category_id: kategoriId,
      amount: nominal,
      frequency: frequency,
      due_day: hari,
      due_month: frequency === "yearly" ? bulan : null,
      start_date: tanggal
    };

    tombolSimpan.disabled = true;
    tombolSimpan.textContent = "Menyimpan...";

    try {
      const user = await ambilUserLogin();

      if (!user) return;

      if (editId) {
        const { error } = await supabaseTagihan
          .from("bills")
          .update(dataTagihan)
          .eq("id", editId)
          .eq("user_id", user.id);

        if (error) throw error;

        alert("Tagihan berhasil diperbarui!");

      } else {
        const { error } = await supabaseTagihan
          .from("bills")
          .insert({
            ...dataTagihan,
            user_id: user.id,
            is_active: true
          });

        if (error) throw error;

        alert("Tagihan berhasil ditambahkan!");
      }

      resetForm();
      await tampilkanTagihan();

    } catch (error) {
      console.error("Gagal menyimpan tagihan:", error);
      alert("Gagal menyimpan tagihan: " + error.message);

    } finally {
      tombolSimpan.disabled = false;
      tombolSimpan.textContent = formTagihan.hasAttribute("data-edit-id")
        ? "Simpan Perubahan"
        : "Tambah Tagihan";
    }
  });

  // =====================================
  // AKSI EDIT, HAPUS, STATUS
  // =====================================

  tabelTagihan.addEventListener("click", async function (event) {
    const tombol = event.target.closest("button[data-action]");

    if (!tombol) return;

    const id = tombol.dataset.id;
    const aksi = tombol.dataset.action;

    if (aksi === "edit") {
      editTagihan(id);
    } else if (aksi === "delete") {
      await hapusTagihan(id);
    } else if (aksi === "status") {
      await ubahStatusTagihan(id);
    }
  });

  // =====================================
  // EDIT TAGIHAN
  // =====================================

  function editTagihan(id) {
    const item = daftarDataTagihan.find(data => data.id === id);

    if (!item) {
      alert("Data tagihan tidak ditemukan.");
      return;
    }

    inputNama.value = item.name;
    selectKategori.value = item.category_id || "";
    inputNominal.value = item.amount;
    inputJatuhTempo.value = item.start_date;

    const jenisMap = {
      once: "sekali",
      monthly: "bulanan",
      yearly: "tahunan"
    };

    selectJenis.value = jenisMap[item.frequency] || "";

    formTagihan.setAttribute("data-edit-id", id);

    tombolSimpan.textContent = "Simpan Perubahan";
    tombolBatal.style.display = "inline-block";

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // =====================================
  // HAPUS TAGIHAN
  // =====================================

  async function hapusTagihan(id) {
    const konfirmasi = confirm("Yakin ingin menghapus tagihan ini?");

    if (!konfirmasi) return;

    try {
      const user = await ambilUserLogin();

      if (!user) return;

      const { error } = await supabaseTagihan
        .from("bills")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      alert("Tagihan berhasil dihapus!");

      await tampilkanTagihan();

    } catch (error) {
      console.error("Gagal menghapus tagihan:", error);
      alert("Gagal menghapus tagihan: " + error.message);
    }
  }

  // =====================================
  // AKTIF / NONAKTIF
  // =====================================

  async function ubahStatusTagihan(id) {
    try {
      const user = await ambilUserLogin();

      if (!user) return;

      const item = daftarDataTagihan.find(data => data.id === id);

      if (!item) return;

      const statusBaru = item.is_active === false;

      const { error } = await supabaseTagihan
        .from("bills")
        .update({
          is_active: statusBaru
        })
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      await tampilkanTagihan();

    } catch (error) {
      console.error("Gagal mengubah status:", error);
      alert("Gagal mengubah status: " + error.message);
    }
  }

  // =====================================
  // BATAL EDIT
  // =====================================

  tombolBatal.addEventListener("click", resetForm);

  // =====================================
  // JALANKAN HALAMAN
  // =====================================

  await tampilkanPilihanKategori();
  await tampilkanTagihan();

})();
