// STINAPA concept site. Everything works without this file; it only adds state.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Bonaire runs on UTC-4 all year, no daylight saving.
  const bonaireNow = () => {
    const d = new Date();
    return new Date(d.getTime() + d.getTimezoneOffset() * 60000 - 4 * 3600000);
  };

  // Menu
  const btn = $(".menu-btn");
  const nav = $("#site-nav");
  if (btn && nav) {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        btn.focus();
      }
    });
  }

  // Nature fee checker
  const form = $("[data-checker]");
  if (form) {
    const verdict = $(".verdict", form);
    const amount = $("[data-amount]", form);
    const why = $("[data-why]", form);
    const pay = $("[data-paybtn]", form);
    const dive = $("[data-dive]", form);
    const val = (n) => (form.querySelector(`input[name="${n}"]:checked`) || {}).value;
    const update = () => {
      const live = val("live"), age = val("age"), how = val("how"), dives = val("dive");
      dive.hidden = age !== "kid";
      let key = "full";
      if (live === "dc") key = "res";
      else if (age === "kid" && dives !== "yes") key = "kid";
      else if (how === "cruise") key = "cruise";
      const [a, w] = verdict.dataset[key].split("|");
      amount.textContent = a;
      why.textContent = w;
      pay.hidden = key === "res" || key === "kid";
    };
    form.addEventListener("change", update);
    update();
  }

  // Washington Slagbaai: open Tue to Sun 8:00 to 17:00, last entry 14:30
  const park = $("[data-park]");
  if (park) {
    const now = bonaireNow();
    const dow = now.getDay();
    const mins = now.getHours() * 60 + now.getMinutes();
    const tag = $("[data-park-tag]", park);
    const line = $("[data-park-line]", park);
    const L = park.dataset;
    const row = $(`tr[data-dow="${dow}"]`, park);
    if (row) row.setAttribute("aria-current", "date");
    if (dow === 1) {
      tag.textContent = L.lMonday; tag.className = "tag tag--out";
      line.textContent = `${L.lOpens} 8:00`;
    } else if (mins >= 480 && mins < 1020) {
      tag.textContent = L.lOpen; tag.className = "tag tag--in";
      line.textContent = mins < 870 ? L.lUntil : L.lAfter;
    } else {
      tag.textContent = L.lClosed; tag.className = "tag tag--out";
      line.textContent = `${L.lOpens} 8:00`;
    }
  }

  // Seasons that open and close by date (MM-DD,MM-DD, may wrap the year)
  $$("[data-season]").forEach((el) => {
    const [from, to] = el.dataset.season.split(",");
    const [o, c] = (el.dataset.labels || "Open|Closed").split("|");
    const n = bonaireNow();
    const md = `${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
    const open = from <= to ? md >= from && md <= to : md >= from || md <= to;
    el.textContent = open ? o : c;
    el.className = `tag ${open ? "tag--in" : "tag--out"}`;
  });

  // Question helper: filters the answers as you type, hands off to a person when nothing fits
  const ask = $("[data-ask]");
  if (ask) {
    const list = $("[data-qa]");
    const empty = $("[data-qa-empty]");
    const wa = $("[data-wa]", empty);
    const items = $$("details", list);
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    // Words that say nothing about the topic, in English, Papiamentu and Dutch
    const STOP = new Set("over under near can the and you your are for with what when where how who why does need have there this that from into allowed about any get bring take will would should could much many more less lot also just been was were may might its it's our ken kiko kon unda ki ora ta mester por tin bo mi nan nos e un di den ku pa riba aki einan of het een wat wie hoe waar wanneer mag kan moet ik je jij u we zijn bij voor met van naar ook".split(" "));
    const index = items.map((d) => norm(d.dataset.kw + " " + d.querySelector("summary").textContent).split(/[^a-z0-9]+/).filter(Boolean));
    const matches = (kws, w) => kws.some((k) => k === w || (w.length >= 4 && k.startsWith(w)) || (k.length >= 4 && w.startsWith(k)));
    ask.addEventListener("input", () => {
      const words = norm(ask.value).replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
      const scores = index.map((kws) => words.filter((w) => matches(kws, w)).length);
      const best = Math.max(0, ...scores);
      let shown = 0;
      items.forEach((d, i) => {
        const hit = !ask.value.trim() || (best > 0 && scores[i] === best);
        d.hidden = !hit;
        if (hit) shown++;
        d.open = words.length > 0 && hit && shown === 1;
      });
      empty.hidden = shown > 0;
      wa.href = "https://wa.me/5997778444?text=" + encodeURIComponent(ask.value);
    });
  }
})();
