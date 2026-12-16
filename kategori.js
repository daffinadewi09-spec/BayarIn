
// =====================================
// BAYARIN - CRUD KATEGORI SUPABASE
// =====================================

(async function () {
  "use strict";

  const db = window.bayarInSupabase;

  const form = document.getElementById("formKategori");
  const input = document.getElementById("namaKategori");
  const tabel = document.getElementById("daftarKategori");

  // =====================================
  // CEK ELEMEN DAN KONEKSI
  // =====================================

  if (!db) {
    alert("Koneksi Supabase tidak ditemukan. Periksa supabase.js!");
    console.error("bayarInSupabase tidak tersedia.");
    return;
  }

  if (!form || !input || !tabel) {
    console.error("Elemen HTML kategori tidak ditemukan.");
    return;
  }

  // =====================================
  // CEK USER LOGIN
  // =====================================

  async function ambilUser() {
    const { data, error } = await db.auth.getUser();

    if (error) throw error;

    if (!data.user) {
      window.location.href = "login.html";
      return null;
    }

    return data.user;
  }

  // =====================================
  // ESCAPE HTML
  // =====================================

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  // =====================================
  // TAMPILKAN KATEGORI
  // =====================================

  async function tampilkanKategori() {
    tabel.innerHTML = `
      <tr>
        <td colspan="3">Memuat kategori...</td>
      </tr>
    `;

    try {
      const user = await ambilUser();
      if (!user) return;

      const { data, error } = await db
        .from("categories")
        .select("id, name, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        tabel.innerHTML = `
          <tr>
            <td colspan="3">Belum ada kategori.</td>
          </tr>
        `;
        return;
      }

      tabel.innerHTML = data.map((item, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHTML(item.name)}</td>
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
          </td>
        </tr>
      `).join("");

    } catch (error) {
      console.error("Gagal memuat kategori:", error);

      tabel.innerHTML = `
        <tr>
          <td colspan="3">Gagal memuat kategori.</td>
        </tr>
      `;

      alert("Gagal memuat kategori: " + error.message);
    }
  }

  // =====================================
  // TAMBAH KATEGORI
  // =====================================

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const nama = input.value.trim();

    if (!nama) {
      alert("Nama kategori wajib diisi!");
      return;
    }

    const tombol = form.querySelector('button[type="submit"]');

    if (!tombol) return;

    tombol.disabled = true;
    tombol.textContent = "Menyimpan...";

    try {
      const user = await ambilUser();
      if (!user) return;

      // Cek kategori dengan nama sama
      const { data: kategoriLama, error: cekError } = await db
        .from("categories")
        .select("id, name")
        .eq("user_id", user.id);

      if (cekError) throw cekError;

      const duplikat = (kategoriLama || []).some(
        item => item.name.trim().toLowerCase() === nama.toLowerCase()
      );

      if (duplikat) {
        alert("Kategori tersebut sudah tersedia!");
        return;
      }

      // Simpan kategori
      const { error } = await db
        .from("categories")
        .insert({
          user_id: user.id,
          name: nama
        });

      if (error) throw error;

      input.value = "";

      await tampilkanKategori();

      alert("Kategori berhasil ditambahkan!");

    } catch (error) {
      console.error("Gagal menambahkan kategori:", error);
      alert("Gagal menambahkan kategori: " + error.message);

    } finally {
      tombol.disabled = false;
      tombol.textContent = "Tambah Kategori";
    }
  });

  // =====================================
  // EDIT DAN HAPUS
  // =====================================

  tabel.addEventListener("click", async function (event) {
    const tombol = event.target.closest("button[data-action]");

    if (!tombol) return;

    const id = tombol.dataset.id;
    const aksi = tombol.dataset.action;

    if (aksi === "edit") {
      await editKategori(id);
    }

    if (aksi === "delete") {
      await hapusKategori(id);
    }
  });

  // =====================================
  // EDIT KATEGORI
  // =====================================

  async function editKategori(id) {
    const baris = tabel
      .querySelector(`button[data-id="${CSS.escape(id)}"]`)
      ?.closest("tr");

    const namaLama = baris?.children[1]?.textContent;

    if (!namaLama) return;

    const namaBaru = prompt("Masukkan nama kategori baru:", namaLama);

    if (namaBaru === null) return;

    const nama = namaBaru.trim();

    if (!nama) {
      alert("Nama kategori tidak boleh kosong!");
      return;
    }

    try {
      const user = await ambilUser();
      if (!user) return;

      const { data: kategoriLama, error: cekError } = await db
        .from("categories")
        .select("id, name")
        .eq("user_id", user.id)
        .neq("id", id);

      if (cekError) throw cekError;

      const duplikat = (kategoriLama || []).some(
        item => item.name.trim().toLowerCase() === nama.toLowerCase()
      );

      if (duplikat) {
        alert("Nama kategori sudah digunakan!");
        return;
      }

      const { error } = await db
        .from("categories")
        .update({ name: nama })
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      await tampilkanKategori();

      alert("Kategori berhasil diperbarui!");

    } catch (error) {
      console.error("Gagal mengedit kategori:", error);
      alert("Gagal mengedit kategori: " + error.message);
    }
  }

  // =====================================
  // HAPUS KATEGORI
  // =====================================

  async function hapusKategori(id) {
    const yakin = confirm(
      "Yakin ingin menghapus kategori ini?"
    );

    if (!yakin) return;

    try {
      const user = await ambilUser();
      if (!user) return;

      const { error } = await db
        .from("categories")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      await tampilkanKategori();

      alert("Kategori berhasil dihapus!");

    } catch (error) {
      console.error("Gagal menghapus kategori:", error);
      alert("Gagal menghapus kategori: " + error.message);
    }
  }

  // =====================================
  // JALANKAN
  // =====================================

  await tampilkanKategori();

})();
