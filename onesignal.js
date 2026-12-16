
// =====================================
// BAYARIN - ONESIGNAL INITIALIZATION
// =====================================

// Mencegah file ini menjalankan init berulang
if (!window.__bayarInOneSignalInitStarted) {
  window.__bayarInOneSignalInitStarted = true;

  window.OneSignalDeferred = window.OneSignalDeferred || [];

  OneSignalDeferred.push(async function (OneSignal) {
    try {
      await OneSignal.init({
        appId: "4cc809ad-cd42-498f-99c9-db563cc8a7d3",
        serviceWorkerPath: "/BayarIn/OneSignalSDKWorker.js",
        serviceWorkerParam: {
          scope: "/BayarIn/",
        },
      });

      console.log("OneSignal berhasil diinisialisasi.");
    } catch (error) {
      if (
        error.message &&
        error.message.toLowerCase().includes("already initialized")
      ) {
        console.warn("OneSignal sudah aktif, init dilewati.");
      } else {
        console.error("OneSignal gagal diinisialisasi:", error);
        return;
      }
    }

    // =====================================
    // SIMPAN SUBSCRIPTION KE SUPABASE
    // =====================================

    const db = window.bayarInSupabase;
    if (!db) return;

    async function simpanSubscription() {
      try {
        const {
          data: { user },
          error: userError,
        } = await db.auth.getUser();

        if (userError || !user) return;

        const subscriptionId = OneSignal.User.PushSubscription.id;

        if (!subscriptionId) return;

        const { error } = await db
          .from("push_subscriptions")
          .upsert(
            {
              user_id: user.id,
              onesignal_subscription_id: subscriptionId,
            },
            {
              onConflict: "onesignal_subscription_id",
            }
          );

        if (error) {
          console.error("Subscription gagal disimpan:", error);
        } else {
          console.log("Subscription berhasil disimpan.");
        }
      } catch (error) {
        console.error("Gagal menyimpan subscription:", error);
      }
    }

    await simpanSubscription();

    OneSignal.User.PushSubscription.addEventListener(
      "change",
      simpanSubscription
    );
  });
}
