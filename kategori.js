// =====================================
// BAYARIN - CRUD KATEGORI
// =====================================

function ambilKategori() {
  return JSON.parse(localStorage.getItem("kategori")) || [];
}

function simpanKategori(data) {
  localStorage.setItem("kategori", JSON.stringify(data));
}

function tampilkanKategori() {
  const kategori = ambilKategori();
  const tabel = document.getElementById("daftarKategori");

  if (kategori.length === 0) {
    tabel.innerHTML = `
            <tr>
                <td colspan="3">Belum ada kategori.</td>
            </tr>
        `;
    return;
  }

  tabel.innerHTML = kategori
    .map(
      (item, index) => `
        <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(item.nama)}</td>
            <td>
                <button onclick="editKategori('${item.id}')">
                    Edit
                </button>
                <button onclick="hapusKategori('${item.id}')">
                    Hapus
                </button>
            </td>
        </tr>
    `,
    )
    .join("");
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

// TAMBAH KATEGORI
document.getElementById("formKategori").addEventListener("submit", function (event) {
  event.preventDefault();

  const input = document.getElementById("namaKategori");
  const nama = input.value.trim();

  if (!nama) {
    alert("Nama kategori wajib diisi!");
    return;
  }

  const kategori = ambilKategori();

  const sudahAda = kategori.some((item) => item.nama.toLowerCase() === nama.toLowerCase());

  if (sudahAda) {
    alert("Kategori sudah tersedia!");
    return;
  }

  kategori.push({
    id: Date.now().toString(),
    nama: nama,
  });

  simpanKategori(kategori);
  tampilkanKategori();

  input.value = "";
  alert("Kategori berhasil ditambahkan!");
});

// EDIT KATEGORI
function editKategori(id) {
  const kategori = ambilKategori();
  const item = kategori.find((data) => data.id === id);

  if (!item) return;

  const namaBaru = prompt("Masukkan nama kategori baru:", item.nama);

  if (namaBaru === null) return;

  const nama = namaBaru.trim();

  if (!nama) {
    alert("Nama kategori tidak boleh kosong!");
    return;
  }

  const duplikat = kategori.some((data) => data.id !== id && data.nama.toLowerCase() === nama.toLowerCase());

  if (duplikat) {
    alert("Nama kategori sudah digunakan!");
    return;
  }

  item.nama = nama;

  simpanKategori(kategori);
  tampilkanKategori();

  alert("Kategori berhasil diperbarui!");
}

// HAPUS KATEGORI
function hapusKategori(id) {
  const konfirmasi = confirm("Yakin ingin menghapus kategori ini?");

  if (!konfirmasi) return;

  const kategori = ambilKategori();
  const dataBaru = kategori.filter((item) => item.id !== id);

  simpanKategori(dataBaru);
  tampilkanKategori();

  alert("Kategori berhasil dihapus!");
}

// JALANKAN HALAMAN
document.addEventListener("DOMContentLoaded", tampilkanKategori);
