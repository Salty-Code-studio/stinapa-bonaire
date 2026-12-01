// Dive map. The list in the page works without this file; this adds search, filters and the map.
(() => {
  const list = document.querySelector("[data-sites]");
  if (!list) return;
  const rows = [...list.querySelectorAll(".site")];
  const tools = document.querySelector("[data-tools]");
  const search = document.getElementById("dm-search");
  const chips = [...document.querySelectorAll(".dm-chip")];
  const count = document.querySelector("[data-count]");
  const empty = document.querySelector("[data-empty]");
  const mapEl = document.getElementById("dm-map");
  const fallback = document.querySelector("[data-fallback]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const total = rows.length;

  let map = null;
  const markers = new Map(); // row id -> marker
  let active = null;

  const byId = new Map(rows.map((r) => [r.dataset.id, r]));

  function setActive(id, opts = {}) {
    if (active) {
      active.classList.remove("is-active");
      const m = markers.get(active.dataset.id);
      if (m && m.getElement()) m.getElement().classList.remove("is-active");
    }
    active = byId.get(id) || null;
    if (!active) return;
    active.classList.add("is-active");
    const m = markers.get(id);
    if (m) {
      if (m.getElement()) m.getElement().classList.add("is-active");
      m.setZIndexOffset(1000);
      if (opts.fly && map) {
        const z = Math.max(map.getZoom(), 15);
        const ll = m.getLatLng();
        if (reduce.matches) map.setView(ll, z);
        else map.flyTo(ll, z, { duration: 0.8 });
      }
    }
    if (opts.scroll) active.scrollIntoView({ block: "start", behavior: reduce.matches ? "auto" : "smooth" });
    try { history.replaceState(null, "", "#" + id); } catch (e) { /* ignore */ }
  }

  // ---------- filters ----------
  const on = () => chips.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.type);

  function applyFilter() {
    const q = (search.value || "").trim().toLowerCase();
    const types = on();
    let shown = 0;
    const visible = [];
    rows.forEach((r) => {
      const t = r.dataset.types.split("|");
      const ok = (!q || r.dataset.q.includes(q)) && types.every((x) => t.includes(x));
      r.hidden = !ok;
      if (ok) { shown++; visible.push(r); }
      const m = markers.get(r.dataset.id);
      if (m && map) {
        if (ok && !map.hasLayer(m)) m.addTo(map);
        if (!ok && map.hasLayer(m)) map.removeLayer(m);
      }
    });
    count.textContent = shown === total ? `${total} of ${total} sites` : `${shown} of ${total} sites`;
    empty.hidden = shown !== 0;
    if (active && active.hidden) { active.classList.remove("is-active"); active = null; }
    if (map && visible.length) fit(visible);
  }

  function fit(vis) {
    const pts = vis.map((r) => [+r.dataset.lat, +r.dataset.lng]);
    map.fitBounds(pts, { padding: [32, 32], maxZoom: 15, animate: !reduce.matches });
  }

  if (tools) {
    tools.hidden = false;
    search.addEventListener("input", applyFilter);
    chips.forEach((b) => b.addEventListener("click", () => {
      b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      applyFilter();
    }));
  }

  // ---------- list ----------
  list.addEventListener("click", (e) => {
    const row = e.target.closest(".site");
    if (!row || e.target.closest("a:not(.site__head)")) return;
    e.preventDefault();
    setActive(row.dataset.id, { fly: true });
  });

  // ---------- map ----------
  if (window.L && mapEl) {
    const L = window.L;
    map = L.map(mapEl, { zoomControl: true, scrollWheelZoom: false, maxZoom: 18, minZoom: 9 });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 18,
      attribution: "Tiles &copy; Esri, Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
    }).addTo(map);
    // Wheel zoom only after the map has focus, so it never traps the page scroll.
    map.on("focus", () => map.scrollWheelZoom.enable());
    map.on("blur", () => map.scrollWheelZoom.disable());

    rows.forEach((r) => {
      const icon = L.divIcon({ className: "closed" in r.dataset ? "dm-pin dm-pin--closed" : "dm-pin", html: "<span></span>", iconSize: [26, 26], iconAnchor: [13, 13] });
      const m = L.marker([+r.dataset.lat, +r.dataset.lng], {
        icon, title: `${r.dataset.num}. ${r.dataset.name}`, keyboard: true, riseOnHover: true,
      }).addTo(map);
      m.bindTooltip(`${r.dataset.num}. ${r.dataset.name}`, { direction: "top", offset: [0, -10] });
      m.on("click", () => setActive(r.dataset.id, { scroll: true }));
      markers.set(r.dataset.id, m);
    });
    mapEl.classList.add("is-ready");
    if (fallback) fallback.hidden = true;
    fit(rows);
    map.invalidateSize();
  }

  // Open on a site if the address names one.
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash && byId.has(hash)) setActive(hash, { fly: true, scroll: true });
})();
