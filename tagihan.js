
// =====================================
// BAYARIN - CRUD TAGIHAN
// =====================================

function ambilData(nama) {
    return JSON.parse(localStorage.getItem(nama)) || [];
}

function simpanData(nama, data) {
    localStorage.setItem(nama, JSON.stringify(data));
}

function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0
    }).format(angka);
}

function escapeHTML(teks) {
    return String(teks).replace(/[&<>"']/g, karakter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[karakter]);
}

// TAMPILKAN PILIHAN KATEGORI
function tampilkanPilihanKategori() {
    const kategori = ambilData('kategori');
    const select = document.getElementById('kategoriTagihan');

    select.innerHTML = '<option value="">Pilih kategori</option>';

    kategori.forEach(item => {
        select.innerHTML += `
            <option value="${escapeHTML(item.id)}">
                ${escapeHTML(item.nama)}
            </option>
        `;
    });
}

// TAMPILKAN DAFTAR TAGIHAN
function tampilkanTagihan() {
    const tagihan = ambilData('tagihan');
    const kategori = ambilData('kategori');
    const tabel = document.getElementById('daftarTagihan');

    if (tagihan.length === 0) {
        tabel.innerHTML = `
            <tr>
                <td colspan="8">Belum ada tagihan.</td>
            </tr>
        `;
        return;
    }

    tabel.innerHTML = tagihan.map((item, index) => {
        const namaKategori = kategori.find(
            data => data.id === item.kategoriId
        )?.nama || 'Kategori tidak ditemukan';

        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(item.nama)}</td>
                <td>${escapeHTML(namaKategori)}</td>
                <td>${formatRupiah(item.nominal)}</td>
                <td>${escapeHTML(item.jatuhTempo)}</td>
                <td>${escapeHTML(item.jenis)}</td>
                <td>
                    <span>${item.status === 'nonaktif' ? 'Nonaktif' : 'Aktif'}</span>
                </td>
                <td>
                    <button type="button" onclick="editTagihan('${item.id}')">
                        Edit
                    </button>
                    <button type="button" onclick="hapusTagihan('${item.id}')">
                        Hapus
                    </button>
                    <button type="button" onclick="ubahStatusTagihan('${item.id}')">
                        ${item.status === 'nonaktif' ? 'Aktifkan' : 'Nonaktifkan'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// RESET FORM
function resetForm() {
    document.getElementById('formTagihan').reset();
    document.getElementById('formTagihan').removeAttribute('data-edit-id');

    document.getElementById('tombolSimpan').textContent = 'Tambah Tagihan';
    document.getElementById('tombolBatal').style.display = 'none';
}

// TAMBAH DAN SIMPAN EDIT
document.getElementById('formTagihan').addEventListener('submit', function(event) {
    event.preventDefault();

    const nama = document.getElementById('namaTagihan').value.trim();
    const kategoriId = document.getElementById('kategoriTagihan').value;
    const nominal = Number(document.getElementById('nominalTagihan').value);
    const jatuhTempo = document.getElementById('jatuhTempo').value;
    const jenis = document.getElementById('jenisTagihan').value;

    if (!nama || !kategoriId || nominal <= 0 || !jatuhTempo || !jenis) {
        alert('Lengkapi semua data tagihan dengan benar!');
        return;
    }

    const kategori = ambilData('kategori');

    if (!kategori.some(item => item.id === kategoriId)) {
        alert('Kategori tidak ditemukan. Silakan pilih kategori lain.');
        return;
    }

    const tagihan = ambilData('tagihan');
    const editId = this.getAttribute('data-edit-id');

    if (editId) {
        const index = tagihan.findIndex(item => item.id === editId);

        if (index === -1) {
            alert('Data tagihan tidak ditemukan.');
            resetForm();
            return;
        }

        tagihan[index] = {
            ...tagihan[index],
            nama,
            kategoriId,
            nominal,
            jatuhTempo,
            jenis
        };

        simpanData('tagihan', tagihan);
        alert('Tagihan berhasil diperbarui!');
    } else {
        tagihan.push({
            id: Date.now().toString(),
            nama,
            kategoriId,
            nominal,
            jatuhTempo,
            jenis,
            status: 'aktif',
            statusPembayaran: 'belum'
        });

        simpanData('tagihan', tagihan);
        alert('Tagihan berhasil ditambahkan!');
    }

    resetForm();
    tampilkanTagihan();
});

// EDIT TAGIHAN
function editTagihan(id) {
    const tagihan = ambilData('tagihan');
    const item = tagihan.find(data => data.id === id);

    if (!item) return;

    document.getElementById('namaTagihan').value = item.nama;
    document.getElementById('kategoriTagihan').value = item.kategoriId;
    document.getElementById('nominalTagihan').value = item.nominal;
    document.getElementById('jatuhTempo').value = item.jatuhTempo;
    document.getElementById('jenisTagihan').value = item.jenis;

    document.getElementById('formTagihan').setAttribute('data-edit-id', id);
    document.getElementById('tombolSimpan').textContent = 'Simpan Perubahan';
    document.getElementById('tombolBatal').style.display = 'inline-block';

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}

// HAPUS TAGIHAN
function hapusTagihan(id) {
    const konfirmasi = confirm(
        'Yakin ingin menghapus tagihan ini?'
    );

    if (!konfirmasi) return;

    const tagihan = ambilData('tagihan');
    const dataBaru = tagihan.filter(item => item.id !== id);

    simpanData('tagihan', dataBaru);
    tampilkanTagihan();

    alert('Tagihan berhasil dihapus!');
}

// AKTIF / NONAKTIF
function ubahStatusTagihan(id) {
    const tagihan = ambilData('tagihan');
    const item = tagihan.find(data => data.id === id);

    if (!item) return;

    item.status = item.status === 'nonaktif' ? 'aktif' : 'nonaktif';

    simpanData('tagihan', tagihan);
    tampilkanTagihan();
}

// BATAL EDIT
document.getElementById('tombolBatal').addEventListener('click', resetForm);

// JALANKAN HALAMAN
document.addEventListener('DOMContentLoaded', function() {
    tampilkanPilihanKategori();
    tampilkanTagihan();
});
