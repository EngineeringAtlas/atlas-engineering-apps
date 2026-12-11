// ============================================================================
// UI BINDINGS, STATE PERSISTENCE & EXPORT / PRINT CONTROLS
// ============================================================================
// (this UI code used to sit inside an `if (typeof document !== "undefined")` block; it now loads as plain browser scripts)
  const $ = id => document.getElementById(id);

  const applyTheme = dark => {
    document.body.classList.toggle("dark", !!dark);
    const btn = $("dm");
    if (btn) {
      btn.innerHTML = dark ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
      btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
  };

  (() => {
    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem("tpp_theme");
    } catch (e) {}
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(savedTheme ? savedTheme === "dark" : prefersDark);

    const btn = $("dm");
    if (btn) {
      btn.onclick = () => {
        const next = !document.body.classList.contains("dark");
        applyTheme(next);
        try {
          localStorage.setItem("tpp_theme", next ? "dark" : "light");
        } catch (e) {}
      };
    }
  })();

  const SET = [
    ["truckType", "Truck type", ["10 Wheeler", "6 Wheeler", "Custom"]],
    ["L", "Truck length (m)"],
    ["W", "Truck width (m)"],
    ["H", "Truck height (m)"],
    ["T", "Default thickness (mm)", [25, 50, 75, 100, 150]],
    ["stacking", "Width stacking (rows)", ["1", "2"]],
    ["paired", "Paired panel", ["NO", "YES"]]
  ];

  const INF = [
    ["customer", "Customer"],
    ["project", "Project"],
    ["location", "Location"],
    ["date", "Date"],
    ["ptype", "Panel type"],
    ["prep", "Prepared by", ["E.C.", "A.K.M.", "B.N.D.B.", "Custom"]],
    ["chk", "Checked by", ["E.C.", "A.K.M.", "B.N.D.B.", "Custom"]],
    ["po", "PO no."],
    ["outSkin", "Outer skin (mm)", [["0.4", "0.40"], ["0.5", "0.50"], ["0.6", "0.60"]]],
    ["inSkin", "Inner skin (mm / Alu. Kraft)", [["0.4", "0.40"], ["0.5", "0.50"], ["0.6", "0.60"], ["A", "Alu. Kraft"]]]
  ];

  const SAMPLE = [[80, 3000, "100"], [60, 3000, "75"]];
  const textMM = line => {
    const m = line.match(/×[^×=]*×\s*([\d.]+)\s*MM/i) || line.match(/([\d.]+)\s*MM/i);
    return m ? String(Number(m[1])) + (/slab|aps/i.test(line) ? " SLAB" : "") : "";
  };
  const toRows = a => a.map(x => ({ q: x[0], l: x[1], t: x[2] }));

  let S = {
    p: {
      truckType: "10 Wheeler",
      L: 9.3,
      W: 2.3,
      H: 2.3,
      T: "",
      stacking: "2",
      paired: "NO",
      vert: "",
      pw: 1.15,
      customer: "",
      project: "",
      location: "",
      ptype: "",
      prep: "",
      chk: "",
      prepCustom: "",
      chkCustom: "",
      po: "",
      inSkin: "0.4",
      outSkin: "0.4"
    },
    rows: [{ q: "", l: "", t: "" }],
    logo: ""
  };

  const PH = {
    customer: "Customer Name",
    project: "Project Name",
    location: "Location",
    po: "26-001"
  };

  let R = null;

  let hookDoor = null; // set by the Door summary module so its page follows Project info changes
  const save = () => {
    // Intentionally not stored in the browser: every time the page is opened it starts from the defaults.
    renderCut();
    if (hookDoor) hookDoor();
  };

  // The header logo is fixed: always the built-in Atlas logo.
  const currentLogo = () => DEFAULT_LOGO;

  // Re-render the cutting list from current panel rows / project info (only while its tab is open).
  const renderCut = () => {
    const el = $("cut");
    if (el && el.style.display !== "none") el.innerHTML = cutHTML(S.p, S.rows, currentLogo());
  };

  S.logo = "";
  if (!S.p.date) {
    const d = new Date();
    S.p.date = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  Object.keys(PH).forEach(k => {
    if (S.p[k] === PH[k]) S.p[k] = "";
  });
  if (!S.p.truckType) S.p.truckType = "10 Wheeler";
  if (Number(S.p.T) === 100) S.p.T = "";
  if (!S.p.stacking) S.p.stacking = "2";
  if (!S.p.paired) S.p.paired = "NO";
  if (S.p.prep === "E.C.") S.p.prep = "";
  if (S.p.chk === "A.K.M.") S.p.chk = "";
  if (S.p.prep && S.p.prep !== "Custom" && !["E.C.", "A.K.M.", "B.N.D.B."].includes(S.p.prep)) {
    S.p.prepCustom = S.p.prep;
    S.p.prep = "Custom";
  }
  if (S.p.chk && S.p.chk !== "Custom" && !["E.C.", "A.K.M.", "B.N.D.B."].includes(S.p.chk)) {
    S.p.chkCustom = S.p.chk;
    S.p.chk = "Custom";
  }

  const PTYPES = ["AWP", "ACP", "ARP", "APS"];
  const ptHTML = () => {
    const on = ptTokens(S.p.ptype);
    return `<div class="pt" style="grid-column:1/-1">Panel type<div class="cb">${PTYPES.map(t => `<label class="ck"><input type="checkbox" data-pt="${t}"${on.includes(t) ? " checked" : ""}>${t}</label>`).join("")}<span id="pwv" style="color:var(--muted);font-size:12px;margin-left:8px">Panel width: ${panelWidths(S.p).map(w => Math.round(w * 1000) + "mm").join(" & ")}</span></div></div>`;
  };

  const skinState = () => {
    const off = !skinsApply(S.p);
    ["inSkin", "outSkin"].forEach(k => {
      const el = document.querySelector(`[data-k="${k}"]`);
      if (el) el.disabled = off;
    });
  };

  function applyTruckPreset(type) {
    S.p.truckType = type;
    const g = CFG.get;
    if (type === "10 Wheeler") Object.assign(S.p, { L: g("t.L10"), W: g("t.W10"), H: g("t.H10") });
    if (type === "6 Wheeler") Object.assign(S.p, { L: g("t.L6"), W: g("t.W6"), H: g("t.H6") });
  }

  function updateTruckControls() {
    const custom = S.p.truckType === "Custom";
    ["L", "W", "H"].forEach(k => {
      const el = document.querySelector(`[data-k="${k}"]`);
      if (el) el.disabled = !custom;
    });
  }

  function fields(box, list) {
    $(box).innerHTML = list.map(f => {
      if (f[0] === "ptype") return ptHTML();
      if (f[0] === "date") return `<label>${f[1]}<input type="date" data-k="date" value="${esc(S.p.date || "")}"></label>`;
      if (f[0] === "inSkin" || f[0] === "outSkin") {
        const cur = String(S.p[f[0]] ?? "");
        const opts = f[2].slice();
        if (cur !== "" && !opts.some(o => o[0] === cur)) opts.unshift([cur, cur]);
        return `<label>${f[1]}<select data-k="${f[0]}">${opts.map(o => `<option value="${esc(o[0])}"${cur === o[0] ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select></label>`;
      }
      if (["truckType", "T", "stacking", "paired", "prep", "chk"].includes(f[0])) {
        const opts = (f[0] === "T" || f[0] === "prep" || f[0] === "chk") ? ["", ...f[2]] : f[2];
        const customField = (f[0] === "prep" || f[0] === "chk") && S.p[f[0]] === "Custom";
        const customKey = f[0] === "prep" ? "prepCustom" : "chkCustom";
        return `<label>${f[1]}<select data-k="${f[0]}">${opts.map(o => `<option value="${o}"${String(S.p[f[0]] ?? "") === String(o) ? " selected" : ""}>${o === "" ? "-Select-" : o}</option>`).join("")}</select>${(f[0] === "prep" || f[0] === "chk") ? `<input data-k="${customKey}" ${customField ? "" : "style=\"display:none\""} placeholder="Enter name / initials" value="${esc(S.p[customKey] || "")}">` : ""}</label>`;
      }
      return `<label>${f[1]}<input data-k="${f[0]}" placeholder="${PH[f[0]] || ""}" value="${esc(S.p[f[0]])}"></label>`;
    }).join("");

    if (box === "fi") setTimeout(skinState, 0);
    if (box === "fs") updateTruckControls();

    $(box).oninput = e => {
      const t = e.target;
      if (t.dataset.pt) {
        const checks = [...$(box).querySelectorAll("[data-pt]")];
        const selected = t.dataset.pt;
        if (t.checked && selected === "ARP") {
          checks.forEach(x => {
            if (x.dataset.pt !== "ARP") x.checked = false;
          });
        } else if (t.checked && selected !== "ARP") {
          const arp = checks.find(x => x.dataset.pt === "ARP");
          if (arp) arp.checked = false;
        }
        S.p.ptype = checks.filter(x => x.checked).map(x => x.dataset.pt).join(" & ");
        skinState();
        hint();
        $("pwv").textContent = "Panel width: " + panelWidths(S.p).map(w => Math.round(w * 1000) + "mm").join(" & ");
        save();
        return;
      }
      if (!t.dataset.k) return;
      if (t.dataset.k === "truckType") {
        applyTruckPreset(t.value);
        fields("fs", SET);
        hint();
        save();
        return;
      }
      S.p[t.dataset.k] = t.value;
      if (t.dataset.k === "prep" || t.dataset.k === "chk") {
        fields("fi", INF);
        save();
        return;
      }
      if (box === "fs") hint();
      save();
    };
  }

  function hint() {
    // Vertical capacity is derived from panel thickness and truck height; width stacking selects 1 or 2 rows.
  }

  // ---- Excel-like selection in the Panels table ----
  // click a column title / row number to select it, Shift+click or drag to extend, Delete clears,
  // Ctrl+C / Ctrl+X copy, Ctrl+V pastes at the selection. Typing in the last row adds a new row.
  const PK = ["q", "l", "t"];
  let SEL = null;
  let ANCHOR = null;
  let DRAG = false;
  const panelCard = () => $("rows").closest(".card");
  panelCard().tabIndex = -1;
  const isField = el => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
  const focusSurface = () => {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    panelCard().focus({ preventScroll: true });
  };
  const setSel = (ar, ac, br, bc) => {
    SEL = { r1: Math.min(ar, br), r2: Math.max(ar, br), c1: Math.min(ac, bc), c2: Math.max(ac, bc) };
    paintSel();
  };
  const clearSel = () => { SEL = null; paintSel(); };
  const forSel = fn => {
    if (!SEL) return;
    for (let r = SEL.r1; r <= Math.min(SEL.r2, S.rows.length - 1); r++) for (let c = SEL.c1; c <= SEL.c2; c++) fn(r, c);
  };
  function paintSel() {
    const tb = $("rows");
    const head = tb.closest("table").tHead;
    tb.querySelectorAll(".sel, .selh").forEach(el => el.classList.remove("sel", "selh"));
    head.querySelectorAll(".selh").forEach(el => el.classList.remove("selh"));
    if (!SEL) return;
    const n = S.rows.length;
    if (SEL.r1 >= n) { SEL = null; return; }
    if (SEL.r2 >= n) SEL.r2 = n - 1;
    Array.from(tb.rows).forEach((tr, r) => {
      if (r < SEL.r1 || r > SEL.r2) return;
      if (SEL.c1 === 0 && SEL.c2 === 2) tr.cells[0].classList.add("selh");
      for (let c = SEL.c1; c <= SEL.c2; c++) tr.cells[c + 1].classList.add("sel");
    });
    if (SEL.r1 === 0 && SEL.r2 === n - 1) {
      for (let c = SEL.c1; c <= SEL.c2; c++) head.querySelector(`[data-hc="${c}"]`).classList.add("selh");
    }
  }
  const selTSV = () => {
    const lines = [];
    for (let r = SEL.r1; r <= Math.min(SEL.r2, S.rows.length - 1); r++) {
      const cells = [];
      for (let c = SEL.c1; c <= SEL.c2; c++) cells.push(String(S.rows[r][PK[c]] ?? ""));
      lines.push(cells.join("\t"));
    }
    while (lines.length > 1 && /^\t*$/.test(lines[lines.length - 1])) lines.pop();
    return lines.join("\n");
  };
  const clearCells = () => { forSel((r, c) => { S.rows[r][PK[c]] = ""; }); rowsUI(); save(); };

  $("rows").closest("table").tHead.addEventListener("click", e => {
    const th = e.target.closest("[data-hc]");
    if (!th) return;
    const last = S.rows.length - 1;
    if (th.dataset.hc === "all") {
      setSel(0, 0, last, 2);
    } else {
      const c = Number(th.dataset.hc);
      if (e.shiftKey && ANCHOR && SEL && SEL.r1 === 0 && SEL.r2 === last) setSel(0, ANCHOR.c, last, c);
      else { setSel(0, c, last, c); ANCHOR = { r: 0, c }; }
    }
    focusSurface();
  });

  $("rows").addEventListener("click", e => {
    const h = e.target.closest("[data-rh]");
    if (!h) return;
    const r = Number(h.dataset.rh);
    if (e.shiftKey && ANCHOR) setSel(ANCHOR.r, 0, r, 2);
    else { setSel(r, 0, r, 2); ANCHOR = { r, c: 0 }; }
    focusSurface();
  });

  $("rows").addEventListener("mousedown", e => {
    const d = e.target.dataset;
    if (d.r == null) return;
    const r = Number(d.r);
    const c = PK.indexOf(d.c);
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

  $("rows").addEventListener("mouseover", e => {
    if (!DRAG || !ANCHOR) return;
    const d = e.target.dataset;
    if (d.r == null) return;
    const r = Number(d.r);
    const c = PK.indexOf(d.c);
    if (!SEL && r === ANCHOR.r && c === ANCHOR.c) return;
    setSel(ANCHOR.r, ANCHOR.c, r, c);
    window.getSelection().removeAllRanges();
    focusSurface();
  });

  document.addEventListener("mouseup", () => { DRAG = false; });
  document.addEventListener("mousedown", e => {
    if (SEL && !panelCard().contains(e.target)) clearSel();
  });

  panelCard().addEventListener("keydown", e => {
    if (!SEL || isField(e.target)) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); clearCells(); }
    else if (e.key === "Escape") clearSel();
  });

  ["copy", "cut"].forEach(ev => panelCard().addEventListener(ev, e => {
    if (!SEL || isField(e.target)) return;
    e.clipboardData.setData("text/plain", selTSV());
    e.preventDefault();
    if (ev === "cut") clearCells();
  }));

  $("dsel").onclick = () => {
    if (!SEL || SEL.c1 !== 0 || SEL.c2 !== 2) return;
    S.rows.splice(SEL.r1, SEL.r2 - SEL.r1 + 1);
    SEL = null;
    rowsUI();
    save();
  };

  function rowsUI() {
    // always keep one empty row at the bottom (auto-add row)
    const filled = r => r && (String(r.q ?? "").trim() !== "" || String(r.l ?? "").trim() !== "" || String(r.t ?? "").trim() !== "");
    if (!S.rows.length || filled(S.rows[S.rows.length - 1])) S.rows.push({ q: "", l: "", t: "" });
    $("rows").innerHTML = S.rows
      .map((r, i) => `<tr><td class="rh" data-rh="${i}" title="Click to select the whole row">${i + 1}</td><td><input data-r="${i}" data-c="q" value="${esc(r.q)}"></td><td><input data-r="${i}" data-c="l" value="${esc(r.l)}"></td><td><input data-r="${i}" data-c="t" list="dlt" value="${esc(r.t)}"></td><td><button data-del="${i}" type="button" style="border:0">✕</button></td></tr>`)
      .join("") +
      `<datalist id="dlt">${["25", "50", "75", "100", "150", "25 SLAB", "50 SLAB", "75 SLAB", "100 SLAB", "150 SLAB"].map(o => `<option value="${o}">`).join("")}</datalist>`;
    totals();
    paintSel();
  }

  function totals() {
    let q = 0;
    let lm = 0;
    S.rows.forEach(r => {
      const a = Number(r.q) || 0;
      const l = Number(r.l) || 0;
      q += a;
      lm += a * l;
    });
    $("tot").textContent = "Total PCS: " + q + "   |   Total LM: " + (lm / 1000).toFixed(2);
  }

  $("rows").oninput = e => {
    const d = e.target.dataset;
    if (d.r != null) {
      S.rows[d.r][d.c] = e.target.value;
      totals();
      save();
      // typing in the last row opens a new empty row below it
      if (Number(d.r) === S.rows.length - 1 && String(e.target.value).trim() !== "") {
        const pos = e.target.selectionStart;
        rowsUI();
        const inp = $("rows").querySelector(`input[data-r="${d.r}"][data-c="${d.c}"]`);
        if (inp) {
          inp.focus();
          try { inp.setSelectionRange(pos, pos); } catch (x) {}
        }
      }
    }
  };

  $("rows").onclick = e => {
    const i = e.target.dataset.del;
    if (i != null) {
      S.rows.splice(i, 1);
      rowsUI();
      save();
    }
  };

  $("add").onclick = () => {
    S.rows.push({ q: "", l: "", t: "" });
    rowsUI();
    save();
  };

  $("clr").onclick = () => {
    S.rows = [{ q: "", l: "", t: "" }];
    rowsUI();
    save();
  };

  $("smp").onclick = () => {
    S.rows = toRows(SAMPLE);
    rowsUI();
    save();
  };

  $("pst").onclick = () => {
    $("pbox").style.display = $("pbox").style.display === "none" ? "block" : "none";
  };

  $("rows").closest(".card").onpaste = e => {
    if (e.target.tagName === "TEXTAREA") return;
    const tx = (e.clipboardData || window.clipboardData).getData("text");
    if (SEL && e.target.dataset.r == null && !/\t|\n/.test(tx.trim()) && !/PCS/i.test(tx)) {
      e.preventDefault();
      forSel((r, c) => { S.rows[r][PK[c]] = tx.trim().replace(/,/g, ""); });
      rowsUI();
      save();
      return;
    }
    if (!/\t|\n/.test(tx.trim()) && !/PCS/i.test(tx)) return;
    e.preventDefault();
    const d = e.target.dataset;
    const K = ["q", "l", "t"];
    const r0 = d.r != null ? Number(d.r) : (SEL ? SEL.r1 : S.rows.length);
    const c0 = d.r != null ? K.indexOf(d.c) : (SEL ? SEL.c1 : 0);
    let i = 0;

    tx.replace(/\r/g, "").split("\n").filter(x => x.trim() !== "").forEach(line => {
      const cells = line.split("\t");
      if (c0 === 0 && /^\s*(qty|quantity)/i.test(cells[0])) return;
      while (S.rows.length <= r0 + i) S.rows.push({ q: "", l: "", t: "" });
      const row = S.rows[r0 + i++];
      const a = line.match(/^\s*([\d.]+)/);
      const b = line.match(/(\d+)\s*PCS/i);
      if (b && a && /m/i.test(line)) {
        row.q = b[1];
        row.l = String(Math.round(Number(a[1]) * 1000));
        row.t = textMM(line);
        return;
      }
      cells.forEach((c, j) => {
        if (K[c0 + j]) row[K[c0 + j]] = c.trim().replace(/,/g, "");
      });
    });

    SEL = null;
    rowsUI();
    save();
  };

  $("pgo").onclick = () => {
    $("pta").value.split("\n").forEach(line => {
      line = line.trim();
      if (!line) return;
      const a = line.match(/^([\d.]+)/);
      const b = line.match(/(\d+)\s*PCS/i);
      if (b && a && /m/i.test(line)) {
        S.rows.push({ q: b[1], l: String(Math.round(Number(a[1]) * 1000)), t: textMM(line) });
        return;
      }
      const c = line.split(/[\t,;]/).map(x => x.trim());
      if (c.length >= 2) S.rows.push({ q: c[0], l: c[1], t: c[2] || "" });
    });
    S.rows = S.rows.filter(r => String(r.q).trim() !== "" || String(r.l).trim() !== "" || String(r.t).trim() !== "");
    $("pta").value = "";
    rowsUI();
    save();
  };

  $("cpi").onclick = () => {
    Object.assign(S.p, {
      customer: "",
      project: "",
      location: "",
      po: "",
      prep: "",
      chk: "",
      prepCustom: "",
      chkCustom: "",
      ptype: "",
      inSkin: "0.4",
      outSkin: "0.4"
    });
    fields("fi", INF);
    save();
  };

  // Three kinds of project file:  truck plan only  |  quotation only  |  whole project (both)
  const INFO_KEYS = ["customer", "project", "location", "po", "prep", "chk", "prepCustom", "chkCustom", "ptype", "inSkin", "outSkin", "date"];
  const datePrefix = () => { const d = new Date(); const mm = String(d.getMonth() + 1).padStart(2, "0"); const dd = String(d.getDate()).padStart(2, "0"); const yy = String(d.getFullYear()).slice(-2); return `${mm}.${dd}.${yy}`; };
  const fileBase = () => `${datePrefix()} ${String(S.p.project || "").replace(/[\\/:*?"<>|]/g, "-").trim() || "Project"}`;

  const saveJSON = async (obj, name, desc) => {
    const blob = new Blob([JSON.stringify(obj)], { type: "application/json" });
    if (window.showSaveFilePicker) {
      try {
        const h = await window.showSaveFilePicker({
          suggestedName: name,
          types: [{ description: desc, accept: { "application/json": [".json"] } }]
        });
        const w = await h.createWritable();
        await w.write(blob);
        await w.close();
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
  };

  $("sv").onclick = () => {
    const o = Object.assign({}, S);
    delete o.q;
    delete o.d;
    saveJSON(Object.assign({ kind: "truck-plan" }, o), fileBase() + " Truck Plan.json", "Truck plan");
  };

  $("svq").onclick = () => {
    const info = {};
    INFO_KEYS.forEach(k => { info[k] = S.p[k]; });
    saveJSON({ kind: "quotation", p: info, q: S.q }, fileBase() + " Quotation.json", "Quotation");
  };

  $("svw").onclick = () => {
    saveJSON(Object.assign({ kind: "project" }, S), fileBase() + ".json", "Whole project (truck plan, quotation & door summary)");
  };

  const openProject = e => {
    const f = e.target.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const o = JSON.parse(fr.result);
        const kind = o.kind;
        delete o.kind;
        if (kind === "quotation") {
          if (!o.q) throw new Error("no quotation data");
          Object.assign(S.p, o.p || {});
          S.q = o.q;
        } else if (kind === "doors") {
          if (!o.d) throw new Error("no door data");
          Object.assign(S.p, o.p || {});
          S.d = o.d;
        } else {
          S = Object.assign(S, o);
        }
        Qt.fix();
        Qt.render();
        Dr.fix();
        Dr.render();
        fields("fs", SET);
        fields("fi", INF);
        rowsUI();
        hint();
        save();

        // A whole-project file contains all modules. Rebuild their visible
        // summaries immediately so the user does not need to press Create.
        if (kind === "project") {
          $("go").click();
          $("qgo").click();
          $("dgo").click();
        }
      } catch (x) {
        $("msg").innerHTML = '<div class="err">Could not open that project file.</div>';
      }
    };
    fr.readAsText(f);
    e.target.value = "";
  };
  $("ld").onchange = openProject;
  $("ldq").onchange = openProject;
  $("ldw").onchange = openProject;
  $("opw").onclick = () => $("ldw").click();

  let editingList = false;

  function setListEditMode(on) {
    editingList = !!on;
    $("edl").textContent = editingList ? "Edit list: ON" : "Edit list: OFF";
    $("edl").className = editingList ? "on" : "";
    document.querySelectorAll("#lists .pg").forEach(pg => {
      pg.classList.toggle("editing", editingList);
      pg.querySelectorAll("[data-ed]").forEach(el => {
        if (editingList) el.setAttribute("contenteditable", "true");
        else el.removeAttribute("contenteditable");
      });
    });
  }

  function recalcPackingListPage(pg) {
    const rows = pg.querySelectorAll(".t4:not(.h) > div");
    let sumQ = 0;
    let sumLM = 0;

    for (let i = 0; i + 3 < rows.length; i += 4) {
      const qEl = rows[i];
      const lEl = rows[i + 1];
      const lmEl = rows[i + 2];
      const qVal = parseFloat(String(qEl.textContent || "").replace(/,/g, ""));
      const lMM = parseFloat(String(lEl.textContent || "").replace(/,/g, ""));

      if (!isNaN(qVal) && !isNaN(lMM) && qVal > 0 && lMM > 0) {
        const rowLM = qVal * (lMM / 1000);
        lmEl.textContent = rowLM.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        sumQ += qVal;
        sumLM += rowLM;
      } else if (String(qEl.textContent || "").trim() === "" && String(lEl.textContent || "").trim() === "") {
        lmEl.textContent = "";
      }
    }

    const totQ = pg.querySelector('[data-ed="tot-q"]');
    const totLM = pg.querySelector('[data-ed="tot-lm"]');
    if (totQ) totQ.textContent = sumQ + " pcs.";
    if (totLM) totLM.textContent = sumLM.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " lm";
  }

  $("lists").addEventListener("input", e => {
    const ed = e.target && e.target.dataset ? e.target.dataset.ed : "";
    if (!ed) return;
    if (ed === "qty" || ed === "len") {
      const pg = e.target.closest(".pg");
      if (pg) recalcPackingListPage(pg);
    }
  });

  $("edl").onclick = () => setListEditMode(!editingList);

  const tab = n => {
    $("plan").style.display = n === 1 ? "" : "none";
    $("lists").style.display = n === 2 ? "" : "none";
    $("cut").style.display = n === 3 ? "" : "none";
    $("t3").className = n === 3 ? "on" : "";
    if (n === 3) renderCut();
    $("edl").style.display = n === 2 ? "" : "none";
    $("t1").className = n === 1 ? "on" : "";
    $("t2").className = n === 2 ? "on" : "";
    if (n !== 2 && editingList) setListEditMode(false);
  };

  $("t1").onclick = () => tab(1);
  $("t2").onclick = () => tab(2);
  $("t3").onclick = () => tab(3);

  $("pr").onclick = () => {
    const plan = $("plan").style.display !== "none";
    let ps = document.getElementById("pgs");
    if (!ps) {
      ps = document.createElement("style");
      ps.id = "pgs";
      document.head.appendChild(ps);
    }
    ps.textContent = "@page{size:letter " + (plan ? "landscape" : "portrait") + ";margin:.25in}";

    // Truck plan: two trucks per Letter page (landscape), each fitted to the full printable width
    // and half the printable height (not to scale). The lanes are made taller to use the space, text is
    // enlarged to keep a readable printed size, and every EMPTY SPACE block is kept wide enough to see.
    // A lone last truck gets the whole page. Temporary inline styles are undone after printing.
    const undo = [];
    const setStyle = (el, prop, val) => {
      undo.push([el, prop, el.style[prop]]);
      el.style[prop] = val;
    };
    const trucks = Array.from(document.querySelectorAll(".truck"));
    trucks.forEach((t, i) => {
      const d = t.firstElementChild;
      const w = d.offsetWidth;
      if (!w) return;
      const PW = 1000;
      const PH = 764;
      const GAP = 80;
      const hasPartner = i % 2 === 1 || i + 1 < trucks.length;
      const slot = hasPartner ? Math.floor((PH - GAP) / 2) : PH;
      const z = Math.min(PW / w, 2);
      t.style.setProperty("--pz", String(z));
      t.style.setProperty("--ph", slot + "px");
      if (i % 2 === 1 && i < trucks.length - 1) setStyle(t, "pageBreakAfter", "always");
      if (i % 2 === 0 && i + 1 < trucks.length) setStyle(t, "marginBottom", (GAP / z) + "px");
      const px = size => Math.min(size / z, 26);

      d.querySelectorAll(".tt, .info").forEach(el => setStyle(el, "fontSize", px(13) + "px"));
      d.querySelectorAll(".fb").forEach(el => setStyle(el, "fontSize", Math.min(px(12), 16) + "px"));

      const lanes = Array.from(d.querySelectorAll(".lane"));
      if (lanes.length) {
        const fixed = d.offsetHeight - lanes.reduce((a, l) => a + l.offsetHeight, 0);
        const lh = Math.max(60, Math.floor((slot / z - fixed) / lanes.length) - 2);
        lanes.forEach(l => {
          setStyle(l, "minHeight", "0px");
          setStyle(l, "height", lh + "px");
          setStyle(l, "gridTemplateRows", lh + "px");
        });
      }

      // Keep EMPTY SPACE clearly visible: at least MIN_ES_COLS grid columns, borrowed from the
      // widest stacks in that lane (the lane's total width is unchanged; the drawing is not to scale).
      const MIN_ES_COLS = 5;
      const spanOf = el => parseInt((el.style.gridColumn.match(/span\s*(\d+)/) || [])[1], 10) || 1;
      d.querySelectorAll(".lane").forEach(l => {
        const es = l.querySelector(".es");
        if (!es) return;
        const sts = Array.from(l.querySelectorAll(".st"));
        let need = MIN_ES_COLS - spanOf(es);
        while (need > 0) {
          const widest = sts.reduce((a, b) => (spanOf(b) > spanOf(a) ? b : a), sts[0]);
          if (!widest || spanOf(widest) <= STACK_MIN_DRAW_COLS * 4) break;
          setStyle(widest, "gridColumn", "span " + (spanOf(widest) - 1));
          setStyle(es, "gridColumn", "span " + (spanOf(es) + 1));
          need--;
        }
      });

      d.querySelectorAll(".st, .es").forEach(el => {
        undo.push([el, "fontSize", el.style.fontSize]);
        // extra padding = breathing room, so the text never touches or crosses the cell border in print
        setStyle(el, "padding", "8px");
        let fz = px(14);
        // keep the longest word inside the cell width (narrow cells such as EMPTY SPACE)
        const longest = Math.max(...el.textContent.split(/\s+/).map(x => x.length), 1);
        fz = Math.max(6, Math.min(fz, (el.clientWidth - 20) / (longest * 0.72)));
        el.style.fontSize = fz + "px";
        // shrink until the whole text fits inside the cell (width and height)
        while (fz > 5 && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) {
          fz *= 0.93;
          el.style.fontSize = Math.max(fz, 5) + "px";
        }
      });
    });
    const restore = () => {
      undo.splice(0).reverse().forEach(u => {
        u[0].style[u[1]] = u[2];
      });
    };

    const old = document.title;
    document.title = fileBase() + ($("cut").style.display !== "none" ? " Cutting List" : " Truck plan");
    window.onafterprint = () => {
      document.title = old;
      restore();
    };
    window.print();
    setTimeout(() => {
      document.title = old;
      restore();
    }, 1500);
  };

  $("go").onclick = () => {
    $("msg").innerHTML = "";
    $("sum").innerHTML = "";
    $("res").style.display = "none";

    try {
      R = runPacking(S.p, S.rows);
      const rem = R.inputPCS - R.packed;
      $("sum").innerHTML = [
        ["INPUT PCS", formatInteger(R.inputPCS)],
        ["PACKED PCS", formatInteger(R.packed)],
        ["REMAINING PCS", formatInteger(rem)],
        ["TRUCKS USED", R.truckCount],
        ["STACKS", R.stacks.length],
        ["PANEL THICKNESS", formatInteger(R.thicknessMM) + " MM"]
      ].map(x => `<div>${x[0]}<b>${x[1]}</b></div>`).join("");

      $("plan").innerHTML = planHTML(R);
      try {
        let h = "";
        for (let t = 1; t <= R.truckCount; t++) {
          h += listHTML(R, S.p, currentLogo(), t);
        }
        $("lists").innerHTML = h;
      } catch (err) {
        $("lists").innerHTML = "";
        $("msg").innerHTML = `<div class="err">PACKING LIST ERROR: ${esc(err.message)}</div>`;
      }

      setListEditMode(false);
      $("res").style.display = "";
      tab(1);
    } catch (err) {
      $("msg").innerHTML = `<div class="err">TRUCK PACKING ERROR\n\n${esc(err.message)}</div>`;
    }
  };
