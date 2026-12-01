(function () {
  const C = window.PORTAL_CONFIG, S = window.SYLLABUS, CATS = window.CATEGORIES, api = window.API;
  const app = document.getElementById("app");
  let ME = null;

  // ---------- helpers ----------
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const isCoord = () => ME && ME.role === "coordinator";
  const initials = (n) => (n || "?").replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/i, "").split(/[\s.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  const safeUrl = (u) => (/^https:\/\//i.test(u || "") ? u : "#");
  const modName = (m) => (m == 0 ? "General" : "Module " + m);
  const fmtSize = (b) => (!b ? "" : b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.ceil(b / 1024) + " KB");
  const ago = (iso) => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + " min ago";
    if (s < 86400) return Math.floor(s / 3600) + " h ago"; if (s < 604800) return Math.floor(s / 86400) + " d ago";
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const fdate = (iso) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  function ftype(name, link) {
    if (link) return ["LINK", "f-link"];
    const e = (name || "").split(".").pop().toLowerCase();
    if (["ppt", "pptx", "odp", "key"].includes(e)) return ["PPT", "f-ppt"];
    if (e === "pdf") return ["PDF", "f-pdf"];
    if (["doc", "docx", "odt", "rtf", "txt", "md"].includes(e)) return ["DOC", "f-doc"];
    if (["xls", "xlsx", "csv", "ods"].includes(e)) return ["XLS", "f-xls"];
    if (["zip", "rar", "7z", "gz", "tar"].includes(e)) return ["ZIP", "f-zip"];
    if (["png", "jpg", "jpeg", "gif", "svg", "webp"].includes(e)) return ["IMG", "f-img"];
    return [e.slice(0, 4).toUpperCase() || "FILE", "f-oth"];
  }
  function toast(msg, err) {
    const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3600);
  }
  async function guard(fn) { try { return await fn(); } catch (e) { console.error(e); toast(e.message || "Something went wrong", true); } }

  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5A2.5 2.5 0 0 1 6.5 19H20v3H6.5"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
    up: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
    down: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    out: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    pin: '<path d="M12 17v5M5 17h14l-2-4V5h1V3H6v2h1v8z"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>'
  };
  const ic = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

  // ---------- modal ----------
  function modal(title, bodyHtml, { okText = "Save", onOk, wide } = {}) {
    const bg = document.createElement("div"); bg.className = "modal-bg";
    bg.innerHTML = `<div class="modal" ${wide ? 'style="max-width:720px"' : ""}><div class="mh"><h2>${h(title)}</h2><button class="icon-btn" data-x>✕</button></div>
      <form><div class="mb">${bodyHtml}</div><div class="mf"><button type="button" class="btn btn-ghost" data-x>Cancel</button><button class="btn btn-primary" type="submit">${h(okText)}</button></div></form></div>`;
    const close = () => bg.remove();
    $$("[data-x]", bg).forEach((b) => (b.onclick = close));
    bg.addEventListener("mousedown", (e) => { if (e.target === bg) close(); });
    $("form", bg).onsubmit = async (e) => {
      e.preventDefault(); const btn = $("button[type=submit]", bg); btn.disabled = true; btn.textContent = "Saving…";
      const ok = await guard(() => onOk(new FormData(e.target), bg));
      if (ok !== false && ok !== undefined) close(); else { btn.disabled = false; btn.textContent = okText; }
    };
    document.body.appendChild(bg); const f = $("input,textarea,select", bg); f && f.focus();
    return bg;
  }

  // ---------- login ----------
  function renderLogin(denied) {
    let note = "";
    if (denied && denied.denied === "domain") note = `<div class="notice"><b>${h(denied.email)}</b> is not a Karunya account. Please sign in with your <b>@${h(C.ALLOWED_DOMAIN)}</b> kmail ID.</div>`;
    if (denied && denied.denied === "roster") note = `<div class="notice">Signed in as <b>${h(denied.email)}</b>, but you are not yet on the faculty roster for ${h(C.COURSE_CODE)}. Please ask the course coordinator to add you.<br><br><a href="#" id="so">Sign out</a></div>`;
    app.innerHTML = `<div class="login">
      <div class="login-art">
        <div><div class="code">${h(C.COURSE_CODE)} · COURSE COORDINATION</div>
        <h1>${h(C.COURSE_TITLE)}</h1>
        <p>One shared space for every faculty member handling this course: common slides and notes, the syllabus, coverage tracking and discussion.</p>
        <div class="tag"><span>Lecture PPTs</span><span>Course content</span><span>Syllabus</span><span>Discussion forum</span><span>Coverage tracker</span></div></div>
        <div class="small" style="color:#9AA5C8;position:relative;z-index:1">Department of Computer Science and Engineering<br>Karunya Institute of Technology and Sciences</div>
      </div>
      <div class="login-card"><div class="box">
        <img src="img/karunya-logo.png" alt="Karunya — Arise and Shine">
        <h2>Faculty sign in</h2>
        <div class="muted">Use your Karunya kmail ID (@${h(C.ALLOWED_DOMAIN)})</div>
        <button class="gbtn" id="g"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Sign in with Google (kmail)</button>
        ${note}
      </div></div></div>`;
    $("#g").onclick = () => guard(() => api.signIn());
    const so = $("#so"); if (so) so.onclick = (e) => { e.preventDefault(); api.signOut(); };
  }

  // ---------- shell ----------
  const NAV = [
    ["dashboard", "Dashboard", "home"], ["syllabus", "Syllabus", "book"], ["materials", "Materials & PPTs", "folder"],
    ["forum", "Discussion Forum", "chat"], ["coverage", "Coverage Tracker", "chart"]
  ];
  function shell(route, crumb, inner) {
    const navHtml = NAV.map(([r, t, i]) => `<a href="#/${r}" class="${route === r ? "on" : ""}">${ic(i)}${t}</a>`).join("")
      + (isCoord() ? `<div class="sep">COORDINATOR</div><a href="#/faculty" class="${route === "faculty" ? "on" : ""}">${ic("users")}Faculty Roster</a>` : "");
    app.innerHTML = `<div class="shell">
      <aside class="side" id="side">
        <div class="brand"><img src="img/karunya-logo.png" alt="Karunya"><div><small>${h(C.COURSE_CODE)}</small><b>${h(C.COURSE_TITLE)}</b></div></div>
        <nav class="nav">${navHtml}</nav>
        <div class="me"><div class="av">${h(initials(ME.name))}</div><div><b>${h(ME.name)}</b><small>${isCoord() ? "Course Coordinator" : "Faculty"}</small></div>
          <button title="Sign out" id="so">${ic("out")}</button></div>
      </aside>
      <div class="main">
        <div class="topbar"><div style="display:flex;align-items:center"><button class="menu-btn" id="mb">${ic("menu")}</button>
          <span class="crumb">${h(C.COURSE_CODE)} · <b>${h(crumb)}</b></span></div>
          <div style="display:flex;gap:10px;align-items:center">${api.mode === "demo" ? '<span class="demo-pill">DEMO MODE · sample data</span>' : ""}<span class="small muted hide-sm">${h(ME.email)}</span></div></div>
        <div class="page" id="page">${inner}</div>
        <footer class="foot">Karunya Institute of Technology and Sciences · Department of CSE · ${h(C.COURSE_CODE)} ${h(C.COURSE_TITLE)} · ${h(C.ACADEMIC_YEAR)}</footer>
      </div></div>`;
    $("#so").onclick = () => api.signOut();
    $("#mb").onclick = () => $("#side").classList.toggle("open");
    return $("#page");
  }

  // ---------- data ----------
  async function load(...tables) {
    const out = {};
    await Promise.all(tables.map(async (t) => {
      const order = t === "threads" ? "last_activity" : t === "allowed_users" ? "added_at" : t === "coverage" ? "module" : "created_at";
      out[t] = await api.list(t, { order, asc: t === "allowed_users" || t === "coverage" });
    }));
    return out;
  }

  // ---------- DASHBOARD ----------
  async function viewDashboard() {
    const { materials, announcements, threads, allowed_users, coverage } = await load("materials", "announcements", "threads", "allowed_users", "coverage");
    const fac = allowed_users.length;
    const slots = allowed_users.reduce((n, u) => n + Math.max(1, splitSec(u.sections).length) * 6, 0);
    const done = coverage.filter((c) => c.status === "completed").length;
    const pct = slots ? Math.round((done / slots) * 100) : 0;
    const anns = announcements.slice().sort((a, b) => (b.pinned - a.pinned) || (b.created_at > a.created_at ? 1 : -1));
    const page = shell("dashboard", "Dashboard", `
      <div class="hero"><div><div class="code">${h(S.code)} · ${h(C.ACADEMIC_YEAR)}</div><h1>${h(S.title)}</h1>
        <p>Welcome, ${h(ME.name)}. ${isCoord() ? "You are the course coordinator." : "Share your materials and keep coverage up to date."}</p></div>
        <div class="ltpc">${["L", "T", "P", "C"].map((k) => `<div><b>${S.ltpc[k]}</b><small>${k}</small></div>`).join("")}<div><b>${S.totalHours}</b><small>Hours</small></div></div></div>
      <div class="grid g4" style="margin-bottom:18px">
        <div class="card stat"><div class="k">Materials</div><div class="v">${materials.length}</div><div class="s">${materials.filter((m) => m.category === "Lecture PPT").length} lecture PPTs</div></div>
        <div class="card stat red"><div class="k">Faculty</div><div class="v">${fac}</div><div class="s">handling this course</div></div>
        <div class="card stat gold"><div class="k">Discussions</div><div class="v">${threads.length}</div><div class="s">${threads.reduce((n, t) => n + (t.reply_count || 0), 0)} replies</div></div>
        <div class="card stat flame"><div class="k">Syllabus covered</div><div class="v">${pct}%</div><div class="bar" style="margin-top:8px"><i style="width:${pct}%"></i></div></div>
      </div>
      <div class="grid g2">
        <div class="card"><div class="card-head"><h3>Announcements</h3>${isCoord() ? `<button class="btn btn-primary btn-sm" id="addAnn">${ic("plus")}New</button>` : ""}</div>
          <ul class="list ann">${anns.length ? anns.map((a) => `<li><div class="t">${a.pinned ? `<span class="badge b-red">${ic("pin").replace("<svg", '<svg width="11" height="11"')} Pinned</span>` : ""}${h(a.title)}
            ${isCoord() ? `<span style="margin-left:auto;display:flex"><button class="icon-btn" title="${a.pinned ? "Unpin" : "Pin"}" data-pin="${a.id}" data-v="${a.pinned ? 1 : 0}">${ic("pin")}</button><button class="icon-btn" title="Delete" data-delann="${a.id}">${ic("trash")}</button></span>` : ""}</div>
            <p>${h(a.body)}</p><div class="small muted">${h(a.author_name || a.author_email)} · ${ago(a.created_at)}${a.due_date ? ` · <span class="badge b-gold">Due ${fdate(a.due_date)}</span>` : ""}</div></li>`).join("")
            : `<li class="empty">No announcements yet.</li>`}</ul></div>
        <div class="grid" style="align-content:start">
          <div class="card"><div class="card-head"><h3>Recent uploads</h3><a href="#/materials" class="small">View all</a></div>
            <ul class="list">${materials.slice(0, 5).map((m) => { const [t, c] = ftype(m.file_name, m.link_url); return `<li><div class="file"><div class="ficon ${c}">${t}</div><div style="min-width:0"><b>${h(m.title)}</b><small>${modName(m.module)} · ${h(m.uploader_name || m.uploader_email)} · ${ago(m.created_at)}</small></div></div></li>`; }).join("") || '<li class="empty">Nothing uploaded yet.</li>'}</ul></div>
          <div class="card"><div class="card-head"><h3>Active discussions</h3><a href="#/forum" class="small">Open forum</a></div>
            <ul class="list">${threads.slice(0, 4).map((t) => `<li style="cursor:pointer" onclick="location.hash='#/forum/${t.id}'"><b style="font-weight:600">${h(t.title)}</b><div class="small muted">${modName(t.module)} · ${t.reply_count} replies · ${ago(t.last_activity)}</div></li>`).join("") || '<li class="empty">No discussions yet.</li>'}</ul></div>
        </div>
      </div>`);
    const add = $("#addAnn", page);
    if (add) add.onclick = () => modal("New announcement", `
      <label class="f">Title</label><input class="input" name="title" required maxlength="150">
      <label class="f">Message</label><textarea name="body" required></textarea>
      <div class="row2"><div><label class="f">Due date (optional)</label><input class="input" type="date" name="due"></div>
      <div><label class="f">&nbsp;</label><label style="display:flex;gap:8px;align-items:center;padding-top:8px"><input type="checkbox" name="pinned"> Pin to top</label></div></div>`,
      { okText: "Post", onOk: async (fd) => { await api.insert("announcements", { title: fd.get("title"), body: fd.get("body"), due_date: fd.get("due") || null, pinned: !!fd.get("pinned"), author_name: ME.name }); toast("Announcement posted"); route(); return true; } });
    $$("[data-delann]", page).forEach((b) => (b.onclick = () => confirm("Delete this announcement?") && guard(async () => { await api.remove("announcements", { id: +b.dataset.delann }); route(); })));
    $$("[data-pin]", page).forEach((b) => (b.onclick = () => guard(async () => { await api.update("announcements", { id: +b.dataset.pin }, { pinned: b.dataset.v !== "1" }); route(); })));
  }

  // ---------- SYLLABUS ----------
  async function viewSyllabus() {
    const { materials } = await load("materials");
    const cnt = (n) => materials.filter((m) => m.module === n).length;
    const sylFiles = materials.filter((m) => m.category === "Syllabus / Lesson Plan");
    shell("syllabus", "Syllabus", `
      <div class="page-head"><div><h1>Syllabus</h1><p>${h(S.code)} · ${h(S.title)} · L-T-P-C ${S.ltpc.L}-${S.ltpc.T}-${S.ltpc.P}-${S.ltpc.C} · ${S.totalHours} hours · Recommended by BoS ${h(S.bos)}</p></div>
        <a class="btn btn-ghost" href="#/materials?cat=${encodeURIComponent("Syllabus / Lesson Plan")}">${ic("folder")}Syllabus files (${sylFiles.length})</a></div>
      <div class="grid g2" style="margin-bottom:18px">
        <div class="card card-pad"><h3 style="margin-bottom:8px">Course Outcomes</h3>${S.outcomes.map((o, i) => `<div class="co"><b>CO${i + 1}</b><div>${h(o)}</div></div>`).join("")}</div>
        <div class="card card-pad"><h3 style="margin-bottom:8px">Course Objectives</h3><p class="muted small" style="margin:0 0 6px">Enable the student to:</p>${S.objectives.map((o, i) => `<div class="co"><b>${i + 1}</b><div>${h(o)}</div></div>`).join("")}</div>
      </div>
      <div class="grid g3" style="margin-bottom:18px">${S.modules.map((m) => `<div class="card mod-card">
        <div style="display:flex;justify-content:space-between"><span class="n">MODULE ${m.no}</span><span class="badge b-navy">${m.hours} hours</span></div>
        <h3>${h(m.title)}</h3><div class="topics">${m.topics.map((t) => `<span>${h(t)}</span>`).join("")}</div>
        <div style="margin-top:14px"><a class="small" href="#/materials?m=${m.no}">${cnt(m.no)} material${cnt(m.no) === 1 ? "" : "s"} uploaded →</a></div></div>`).join("")}</div>
      <div class="grid g2"><div class="card card-pad"><h3 style="margin-bottom:8px">Text Books</h3><ol class="refs">${S.textbooks.map((t) => `<li>${h(t)}</li>`).join("")}</ol></div>
        <div class="card card-pad"><h3 style="margin-bottom:8px">Reference Books</h3><ol class="refs">${S.references.map((t) => `<li>${h(t)}</li>`).join("")}</ol></div></div>`);
  }

  // ---------- MATERIALS ----------
  async function viewMaterials(params) {
    const { materials } = await load("materials");
    let mod = params.get("m") ?? "all", cat = params.get("cat") || "", q = "";
    const page = shell("materials", "Materials & PPTs", `
      <div class="page-head"><div><h1>Materials &amp; PPTs</h1><p>Lecture slides, notes, lab sheets and question banks shared by all faculty handling ${h(S.code)}.</p></div>
        <button class="btn btn-primary" id="up">${ic("up")}Upload material</button></div>
      <div class="mod-chips" id="chips"></div>
      <div class="toolbar"><input class="input" id="q" placeholder="Search title, faculty, file…"><select id="cat"><option value="">All categories</option>${CATS.map((c) => `<option ${c === cat ? "selected" : ""}>${h(c)}</option>`).join("")}</select><span class="small muted" id="count"></span></div>
      <div class="card" style="overflow:auto"><table class="t"><thead><tr><th>Material</th><th>Module</th><th>Category</th><th class="hide-sm">Shared by</th><th class="hide-sm">Date</th><th></th></tr></thead><tbody id="tb"></tbody></table></div>`);
    const chips = $("#chips", page);
    const draw = () => {
      chips.innerHTML = [["all", "All"], ["0", "General"], ...S.modules.map((m) => [String(m.no), "Module " + m.no])]
        .map(([v, t]) => `<button class="chip ${mod === v ? "on" : ""}" data-m="${v}">${t} <span class="muted" style="${mod === v ? "color:#C9D1EA" : ""}">${v === "all" ? materials.length : materials.filter((x) => String(x.module) === v).length}</span></button>`).join("");
      $$("[data-m]", chips).forEach((b) => (b.onclick = () => { mod = b.dataset.m; draw(); }));
      const ql = q.toLowerCase();
      const rows = materials.filter((m) => (mod === "all" || String(m.module) === mod) && (!cat || m.category === cat)
        && (!ql || [m.title, m.description, m.file_name, m.uploader_name, m.uploader_email].join(" ").toLowerCase().includes(ql)));
      $("#count", page).textContent = rows.length + " item" + (rows.length === 1 ? "" : "s");
      $("#tb", page).innerHTML = rows.map((m) => { const [t, c] = ftype(m.file_name, m.link_url); const mine = m.uploader_email === ME.email;
        return `<tr><td><div class="file"><div class="ficon ${c}">${t}</div><div style="min-width:0;max-width:360px"><b>${h(m.title)}</b><small>${h(m.description || m.file_name || m.link_url || "")}${m.file_size ? " · " + fmtSize(m.file_size) : ""}</small></div></div></td>
          <td><span class="badge ${m.module ? "b-navy" : "b-grey"}">${modName(m.module)}</span></td><td><span class="badge b-gold">${h(m.category)}</span></td>
          <td class="hide-sm">${h(m.uploader_name || m.uploader_email)}</td><td class="hide-sm small muted">${fdate(m.created_at)}</td>
          <td style="white-space:nowrap;text-align:right">${m.link_url ? `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="${h(safeUrl(m.link_url))}">${ic("ext")}Open</a>` : `<button class="btn btn-ghost btn-sm" data-dl="${m.id}">${ic("down")}Download</button>`}
          ${mine || isCoord() ? `<button class="icon-btn" title="Delete" data-del="${m.id}">${ic("trash")}</button>` : ""}</td></tr>`; }).join("")
        || `<tr><td colspan="6" class="empty">No materials here yet — be the first to upload.</td></tr>`;
      $$("[data-dl]", page).forEach((b) => (b.onclick = () => guard(async () => { const m = materials.find((x) => x.id === +b.dataset.dl); const u = await api.fileUrl(m.file_path, m.file_name); window.open(u, "_blank"); })));
      $$("[data-del]", page).forEach((b) => (b.onclick = () => { const m = materials.find((x) => x.id === +b.dataset.del);
        if (confirm(`Delete "${m.title}"?`)) guard(async () => { if (m.file_path) await api.deleteFile(m.file_path); await api.remove("materials", { id: m.id }); toast("Deleted"); route(); }); }));
    };
    $("#q", page).oninput = (e) => { q = e.target.value; draw(); };
    $("#cat", page).onchange = (e) => { cat = e.target.value; draw(); };
    $("#up", page).onclick = () => uploadModal(mod === "all" ? "1" : mod);
    draw();
  }

  function uploadModal(defMod) {
    let file = null, kind = "file";
    const bg = modal("Upload material", `
      <div class="row2"><div><label class="f">Module</label><select name="module">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${String(n) === String(defMod) ? "selected" : ""}>${n ? "Module " + n + " — " + h(S.modules[n - 1].title) : "General / Whole course"}</option>`).join("")}</select></div>
        <div><label class="f">Category</label><select name="category">${CATS.map((c) => `<option>${h(c)}</option>`).join("")}</select></div></div>
      <label class="f">Title</label><input class="input" name="title" required maxlength="160" placeholder="e.g. Module 1 – Service models (IaaS/PaaS/SaaS)">
      <label class="f">Description (optional)</label><input class="input" name="description" maxlength="300">
      <div style="display:flex;gap:6px;margin:14px 0 8px"><button type="button" class="chip on" data-k="file">Upload file</button><button type="button" class="chip" data-k="link">Share a link</button></div>
      <div id="kfile"><div class="drop" id="drop"><input type="file" id="fi" hidden accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.odp,.odt,.png,.jpg,.jpeg,.md">
        <div id="dz"><b>Click to choose</b> or drag a file here<br><span class="small muted">PPT, PDF, DOC, XLS, ZIP… up to ${C.MAX_UPLOAD_MB} MB</span></div></div></div>
      <div id="klink" hidden><input class="input" name="link" placeholder="https://drive.google.com/…  or  https://youtu.be/…"></div>`,
      { okText: "Upload", onOk: async (fd) => {
        const row = { module: +fd.get("module"), category: fd.get("category"), title: fd.get("title").trim(), description: fd.get("description").trim() || null, uploader_name: ME.name };
        if (kind === "link") { const l = (fd.get("link") || "").trim(); if (!/^https:\/\//i.test(l)) { toast("Link must start with https://", true); return false; } row.link_url = l; }
        else { if (!file) { toast("Choose a file to upload", true); return false; }
          if (file.size > C.MAX_UPLOAD_MB * 1048576) { toast(`File is larger than ${C.MAX_UPLOAD_MB} MB`, true); return false; }
          row.file_path = await api.upload(file, row.module); row.file_name = file.name; row.file_size = file.size; }
        await api.insert("materials", row); toast("Uploaded — thank you!"); route(); return true; } });
    const fi = $("#fi", bg), drop = $("#drop", bg);
    const pick = (f) => { file = f; $("#dz", bg).innerHTML = `<b>${h(f.name)}</b><br><span class="small muted">${fmtSize(f.size)} · click to change</span>`;
      const t = $("input[name=title]", bg); if (!t.value) t.value = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
      if (/\.(pptx?|odp)$/i.test(f.name)) $("select[name=category]", bg).value = "Lecture PPT"; };
    drop.onclick = () => fi.click(); fi.onchange = () => fi.files[0] && pick(fi.files[0]);
    drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("over"); }; drop.ondragleave = () => drop.classList.remove("over");
    drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); e.dataTransfer.files[0] && pick(e.dataTransfer.files[0]); };
    $$("[data-k]", bg).forEach((b) => (b.onclick = () => { kind = b.dataset.k; $$("[data-k]", bg).forEach((x) => x.classList.toggle("on", x === b));
      $("#kfile", bg).hidden = kind !== "file"; $("#klink", bg).hidden = kind !== "link"; if (kind === "link") $("select[name=category]", bg).value = "Video / Link"; }));
  }

  // ---------- FORUM ----------
  async function viewForum(params) {
    const { threads } = await load("threads");
    let mod = params.get("m") ?? "all";
    const page = shell("forum", "Discussion Forum", `
      <div class="page-head"><div><h1>Discussion Forum</h1><p>Plan lectures together, agree on assessments and share teaching tips.</p></div>
        <button class="btn btn-primary" id="nt">${ic("plus")}New discussion</button></div>
      <div class="mod-chips" id="chips"></div><div class="card" id="tl"></div>`);
    const draw = () => {
      $("#chips", page).innerHTML = [["all", "All"], ["0", "General"], ...S.modules.map((m) => [String(m.no), "Module " + m.no])]
        .map(([v, t]) => `<button class="chip ${mod === v ? "on" : ""}" data-m="${v}">${t}</button>`).join("");
      $$("[data-m]", page).forEach((b) => (b.onclick = () => { mod = b.dataset.m; draw(); }));
      const rows = threads.filter((t) => mod === "all" || String(t.module) === mod);
      $("#tl", page).innerHTML = rows.map((t) => `<div class="thread" data-t="${t.id}"><div class="av">${h(initials(t.author_name || t.author_email))}</div>
        <div class="body"><b>${h(t.title)}</b><p>${h(t.body)}</p><div class="small muted"><span class="badge ${t.module ? "b-navy" : "b-grey"}">${modName(t.module)}</span> · ${h(t.author_name || t.author_email)} · active ${ago(t.last_activity)}</div></div>
        <div class="rc"><b>${t.reply_count}</b>replies</div></div>`).join("") || `<div class="empty">No discussions yet. Start one!</div>`;
      $$("[data-t]", page).forEach((d) => (d.onclick = () => (location.hash = "#/forum/" + d.dataset.t)));
    };
    $("#nt", page).onclick = () => modal("Start a discussion", `
      <label class="f">Topic</label><input class="input" name="title" required maxlength="160">
      <label class="f">Module</label><select name="module">${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${String(n) === mod ? "selected" : ""}>${n ? "Module " + n + " — " + h(S.modules[n - 1].title) : "General"}</option>`).join("")}</select>
      <label class="f">Message</label><textarea name="body" required></textarea>`,
      { okText: "Post", onOk: async (fd) => { const r = await api.insert("threads", { title: fd.get("title").trim(), body: fd.get("body").trim(), module: +fd.get("module"), author_name: ME.name });
        location.hash = "#/forum/" + r[0].id; return true; } });
    draw();
  }

  async function viewThread(id) {
    const [threads, posts] = await Promise.all([api.list("threads", { eq: { id } }), api.list("posts", { eq: { thread_id: id }, asc: true })]);
    const t = threads[0];
    if (!t) { shell("forum", "Discussion Forum", `<div class="empty">This discussion was not found. <a href="#/forum">Back to forum</a></div>`); return; }
    const can = (x) => x.author_email === ME.email || isCoord();
    const page = shell("forum", "Discussion Forum", `
      <div style="margin-bottom:14px"><a href="#/forum" class="small">← All discussions</a></div>
      <div class="page-head"><div><span class="badge ${t.module ? "b-navy" : "b-grey"}">${modName(t.module)}</span><h1 style="margin-top:8px">${h(t.title)}</h1></div>
        ${can(t) ? `<button class="btn btn-ghost btn-sm" id="delT">${ic("trash")}Delete discussion</button>` : ""}</div>
      <div class="card">
        <div class="post op"><div class="av">${h(initials(t.author_name || t.author_email))}</div><div class="body"><b>${h(t.author_name || t.author_email)}</b> <span class="small muted">· ${ago(t.created_at)}</span><p>${h(t.body)}</p></div></div>
        ${posts.map((p) => `<div class="post"><div class="av">${h(initials(p.author_name || p.author_email))}</div><div class="body"><b>${h(p.author_name || p.author_email)}</b> <span class="small muted">· ${ago(p.created_at)}</span><p>${h(p.body)}</p></div>
          ${can(p) ? `<button class="icon-btn" title="Delete reply" data-dp="${p.id}">${ic("trash")}</button>` : ""}</div>`).join("")}
      </div>
      <form class="card card-pad" id="rf" style="margin-top:16px"><label class="f" style="margin-top:0">Your reply</label><textarea name="body" required placeholder="Write a reply…"></textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:10px"><button class="btn btn-primary">Post reply</button></div></form>`);
    $("#rf", page).onsubmit = (e) => { e.preventDefault(); const body = new FormData(e.target).get("body").trim(); if (!body) return;
      guard(async () => { await api.insert("posts", { thread_id: t.id, body, author_name: ME.name }); route(); }); };
    const dt = $("#delT", page); if (dt) dt.onclick = () => confirm("Delete this discussion and all replies?") && guard(async () => { await api.remove("threads", { id: t.id }); location.hash = "#/forum"; });
    $$("[data-dp]", page).forEach((b) => (b.onclick = () => confirm("Delete this reply?") && guard(async () => { await api.remove("posts", { id: +b.dataset.dp }); route(); })));
  }

  // ---------- COVERAGE ----------
  const splitSec = (s) => (s || "").split(",").map((x) => x.trim()).filter(Boolean);
  const NEXT = { not_started: "in_progress", in_progress: "completed", completed: "not_started" };
  async function viewCoverage() {
    const { allowed_users, coverage } = await load("allowed_users", "coverage");
    const get = (e, s, m) => coverage.find((c) => c.email === e && c.section === s && c.module === m);
    const rows = allowed_users.flatMap((u) => (splitSec(u.sections).length ? splitSec(u.sections) : [""]).map((s) => ({ u, s })));
    const page = shell("coverage", "Coverage Tracker", `
      <div class="page-head"><div><h1>Syllabus Coverage</h1><p>Each faculty member updates their own row. Click a box to cycle: not started → in progress → completed.</p></div>
        <div class="legend"><span><i class="dot"></i>Not started</span><span><i class="dot in_progress"></i>In progress</span><span><i class="dot completed"></i>Completed</span></div></div>
      <div class="card" style="overflow:auto"><table class="t cov"><thead><tr><th>Faculty</th><th>Section</th>${S.modules.map((m) => `<th class="c" title="${h(m.title)}" style="text-align:center">M${m.no}<br><span style="font-weight:500;text-transform:none;letter-spacing:0">${m.hours}h</span></th>`).join("")}<th>Progress</th></tr></thead>
      <tbody>${rows.map(({ u, s }) => { const mine = u.email === ME.email; const doneN = S.modules.filter((m) => get(u.email, s, m.no)?.status === "completed").length;
        return `<tr><td><b style="font-weight:600">${h(u.full_name || u.email)}</b>${mine ? ' <span class="badge b-red">You</span>' : ""}<div class="small muted">${h(u.email)}</div></td><td>${h(s || "—")}</td>
          ${S.modules.map((m) => { const st = get(u.email, s, m.no)?.status || "not_started"; return `<td class="c"><span class="dot ${st} ${mine ? "clickable" : ""}" title="Module ${m.no}: ${st.replace("_", " ")}" ${mine ? `data-s="${h(s)}" data-m="${m.no}" data-st="${st}"` : ""}></span></td>`; }).join("")}
          <td><div style="display:flex;align-items:center;gap:8px"><div class="bar" style="flex:1"><i style="width:${Math.round(doneN / 6 * 100)}%"></i></div><span class="small">${doneN}/6</span></div></td></tr>`; }).join("")
        || '<tr><td colspan="9" class="empty">No faculty on the roster yet.</td></tr>'}</tbody></table></div>
      ${allowed_users.some((u) => u.email === ME.email && !splitSec(u.sections).length) ? `<p class="small muted" style="margin-top:12px">Tip: ask the coordinator to add your class sections (e.g. CSE-A, CSE-B) on the roster so you get one row per section.</p>` : ""}`);
    $$("[data-m]", page).forEach((d) => (d.onclick = () => guard(async () => {
      const st = NEXT[d.dataset.st];
      await api.upsert("coverage", { email: ME.email, section: d.dataset.s, module: +d.dataset.m, status: st, updated_at: new Date().toISOString() });
      route(); })));
  }

  // ---------- FACULTY ROSTER (coordinator) ----------
  async function viewFaculty() {
    if (!isCoord()) { location.hash = "#/dashboard"; return; }
    const { allowed_users, materials } = await load("allowed_users", "materials");
    const page = shell("faculty", "Faculty Roster", `
      <div class="page-head"><div><h1>Faculty Roster</h1><p>Only kmail IDs on this list can sign in to the portal.</p></div>
        <button class="btn btn-primary" id="add">${ic("plus")}Add faculty</button></div>
      <div class="card" style="overflow:auto"><table class="t"><thead><tr><th>Name</th><th>Kmail ID</th><th>Role</th><th>Sections</th><th>Uploads</th><th></th></tr></thead><tbody>
      ${allowed_users.map((u) => `<tr><td><b style="font-weight:600">${h(u.full_name || "—")}</b></td><td>${h(u.email)}</td>
        <td><span class="badge ${u.role === "coordinator" ? "b-red" : "b-navy"}">${u.role === "coordinator" ? "Coordinator" : "Faculty"}</span></td>
        <td>${h(u.sections || "—")}</td><td>${materials.filter((m) => m.uploader_email === u.email).length}</td>
        <td style="text-align:right;white-space:nowrap"><button class="icon-btn" title="Edit" data-ed="${h(u.email)}">${ic("edit")}</button>${u.email !== ME.email ? `<button class="icon-btn" title="Remove" data-rm="${h(u.email)}">${ic("trash")}</button>` : ""}</td></tr>`).join("")}
      </tbody></table></div>`);
    const form = (u = {}) => modal(u.email ? "Edit faculty" : "Add faculty", `
      <label class="f">Kmail ID</label><input class="input" name="email" type="email" required ${u.email ? "readonly" : ""} value="${h(u.email || "")}" placeholder="name@${h(C.ALLOWED_DOMAIN)}">
      <label class="f">Full name</label><input class="input" name="full_name" required value="${h(u.full_name || "")}" placeholder="Dr. …">
      <div class="row2"><div><label class="f">Role</label><select name="role"><option value="faculty">Faculty</option><option value="coordinator" ${u.role === "coordinator" ? "selected" : ""}>Coordinator</option></select></div>
      <div><label class="f">Sections handled</label><input class="input" name="sections" value="${h(u.sections || "")}" placeholder="CSE-A, CSE-B"></div></div>`,
      { onOk: async (fd) => { const email = fd.get("email").trim().toLowerCase();
        if (!email.endsWith("@" + C.ALLOWED_DOMAIN)) { toast(`Only @${C.ALLOWED_DOMAIN} addresses are allowed`, true); return false; }
        const row = { email, full_name: fd.get("full_name").trim(), role: fd.get("role"), sections: fd.get("sections").trim() };
        if (u.email) await api.update("allowed_users", { email }, row); else await api.insert("allowed_users", row);
        toast("Roster updated"); route(); return true; } });
    $("#add", page).onclick = () => form();
    $$("[data-ed]", page).forEach((b) => (b.onclick = () => form(allowed_users.find((u) => u.email === b.dataset.ed))));
    $$("[data-rm]", page).forEach((b) => (b.onclick = () => confirm(`Remove ${b.dataset.rm} from the portal?`) && guard(async () => { await api.remove("allowed_users", { email: b.dataset.rm }); route(); })));
  }

  // ---------- router ----------
  async function route() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, qs] = raw.split("?"); const params = new URLSearchParams(qs || "");
    const [r, id] = path.split("/");
    const views = { dashboard: viewDashboard, syllabus: viewSyllabus, materials: () => viewMaterials(params), forum: () => (id ? viewThread(+id) : viewForum(params)), coverage: viewCoverage, faculty: viewFaculty };
    const v = views[r] || viewDashboard;
    await guard(v); window.scrollTo(0, 0);
  }

  (async function boot() {
    if (api.mode === "demo" && /[?&]login\b/.test(location.search)) return renderLogin();
    const s = await guard(() => api.session());
    if (!s || s.denied) return renderLogin(s);
    ME = s; window.addEventListener("hashchange", route); route();
  })();
})();
