// Peligro por inundación en Saltillo, Ramos Arizpe y Arteaga (tormentas de 10, 50 y 100 años).
// Sitio estático: todo corre en el navegador.
(() => {
  const ESTILO_MAPA = "https://tiles.openfreemap.org/styles/positron";
  const INICIO = { center: [-100.975, 25.475], zoom: 11.2 };
  const TRS = ["10", "50", "100"];
  const CORTES = [1, 2.5, 5, 10, 20];
  const COLORES = ["#f2f0f7", "#dadaeb", "#bcbddc", "#9e9ac8", "#756bb1", "#54278f"];
  const ETIQUETAS = ["<1", "1–2.5", "2.5–5", "5–10", "10–20", "≥20"];
  const OPACIDAD_CP = ["interpolate", ["linear"], ["zoom"], 9, 0, 10.5, 0.55];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 1) => (n == null || isNaN(n) ? "–" : Number(n).toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const pasos = (prop) => ["step", ["coalesce", ["get", prop], 0], COLORES[0], ...CORTES.flatMap((c, i) => [c, COLORES[i + 1]])];
  const angosta = () => window.matchMedia("(max-width: 820px)").matches;
  const lista = (s) => String(s || "").split(";").map((x) => x.trim()).filter(Boolean);

  $("escala").innerHTML = COLORES.map((c, i) => `<div><i style="background:${c};border:1px solid #d9d6e6"></i>${ETIQUETAS[i]}</div>`).join("");

  async function estiloBase() {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(ESTILO_MAPA, { signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error(r.status);
      return { estilo: await r.json(), ok: true };
    } catch (e) {
      return { estilo: { version: 8, sources: {}, layers: [{ id: "fondo", type: "background", paint: { "background-color": "#eef1ec" } }] }, ok: false };
    }
  }
  const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });

  function bbox(geom) {
    let b = [Infinity, Infinity, -Infinity, -Infinity];
    const recorre = (c) => {
      if (typeof c[0] === "number") { b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])]; return; }
      c.forEach(recorre);
    };
    recorre(geom.coordinates);
    return [[b[0], b[1]], [b[2], b[3]]];
  }

  async function iniciar() {
    const [{ estilo, ok }, capas, cp, urb, mun, hond] = await Promise.all([
      estiloBase(), json("data/capas.json"), json("data/codigos_postales.geojson"),
      json("data/localidades_urbanas.geojson"), json("data/municipios.geojson"), json("data/hondonadas.geojson"),
    ]);

    // Estado: tormenta elegida (por defecto 100 años o la del enlace)
    const h0 = new URLSearchParams(location.hash.slice(1));
    let tr = TRS.includes(h0.get("tr")) ? h0.get("tr") : "100";
    let cpAbierto = null;

    // Botones de tormenta
    TRS.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.dataset.tr = t;
      b.innerHTML = `<b>${t} años</b><small>${capas.tormentas[t].lluvia_mm} mm</small>`;
      b.addEventListener("click", () => elegir(t));
      $("tormentas").appendChild(b);
    });

    const map = new maplibregl.Map({ container: "mapa", style: estilo, ...INICIO, maxZoom: 16.5, attributionControl: { compact: true, customAttribution: "Modelo: CEDIL · Terreno: INEGI · Lluvia: SMN-CONAGUA · CP: SEPOMEX" } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
    if (!ok) {
      const a = document.createElement("div");
      a.className = "aviso-mapa";
      a.textContent = "No se pudo cargar el mapa base; las capas de datos funcionan igual.";
      $("mapa").appendChild(a);
    }

    const porCP = new Map(cp.features.map((f) => [f.properties.cp, f]));
    let popup = null;
    let listo = false;

    map.on("load", () => {
      const antes = (map.getStyle().layers.find((l) => l.type === "symbol") || {}).id;
      const add = (capa) => map.addLayer(capa, antes);

      map.addSource("cp", { type: "geojson", data: cp });
      map.addSource("urb", { type: "geojson", data: urb });
      map.addSource("mun", { type: "geojson", data: mun });
      map.addSource("hond", { type: "geojson", data: hond });
      map.addSource("peligro", { type: "image", url: capas.tormentas[tr].archivo, coordinates: capas.coordenadas });

      add({ id: "cp-fill", type: "fill", source: "cp", layout: { visibility: "none" }, paint: { "fill-color": pasos("alto_" + tr), "fill-opacity": OPACIDAD_CP } });
      add({ id: "peligro", type: "raster", source: "peligro", paint: { "raster-opacity": 0.9, "raster-resampling": "nearest", "raster-fade-duration": 0 } });
      add({ id: "hond-fill", type: "fill", source: "hond", paint: { "fill-color": "#1e3a8a", "fill-opacity": 0.28 } });
      add({ id: "hond-line", type: "line", source: "hond", paint: { "line-color": "#1e3a8a", "line-width": ["interpolate", ["linear"], ["zoom"], 11, 0.4, 15, 1.4] } });
      add({ id: "cp-line", type: "line", source: "cp", minzoom: 10, paint: { "line-color": "#6b6478", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.2, 14, 0.9], "line-opacity": ["interpolate", ["linear"], ["zoom"], 10, 0.15, 12, 0.6] } });
      add({ id: "mun-line", type: "line", source: "mun", paint: { "line-color": "#4a5560", "line-width": 1.1, "line-opacity": 0.55 } });
      add({ id: "urb-line", type: "line", source: "urb", paint: { "line-color": "#17212b", "line-width": 1.4, "line-dasharray": [3, 2], "line-opacity": 0.75 } });
      add({ id: "cp-hover", type: "line", source: "cp", filter: ["==", ["get", "cp"], ""], paint: { "line-color": "#17212b", "line-width": 2 } });
      add({ id: "cp-sel", type: "line", source: "cp", filter: ["==", ["get", "cp"], ""], paint: { "line-color": "#17212b", "line-width": 3.2 } });
      add({ id: "cp-hit", type: "fill", source: "cp", minzoom: 10, paint: { "fill-color": "#000", "fill-opacity": 0 } });

      let hover = "";
      map.on("mousemove", "cp-hit", (e) => {
        const c = e.features[0].properties.cp;
        if (c !== hover) { hover = c; map.setFilter("cp-hover", ["==", ["get", "cp"], c]); }
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "cp-hit", () => { hover = ""; map.setFilter("cp-hover", ["==", ["get", "cp"], ""]); map.getCanvas().style.cursor = ""; });
      map.on("click", "cp-hit", (e) => abrirCP(porCP.get(e.features[0].properties.cp), e.lngLat, false));

      const vis = (ids, on) => ids.forEach((id) => map.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
      $("c-peligro").addEventListener("change", (e) => vis(["peligro"], e.target.checked));
      $("c-hond").addEventListener("change", (e) => vis(["hond-fill", "hond-line"], e.target.checked));
      $("c-urb").addEventListener("change", (e) => vis(["urb-line"], e.target.checked));
      $("c-cp").addEventListener("change", (e) => { vis(["cp-fill"], e.target.checked); $("leyenda-cp").hidden = !e.target.checked; });

      listo = true;
      elegir(tr, true);
      const c0 = h0.get("cp");
      if (c0 && porCP.has(c0)) abrirCP(porCP.get(c0));
    });

    // Cambiar de tormenta: capa, coloreado, cifras, ranking y ventana abierta
    function elegir(t, inicial = false) {
      tr = t;
      document.querySelectorAll("#tormentas button").forEach((b) => {
        const on = b.dataset.tr === t;
        b.classList.toggle("activo", on);
        b.setAttribute("aria-checked", on ? "true" : "false");
      });
      const u = capas.tormentas[t].urbano_ha;
      $("k-inund").textContent = fmt(u.bajo + u.medio + u.alto + u.muy_alto, 0);
      $("k-alto").textContent = fmt(u.alto + u.muy_alto, 0);
      if (listo) {
        map.getSource("peligro").updateImage({ url: capas.tormentas[t].archivo, coordinates: capas.coordenadas });
        map.setPaintProperty("cp-fill", "fill-color", pasos("alto_" + t));
      }
      ranking();
      if (cpAbierto && popup && popup.isOpen()) popup.setHTML(cpHTML(cpAbierto.properties));
      if (!inicial) guardarHash();
    }

    function guardarHash() {
      const p = new URLSearchParams();
      p.set("tr", tr);
      if (cpAbierto) p.set("cp", cpAbierto.properties.cp);
      history.replaceState(null, "", "#" + p.toString());
    }

    function cpHTML(p) {
      const a = lista(p.asentamientos);
      const filas = TRS.map((t) => `<tr${t === tr ? ' class="act"' : ""}><td>${t} años</td><td>${fmt(p["inund_" + t])} %</td><td><b>${fmt(p["alto_" + t])} %</b></td></tr>`).join("");
      return `<div class="pop"><div class="pop-t">CP ${esc(p.cp)}</div>
        <div class="pop-m">${esc(p.municipio_sepomex || "Código sin registro en el catálogo vigente")}${p.zona ? " · " + esc(p.zona) : ""} · ${fmt(p.area_ha, 0)} ha</div>
        <div class="pop-big">${fmt(p["alto_" + tr])} %</div>
        <div class="pop-m">de su superficie en peligro alto o muy alto con la tormenta de ${tr} años</div>
        <table class="pop-tab"><thead><tr><th>Tormenta</th><th>Con 15 cm o más</th><th>Alto o muy alto</th></tr></thead><tbody>${filas}</tbody></table>
        ${p.hondonada_ha > 0 ? `<div class="pop-nota">Además, ${fmt(p.hondonada_ha)} ha en hondonadas cerradas (no se cuentan arriba).</div>` : ""}
        ${p.pct_modelado < 95 ? `<div class="pop-nota">Solo ${fmt(p.pct_modelado, 0)} % del código postal queda dentro del área modelada.</div>` : ""}
        ${a.length ? `<div style="margin-top:8px"><b>Asentamientos (${a.length})</b><ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}</div>`;
    }
    function alMapa() { if (angosta()) $("mapa").scrollIntoView({ behavior: "smooth", block: "start" }); }
    function abrirCP(f, lngLat, volar = true) {
      if (!f) return;
      const p = f.properties;
      if (popup) { const viejo = popup; popup = null; viejo.remove(); }
      cpAbierto = f;
      map.setFilter("cp-sel", ["==", ["get", "cp"], p.cp]);
      if (volar) { alMapa(); map.fitBounds(bbox(f.geometry), { padding: 60, maxZoom: 14.5, duration: 900 }); }
      const este = new maplibregl.Popup({ maxWidth: "320px", focusAfterOpen: false }).setLngLat(lngLat || [p.lon, p.lat]).setHTML(cpHTML(p)).addTo(map);
      este.on("close", () => { if (popup === este) { popup = null; cpAbierto = null; map.setFilter("cp-sel", ["==", ["get", "cp"], ""]); guardarHash(); } });
      popup = este;
      guardarHash();
    }

    // Buscador: botón y tecla Enter, sin formulario
    const indice = cp.features.map((f) => ({ f, t: norm(f.properties.asentamientos) }));
    function buscar() {
      const q = norm($("q").value);
      const res = $("resultados");
      res.textContent = "";
      if (!q) return;
      let hits;
      if (/^\d{4,5}$/.test(q)) {
        const f = porCP.get(q.padStart(5, "0"));
        hits = f ? [{ f }] : [];
      } else if (/^\d{2,3}$/.test(q)) {
        hits = indice.filter((o) => o.f.properties.cp.startsWith(q));
      } else {
        hits = indice.filter((o) => o.t.includes(q));
      }
      if (!hits.length) {
        const d = document.createElement("div");
        d.className = "aviso";
        d.textContent = /^\d+$/.test(q) ? "Ese código postal no está dentro del área modelada (Saltillo, Ramos Arizpe y Arteaga)." : "No encontré esa colonia. Prueba con una parte del nombre.";
        res.appendChild(d);
        return;
      }
      if (hits.length === 1) { abrirCP(hits[0].f); return; }
      hits.sort((a, b) => (b.f.properties["alto_" + tr] || 0) - (a.f.properties["alto_" + tr] || 0));
      hits.slice(0, 12).forEach((o) => {
        const p = o.f.properties;
        const nombres = lista(p.asentamientos).filter((s) => !/^\d/.test(q) && norm(s).includes(q)).slice(0, 3).join(", ");
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = `CP ${p.cp} · ${p.municipio_sepomex || "sin municipio"}${nombres ? " · " + nombres : ""} · ${fmt(p["alto_" + tr], 0)} %`;
        b.addEventListener("click", () => abrirCP(o.f));
        res.appendChild(b);
      });
      if (hits.length > 12) {
        const d = document.createElement("div");
        d.className = "aviso";
        d.textContent = `y ${hits.length - 12} más; escribe más letras para afinar.`;
        res.appendChild(d);
      }
    }
    $("buscar").addEventListener("click", buscar);
    $("q").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); buscar(); } });
    $("q").addEventListener("search", buscar);

    // Ranking de códigos postales para la tormenta elegida
    const enRanking = cp.features.filter((f) => f.properties.ranking === 1);
    function ranking() {
      const ol = $("lista-cp");
      ol.textContent = "";
      const k = "alto_" + tr;
      const ord = [...enRanking].sort((a, b) => b.properties[k] - a.properties[k]);
      const med = (() => { const v = ord.map((f) => f.properties[k]).sort((a, b) => a - b); const m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; })();
      $("nota-ranking").textContent = `Tormenta de ${tr} años. ${enRanking.length} códigos postales urbanos con al menos 20 ha; la mediana es ${fmt(med)} %.`;
      const top = ord.slice(0, 12);
      const max = top.length ? top[0].properties[k] : 100;
      top.forEach((f, i) => {
        const p = f.properties;
        const a = lista(p.asentamientos);
        const li = document.createElement("li");
        const b = document.createElement("button");
        b.type = "button";
        b.innerHTML = `<span class="n">${i + 1}</span><span class="nom">CP ${esc(p.cp)} · ${esc(p.municipio_sepomex || "")}<small>${esc(a.slice(0, 3).join(", ") + (a.length > 3 ? ` y ${a.length - 3} más` : ""))}</small></span><span class="v">${fmt(p[k], 0)} %</span><span class="barra"><i style="width:${Math.min(100, (100 * p[k]) / max)}%"></i></span>`;
        b.addEventListener("click", () => abrirCP(f));
        li.appendChild(b);
        ol.appendChild(li);
      });
    }
    elegir(tr, true);
  }

  iniciar().catch((e) => {
    console.error(e);
    const a = document.createElement("div");
    a.className = "aviso-mapa";
    a.textContent = "No se pudieron cargar los datos del mapa. Recarga la página.";
    $("mapa").appendChild(a);
  });
})();
