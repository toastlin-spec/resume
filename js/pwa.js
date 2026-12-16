{
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  if ("serviceWorker" in navigator && location.protocol === "https:" && !inFrame) {
    // 新版 service worker 接手後，提示重新整理以載入新內容
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || document.getElementById("sw-update")) return;
      const n = document.createElement("button");
      n.id = "sw-update"; n.className = "btn"; n.textContent = "有新版本，點此更新";
      n.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:10";
      n.onclick = () => location.reload();
      document.body.appendChild(n);
    });
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  let deferred = null;
  const btn = document.getElementById("install");
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); deferred = e; btn.hidden = false;
  });
  btn.addEventListener("click", async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) {}
    deferred = null; btn.hidden = true;
  });

  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  let seen = false;
  try { seen = localStorage.getItem("ios-hint") === "1"; } catch (e) {}
  const hint = document.getElementById("ios-hint");
  if (iOS && !standalone && !seen && !inFrame) setTimeout(() => hint.hidden = false, 2500);
  document.getElementById("ios-close").addEventListener("click", () => {
    hint.hidden = true;
    try { localStorage.setItem("ios-hint", "1"); } catch (e) {}
  });
}
