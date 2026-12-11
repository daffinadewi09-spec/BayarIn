
window.OneSignalDeferred = window.OneSignalDeferred || [];

OneSignalDeferred.push(async function (OneSignal) {
  await OneSignal.init({
    appId: "4cc809ad-cd42-498f-99c9-db563cc8a7d3",
    serviceWorkerPath: "/BayarIn/OneSignalSDKWorker.js",
    serviceWorkerParam: {
      scope: "/BayarIn/",
    },
  });

  const db = window.bayarInSupabase;
  if (!db) return;

  async function simpanSubscription() {
    const {
      data: { user },
    } = await db.auth.getUser();

    if (!user) return;

    const subscriptionId = OneSignal.User.PushSubscription.id;
    if (!subscriptionId) return;

    const { error } = await db
      .from("push_subscriptions")
      .upsert(
        {
          user_id: user.id,
          onesignal_subscription_id: subscriptionId,
        },
        { onConflict: "onesignal_subscription_id" }
      );

    if (error) {
      console.error("Subscription gagal disimpan:", error);
    } else {
      console.log("Subscription berhasil disimpan.");
    }
  }

  await simpanSubscription();

  OneSignal.User.PushSubscription.addEventListener(
    "change",
    simpanSubscription
  );
});
