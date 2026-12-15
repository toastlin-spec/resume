{
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  if ("serviceWorker" in navigator && location.protocol === "https:" && !inFrame) {
    navigator.serviceWorker.register("sw.js").then(reg => {
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w && w.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) {
            const n = document.createElement("button");
            n.className = "btn"; n.textContent = "有新版本，點此更新";
            n.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:10";
            n.onclick = () => location.reload();
            document.body.appendChild(n);
          }
        });
      });
    }).catch(() => {});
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
