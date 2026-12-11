  // ==========================================================================
  // QUOTATION - uses the same Project info (S.p) as the truck plan; its own data is stored in S.q,
  // so "Save project" / "Open" keep both together.
  // ==========================================================================
  const Qt = (() => {
    const A = k => CFG.get(k);
    const x = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
    const en = v => { const n = parseFloat(String(v).toLowerCase().trim().replace(/mm/g, "").replace(/m/g, "").replace(/"/g, "").replace(/ /g, "")); return isNaN(n) ? 0 : n; };
    const ru = (v, m) => (v <= 0 ? 0 : Math.ceil(v / m) * m);
    const il = (a, b, c, e, col, big) =>
      `<div class="il${big ? " big" : ""}"><b>${a}</b><span${a ? "" : ' style="border:0"'}>${esc(b ?? "")}</span><b class="r">${c}</b><span${!c ? ' style="border:0"' : col ? ` style="color:${col};font-weight:700"` : ""}>${esc(e ?? "")}</span></div>`;
    const cc = { 150: "(50mm x 152mm x 50mm)", 100: "(50mm x 102mm x 50mm)", 75: "(50mm x 77mm x 50mm)", 50: "(50mm x 52mm x 50mm)" };
    const WALL = {
      "C-Capping (dynabolt)": { s: cc, h: [30, 0, 0, .25, 6, 0] },
      "Outside Capping": { s: { 150: "(176mm x 76mm)", 100: "(126mm x 76mm)", 75: "(101mm x 51mm)", 50: "(76mm x 51mm)" }, h: [30, 0, 0, .25, 0, 0] },
      "Inside Capping": { s: "(52mm x 52mm)", h: [30, 0, 0, .25, 0, 0] },
      "C-Capping (tekscrew)": { s: cc, h: [30, 0, 0, .25, 0, 6] },
      "Suspension Capping": { s: "(89mm x 100mm x 89mm)", h: [30, 0, 0, .25, 0, 0] }
    };
    const g1 = { 75: 1.22, 50: .915, 25: .61 };
    const ROOF = {
      "Ridge Roll": { s: g1, h: [27, 0, 20, .5] }, "Fascia Flashing": { s: g1, h: [25, 0, 12, .5] },
      "Box Gutter": { s: g1, h: [40, 0, 0, 1] }, "Inside Gutter": { s: g1, h: [40, 0, 0, 1] },
      "Wall Flashing": { s: { 100: 1.22, 75: .915, 50: .61, 25: .457 }, h: [25, 20, 12, .5] },
      "End Cap": { s: { 75: .152, 50: .152, 25: .152 }, h: [20, 0, 0, .25] },
      "Valley Gutter": { s: { 50: .122, 25: .122 }, h: [27, 0, 0, .5] },
      "Capping": { s: { 150: 1.22, 100: .915, 75: .61, 50: .457, 25: .406 }, h: [30, 20, 0, .5] }
    };
    const db = s => (s.t === "Roof" ? ROOF : WALL);
    const szTxt = v => (typeof v === "number" ? v.toFixed(3) : v);
    // Wall / Ceiling bended sizes (m) when the bended piece length is 2.44 m; the 3.00 m sizes above are unchanged
    const c244 = { 150: .277, 100: .227, 75: .202, 50: .177 };
    const W244 = {
      "C-Capping (dynabolt)": c244,
      "Outside Capping": { 150: .129, 100: .227, 75: .129, 50: .152 },
      "Inside Capping": .129,
      "C-Capping (tekscrew)": c244
    };
    const wk = n => (/^c-capping/i.test(n) ? "C-Capping" : n);
    const fm = v => "(" + Number(v).toFixed(3) + "m)";
    const size = (s, n) => {
      const d = db(s)[n]; if (!d) return "";
      if (s.t === "Roof") return typeof d.s === "object" ? (d.s[s.thk] !== undefined ? A("q.rs|" + n + "|" + s.thk) : "") : d.s;
      const w = String(S.q.len) === "2.44" ? W244[n] : undefined;
      if (w !== undefined) return typeof w === "object" ? (w[s.thk] !== undefined ? fm(A("q.w|" + wk(n) + "|" + s.thk)) : "") : fm(A("q.w|" + wk(n)));
      return typeof d.s === "object" ? (d.s[s.thk] ?? "") : d.s;
    };
    // Admin Tools: bended size tables are editable settings too
    CFG.reg(Object.entries(ROOF).flatMap(([n, d]) => (typeof d.s === "object" ? Object.entries(d.s).map(([t, v]) => ({ m: "q", g: "Roof bended sizes", k: "q.rs|" + n + "|" + t, n: n + " - " + t + "mm panel", u: "m", v, min: 0.001, d: "Developed width of the bended piece" })) : [])));
    CFG.reg(Object.entries(W244).flatMap(([n, w]) => (wk(n) === n || !CFG.by["q.w|" + wk(n) + "|150"]) ? (typeof w === "object" ? Object.entries(w).map(([t, v]) => ({ m: "q", g: "Wall & ceiling bended sizes (2.44 m pieces)", k: "q.w|" + wk(n) + "|" + t, n: wk(n) + " - " + t + "mm panel", u: "m", v, min: 0.001, d: "Size shown for 2.44 m bended pieces" })) : [{ m: "q", g: "Wall & ceiling bended sizes (2.44 m pieces)", k: "q.w|" + wk(n), n: n + " (all thicknesses)", u: "m", v: w, min: 0.001, d: "Size shown for 2.44 m bended pieces" }]) : []));
    const hwOf = (s, n) => {
      const d = db(s)[n];
      if (!d || (s.t === "Ceiling" && !/^(Outside|Inside) Capping$/.test(n))) return [0, 0, 0, 0, 0, 0];
      const h = d.h.concat([0, 0]).slice(0, 6);
      if (s.t !== "Wall") h[4] = h[5] = 0;
      // Hardware per bended piece depends on the piece length: 3.00 m = 30 blind rivets / 6 dynabolts / 6 tekscrews, 2.44 m = 24 / 5 / 5.
      if (s.t !== "Roof") {
        const m = String(S.q.len) === "2.44" ? "244" : "300";
        if (h[0] === 30) h[0] = A("q.riv" + m);
        if (h[4] === 6) h[4] = A("q.dyn" + m);
        if (h[5] === 6) h[5] = A("q.tek" + m);
        if (h[3] === .25) h[3] = A("q.silWall");
      }
      return h;
    };
    const HD = { "BLIND RIVET": "Blind Rivet 5/32 x 3/8", "TOX #6": "Tox with metal screw #6", "TYPE S": "Type S screw 10x20m", "SILICON": "Silicon Sealant (tube)", "DYNABOLT": 'Dynabolt 5/16 x 2 1/2"', "TOUCH-UP PAINT": "Touch-Up paint (can)" };
    const RND = {
      get "BLIND RIVET"() { return A("q.rndRivet"); }, get "TEKSCREW"() { return A("q.rndTek"); }, get "TOX #6"() { return A("q.rndTox"); },
      get "TYPE S"() { return A("q.rndTypeS"); }, get "SILICON"() { return A("q.rndSil"); }, get "DYNABOLT"() { return A("q.rndDyn"); }
    };

    const skin = (v, roof) => (v === "A" ? (roof ? "Alu. Kraft" : "0.4mm") : v ? v + "mm" : "0.4mm");
    const DEFROWS = {
      Wall: ["C-Capping (dynabolt)", "Inside Capping", "Outside Capping"],
      Ceiling: ["Inside Capping", "Outside Capping"],
      Roof: ["End Cap", "Box Gutter", "Fascia Flashing"]
    };
    const mk = t => {
      const R = t === "Roof";
      return { t, on: true, thk: R ? 25 : 100, out: skin(S.p.outSkin, R), inn: R ? "Alu. Kraft" : skin(S.p.inSkin, R), bt: 0.5, lm: "", ps: 0.6, ew: 1, spl: 3, rows: (DEFROWS[t] || DEFROWS.Wall).map(n => ({ n, q: "" })) };
    };
    const fresh = () => ({ len: "3.00", lenR: "2.44", cs: false, csr: A("q.csr"), tr: false, trT: A("q.trT"), rope: A("q.rope"), mush: A("q.mush"), runs: ["", "", "", "", ""], secs: [mk("Wall")] });
    const fix = () => {
      const q = Object.assign(fresh(), S.q || {});
      if (S.q && !S.q.lenR) q.lenR = q.len; // older files: roof used the single length
      q.secs = (Array.isArray(q.secs) ? q.secs : []).map(s => Object.assign(mk(s.t || "Wall"), s, { rows: s.rows && s.rows.length ? s.rows : mk(s.t || "Wall").rows }));
      q.secs.forEach(s => { ["out", "inn"].forEach(k => { if (/^alu/i.test(String(s[k] || ""))) s[k] = "Alu. Kraft"; }); });
      if (!Array.isArray(q.runs)) q.runs = String(q.runs || "").split(/[\s,;]+/).filter(Boolean);
      while (q.runs.length < 5) q.runs.push("");
      S.q = q;
    };

    function calc() {
      const q = S.q, P = [], B = new Map(), H = new Map();
      // Cold storage: extra silicon sealant tubes = total linear meter of all included walls, ceilings and roofs / meters per tube (rounded up)
      const lmAll = q.secs.reduce((t, s) => t + (s.on ? x(s.lm) : 0), 0);
      const csn = q.cs && x(q.csr) > 0 && lmAll > 0 ? Math.ceil(lmAll / x(q.csr)) : 0;
      const add = (k, v) => { if (v > 0) H.set(k, (H.get(k) || 0) + v); };
      q.secs.forEach(s => {
        if (!s.on) return;
        const e = A(s.t === "Roof" ? "q.effRoof" : "q.effWall") + "mm", t = en(s.thk) > 0 ? String(en(s.thk)) : String(s.thk);
        P.push({ s, t, e, d: `${s.t} - PIR sandwich panel, ${t}mm thick PIR core, ${s.out} outer skin / ${s.inn} inner skin - ${e} effective width` });
        const tot = [0, 0, 0, 0, 0, 0];
        s.rows.forEach(r => {
          const n = x(r.q);
          if (!r.n || n <= 0) return;
          const nm = /^c-capping/i.test(r.n.trim()) ? "C-CAPPING" : r.n.trim();
          const k = [nm.toUpperCase(), String(size(s, r.n)).trim().toUpperCase(), String(s.bt).trim().toUpperCase(), String(s.t === "Roof" ? q.lenR : q.len)].join("|");
          B.set(k, (B.get(k) || 0) + n);
          hwOf(s, r.n).forEach((v, i) => { tot[i] += v * n; });
        });
        add("BLIND RIVET", tot[0]); add("TOX #6", tot[1]); add("TYPE S", tot[2]); add("SILICON", tot[3]); add("DYNABOLT", tot[4]);
        if (s.t === "Wall") add("TEKSCREW|Tekscrew steel", tot[5]);
        if (s.t === "Roof") {
          const n = Math.ceil(x(s.lm) / (x(s.ps) * 1) * x(s.spl) * A("q.tekAllow") / A("q.tekRound")) * A("q.tekRound");
          if (isFinite(n)) add("TEKSCREW|Tekscrew steel" + (en(s.thk) === 25 ? " (12x90)" : en(s.thk) === 50 ? " (12x120)" : ""), n);
          add("TOUCH-UP PAINT", Math.ceil(x(s.lm) / A("q.paintLm")));
        }
      });
      if (csn > 0) add("SILICON", csn); // cold storage sealant joins the normal Silicon Sealant (tube) line
      const bl = [...B].map(([k, n]) => {
        const [nm, sz, th, ln] = k.split("|");
        const multi = /^\(.*\)$/.test(sz) || /\d\s*(mm|m)?\s*x\s*\d/i.test(sz);
        const st = multi ? sz.toLowerCase() : en(sz).toFixed(3) + "m";
        const nn = nm === "C-CAPPING" ? "C - Capping" : nm.toLowerCase().replace(/\w\S*/g, w => w[0].toUpperCase() + w.slice(1));
        return { q: n, d: `${nn} ${en(th) > 0 ? en(th).toFixed(2) : th}mm x ${st} x ${x(ln).toFixed(2)}m` };
      }).sort((a, b) => b.q - a.q);
      const hl = [...H].map(([k, v]) => {
        const u = k.toUpperCase(), m = Object.keys(RND).find(z => u.includes(z));
        if (m) v = ru(v, RND[m]);
        return { q: v, d: u.includes("TEKSCREW|") ? k.slice(k.indexOf("|") + 1) : (HD[k] || k) };
      }).sort((a, b) => b.q - a.q);
      let ot = [];
      if (q.tr) {
        let pcs = 0, bk = 0;
        q.runs.map(parseFloat).filter(n => n > 0).forEach(v => {
          const L = A("q.trLen");
          pcs += Math.ceil(v / L);
          const r = v % L;
          bk += Math.floor(v / L) * A("q.trBrk") + (r === 0 ? 0 : r <= 2 ? 2 : r <= 4 ? Math.ceil(r) : 5);
        });
        const mu = x(q.mush), g4 = bk + mu;
        ot = [[pcs, "T-Runner (6m)"], [g4, "Turn Buckle"], [g4 * A("q.uPer"), "U-Bolts"], [Math.ceil(x(q.rope) * (bk + mu) * A("q.ropeAllow") / A("q.ropeRound")) * A("q.ropeRound") + " m", "Steel Rope"], [mu, `Mushroom Bolts (${q.trT} mm)`]]
          .filter(i => parseFloat(i[0]) > 0).map(i => ({ q: i[0], d: i[1] }));
      }
      return { P, bl, hl, ot };
    }

    function sumHTML() {
      const { P, bl, hl, ot } = calc();
      const cols = "grid-template-columns:90px 1fr 120px";
      const cell = (t, st) => `<div style="height:auto;min-height:25px;line-height:1.35;padding:4px 6px;overflow:visible;${st || ""}">${t}</div>`;
      const line = (a, b, c, st) => `<div class="t3" style="${cols}">${cell(a, st)}${cell(b, "text-align:left;" + (st || ""))}${cell(c, st)}</div>`;
      const sec = t => line("", t, "", "background:#d9d9d9;font-weight:700;");
      const list = a => a.map(i => line(esc(i.q), esc(i.d), "")).join("");
      let h = `<div class="t3 h" style="${cols}"><div>Item / Quantity</div><div>Product Description</div><div>Total Linear Meter</div></div>` + sec("Panel:");
      P.forEach(p => {
        let d = esc(p.d);
        [p.s.t, p.t + "mm", p.e].forEach(w => { d = d.replace(w, "<b>" + w + "</b>"); });
        h += line("1 LOT", d, x(p.s.lm).toFixed(3));
      });
      h += sec("Bended Materials:") + list(bl) + sec("Hardware Accessories:") + list(hl);
      if (S.q.tr) h += sec("Other Accessories:") + list(ot);
      return `<section class="pg" style="min-height:0">` +
        (DEFAULT_LOGO ? `<img class="logo" style="height:${LOGO_PX}px" src="${DEFAULT_LOGO}">` : "") +
        `<div class="plt">Material Summary</div>` +
        il("Customer:", S.p.customer, "Date:", formatCutDate(S.p.date), null, true) +
        il("Project:", S.p.project, "", "", null, true) +
        il("Location:", S.p.location, "", "", null, true) +
        `<div style="height:8px"></div>` + h + `</section>`;
    }

    const opt = (a, v) => a.map(o => `<option${String(o) === String(v) ? " selected" : ""}>${esc(o)}</option>`).join("");
    const inp = (p, v, ty, extra) => `<input data-p="${p}" type="${ty || "text"}" value="${esc(v)}" ${extra || ""}>`;
    const live = () => { if ($("qres").style.display !== "none") $("qsum").innerHTML = sumHTML(); };

    function render() {
      const q = S.q;
      $("qset").innerHTML = `<label>Wall / Ceiling bended piece length (m)<select data-p="len">${opt(["3.00", "2.44"], q.len)}</select></label>
        <label>Roof bended piece length (m)<select data-p="lenR">${opt(["3.00", "2.44"], q.lenR)}</select></label>
        <label>T-Runner / other accessories<select data-p="tr" data-b="1">${opt(["No", "Yes"], q.tr ? "Yes" : "No")}</select></label>
        <label>Cold storage<select data-p="cs" data-b="1">${opt(["No", "Yes"], q.cs ? "Yes" : "No")}</select></label>
        ${q.cs ? `<label>Linear meter per sealant tube${inp("csr", q.csr, "number", 'step="any" min="0"')}</label>` : ""}`;
      $("qsecs").innerHTML = q.secs.map((s, i) => {
        const k = `secs.${i}.`, R = s.t === "Roof", skins = ["0.4mm", "0.5mm", "0.6mm"].concat(R ? ["Alu. Kraft"] : []);
        return `<div class="card np"><h3 style="display:flex;justify-content:space-between;align-items:center">${s.t} ${i + 1}
          <span style="text-transform:none;font-weight:400;display:flex;gap:10px;align-items:center">
          <label style="flex-direction:row;align-items:center;gap:4px">${inp(k + "on", s.on, "checkbox", (s.on ? "checked " : "") + 'data-b="1" style="width:auto"')} Include</label>
          <button type="button" data-a="del:${i}">Remove</button></span></h3>
          <div class="g"><label>Panel thickness (mm)<select data-p="${k}thk">${opt(R ? [25, 50] : [50, 75, 100, 150], s.thk)}</select></label>
          <label>Outer skin<select data-p="${k}out">${opt(skins, s.out)}</select></label>
          <label>Inner skin<select data-p="${k}inn">${opt(skins, s.inn)}</select></label>
          <label>Bended sheet thickness (mm)${inp(k + "bt", s.bt, "number", 'step="0.05"')}</label>
          <label>Linear meter${inp(k + "lm", s.lm, "number", 'step="any"')}</label>
          ${R ? `<label>Purlin spacing (m)${inp(k + "ps", s.ps, "number", 'step="any"')}</label><label>Screws per line${inp(k + "spl", s.spl, "number")}</label>` : ""}</div>
          <div class="g bw"><table class="bt"><thead><tr><th>Bended / accessory</th><th class="szh">Size</th><th>Quantity</th></tr></thead><tbody>
          ${s.rows.map((r, j) => `<tr><td><select data-p="${k}rows.${j}.n" data-b="1"><option value=""></option>${opt(Object.keys(db(s)), r.n)}</select></td><td class="sz">${esc(r.n ? szTxt(size(s, r.n)) : "")}</td><td>${inp(k + "rows." + j + ".q", r.q, "number", 'step="any"')}</td></tr>`).join("")}</tbody></table>
          <div class="bar"><button type="button" data-a="row:${i}">+ Add row</button></div></div></div>`;
      }).join("");
      $("qtr").style.display = q.tr ? "" : "none";
      $("qtr").innerHTML = `<h3>T-Runner</h3><div class="g"><label>Thickness (mm)<select data-p="trT">${opt([50, 75, 100, 150], q.trT)}</select></label>
        <label>Steel rope per unit${inp("rope", q.rope, "number", 'step="any"')}</label><label>Mushroom bolts (pcs)${inp("mush", q.mush, "number")}</label></div>
        <table style="margin-top:8px"><thead><tr><th>Description</th><th>Length (m)</th><th style="width:80px">Qty</th><th style="width:60px">Unit</th></tr></thead><tbody>
        ${q.runs.map((v, j) => `<tr><td>T-Runner</td><td>${inp("runs." + j, v, "number", 'step="any" data-ri="' + j + '"')}</td><td class="c" id="rq${j}"></td><td class="c">pcs</td></tr>`).join("")}
        <tr><th>Total</th><th id="rtl"></th><th id="rtq"></th><th>pcs</th></tr></tbody></table>
        <div class="bar"><button type="button" data-a="runadd">+ Add row</button><button type="button" data-a="runclr">Clear lengths</button>
        <span class="sz">Tip: copy a column of lengths from Excel or Google Sheets and paste it into a Length cell.</span></div>`;
      runTotals();
      live();
    }

    function runTotals() {
      let tl = 0, tq = 0;
      S.q.runs.forEach((v, j) => {
        const n = x(v), c = $("rq" + j);
        if (c) c.textContent = n > 0 ? Math.ceil(n / 6) : "";
        if (n > 0) { tl += n; tq += Math.ceil(n / 6); }
      });
      if ($("rtl")) { $("rtl").textContent = tl ? tl.toFixed(3) : ""; $("rtq").textContent = tq || ""; }
    }

    const setp = (p, v) => { const a = p.split("."); let o = S.q; for (let i = 0; i < a.length - 1; i++) o = o[a[i]]; o[a[a.length - 1]] = v; };
    const root = $("qt");
    const onev = e => {
      const t = e.target, p = t.dataset && t.dataset.p;
      if (!p) return;
      let v = t.type === "checkbox" ? t.checked : t.value;
      if (p === "tr" || p === "cs") v = v === "Yes";
      if (/\.thk$|^trT$/.test(p)) v = Number(v);
      setp(p, v);
      if (e.type === "change" && (t.dataset.b || t.tagName === "SELECT")) render();
      else { runTotals(); live(); }
    };
    root.addEventListener("input", onev);
    root.addEventListener("change", onev);
    root.addEventListener("click", e => {
      const b = e.target.closest("[data-a]");
      if (!b) return;
      const [a, i] = b.dataset.a.split(":");
      if (a === "del") S.q.secs.splice(+i, 1);
      else if (a === "row") S.q.secs[+i].rows.push({ n: "", q: "" });
      else if (a === "runadd") S.q.runs.push("");
      else if (a === "runclr") S.q.runs = ["", "", "", "", ""];
      render();
    });
    root.addEventListener("paste", e => {
      const t = e.target;
      if (!t.dataset || t.dataset.ri === undefined) return;
      const v = (e.clipboardData || window.clipboardData).getData("text").split(/\r?\n|\t/).map(a => a.trim()).filter(a => a !== "");
      if (v.length < 2) return;
      e.preventDefault();
      const j = +t.dataset.ri;
      v.forEach((a, k) => { S.q.runs[j + k] = a; });
      for (let k = 0; k < S.q.runs.length; k++) if (S.q.runs[k] === undefined) S.q.runs[k] = "";
      render();
    });
    $("qaw").onclick = () => { S.q.secs.push(mk("Wall")); render(); };
    $("qac").onclick = () => { S.q.secs.push(mk("Ceiling")); render(); };
    $("qar").onclick = () => { S.q.secs.push(mk("Roof")); render(); };
    $("qgo").onclick = () => { $("qres").style.display = ""; $("qsum").innerHTML = sumHTML(); };
    $("qpr").onclick = () => {
      let ps = document.getElementById("pgs");
      if (!ps) { ps = document.createElement("style"); ps.id = "pgs"; document.head.appendChild(ps); }
      ps.textContent = "@page{size:letter portrait;margin:.25in}";
      const old = document.title;
      document.title = fileBase() + " Quotation";
      window.onafterprint = () => { document.title = old; };
      window.print();
      setTimeout(() => { document.title = old; }, 1500);
    };

    // Mode switch (Truck plan / Quotation)
    const setMode = m => {
      document.body.classList.toggle("qm", m === 2);
      document.body.classList.toggle("dm", m === 3);
      $("m1").className = m === 1 ? "on" : "";
      $("m2").className = m === 2 ? "on" : "";
      $("m3").className = m === 3 ? "on" : "";
      if (m === 2) live();
      if (m === 3) Dr.live();
    };
    $("m1").onclick = () => setMode(1);
    $("m2").onclick = () => setMode(2);
    $("m3").onclick = () => setMode(3);

    fix();
    render();
    return { fix, render };
  })();
  // ==========================================================================
  // DOOR SUMMARY - text summary per door group + door material summary
  // (same rules as the CreateDoorTextSummary Apps Script)
  // ==========================================================================
  const Dr = (() => {
    const K = ["n", "th", "w", "h", "t", "lr"];
    const THS = ["50", "75", "100", "150"];
    const blank = () => ({ n: "", th: "", w: "", h: "", t: "", lr: "" });
    const fresh = () => ({ s: { heater: "100mm", dens: "40-kg/m³", inc: true }, rows: [blank()] });
    const SAMPLE = [
      ["GENERAL FREEZER", 100, 1000, 2100, "SWEEP", "R"],
      ["MEAT FREEZER", 100, 1000, 2100, "SLIDING", "L"],
      ["MEAT CHILLER", 75, 1000, 2100, "SWEEP", "R"],
      ["POULTRY CHILLER", 75, 1000, 2100, "SWEEP", "L"]
    ];
    const filled = r => K.some(k => String(r[k] ?? "").trim() !== "");

    const fix = () => {
      const d = S.d || {};
      const base = fresh();
      S.d = {
        s: Object.assign(base.s, d.s || {}),
        rows: Array.isArray(d.rows) && d.rows.length ? d.rows.map(r => Object.assign(blank(), r)) : [blank()]
      };
    };

    // ---- helpers (ported 1:1 from the script) ----
    const isNum = v => String(v ?? "").trim() !== "" && !isNaN(Number(v));
    const toNum = v => { if (typeof v === "number") return v; const n = parseFloat(String(v ?? "").replace(/[^0-9.\-]/g, "")); return isNaN(n) ? 0 : n; };
    const toMm = v => { const n = toNum(v); return n <= 0 ? 0 : Math.round(n <= 10 ? n * 1000 : n); };
    const isSliding = t => /SLID/i.test(String(t ?? ""));
    const pad = n => { const t = Number(n).toFixed(2); return ("000000000" + t).slice(-Math.max(9, t.length)); };
    const padNum = (num, len) => { let t = String(Math.round(num)); while (t.length < len) t = "0" + t; return t; };
    const metersText = mm => String(parseFloat((mm / 1000).toFixed(3)));
    const fmtMeters = (v, trim) => {
      if (v > 10) v = v / 1000;
      let t = v.toFixed(2);
      if (trim && t.indexOf(".") >= 0) t = t.replace(/0+$/, "").replace(/\.$/, "");
      return t;
    };
    const numOr = (v, d) => (String(v ?? "").trim() === "" || isNaN(Number(v)) ? d : Number(v));

    function calc() {
      const st = S.d.s, rows = S.d.rows;
      const groups = {};
      let skipped = 0;

      // 1. Group the door rows by width | height | type
      rows.forEach(r => {
        if (!isNum(r.w) || !isNum(r.h)) return;
        const t = String(r.t ?? "").trim().toUpperCase();
        const lr = String(r.lr ?? "").trim().toUpperCase();
        if (t === "" || lr === "") { skipped++; return; }
        const w = Number(r.w), h = Number(r.h);
        const gk = pad(w) + "|" + pad(h) + "|" + t;
        const g = groups[gk] || (groups[gk] = { w, h, t, r: 0, l: 0, o: 0 });
        const side = lr.charAt(0);
        if (side === "R") g.r++; else if (side === "L") g.l++; else g.o++;
      });

      // Sliding groups first, then the others (each sorted by width, height, type)
      const all = Object.keys(groups).sort((a, b) => {
        const ga = groups[a], gb = groups[b];
        if (ga.w !== gb.w) return ga.w - gb.w;
        if (ga.h !== gb.h) return ga.h - gb.h;
        return ga.t < gb.t ? -1 : (ga.t > gb.t ? 1 : 0);
      });
      const keys = all.filter(k => isSliding(groups[k].t)).concat(all.filter(k => !isSliding(groups[k].t)));

      const blocks = keys.map(k => {
        const g = groups[k], total = g.r + g.l + g.o;
        let label;
        if (isSliding(g.t)) label = "Sliding Door";
        else if (g.t.indexOf("SWING") >= 0) label = "Sweep Door";
        else label = g.t.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) + " Door";
        const heaterLine = String(st.heater ?? "").trim() + (st.inc ? " w/Heater" : "") + " = " + String(st.dens ?? "").trim();
        const opening = "Opening: " + fmtMeters(g.w, true) + "mW x " + fmtMeters(g.h, false) + " mH";
        const parts = [];
        if (g.r > 0) parts.push(g.r + " to the right");
        if (g.l > 0) parts.push(g.l + " to left");
        if (g.o > 0) parts.push(g.o + " unspecified");
        const countLine = parts.join(" & ") + " = " + total + (total === 1 ? "pc" : "pcs");
        const lines = ["Door", label, heaterLine, opening, countLine];
        return { lines, text: lines.join("\n") };
      });

      // 2. Door material summary (sweep doors only, needs a thickness)
      const dT = {}, dH = {}, dW = {}, dO = {};
      let doors = 0;
      rows.forEach(r => {
        if (isSliding(r.t)) return;
        const t = toNum(r.th);
        if (t <= 0) return;
        const w = toMm(r.w), h = toMm(r.h);
        doors++;
        const kT = padNum(t, 4);
        dT[kT] = (dT[kT] || 0) + 1;
        const kO = kT + "|" + padNum(h, 5) + "|" + padNum(w, 5);
        dO[kO] = (dO[kO] || 0) + 1;
        if (h > 0) { const kH = kT + "|" + padNum(h, 5); dH[kH] = (dH[kH] || 0) + 1; }
        if (w > 0) { const kW = kT + "|" + padNum(w, 5); dW[kW] = (dW[kW] || 0) + 1; }
      });

      const mat = [];
      if (doors > 0) {
        const tKeys = Object.keys(dT).sort();
        mat.push(["Aluminum Door Frame (6m)", doors * CFG.get("d.frame")]);
        mat.push(["PPGI Cappings ( 7mm x 27mm 10mm) x 3.00m", doors * CFG.get("d.ppgi")]);
        mat.push(["Plastic Bolts", doors * CFG.get("d.bolt")]);
        mat.push(["Plastic Washer", doors * CFG.get("d.washer")]);
        tKeys.forEach(tk => mat.push(["Nail Screw " + parseInt(tk, 10) + "mm", dT[tk] * CFG.get("d.nail")]));
        tKeys.forEach(tk => {
          const label = "Stainless Cappings ( 20mm x " + (parseInt(tk, 10) + 2) + "mm x 20mm) x ";
          const usedH = {}, usedW = {};
          Object.keys(dO).filter(k => k.substring(0, 4) === tk).sort().reverse().forEach(k => {
            const h = parseInt(k.substring(5, 10), 10), w = parseInt(k.substring(11, 16), 10);
            if (h > 0 && !usedH[h]) { usedH[h] = true; mat.push([label + metersText(h) + "m", dH[tk + "|" + padNum(h, 5)] * CFG.get("d.capH")]); }
            if (w > 0 && !usedW[w]) { usedW[w] = true; mat.push([label + metersText(w) + "m", dW[tk + "|" + padNum(w, 5)] * CFG.get("d.capW")]); }
          });
        });
      }
      const missTh = rows.filter(r => filled(r) && toNum(r.th) <= 0).length;
      return { blocks, mat, skipped, doors, missTh };
    }

    const il = (a, b, c, e) =>
      `<div class="il big"><b>${a}</b><span${a ? "" : ' style="border:0"'}>${esc(b ?? "")}</span><b class="r">${c}</b><span${!c ? ' style="border:0"' : ""}>${esc(e ?? "")}</span></div>`;

    function sumHTML() {
      const { blocks, mat, skipped, missTh } = calc();
      let note = "";
      if (missTh > 0) note += `<div class="dnote np">${missTh} door row${missTh === 1 ? "" : "s"} ${missTh === 1 ? "has" : "have"} no Wall thickness (marked red). Sweep doors without it are left out of the Door Material Summary.</div>`;
      if (skipped > 0) note += `<div class="dnote np">${skipped} door row${skipped === 1 ? "" : "s"} with a width and height but no Type or L/R ${skipped === 1 ? "was" : "were"} left out of the text summary.</div>`;
      if (!blocks.length) return note + `<div class="dnote np">No door rows found. Fill in Width, Height, Type and L/R for at least one door.</div>`;

      const grid = blocks.map(b => `<div class="dblk"><div class="dbar"></div><div class="dtx">${b.lines.map((l, i) =>
        `<div${i === 0 ? ' class="dh"' : i === 1 ? ' class="dtt"' : ""}>${esc(l)}</div>`).join("")}</div></div>`).join("");

      const cols = "grid-template-columns:1fr 90px";
      const cell = (t, st) => `<div style="height:auto;min-height:25px;line-height:1.35;padding:4px 6px;overflow:visible;${st || ""}">${t}</div>`;
      let mt = "";
      if (mat.length) {
        mt = `<div style="break-inside:avoid;page-break-inside:avoid"><div class="plt" style="margin-top:14px">Door Material Summary</div>` +
          `<div class="t3 h" style="${cols}"><div>PRODUCT DESCRIPTION</div><div>PCS</div></div>` +
          mat.map(m => `<div class="t3" style="${cols}">${cell(esc(m[0]), "text-align:left;")}${cell(esc(m[1]))}</div>`).join("") +
          `<div class="np dnote" style="margin:8px 0 0">Material summary covers sweep doors with a thickness; sliding doors are not included.</div></div>`;
      } else {
        mt = `<div class="dnote np">No door material summary: it needs sweep doors with a Thickness value.</div>`;
      }

      // Door list: every door row of the table above, in the same order
      const dl = S.d.rows.filter(filled);
      let lt = "";
      if (dl.length) {
        const lc = (t, st) => `<div style="height:auto;min-height:20px;line-height:1.3;padding:2px 6px;overflow:visible;${st || ""}">${t}</div>`;
        const lcols = "grid-template-columns:34px 1fr 120px 70px 70px 80px 50px";
        lt = `<div class="plt" style="margin-top:6px">Door List</div>` +
          `<div class="t3 h" style="${lcols}"><div>#</div><div>NAME</div><div>WALL THICKNESS</div><div>WIDTH</div><div>HEIGHT</div><div>TYPE</div><div>L/R</div></div>` +
          dl.map((r, i) => `<div class="t3" style="${lcols}">${lc(i + 1)}${lc(esc(r.n), "text-align:left;")}${lc(esc(r.th))}${lc(esc(r.w))}${lc(esc(r.h))}${lc(esc(r.t))}${lc(esc(r.lr))}</div>`).join("") +
          `<div style="height:10px"></div>`;
      }

      return note + `<section class="pg" style="min-height:0">` +
        (DEFAULT_LOGO ? `<img class="logo" style="height:${LOGO_PX}px" src="${DEFAULT_LOGO}">` : "") +
        `<div class="plt">Door Summary</div>` +
        il("Customer:", S.p.customer, "Date:", formatCutDate(S.p.date)) +
        il("Project:", S.p.project, "", "") +
        il("Location:", S.p.location, "", "") +
        `<div style="height:8px"></div>` +
        lt + `<div class="dgrid">${grid}</div>` + mt + `</section>`;
    }

    const live = () => { if ($("dres").style.display !== "none") $("dsum").innerHTML = sumHTML(); };

    // ---- door rows ----
    function totals() {
      let sw = 0, sl = 0;
      S.d.rows.forEach(r => {
        if (!isNum(r.w) || !isNum(r.h) || String(r.t ?? "").trim() === "") return;
        if (isSliding(r.t)) sl++; else sw++;
      });
      $("dtot").textContent = "Doors: " + (sw + sl) + "   |   Sweep: " + sw + "   |   Sliding: " + sl;
    }

    // a row that has data but no wall thickness gets a red outline
    function markMissing() {
      $("drows").querySelectorAll('input[data-c="th"]').forEach(inp => {
        const r = S.d.rows[inp.dataset.r];
        inp.classList.toggle("miss", !!r && String(r.th ?? "").trim() === "" && K.some(k => k !== "th" && String(r[k] ?? "").trim() !== ""));
      });
    }

    function renderRows() {
      const d = S.d;
      if (!d.rows.length || filled(d.rows[d.rows.length - 1])) d.rows.push(blank());
      $("drows").innerHTML = d.rows.map((r, i) =>
        `<tr><td class="rh" data-rh="${i}" title="Click to select the whole row">${i + 1}</td>` +
        K.map(k => `<td><input data-r="${i}" data-c="${k}"${k === "th" ? ' list="dth"' : k === "t" ? ' list="dtyp"' : k === "lr" ? ' list="dlr"' : ""} value="${esc(r[k])}"></td>`).join("") +
        `<td><button data-del="${i}" type="button" style="border:0">✕</button></td></tr>`).join("") +
        `<datalist id="dth">${THS.map(o => `<option value="${o}">`).join("")}</datalist><datalist id="dtyp"><option value="SWEEP"><option value="SWING"><option value="SLIDING"></datalist><datalist id="dlr"><option value="L"><option value="R"></datalist>`;
      totals();
      paintSel();
      markMissing();
    }

    function render() { renderRows(); live(); }

    $("drows").addEventListener("input", e => {
      const d = e.target.dataset;
      if (d.r == null) return;
      S.d.rows[d.r][d.c] = e.target.value;
      totals();
      markMissing();
      live();
      // typing in the last row opens a new empty row below it
      if (Number(d.r) === S.d.rows.length - 1 && String(e.target.value).trim() !== "") {
        const pos = e.target.selectionStart;
        renderRows();
        const inp = $("drows").querySelector(`input[data-r="${d.r}"][data-c="${d.c}"]`);
        if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (x) {} }
      }
    });
    $("drows").addEventListener("click", e => {
      const i = e.target.dataset.del;
      if (i == null) return;
      S.d.rows.splice(i, 1);
      renderRows();
      live();
    });
    // Paste a block of cells copied from Excel / Google Sheets (starts at the clicked cell, or at the selection)
    const pasteBlock = (txt, r0, c0) => {
      const lines = txt.replace(/\r/g, "").split("\n");
      while (lines.length && lines[lines.length - 1].trim() === "") lines.pop();
      lines.forEach(line => {
        const cells = line.split("\t").map(v => v.trim());
        const up = cells.map(v => v.toUpperCase());
        if (cells.every(v => v === "") || (up.includes("WIDTH") && up.includes("HEIGHT"))) return; // blank / header row
        while (S.d.rows.length <= r0) S.d.rows.push(blank());
        cells.forEach((v, i) => { const k = K[c0 + i]; if (k) S.d.rows[r0][k] = v; });
        r0++;
      });
    };
    const isMulti = txt => /[\t\r\n]/.test(txt.replace(/[\r\n]+$/, ""));
    $("drows").addEventListener("paste", e => {
      const t = e.target;
      if (t.dataset.r == null) return;
      const txt = (e.clipboardData || window.clipboardData).getData("text");
      if (!isMulti(txt)) return; // single value: normal paste
      e.preventDefault();
      pasteBlock(txt, Number(t.dataset.r), K.indexOf(t.dataset.c));
      renderRows();
      live();
    });

    // ---- Excel-like selection (same behaviour as the Panels table of the truck plan) ----
    // click a column title / row number to select it, Shift+click or drag to extend, Delete clears,
    // Ctrl+C / Ctrl+X copy, Ctrl+V pastes at the selection.
    let SEL = null;
    let ANCHOR = null;
    let DRAG = false;
    const card = $("drows").closest(".card");
    card.tabIndex = -1;
    const LASTC = K.length - 1;
    const isField = el => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    const focusSurface = () => {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      card.focus({ preventScroll: true });
    };
    const setSel = (ar, ac, br, bc) => {
      SEL = { r1: Math.min(ar, br), r2: Math.max(ar, br), c1: Math.min(ac, bc), c2: Math.max(ac, bc) };
      paintSel();
    };
    const clearSel = () => { SEL = null; paintSel(); };
    const forSel = fn => {
      if (!SEL) return;
      for (let r = SEL.r1; r <= Math.min(SEL.r2, S.d.rows.length - 1); r++) for (let c = SEL.c1; c <= SEL.c2; c++) fn(r, c);
    };
    function paintSel() {
      const tb = $("drows");
      const head = tb.closest("table").tHead;
      tb.querySelectorAll(".sel, .selh").forEach(el => el.classList.remove("sel", "selh"));
      head.querySelectorAll(".selh").forEach(el => el.classList.remove("selh"));
      if (!SEL) return;
      const n = S.d.rows.length;
      if (SEL.r1 >= n) { SEL = null; return; }
      if (SEL.r2 >= n) SEL.r2 = n - 1;
      Array.from(tb.rows).forEach((tr, r) => {
        if (r < SEL.r1 || r > SEL.r2) return;
        if (SEL.c1 === 0 && SEL.c2 === LASTC) tr.cells[0].classList.add("selh");
        for (let c = SEL.c1; c <= SEL.c2; c++) tr.cells[c + 1].classList.add("sel");
      });
      if (SEL.r1 === 0 && SEL.r2 === n - 1) {
        for (let c = SEL.c1; c <= SEL.c2; c++) head.querySelector(`[data-hc="${c}"]`).classList.add("selh");
      }
    }
    const selTSV = () => {
      const lines = [];
      for (let r = SEL.r1; r <= Math.min(SEL.r2, S.d.rows.length - 1); r++) {
        const cells = [];
        for (let c = SEL.c1; c <= SEL.c2; c++) cells.push(String(S.d.rows[r][K[c]] ?? ""));
        lines.push(cells.join("\t"));
      }
      while (lines.length > 1 && /^\t*$/.test(lines[lines.length - 1])) lines.pop();
      return lines.join("\n");
    };
    const clearCells = () => { forSel((r, c) => { S.d.rows[r][K[c]] = ""; }); renderRows(); live(); };

    $("drows").closest("table").tHead.addEventListener("click", e => {
      const th = e.target.closest("[data-hc]");
      if (!th) return;
      const last = S.d.rows.length - 1;
      if (th.dataset.hc === "all") {
        setSel(0, 0, last, LASTC);
      } else {
        const c = Number(th.dataset.hc);
        if (e.shiftKey && ANCHOR && SEL && SEL.r1 === 0 && SEL.r2 === last) setSel(0, ANCHOR.c, last, c);
        else { setSel(0, c, last, c); ANCHOR = { r: 0, c }; }
      }
      focusSurface();
    });
    $("drows").addEventListener("click", e => {
      const h = e.target.closest("[data-rh]");
      if (!h) return;
      const r = Number(h.dataset.rh);
      if (e.shiftKey && ANCHOR) setSel(ANCHOR.r, 0, r, LASTC);
      else { setSel(r, 0, r, LASTC); ANCHOR = { r, c: 0 }; }
      focusSurface();
    });
    $("drows").addEventListener("mousedown", e => {
      const d = e.target.dataset;
      if (d.r == null) return;
      const r = Number(d.r);
      const c = K.indexOf(d.c);
      if (e.shiftKey && ANCHOR) {
        e.preventDefault();
        setSel(ANCHOR.r, ANCHOR.c, r, c);
        focusSurface();
        return;
      }
      ANCHOR = { r, c };
      DRAG = true;
      if (SEL) clearSel();
    });
    $("drows").addEventListener("mouseover", e => {
      if (!DRAG || !ANCHOR) return;
      const d = e.target.dataset;
      if (d.r == null) return;
      const r = Number(d.r);
      const c = K.indexOf(d.c);
      if (!SEL && r === ANCHOR.r && c === ANCHOR.c) return;
      setSel(ANCHOR.r, ANCHOR.c, r, c);
      window.getSelection().removeAllRanges();
      focusSurface();
    });
    document.addEventListener("mouseup", () => { DRAG = false; });
    document.addEventListener("mousedown", e => { if (SEL && !card.contains(e.target)) clearSel(); });

    card.addEventListener("keydown", e => {
      if (!SEL || isField(e.target)) return;
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); clearCells(); }
      else if (e.key === "Escape") clearSel();
    });
    ["copy", "cut"].forEach(ev => card.addEventListener(ev, e => {
      if (!SEL || isField(e.target)) return;
      e.clipboardData.setData("text/plain", selTSV());
      e.preventDefault();
      if (ev === "cut") clearCells();
    }));
    // paste while cells are selected: a single value fills the selection, a block starts at its top-left cell
    card.addEventListener("paste", e => {
      if (!SEL || isField(e.target)) return;
      const txt = (e.clipboardData || window.clipboardData).getData("text");
      e.preventDefault();
      if (!isMulti(txt)) forSel((r, c) => { S.d.rows[r][K[c]] = txt.trim(); });
      else pasteBlock(txt, SEL.r1, SEL.c1);
      SEL = null;
      renderRows();
      live();
    });
    $("ddel").onclick = () => {
      if (!SEL || SEL.c1 !== 0 || SEL.c2 !== LASTC) return;
      S.d.rows.splice(SEL.r1, SEL.r2 - SEL.r1 + 1);
      SEL = null;
      renderRows();
      live();
    };
    $("dadd").onclick = () => { S.d.rows.push(blank()); renderRows(); };
    $("dclr").onclick = () => { S.d.rows = [blank()]; renderRows(); live(); };
    $("dsmp").onclick = () => {
      S.d.rows = SAMPLE.map(a => ({ n: String(a[0]), th: String(a[1]), w: String(a[2]), h: String(a[3]), t: a[4], lr: a[5] }));
      renderRows();
      live();
    };

    // ---- output ----
    $("dgo").onclick = () => { $("dres").style.display = ""; $("dsum").innerHTML = sumHTML(); };

    $("dcp").onclick = async () => {
      const { blocks, mat } = calc();
      let txt = blocks.map(b => b.text).join("\n\n");
      if (mat.length) txt += "\n\nPRODUCT DESCRIPTION\tPCS\n" + mat.map(m => m[0] + "\t" + m[1]).join("\n");
      const done = () => { const b = $("dcp"); b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy text"; }, 1400); };
      try { await navigator.clipboard.writeText(txt); done(); }
      catch (x) {
        const ta = document.createElement("textarea");
        ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (y) {}
        ta.remove();
      }
    };

    $("dpr").onclick = () => {
      let ps = document.getElementById("pgs");
      if (!ps) { ps = document.createElement("style"); ps.id = "pgs"; document.head.appendChild(ps); }
      ps.textContent = "@page{size:letter portrait;margin:.25in}";
      const old = document.title;
      document.title = fileBase() + " Door Summary";
      // shrink the page (only if needed) so the whole Door Summary fits on one Letter page
      const pg = $("dsum").querySelector(".pg");
      const undo = () => { document.title = old; if (pg) { pg.style.zoom = ""; pg.style.pageBreakAfter = ""; } };
      if (pg) {
        const z = Math.min(1.05, 985 / pg.offsetHeight, 760 / pg.offsetWidth);
        pg.style.zoom = String(z);
        pg.style.pageBreakAfter = "auto";
      }
      window.onafterprint = undo;
      window.print();
      setTimeout(undo, 1500);
    };

    $("svd").onclick = () => {
      const info = {};
      INFO_KEYS.forEach(k => { info[k] = S.p[k]; });
      saveJSON({ kind: "doors", p: info, d: S.d }, fileBase() + " Doors.json", "Door summary");
    };
    $("ldd").onchange = openProject;

    hookDoor = live;
    fix();
    render();
    return { fix, render, live };
  })();

  fields("fs", SET);
  fields("fi", INF);
  rowsUI();
  hint();

  // Combined PDF export with section selection (all sections are selected by default).
  const pdfDialog = $("pdf-dialog");
  const pdfChecks = [$("pdf-inc-packing"), $("pdf-inc-material"), $("pdf-inc-doors"), $("pdf-inc-cutting"), $("pdf-inc-truck-plan")];
  const closePdfDialog = () => { pdfDialog.classList.remove("open"); pdfDialog.setAttribute("aria-hidden", "true"); };
  $("pdfw").onclick = () => { pdfDialog.classList.add("open"); pdfDialog.setAttribute("aria-hidden", "false"); };
  pdfDialog.querySelectorAll("[data-pdf-close]").forEach(b => b.addEventListener("click", closePdfDialog));
  $("pdf-select-all").onclick = () => { const all = pdfChecks.every(c => c.checked); pdfChecks.forEach(c => c.checked = !all); $("pdf-select-all").textContent = all ? "Select all" : "Clear all"; };
  $("pdf-confirm").onclick = () => {
    const chosen = pdfChecks.map(c => c.checked);
    if (!chosen.some(Boolean)) { alert("Select at least one section to include."); return; }
    closePdfDialog();
    const root = document.createElement("div");
    root.id = "pdf-print-root";
    root.style.cssText = "position:fixed;left:-12000px;top:0;width:8in;display:block;background:#fff;color:#000;padding:0;box-sizing:border-box;";
    const addSection = (source, emptyText) => {
      const section = document.createElement("section");
      section.className = "pdf-print-section";
      if (source) {
        const clone = source.cloneNode(true);
        clone.style.display = "block";
        clone.removeAttribute("id");
        section.appendChild(clone);
      } else {
        const note = document.createElement("p");
        note.className = "pdf-empty";
        note.textContent = emptyText;
        section.appendChild(note);
      }
      root.appendChild(section);
    };
    if (chosen[0]) addSection($("res").style.display !== "none" && $("lists").innerHTML.trim() ? $("lists") : null, "Truck packing list has not been generated yet.");
    if (chosen[1]) addSection($("qres").style.display !== "none" && $("qsum").innerHTML.trim() ? $("qsum") : null, "Material summary has not been generated yet.");
    if (chosen[2]) addSection($("dres").style.display !== "none" && $("dsum").innerHTML.trim() ? $("dsum") : null, "Door summary has not been generated yet.");
    if (chosen[3]) addSection(cutHTML(S.p, S.rows, currentLogo()), "Cutting list has not been generated yet.");
    if (chosen[4]) addSection($("res").style.display !== "none" && $("plan").innerHTML.trim() ? $("plan") : null, "Truck plan has not been generated yet.");
    document.body.appendChild(root);
    // Keep the truck drawing readable while fitting the printable page width.
    root.querySelectorAll(".truck").forEach(t => {
      const inner = t.firstElementChild;
      const w = inner ? (inner.offsetWidth || 1000) : 1000;
      // Scale the truck drawing itself, not its full-width wrapper. This keeps
      // the left/right print margins symmetrical on every Letter page.
      t.style.setProperty("--pdf-truck-zoom", String(Math.min(1, 720 / w)));
    });
    const oldTitle = document.title;
    document.title = fileBase() + " PDF";
    document.body.classList.add("pdf-export");
    const cleanup = () => {
      document.body.classList.remove("pdf-export");
      if (root.parentNode) root.parentNode.removeChild(root);
      document.title = oldTitle;
      window.onafterprint = null;
    };
    window.onafterprint = cleanup;
    window.print();
    setTimeout(cleanup, 1800);
  };
