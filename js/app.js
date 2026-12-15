{
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  document.documentElement.classList.replace("nojs", "js");
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  let email = "";

  const ym = s => { const [y, m] = String(s).split("/").map(Number); return y + ((m || 1) - 1) / 12; };

  function render(d) {
    $("#h-name").textContent = d.name;
    $("#h-title").textContent = d.title;
    $("#h-tagline").textContent = d.tagline;
    if (d.headline) {
      let html = esc(d.headline);
      (d.headlineMark || []).forEach(m => { const e = esc(m); html = html.split(e).join(`<mark>${e}</mark>`); });
      $("#h-pitch").innerHTML = html;
    } else $("#h-pitch").hidden = true;
    if (d.status && d.status.show) { $("#h-status-t").textContent = d.status.text; $("#h-status").hidden = false; }
    $("#h-now").textContent = "現職：" + d.current;
    $("#loc").textContent = d.location;
    email = d.email.u + "@" + d.email.d;

    $("#figures").innerHTML = d.figures.map(f => {
      const m = String(f.n).match(/^(\D*)(\d+)(\D*)$/);
      const b = m ? `${m[1].trim() ? `<small>${esc(m[1].trim())}</small>` : ""}<span class="cnt" data-to="${m[2]}">${m[2]}</span>${m[3].trim() ? `<small>${esc(m[3].trim())}</small>` : ""}` : esc(f.n);
      return `<li class="reveal"><b>${b}</b><i>${esc(f.u)}</i><span>${esc(f.l)}</span></li>`;
    }).join("");

    $("#about-text").innerHTML = d.about.map(p => `<p>${esc(p)}</p>`).join("");
    const s = d.seeking;
    $("#seek").innerHTML = [["職務", s.role], ["地點", s.area], ["產業", s.industry], ["到職", s.start]]
      .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");

    $("#skill-list").innerHTML = d.skills.map(k =>
      `<div class="skill"><h3>${esc(k.t)}</h3><p>${esc(k.d)}</p></div>`).join("");

    // 代表成果
    const workIdx = t => d.projects.findIndex(p => p.t === t);
    const val = v => v === null || v === undefined || v === "" ? `<span class="todo">待補</span>` : esc(v);
    let todo = 0;
    $("#case-list").innerHTML = (d.cases || []).map((c, i) => {
      const ms = (c.metrics || []).map(m => {
        if (m.single) { if (m.after == null) todo++; return `<div class="metric"><span>${esc(m.l)}</span><div class="vals"><b class="after">${val(m.after)}</b><small>${esc(m.u)}</small></div></div>`; }
        if (m.before == null) todo++; if (m.after == null) todo++;
        return `<div class="metric"><span>${esc(m.l)}（前 → 後）</span><div class="vals">${val(m.before)}<span class="arrow" aria-label="改善為">→</span><b class="after">${val(m.after)}</b><small>${esc(m.u)}</small></div></div>`;
      }).join("");
      const wi = c.work ? workIdx(c.work) : -1;
      return `<article class="case reveal" id="${esc(c.id)}">
        <div class="case-top"><span class="case-k">案例 ${i + 1}・${esc(c.k)}</span><h3>${esc(c.t)}</h3><p class="org">${esc(c.org)}</p></div>
        <div class="case-body">
          <div><h4>問題</h4><p>${esc(c.problem)}</p></div>
          <div><h4>我怎麼做</h4><ul>${c.action.map(a => `<li>${esc(a)}</li>`).join("")}</ul></div>
          ${ms ? `<div class="metrics"><h4>成果</h4>${ms}</div>` : ""}
          ${wi >= 0 ? `<a class="more" href="#w-${wi}" data-flash="w-${wi}">看這個作品 →</a>` : ""}
        </div></article>`;
    }).join("");
    $("#cases-draft").hidden = todo === 0;
    if (!(d.cases || []).length) $("#cases").hidden = true;

    // 職缺對照
    if (d.fit) {
      $("#fit-lead").textContent = d.fit.lead;
      $("#fit-list").innerHTML = d.fit.rows.map((r, i) => `
        <div class="fit-row reveal">
          <div class="fit-need"><span class="n">${String(i + 1).padStart(2, "0")}</span><span>${esc(r.need)}</span></div>
          <div class="fit-has">${r.has.map(h => {
            const href = h.to === "certs" ? "#certs" : "#" + h.to;
            return `<a class="chip" href="${esc(href)}" data-to="${esc(h.to)}"${h.g ? ` data-g="${esc(h.g)}"` : ""}${h.to.startsWith("case-") ? ` data-flash="${esc(h.to)}"` : ""}>${esc(h.t)}</a>`;
          }).join("")}</div>
        </div>`).join("");
    } else $("#fit").hidden = true;

    // 互動職涯時間軸
    const now = new Date(), nowY = now.getFullYear() + now.getMonth() / 12;
    const start = 2005, span = nowY - start, pos = y => ((y - start) / span * 100).toFixed(2);
    const slot = Object.fromEntries((d.expCats || []).map(c => [c.k, c.s]));
    const segs = d.experience.map((j, i) => {
      const a = ym(j.from), b = j.to === "現職" ? nowY : ym(j.to);
      return {i, j, a, b, w: (b - a) / span * 100};
    });
    const certsY = d.certs.flatMap(g => g.items.filter(c => c.y).map(c => ({...c, g: g.g, other: !!g.other})));
    const byYear = {};
    certsY.filter(c => c.y >= start).forEach(c => (byYear[c.y] = byYear[c.y] || []).push(c));
    const early = certsY.filter(c => c.y < start);
    const ticks = [2005, 2010, 2015, 2020, 2025].filter(y => y <= nowY);
    $("#tl-inner").innerHTML = `
      <div class="tl-labels">${segs.filter(s => s.w > 7).map(s => `<span style="left:${pos(s.a)}%">${esc(s.j.short)}<em>${esc(s.j.from)}</em><em>– ${esc(s.j.to)}</em></span>`).join("")}</div>
      <div class="tl-bar">${segs.map(s => `<button class="tl-seg s${slot[s.j.cat] ?? 0}${s.i === 0 ? " cur" : ""}" style="left:${pos(s.a)}%;width:${s.w.toFixed(2)}%" data-job="${s.i}" aria-label="${esc(s.j.co)}，${esc(s.j.from)} 到 ${esc(s.j.to)}"></button>`).join("")}</div>
      <div class="tl-axis">${ticks.map(y => `<span style="left:${pos(y)}%">${y}</span>`).join("")}</div>
      <div class="tl-certs">${Object.keys(byYear).map(y => `<button class="tl-yr" style="left:${pos(+y + .5)}%" data-y="${y}" aria-label="${y} 年取得 ${byYear[y].length} 張證照">${byYear[y].map(c => `<i class="${c.other ? "o" : ""}"></i>`).join("")}</button>`).join("")}</div>`;
    const cats = (d.expCats || []).filter(c => d.experience.some(j => j.cat === c.k));
    $("#tl-legend").innerHTML = cats.map(c => `<span><i class="sw s${c.s}"></i>${esc(c.k)}</span>`).join("") +
      `<span><i class="dot"></i>工安相關技術士證</span><span><i class="dot o"></i>其他技術士證</span>`;
    const tlInfo = $("#tl-info");
    const tlDefault = early.length ? `更早取得：${early.map(c => `${c.y} ${c.t}`).join("、")}。` : "";
    tlInfo.textContent = tlDefault;
    const showSeg = i => { const j = d.experience[i]; tlInfo.innerHTML = `<b>${esc(j.from)} – ${esc(j.to)}｜${esc(j.co)}</b>　${esc(j.role)}・${esc(j.cat)}`; };
    const showYear = y => { tlInfo.innerHTML = `<b>${esc(y)} 年</b>　${byYear[y].map(c => esc(c.t)).join("、")}`; };
    const tl = $("#tl");
    tl.addEventListener("mouseover", e => { const s = e.target.closest(".tl-seg"), y = e.target.closest(".tl-yr"); if (s) showSeg(+s.dataset.job); if (y) showYear(y.dataset.y); });
    tl.addEventListener("focusin", e => { const s = e.target.closest(".tl-seg"), y = e.target.closest(".tl-yr"); if (s) showSeg(+s.dataset.job); if (y) showYear(y.dataset.y); });
    tl.addEventListener("click", e => {
      const s = e.target.closest(".tl-seg"), y = e.target.closest(".tl-yr");
      if (y) { showYear(y.dataset.y); return; }
      if (!s) return;
      showSeg(+s.dataset.job);
      const job = document.getElementById("job-" + s.dataset.job);
      if (job) { job.open = true; job.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start"}); job.classList.add("flash"); setTimeout(() => job.classList.remove("flash"), 1800); }
    });

    $("#exp-list").innerHTML = d.experience.map((j, i) => `
      <details class="job" id="job-${i}"${i < 3 ? " open" : ""}>
        <summary>
          <span class="when">${esc(j.from)} – ${esc(j.to)}</span>
          <span class="who"><b>${esc(j.role)}</b><span>${esc(j.co)}｜${esc(j.ind)}｜${esc(j.place)}</span></span>
          <span class="tog" aria-hidden="true">+</span>
        </summary>
        <ul>${j.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
      </details>`).join("");

    $("#work-draft").hidden = d.projects.every(p => p.shot);
    $("#work-list").innerHTML = d.projects.map((p, i) => `
      <article class="card reveal" id="w-${i}">
        <div class="stage${p.demo ? " is-demo" : ""}">
          ${p.shot && p.shotType === "laptop"
            ? `<div class="laptop"><div class="bar" aria-hidden="true"><i></i><i></i><i></i></div>
                 <img src="${esc(p.shot)}" alt="${esc(p.t)}的畫面（個資已遮蔽）" loading="lazy" width="${+p.shotW || 880}" height="${+p.shotH || 600}"></div>`
            : `<div class="phone">
            ${p.shot ? `<img src="${esc(p.shot)}" alt="${esc(p.t)}的畫面（個資已遮蔽）" loading="lazy" width="${+p.shotW || 270}" height="${+p.shotH || 480}">`
              : `<div class="skel" aria-hidden="true"><b></b><i class="w8"></i><i class="w6"></i><span></span><i class="w9"></i><i class="w5"></i><span class="half"></span><i class="w7"></i></div>`}
          </div>`}
          ${p.shot ? "" : `<span class="todo shot-todo">待補截圖</span>`}
        </div>
        <h3>${esc(p.t)}</h3>
        <p>${esc(p.d)}</p>
        ${p.url ? `<a class="go" href="${esc(p.url)}" target="_blank" rel="noopener">開啟試用 ↗</a>`
                : `<span class="demo">需登入・面談時現場展示</span>`}
      </article>`).join("");

    // certs
    const everything = d.certs.flatMap(g => g.items.map(c => ({...c, g: g.g})));
    const tech = everything.filter(c => c.tech).length;
    const coreGroups = d.certs.filter(g => !g.other), otherGroups = d.certs.filter(g => g.other);
    const all = coreGroups.flatMap(g => g.items.map(c => ({...c, g: g.g})));
    $("#cert-sum").innerHTML = `<span class="big">${tech}</span> 張技術士證，連同專責、管理與操作資格共 <span class="big">${everything.length}</span> 項。` +
      (otherGroups.length ? `下方先列與工安相關的 ${all.length} 項。` : "");
    const certLi = c => `
        <li><span class="t"><span class="g">${esc(c.g)}</span>${esc(c.t)}${c.note ? `<small>${esc(c.note)}</small>` : ""}</span>
        <span class="y">${c.y ? esc(c.y) : ""}</span></li>`;
    $("#cert-other").innerHTML = otherGroups.map(g => `
      <details class="other"><summary><span>其他技能：${esc(g.g)} <small>${g.items.length} 張，與工安職務無直接關係</small></span></summary>
      <ul class="certs">${g.items.map(c => certLi({...c, g: g.g})).join("")}</ul></details>`).join("");
    const groups = ["全部", ...coreGroups.map(g => g.g)];
    const cmapGroups = [...coreGroups, ...otherGroups];
    $("#cmap-rows").innerHTML = cmapGroups.map(g => `
      <button class="cmap-row${g.other ? " other-row" : ""}" data-cg="${esc(g.g)}"${g.other ? ' data-other="1"' : ""}>
        <span class="cmap-l">${esc(g.other ? "其他技能・" + g.g : g.g)}</span>
        <span class="cmap-u">${g.items.map(c => `<i class="sq${c.tech ? " t" : ""}" title="${esc(c.t)}"></i>`).join("")}</span>
        <span class="cmap-n">${g.items.length}</span>
      </button>`).join("");
    let cur = "全部";
    try { cur = localStorage.getItem("cert-tab") || "全部"; } catch (e) {}
    if (!groups.includes(cur)) cur = "全部";
    const drawTabs = () => {
      $("#cert-tabs").innerHTML = groups.map((g, i) => {
        const n = g === "全部" ? all.length : all.filter(c => c.g === g).length;
        return `<button class="tab" role="tab" id="tab-${i}" data-g="${esc(g)}" aria-selected="${g === cur}">${esc(g)}<small>${n}</small></button>`;
      }).join("");
    };
    const drawCerts = (printAll) => {
      const list = printAll || cur === "全部" ? all : all.filter(c => c.g === cur);
      $("#cert-list").innerHTML = list.map(certLi).join("");
    };
    drawTabs(); drawCerts();
    const setTab = g => { if (!groups.includes(g)) return; cur = g; try { localStorage.setItem("cert-tab", cur); } catch (e) {} drawTabs(); drawCerts(); };
    const flash = id => { const el = document.getElementById(id); if (!el) return; el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1800); };
    const cmapInfo = $("#cmap-info");
    const cmapShow = r => { const g = d.certs.find(x => x.g === r.dataset.cg); if (!g) return;
      const t = g.items.filter(c => c.tech).length;
      cmapInfo.innerHTML = `<b>${esc(g.g)}・${g.items.length} 項</b>　${t ? `技術士證 ${t} 張` : ""}${t && t < g.items.length ? "、" : ""}${g.items.length - t ? `其他資格 ${g.items.length - t} 項` : ""}`; };
    $("#cmap-rows").addEventListener("mouseover", e => { const r = e.target.closest(".cmap-row"); if (r) cmapShow(r); });
    $("#cmap-rows").addEventListener("focusin", e => { const r = e.target.closest(".cmap-row"); if (r) cmapShow(r); });
    $("#cmap-rows").addEventListener("click", e => {
      const r = e.target.closest(".cmap-row"); if (!r) return; cmapShow(r);
      if (r.dataset.other) { const o = document.querySelector("#cert-other details"); if (o) { o.open = true; o.scrollIntoView({block: "nearest"}); } return; }
      setTab(r.dataset.cg); $("#cert-tabs").scrollIntoView({block: "nearest"});
    });
    document.addEventListener("click", e => {
      const a = e.target.closest("a[data-g],a[data-flash]"); if (!a) return;
      if (a.dataset.g) setTab(a.dataset.g);
      if (a.dataset.flash) flash(a.dataset.flash);
    });
    $("#cert-tabs").addEventListener("click", e => {
      const b = e.target.closest(".tab"); if (!b) return;
      cur = b.dataset.g;
      try { localStorage.setItem("cert-tab", cur); } catch (e) {}
      drawTabs(); drawCerts();
    });

    $("#edu-list").innerHTML = d.education.map(e =>
      `<div><b>${esc(e.s)}</b><span>${esc(e.d)}｜${esc(e.from)}–${esc(e.to)}</span></div>`).join("") +
      `<div><b>語言</b><span>${esc(d.languages)}</span></div>`;

    window.addEventListener("beforeprint", () => {
      document.querySelectorAll("details").forEach(x => x.open = true);
      drawCerts(true); showMail();
    });
    window.addEventListener("afterprint", () => drawCerts());
  }

  function countUp(root) {
    root.querySelectorAll(".cnt").forEach(el => {
      const to = +el.dataset.to, t0 = performance.now(), dur = 1100;
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
      el.textContent = "0"; requestAnimationFrame(step);
    });
  }
  function observe() {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const figs = $("#figures");
    if (figs && !reduce && "IntersectionObserver" in window) {
      const fio = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { countUp(figs); fio.disconnect(); } }, { threshold: .4 });
      fio.observe(figs);
    }
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window) || reduce) { items.forEach(x => x.classList.add("in")); }
    else {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
      items.forEach(x => io.observe(x));
    }
    if (!("IntersectionObserver" in window)) return;
    const links = [...document.querySelectorAll(".top nav a")];
    const nav = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(l => {
        const on = l.getAttribute("href") === "#" + en.target.id;
        l.classList.toggle("on", on);
        if (on && l.scrollIntoView) { const n = l.parentElement; n.scrollLeft = l.offsetLeft - n.clientWidth / 2 + l.clientWidth / 2; }
      });
    }), { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(sec => nav.observe(sec));
  }
  window.addEventListener("beforeprint", () => document.querySelectorAll(".reveal").forEach(x => x.classList.add("in")));

  function showMail() {
    if (!email) return;
    const a = $("#mail-link");
    a.textContent = email; a.href = "mailto:" + email;
    $("#mail-box").hidden = false; $("#mail-show").hidden = true;
  }
  $("#mail-show").addEventListener("click", showMail);
  $("#mail-copy").addEventListener("click", async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(email); b.textContent = "已複製"; }
    catch (err) { b.textContent = "請長按選取"; }
    setTimeout(() => b.textContent = "複製", 1600);
  });

  $("#print").addEventListener("click", () => {
    if (inFrame) { $("#print-note").hidden = false; return; }
    try { window.print(); } catch (e) { $("#print-note").hidden = false; }
  });

  fetch("data/resume.json")
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { render(d); observe(); })
    .catch(() => { $("#h-tagline").textContent = "資料載入失敗，請重新整理頁面。"; });
}
