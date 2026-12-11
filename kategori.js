
 // =====================================
 // BAYARIN - CRUD KATEGORI SUPABASE
 // =====================================

const supabaseClient = window.bayarInSupabase;

const formKategori = document.getElementById("formKategori");
const inputKategori = document.getElementById("namaKategori");
const tabelKategori = document.getElementById("daftarKategori");

// =====================================
// CEK KONEKSI
// =====================================

if (!supabaseClient) {
  alert("Koneksi Supabase belum tersedia. Periksa supabase.js!");
  throw new Error("Supabase client tidak ditemukan.");
}

// =====================================
// CEK PENGGUNA LOGIN
// =====================================

async function ambilUserKategori() {
  const { data, error } = await supabaseClient.auth.getUser();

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

function escapeKategoriHTML(teks) {
  return String(teks).replace(
    /[&<>"']/g,
    (karakter) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[karakter]
  );
}

// =====================================
// TAMPILKAN KATEGORI
// =====================================

async function tampilkanKategori() {
  tabelKategori.innerHTML = `
    <tr>
      <td colspan="3">Memuat kategori...</td>
    </tr>
  `;

  try {
    const user = await ambilUserKategori();

    if (!user) return;

    const { data, error } = await supabaseClient
      .from("categories")
      .select("id, name, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    if (!data || data.length === 0) {
      tabelKategori.innerHTML = `
        <tr>
          <td colspan="3">Belum ada kategori.</td>
        </tr>
      `;
      return;
    }

    tabelKategori.innerHTML = data.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeKategoriHTML(item.name)}</td>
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
        </td>
      </tr>
    `).join("");

  } catch (error) {
    console.error("Gagal mengambil kategori:", error);

    tabelKategori.innerHTML = `
      <tr>
        <td colspan="3">Gagal memuat kategori.</td>
      </tr>
    `;

    alert("Gagal mengambil kategori: " + error.message);
  }
}

// =====================================
// TAMBAH KATEGORI
// =====================================

formKategori.addEventListener("submit", async function(event) {
  event.preventDefault();

  const nama = inputKategori.value.trim();

  if (!nama) {
    alert("Nama kategori wajib diisi!");
    return;
  }

  const tombol = formKategori.querySelector(
    'button[type="submit"]'
  );

  tombol.disabled = true;
  tombol.textContent = "Menyimpan...";

  try {
    const user = await ambilUserKategori();

    if (!user) return;

    // Ambil kategori milik pengguna
    const { data: kategoriLama, error: cekError } =
      await supabaseClient
        .from("categories")
        .select("id, name")
        .eq("user_id", user.id);

    if (cekError) throw cekError;

    // Cek nama duplikat
    const sudahAda = kategoriLama.some(
      item => item.name.toLowerCase() === nama.toLowerCase()
    );

    if (sudahAda) {
      alert("Kategori sudah tersedia!");
      return;
    }

    // Simpan ke Supabase
    const { error } = await supabaseClient
      .from("categories")
      .insert({
        user_id: user.id,
        name: nama
      });

    if (error) throw error;

    inputKategori.value = "";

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
// TOMBOL EDIT DAN HAPUS
// =====================================

tabelKategori.addEventListener("click", async function(event) {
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
  const baris = tabelKategori
    .querySelector(`button[data-id="${id}"]`)
    ?.closest("tr");

  const namaLama = baris?.children[1]?.textContent;

  if (!namaLama) return;

  const namaBaru = prompt(
    "Masukkan nama kategori baru:",
    namaLama
  );

  if (namaBaru === null) return;

  const nama = namaBaru.trim();

  if (!nama) {
    alert("Nama kategori tidak boleh kosong!");
    return;
  }

  try {
    const user = await ambilUserKategori();

    if (!user) return;

    const { data: kategoriLama, error: cekError } =
      await supabaseClient
        .from("categories")
        .select("id, name")
        .eq("user_id", user.id)
        .neq("id", id);

    if (cekError) throw cekError;

    const duplikat = kategoriLama.some(
      item => item.name.toLowerCase() === nama.toLowerCase()
    );

    if (duplikat) {
      alert("Nama kategori sudah digunakan!");
      return;
    }

    const { error } = await supabaseClient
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
  const konfirmasi = confirm(
    "Yakin ingin menghapus kategori ini?"
  );

  if (!konfirmasi) return;

  try {
    const user = await ambilUserKategori();

    if (!user) return;

    const { error } = await supabaseClient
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
// JALANKAN HALAMAN
// =====================================

tampilkanKategori();