// ============================================================================
// ADMIN TOOLS - password protected editor for the calculation settings (CFG)
// ============================================================================
(function () {
  const HASH = "9dfa7cf4b9df5b10a262bc73ca2c6c1dbdd41e9332eb4c42a58d16d0d6b49b0b"; // SHA-256 of the admin password (the password itself is not stored in this file)
  const $a = id => document.getElementById(id);
  const MODS = [["t", "Truck Plan"], ["q", "Quotation"], ["d", "Door Summary"]];
  const dlg = $a("admDlg");
  let cur = "t";

  CFG.applyAll();

  // ----- Admin screen -----
  const hex = async t => { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); };
  const msg = (t, c) => { const e = $a("admMsg"); if (e) { e.textContent = t; e.className = "adm-msg " + (c || ""); } };
  const lock = () => { dlg.hidden = true; dlg.innerHTML = ""; };
  const head = () => `<div class="adm-h"><b>ADMIN TOOLS · ENGINEERING SETTINGS</b><button type="button" id="admLock">Lock &amp; Exit</button></div>`;

  function gate() {
    dlg.innerHTML = `<div class="adm">${head()}<form class="adm-gate" id="admForm" autocomplete="off"><b>Enter the admin password</b><input type="password" id="admPw" autocomplete="off" placeholder="Password"><div class="adm-msg" id="admMsg" style="padding:0"></div><button type="submit" class="p">UNLOCK</button></form></div>`;
    $a("admLock").onclick = lock;
    $a("admPw").focus();
    $a("admForm").onsubmit = async e => {
      e.preventDefault();
      try {
        if ((await hex($a("admPw").value)) === HASH) { screen(); return; }
        msg("Incorrect password. Access denied.", "err");
      } catch (err) { msg("This browser cannot verify the password securely. Please use Chrome, Edge or Firefox.", "err"); }
      $a("admPw").value = "";
    };
  }

  function screen() {
    const list = CFG.defs.filter(d => d.m === cur);
    let g = "", rows = "";
    list.forEach(d => {
      if (d.g !== g) { g = d.g; rows += `<tr class="g"><td colspan="5">${esc(g)}</td></tr>`; }
      const v = CFG.get(d.k);
      rows += `<tr data-k="${esc(d.k)}" class="${CFG.isMod(d.k) ? "mod" : ""}"><td>${esc(d.n)}<br><small>Default: ${d.v}</small></td>
        <td><input type="number" step="any" value="${v}" data-k="${esc(d.k)}"></td><td>${esc(d.u)}</td>
        <td><small>${esc(d.d || "")}</small><br><span class="tag m" ${CFG.isMod(d.k) ? "" : "hidden"}>MODIFIED</span><span class="tag u" hidden>UNSAVED</span></td>
        <td><button type="button" data-r="${esc(d.k)}">Restore</button></td></tr>`;
    });
    dlg.innerHTML = `<div class="adm">${head()}<div class="adm-tabs">${MODS.map(m => `<button type="button" data-t="${m[0]}" class="${m[0] === cur ? "on" : ""}">${m[1]}</button>`).join("")}</div>
      <div class="adm-msg" id="admMsg"></div><div class="adm-scroll"><table><thead><tr><th style="width:30%">Setting</th><th style="width:14%">Value</th><th style="width:9%">Unit</th><th>Description</th><th style="width:88px"></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="adm-f"><button type="button" class="p" id="admSave">SAVE CHANGES</button><button type="button" id="admResetMod">Reset ${MODS.find(m => m[0] === cur)[1]} to Default</button><span class="sp"></span><small>Each module keeps its own settings. Saved in this browser.</small></div></div>`;
    $a("admLock").onclick = lock;
    dlg.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { cur = b.dataset.t; screen(); });
    const mark = i => {
      const tr = i.closest("tr"), d = CFG.by[i.dataset.k], n = Number(i.value);
      tr.querySelector(".tag.u").hidden = !(i.value.trim() === "" || n !== CFG.get(d.k));
      i.classList.remove("bad");
    };
    dlg.querySelectorAll("input[data-k]").forEach(i => i.oninput = () => mark(i));
    dlg.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
      const i = dlg.querySelector(`input[data-k="${CSS.escape(b.dataset.r)}"]`);
      i.value = CFG.by[b.dataset.r].v; mark(i); msg("Default restored in the field. Press Save Changes to apply.", "");
    });
    $a("admSave").onclick = () => {
      const inputs = [...dlg.querySelectorAll("input[data-k]")];
      let bad = 0;
      inputs.forEach(i => {
        const d = CFG.by[i.dataset.k], t = i.value.trim(), n = Number(t);
        const ok = t !== "" && isFinite(n) && n >= (d.min ?? 0) && (d.max === undefined || n <= d.max);
        i.classList.toggle("bad", !ok); if (!ok) bad++;
      });
      if (bad) { msg(bad + " invalid value(s): values cannot be empty, non-numeric or below the allowed minimum. Nothing was saved.", "err"); return; }
      inputs.forEach(i => CFG.set(i.dataset.k, Number(i.value)));
      CFG.save(); CFG.applyAll(); refresh(); screen(); msg("Saved. The new values are now used by the calculations.", "ok");
    };
    $a("admResetMod").onclick = () => {
      if (!confirm("Reset ALL " + MODS.find(m => m[0] === cur)[1] + " settings to their original defaults?")) return;
      CFG.resetMod(cur); CFG.save(); CFG.applyAll(); refresh(); screen(); msg("Module restored to defaults.", "ok");
    };
  }

  // re-draw the quotation inputs so size columns follow the new values (other results update on the next Generate)
  function refresh() {
    try { const e = document.querySelector('#qt select[data-p="len"]'); if (e) e.dispatchEvent(new Event("change", { bubbles: true })); } catch (err) {}
  }

  $a("adm").onclick = () => { dlg.hidden = false; gate(); };
  window.addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.hidden) lock(); });
})();
