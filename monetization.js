// Ads (AdMob) and one-time purchase (RevenueCat) for the native Android app.
// In a normal browser everything below falls back to the demo behavior.
const Monet = (() => {
  const cfg = {
    // Google's public TEST ids. Replace with your own before release.
    bannerId: "ca-app-pub-3940256099942544/6300978111",
    testingAds: true,                 // set to false for release
    revenueCatKey: "goog_REPLACE_WITH_REVENUECAT_PUBLIC_KEY",
    entitlement: "pro"
  };
  const P = (window.Capacitor && window.Capacitor.Plugins) || {};
  const native = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  let adsOn = false;

  async function showAds() {
    if (!native || !P.AdMob || adsOn) return;
    try {
      await P.AdMob.showBanner({ adId: cfg.bannerId, adSize: "ADAPTIVE_BANNER", position: "BOTTOM_CENTER", margin: 0, isTesting: cfg.testingAds });
      adsOn = true;
    } catch (e) { console.warn("Ad error", e); }
  }
  async function hideAds() {
    if (!native || !P.AdMob) return;
    try { await P.AdMob.removeBanner(); adsOn = false; } catch (e) {}
  }
  const isPro = info => !!(info && info.entitlements && info.entitlements.active && info.entitlements.active[cfg.entitlement]);

  // Returns true if the person already owns Pro. Shows the banner if not.
  async function init(alreadyPro) {
    if (!native) return false;
    document.documentElement.classList.add("native");
    let pro = false;
    try {
      await P.Purchases.configure({ apiKey: cfg.revenueCatKey });
      const { customerInfo } = await P.Purchases.getCustomerInfo();
      pro = isPro(customerInfo);
    } catch (e) { console.warn("Purchases error", e); pro = alreadyPro(); }
    try {
      await P.AdMob.initialize({ initializeForTesting: cfg.testingAds });
      if (!pro) await showAds();
    } catch (e) { console.warn("AdMob init error", e); }
    return pro;
  }
  async function buy() {
    if (!native) return true;                        // browser demo
    try {
      const offerings = await P.Purchases.getOfferings();
      const pkg = offerings.current && offerings.current.availablePackages[0];
      if (!pkg) return false;
      const { customerInfo } = await P.Purchases.purchasePackage({ aPackage: pkg });
      return isPro(customerInfo);
    } catch (e) { return false; }                    // cancelled or failed
  }
  async function restore() {
    if (!native) return false;
    try { const { customerInfo } = await P.Purchases.restorePurchases(); return isPro(customerInfo); }
    catch (e) { return false; }
  }
  return { native, init, buy, restore, showAds, hideAds };
})();
