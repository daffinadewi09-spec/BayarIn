
// =====================================
// BAYARIN - SUPABASE AUTHENTICATION
// =====================================

const db = window.bayarInSupabase;

// =====================================
// DATA PENGGUNA
// =====================================

function ambilData(nama) {
  try {
    const data = JSON.parse(localStorage.getItem(nama));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function simpanData(nama, data) {
  localStorage.setItem(nama, JSON.stringify(data));
}

function ambilPenggunaLogin() {
  try {
    return JSON.parse(localStorage.getItem("penggunaLogin"));
  } catch {
    return null;
  }
}

function simpanPenggunaLogin(user) {
  const pengguna = {
    id: user.id,
    nama:
      user.user_metadata?.nama ||
      user.user_metadata?.full_name ||
      user.email,
    email: user.email,
  };

  localStorage.setItem("penggunaLogin", JSON.stringify(pengguna));
  return pengguna;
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

// =====================================
// REGISTRASI
// =====================================

const formRegister = document.getElementById("formRegister");

if (formRegister) {
  formRegister.addEventListener("submit", async function (event) {
    event.preventDefault();

    const tombol = formRegister.querySelector('button[type="submit"]');

    const nama = document.getElementById("namaRegister").value.trim();
    const email = document
      .getElementById("emailRegister")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("passwordRegister").value;
    const konfirmasi = document.getElementById("konfirmasiPassword").value;

    if (password.length < 6) {
      alert("Password minimal 6 karakter!");
      return;
    }

    if (password !== konfirmasi) {
      alert("Konfirmasi password tidak cocok!");
      return;
    }

    tombol.disabled = true;
    tombol.textContent = "Memproses...";

    try {
      const { data, error } = await db.auth.signUp({
        email,
        password,
        options: {
          data: {
            nama: nama,
            full_name: nama,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        simpanPenggunaLogin(data.user);
        alert("Registrasi berhasil!");
        window.location.href = "index.html";
      } else {
        alert(
          "Registrasi berhasil! Silakan cek email untuk verifikasi akun sebelum login.",
        );
        window.location.href = "login.html";
      }
    } catch (error) {
      alert("Registrasi gagal: " + error.message);
    } finally {
      tombol.disabled = false;
      tombol.textContent = "Daftar Sekarang";
    }
  });
}

// =====================================
// LOGIN
// =====================================

const formLogin = document.getElementById("formLogin");

if (formLogin) {
  formLogin.addEventListener("submit", async function (event) {
    event.preventDefault();

    const tombol = formLogin.querySelector('button[type="submit"]');

    const email = document
      .getElementById("emailLogin")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("passwordLogin").value;

    tombol.disabled = true;
    tombol.textContent = "Memproses...";

    try {
      const { data, error } = await db.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      simpanPenggunaLogin(data.user);

      alert("Login berhasil!");
      window.location.href = "index.html";
    } catch (error) {
      alert("Login gagal: " + error.message);
    } finally {
      tombol.disabled = false;
      tombol.textContent = "Masuk ke BayarIn";
    }
  });
}

// =====================================
// LOGOUT
// =====================================

async function logout() {
  if (!confirm("Apakah kamu yakin ingin keluar?")) return;

  const { error } = await db.auth.signOut();

  if (error) {
    alert("Gagal logout: " + error.message);
    return;
  }

  localStorage.removeItem("penggunaLogin");
  window.location.href = "login.html";
}

// =====================================
// CEK LOGIN DAN SIDEBAR
// =====================================

document.addEventListener("DOMContentLoaded", async function () {
  const halaman =
    window.location.pathname.split("/").pop() || "index.html";

  const halamanPublik = ["login.html", "register.html"];

  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    const session = data.session;
    const pengguna = session
      ? simpanPenggunaLogin(session.user)
      : null;

    if (!pengguna) {
      localStorage.removeItem("penggunaLogin");

      if (!halamanPublik.includes(halaman)) {
        window.location.replace("login.html");
        return;
      }
    }

    if (pengguna && halamanPublik.includes(halaman)) {
      window.location.replace("index.html");
      return;
    }

    if (!pengguna) return;

    const footer = document.querySelector(".sidebar-footer");

    if (footer) {
      footer.innerHTML = `
        <div class="user-info">
          <p>Login sebagai</p>
          <strong>${escapeHTML(pengguna.nama)}</strong>
        </div>
        <button type="button" id="tombolLogout" class="btn-logout">
          Keluar
        </button>
        <p>BayarIn v1.0</p>
      `;

      document
        .getElementById("tombolLogout")
        .addEventListener("click", logout);
    }
  } catch (error) {
    console.error("Pemeriksaan login gagal:", error);
    alert("Tidak dapat menghubungi Supabase. Periksa koneksi internet.");
  }
});
