// =====================================
// BAYARIN - AUTHENTICATION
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
  formRegister.addEventListener("submit", function (event) {
    event.preventDefault();

    const nama = document.getElementById("namaRegister").value.trim();
    const email = document.getElementById("emailRegister").value.trim().toLowerCase();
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

    const akun = ambilData("akun");

    if (akun.some((item) => item.email.toLowerCase() === email)) {
      alert("Email sudah terdaftar!");
      return;
    }

    akun.push({
      id: Date.now().toString(),
      nama,
      email,
      password,
    });

    simpanData("akun", akun);

    alert("Registrasi berhasil! Silakan login.");
    window.location.href = "login.html";
  });
}

// =====================================
// LOGIN
// =====================================

const formLogin = document.getElementById("formLogin");

if (formLogin) {
  formLogin.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = document.getElementById("emailLogin").value.trim().toLowerCase();
    const password = document.getElementById("passwordLogin").value;

    const akun = ambilData("akun");

    const pengguna = akun.find((item) => item.email.toLowerCase() === email && item.password === password);

    if (!pengguna) {
      alert("Email atau password salah!");
      return;
    }

    localStorage.setItem(
      "penggunaLogin",
      JSON.stringify({
        id: pengguna.id,
        nama: pengguna.nama,
        email: pengguna.email,
      }),
    );

    window.location.href = "index.html";
  });
}

// =====================================
// LOGOUT
// =====================================

function logout() {
  if (!confirm("Apakah kamu yakin ingin keluar?")) return;

  localStorage.removeItem("penggunaLogin");
  window.location.href = "login.html";
}

// =====================================
// CEK LOGIN DAN SIDEBAR
// =====================================

document.addEventListener("DOMContentLoaded", function () {
  const halaman = window.location.pathname.split("/").pop() || "index.html";
  const halamanPublik = ["login.html", "register.html"];
  const pengguna = ambilPenggunaLogin();

  if (!pengguna && !halamanPublik.includes(halaman)) {
    window.location.replace("login.html");
    return;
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

    document.getElementById("tombolLogout").addEventListener("click", logout);
  }
});
