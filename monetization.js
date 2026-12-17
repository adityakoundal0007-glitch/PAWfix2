const Monet = (() => {
  const cfg = {
    bannerId: "ca-app-pub-3940256099942544/6300978111",
    testingAds: true,
    revenueCatKey: "goog_REPLACE_WITH_REVENUECAT_PUBLIC_KEY",
    entitlement: "pro",
    debug: true
  };
  const plugins = () => (window.Capacitor && window.Capacitor.Plugins) || {};
  const native = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  let adsOn = false, box = null;
  function log(m) {
    console.log(m);
    if (!cfg.debug || !native) return;
    if (!box) {
      box = document.createElement("div");
      box.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99;background:#000c;color:#0f0;font:11px monospace;padding:4px 6px;max-height:30vh;overflow:auto;white-space:pre-wrap";
      document.body.appendChild(box);
    }
    box.textContent += m + "\n";
  }
  const err = e => (e && e.message) || JSON.stringify(e);

  async function showAds() {
    if (!native || adsOn) return;
    const P = plugins();
    if (!P.AdMob) { log("AdMob plugin missing"); return; }
    try {
      P.AdMob.addListener("bannerAdLoaded", () => log("banner loaded"));
      P.AdMob.addListener("bannerAdFailedToLoad", e => log("banner failed: " + err(e)));
      await P.AdMob.showBanner({ adId: cfg.bannerId, adSize: "ADAPTIVE_BANNER", position: "BOTTOM_CENTER", margin: 0, isTesting: cfg.testingAds });
      adsOn = true;
      log("showBanner called");
    } catch (e) { log("ad error: " + err(e)); }
  }
  async function hideAds() {
    const P = plugins();
    if (!native || !P.AdMob) return;
    try { await P.AdMob.removeBanner(); adsOn = false; } catch (e) {}
  }
  const isPro = info => !!(info && info.entitlements && info.entitlements.active && info.entitlements.active[cfg.entitlement]);

  async function init(alreadyPro) {
    if (!native) return false;
    document.documentElement.classList.add("native");
    const P = plugins();
    log("plugins: " + Object.keys(P).join(", "));
    let pro = false;
    try {
      await P.Purchases.configure({ apiKey: cfg.revenueCatKey });
      const { customerInfo } = await P.Purchases.getCustomerInfo();
      pro = isPro(customerInfo);
    } catch (e) { log("purchases: " + err(e)); pro = alreadyPro(); }
    try {
      await P.AdMob.initialize({ initializeForTesting: cfg.testingAds });
      log("admob initialized");
      if (!pro) await showAds();
    } catch (e) { log("admob init: " + err(e)); }
    return pro;
  }
  async function buy() {
    if (!native) return true;
    try {
      const P = plugins();
      const offerings = await P.Purchases.getOfferings();
      const pkg = offerings.current && offerings.current.availablePackages[0];
      if (!pkg) return false;
      const { customerInfo } = await P.Purchases.purchasePackage({ aPackage: pkg });
      return isPro(customerInfo);
    } catch (e) { return false; }
  }
  async function restore() {
    if (!native) return false;
    try { const { customerInfo } = await plugins().Purchases.restorePurchases(); return isPro(customerInfo); }
    catch (e) { return false; }
  }
  return { native, init, buy, restore, showAds, hideAds };
})();
