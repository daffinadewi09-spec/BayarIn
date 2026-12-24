
document.addEventListener("DOMContentLoaded", async () => {
  const db = window.bayarInSupabase;

  const button = document.getElementById("hubungkanTelegram");
  const codeBox = document.getElementById("telegramCode");
  const message = document.getElementById("telegramMessage");

  if (!db || !button || !codeBox || !message) return;

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Membuat kode...";
    message.textContent = "";
    codeBox.textContent = "";

    try {
      const { data: userData, error: userError } =
        await db.auth.getUser();

      if (userError || !userData.user) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      const { data, error } = await db.rpc(
        "generate_telegram_link_code"
      );

      if (error) throw error;

      codeBox.textContent = data;

      message.textContent =
        "Kirim kode ini ke bot Telegram dengan format:";

    } catch (error) {
      message.textContent =
        "Gagal membuat kode: " + error.message;
    } finally {
      button.disabled = false;
      button.textContent = "Buat Kode Telegram";
    }
  });
});
