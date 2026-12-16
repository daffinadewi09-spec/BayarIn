
// =====================================
// BAYARIN - CRUD TAGIHAN SUPABASE
// =====================================

(async function () {
  "use strict";

  const db = window.bayarInSupabase;

  const form = document.getElementById("formTagihan");
  const inputNama = document.getElementById("namaTagihan");
  const selectKategori = document.getElementById("kategoriTagihan");
  const inputNominal = document.getElementById("nominalTagihan");
  const inputTanggal = document.getElementById("jatuhTempo");
  const selectJenis = document.getElementById("jenisTagihan");
  const tabel = document.getElementById("daftarTagihan");

  const tombolSimpan =
    document.getElementById("tombolSimpan") ||
    form?.querySelector('button[type="submit"]');

  const tombolBatal = document.getElementById("tombolBatal");

  let daftarTagihan = [];
  let daftarKategori = [];

  // =====================================
  // CEK KONEKSI DAN ELEMEN
  // =====================================

  if (!db) {
    alert("Supabase belum terhubung. Periksa supabase.js.");
    return;
  }

  if (
    !form ||
    !inputNama ||
    !selectKategori ||
    !inputNominal ||
    !inputTanggal ||
    !selectJenis ||
    !tabel ||
    !tombolSimpan
  ) {
    console.error("Elemen HTML tagihan tidak lengkap.");
    alert("Ada elemen HTML Tagihan yang tidak ditemukan. Periksa ID pada tagihan.html.");
    return;
  }

  // =====================================
  // FORMAT
  // =====================================

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function formatRupiah(value) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  }

  function formatTanggal(value) {
    if (!value) return "-";

    const [tahun, bulan, hari] = value.split("-");
    return `${hari}/${bulan}/${tahun}`;
  }

  function jenisLabel(value) {
    const labels = {
      once: "Sekali",
      monthly: "Bulanan",
      yearly: "Tahunan"
    };

    return labels[value] || value;
  }

  function ubahJenis(value) {
    const map = {
      sekali: "once",
      bulanan: "monthly",
      tahunan: "yearly",
      once: "once",
      monthly: "monthly",
      yearly: "yearly"
    };

    return map[value] || "";
  }

  // =====================================
  // CEK LOGIN
  // =====================================

  async function ambilUser() {
    const { data, error } = await db.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      alert("Sesi login tidak ditemukan. Silakan login kembali.");
      window.location.href = "login.html";
      return null;
    }

    return data.user;
  }

  // =====================================
  // AMBIL KATEGORI DARI SUPABASE
  // =====================================

  async function muatKategori() {
    selectKategori.innerHTML = `
      <option value="">Memuat kategori...</option>
    `;

    try {
      const user = await ambilUser();
      if (!user) return false;

      const { data, error } = await db
        .from("categories")
        .select("id, name")
        .eq("user_id", user.id);

      if (error) throw error;

      daftarKategori = data || [];

      if (daftarKategori.length === 0) {
        selectKategori.innerHTML = `
          <option value="">Belum ada kategori</option>
        `;

        console.warn(
          "Tidak ada kategori untuk user:",
          user.id
        );

        return true;
      }

      daftarKategori.sort((a, b) =>
        String(a.name).localeCompare(String(b.name), "id")
      );

      selectKategori.innerHTML = `
        <option value="">Pilih kategori</option>
        ${daftarKategori.map(item => `
          <option value="${escapeHTML(item.id)}">
            ${escapeHTML(item.name)}
          </option>
        `).join("")}
      `;

      return true;

    } catch (error) {
      console.error("Gagal memuat kategori:", error);

      selectKategori.innerHTML = `
        <option value="">Gagal memuat kategori</option>
      `;

      alert("Gagal memuat kategori: " + error.message);
      return false;
    }
  }

  // =====================================
  // TAMPILKAN TAGIHAN
  // =====================================

  async function tampilkanTagihan() {
    tabel.innerHTML = `
      <tr>
        <td colspan="8">Memuat data tagihan...</td>
      </tr>
    `;

    try {
      const user = await ambilUser();
      if (!user) return;

      const { data, error } = await db
        .from("bills")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      daftarTagihan = data || [];

      if (daftarTagihan.length === 0) {
        tabel.innerHTML = `
          <tr>
            <td colspan="8">Belum ada tagihan.</td>
          </tr>
        `;
        return;
      }

      tabel.innerHTML = daftarTagihan.map((item, index) => {
        const kategori = daftarKategori.find(
          kategori =>
            String(kategori.id) === String(item.category_id)
        );

        const aktif = item.is_active !== false;

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.name)}</td>
            <td>${escapeHTML(kategori?.name || "Kategori tidak ditemukan")}</td>
            <td>${formatRupiah(item.amount)}</td>
            <td>${formatTanggal(item.start_date)}</td>
            <td>${escapeHTML(jenisLabel(item.frequency))}</td>
            <td>${aktif ? "Aktif" : "Nonaktif"}</td>
            <td>
              <button
                type="button"
                data-action="edit"
                data-id="${escapeHTML(item.id)}">
                Edit
              </button>

              <button
                type="button"
                data-action="delete"
                data-id="${escapeHTML(item.id)}">
                Hapus
              </button>

              <button
                type="button"
                data-action="status"
                data-id="${escapeHTML(item.id)}">
                ${aktif ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </td>
          </tr>
        `;
      }).join("");

    } catch (error) {
      console.error("Gagal mengambil tagihan:", error);

      tabel.innerHTML = `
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
    form.reset();
    form.removeAttribute("data-edit-id");

    tombolSimpan.textContent = "Tambah Tagihan";

    if (tombolBatal) {
      tombolBatal.style.display = "none";
    }
  }

  // =====================================
  // TAMBAH DAN EDIT TAGIHAN
  // =====================================

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nama = inputNama.value.trim();
    const kategoriId = selectKategori.value;
    const nominal = Number(inputNominal.value);
    const tanggal = inputTanggal.value;
    const frequency = ubahJenis(selectJenis.value);
    const editId = form.getAttribute("data-edit-id");

    if (!nama || !kategoriId || !tanggal || !frequency ||
        !Number.isFinite(nominal) || nominal <= 0) {
      alert("Lengkapi semua data tagihan dengan benar!");
      return;
    }

    const kategoriValid = daftarKategori.some(
      item => String(item.id) === String(kategoriId)
    );

    if (!kategoriValid) {
      alert("Kategori tidak ditemukan. Tambahkan atau pilih kategori yang tersedia.");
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
      const user = await ambilUser();
      if (!user) return;

      if (editId) {
        const { error } = await db
          .from("bills")
          .update(dataTagihan)
          .eq("id", editId)
          .eq("user_id", user.id);

        if (error) throw error;

        alert("Tagihan berhasil diperbarui!");

      } else {
        const { error } = await db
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
      tombolSimpan.textContent = form.hasAttribute("data-edit-id")
        ? "Simpan Perubahan"
        : "Tambah Tagihan";
    }
  });

  // =====================================
  // EDIT TAGIHAN
  // =====================================

  function editTagihan(id) {
    const item = daftarTagihan.find(
      data => String(data.id) === String(id)
    );

    if (!item) {
      alert("Data tagihan tidak ditemukan.");
      return;
    }

    inputNama.value = item.name;
    selectKategori.value = String(item.category_id || "");
    inputNominal.value = item.amount;
    inputTanggal.value = item.start_date;

    const jenisMap = {
      once: "sekali",
      monthly: "bulanan",
      yearly: "tahunan"
    };

    selectJenis.value = jenisMap[item.frequency] || item.frequency;

    form.setAttribute("data-edit-id", item.id);

    tombolSimpan.textContent = "Simpan Perubahan";

    if (tombolBatal) {
      tombolBatal.style.display = "inline-block";
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // =====================================
  // HAPUS TAGIHAN
  // =====================================

  async function hapusTagihan(id) {
    if (!confirm("Yakin ingin menghapus tagihan ini?")) return;

    try {
      const user = await ambilUser();
      if (!user) return;

      const { error } = await db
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

  async function ubahStatus(id) {
    try {
      const user = await ambilUser();
      if (!user) return;

      const item = daftarTagihan.find(
        data => String(data.id) === String(id)
      );

      if (!item) return;

      const statusBaru = item.is_active === false;

      const { error } = await db
        .from("bills")
        .update({ is_active: statusBaru })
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
  // EVENT TOMBOL TABEL
  // =====================================

  tabel.addEventListener("click", async function (event) {
    const tombol = event.target.closest("button[data-action]");
    if (!tombol) return;

    const id = tombol.dataset.id;
    const aksi = tombol.dataset.action;

    if (aksi === "edit") {
      editTagihan(id);
    } else if (aksi === "delete") {
      await hapusTagihan(id);
    } else if (aksi === "status") {
      await ubahStatus(id);
    }
  });

  // =====================================
  // BATAL EDIT
  // =====================================

  if (tombolBatal) {
    tombolBatal.addEventListener("click", resetForm);
    tombolBatal.style.display = "none";
  }

  // =====================================
  // JALANKAN HALAMAN
  // =====================================

  const kategoriBerhasil = await muatKategori();

  if (kategoriBerhasil) {
    await tampilkanTagihan();
  }

})();
