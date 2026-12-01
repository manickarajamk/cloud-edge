// Data layer: Supabase backend when configured, otherwise an in-browser DEMO store.
(function () {
  const C = window.PORTAL_CONFIG;
  const LIVE = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const BUCKET = "course-files";
  const domainOk = (e) => (e || "").toLowerCase().endsWith("@" + C.ALLOWED_DOMAIN);

  // ------------------------------------------------------------ LIVE
  function liveApi() {
    const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, detectSessionInUrl: true, flowType: "pkce" }
    });
    let me = null;
    const chk = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

    return {
      mode: "live",
      async session() {
        const { data } = await sb.auth.getSession();
        const u = data.session && data.session.user;
        if (!u) return null;
        const email = (u.email || "").toLowerCase();
        if (!domainOk(email)) { await sb.auth.signOut(); return { denied: "domain", email }; }
        const { data: row } = await sb.from("allowed_users").select("*").eq("email", email).maybeSingle();
        if (!row) return { denied: "roster", email };
        me = { id: u.id, email, name: row.full_name || u.user_metadata?.full_name || email.split("@")[0],
               role: row.role, sections: row.sections || "", avatar: u.user_metadata?.avatar_url || "" };
        return me;
      },
      signIn() {
        return sb.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: location.origin + location.pathname,
                     queryParams: { hd: C.ALLOWED_DOMAIN, prompt: "select_account" } }
        });
      },
      async signOut() { await sb.auth.signOut(); location.hash = ""; location.reload(); },

      async list(table, { order = "created_at", asc = false, eq } = {}) {
        let q = sb.from(table).select("*");
        if (eq) for (const k in eq) q = q.eq(k, eq[k]);
        return chk(await q.order(order, { ascending: asc }));
      },
      async insert(table, row) { return chk(await sb.from(table).insert(row).select()); },
      async upsert(table, row) { return chk(await sb.from(table).upsert(row).select()); },
      async update(table, match, row) {
        let q = sb.from(table).update(row); for (const k in match) q = q.eq(k, match[k]); return chk(await q);
      },
      async remove(table, match) {
        let q = sb.from(table).delete(); for (const k in match) q = q.eq(k, match[k]); return chk(await q);
      },
      async upload(file, module) {
        const safe = file.name.replace(/[^\w.\-]+/g, "_");
        const path = `module-${module}/${Date.now()}_${safe}`;
        chk(await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined }));
        return path;
      },
      async fileUrl(path, name) {
        const d = chk(await sb.storage.from(BUCKET).createSignedUrl(path, 600, { download: name || true }));
        return d.signedUrl;
      },
      async deleteFile(path) { chk(await sb.storage.from(BUCKET).remove([path])); }
    };
  }

  // ------------------------------------------------------------ DEMO
  function demoApi() {
    const now = Date.now(), d = (days) => new Date(now - days * 864e5).toISOString();
    const me = { id: "u1", email: "nwengineer@karunya.edu", name: "Dr. M. Manicka Raja", role: "coordinator", sections: "CSE-A" };
    const db = {
      allowed_users: [
        { email: "nwengineer@karunya.edu", full_name: "Dr. M. Manicka Raja", role: "coordinator", sections: "CSE-A", added_at: d(30) },
        { email: "faculty1@karunya.edu", full_name: "Dr. Faculty One", role: "faculty", sections: "CSE-B, CSE-C", added_at: d(28) },
        { email: "faculty2@karunya.edu", full_name: "Ms. Faculty Two", role: "faculty", sections: "CSE-D", added_at: d(28) },
        { email: "faculty3@karunya.edu", full_name: "Mr. Faculty Three", role: "faculty", sections: "AIDS-A", added_at: d(27) }
      ],
      announcements: [
        { id: 1, title: "Module 1 & 2 PPTs due", body: "Please upload your Module 1 and 2 lecture PPTs in the common template before the first CAT. Use the Materials page and tag the correct module.", pinned: true, due_date: new Date(now + 6 * 864e5).toISOString().slice(0, 10), author_email: me.email, author_name: me.name, created_at: d(1) },
        { id: 2, title: "Common question bank for CAT-I", body: "Each faculty member to contribute 10 Part-A and 5 Part-B questions for Modules 1–2. Category: Question Bank.", pinned: false, due_date: null, author_email: me.email, author_name: me.name, created_at: d(4) }
      ],
      materials: [
        { id: 1, module: 1, category: "Lecture PPT", title: "Cloud Computing Basics & Service Models", description: "IaaS / PaaS / SaaS with examples", file_path: "demo", file_name: "M1_Cloud_Basics.pptx", file_size: 4200000, uploaded_by: "u1", uploader_email: me.email, uploader_name: me.name, created_at: d(2) },
        { id: 2, module: 1, category: "Lab / Hands-on", title: "CloudSim setup guide", description: "Installing CloudSim and running the first example", file_path: "demo", file_name: "CloudSim_Lab1.pdf", file_size: 820000, uploaded_by: "u2", uploader_email: "faculty1@karunya.edu", uploader_name: "Dr. Faculty One", created_at: d(3) },
        { id: 3, module: 2, category: "Lecture Notes", title: "SOAP, WSDL and REST", description: "", file_path: "demo", file_name: "M2_Web_Services_Notes.pdf", file_size: 1300000, uploaded_by: "u3", uploader_email: "faculty2@karunya.edu", uploader_name: "Ms. Faculty Two", created_at: d(5) },
        { id: 4, module: 0, category: "Syllabus / Lesson Plan", title: "Official syllabus — 24CS2003", description: "BoS approved 07.10.2025", file_path: "demo", file_name: "24CS2003-Syllabus.docx", file_size: 25000, uploaded_by: "u1", uploader_email: me.email, uploader_name: me.name, created_at: d(9) },
        { id: 5, module: 3, category: "Video / Link", title: "Docker in 100 seconds (reference)", description: "Short intro video for students", link_url: "https://www.docker.com/resources/what-container/", uploaded_by: "u4", uploader_email: "faculty3@karunya.edu", uploader_name: "Mr. Faculty Three", created_at: d(6) }
      ],
      threads: [
        { id: 1, title: "Which cloud simulator for Module 1 demo?", body: "CloudSim or iFogSim? iFogSim may connect better to Module 4 later.", module: 1, author_id: "u2", author_email: "faculty1@karunya.edu", author_name: "Dr. Faculty One", reply_count: 2, last_activity: d(0.3), created_at: d(2) },
        { id: 2, title: "OpenStack lab access on CTC servers", body: "Can we get a shared OpenStack sandbox for Module 2 demos?", module: 2, author_id: "u3", author_email: "faculty2@karunya.edu", author_name: "Ms. Faculty Two", reply_count: 0, last_activity: d(1.5), created_at: d(1.5) }
      ],
      posts: [
        { id: 1, thread_id: 1, body: "Let's use CloudSim for Module 1 and keep iFogSim for Edge (Module 4).", author_id: "u1", author_email: me.email, author_name: me.name, created_at: d(1) },
        { id: 2, thread_id: 1, body: "Agreed — I'll share the CloudSim lab sheet in Materials.", author_id: "u2", author_email: "faculty1@karunya.edu", author_name: "Dr. Faculty One", created_at: d(0.3) }
      ],
      coverage: [
        { email: me.email, section: "CSE-A", module: 1, status: "completed", hours: 7 },
        { email: me.email, section: "CSE-A", module: 2, status: "in_progress", hours: 3 },
        { email: "faculty1@karunya.edu", section: "CSE-B", module: 1, status: "completed", hours: 7 },
        { email: "faculty1@karunya.edu", section: "CSE-C", module: 1, status: "in_progress", hours: 5 },
        { email: "faculty2@karunya.edu", section: "CSE-D", module: 1, status: "completed", hours: 7 },
        { email: "faculty2@karunya.edu", section: "CSE-D", module: 2, status: "completed", hours: 7 },
        { email: "faculty3@karunya.edu", section: "AIDS-A", module: 1, status: "in_progress", hours: 4 }
      ]
    };
    let seq = 100; const blobs = {};
    const match = (r, m) => Object.keys(m).every((k) => r[k] === m[k]);
    return {
      mode: "demo",
      async session() { return me; },
      signIn() {}, signOut() { location.reload(); },
      async list(t, { order = "created_at", asc = false, eq } = {}) {
        let rows = db[t].filter((r) => !eq || match(r, eq));
        return rows.slice().sort((a, b) => ((a[order] > b[order]) ? 1 : -1) * (asc ? 1 : -1));
      },
      async insert(t, row) {
        const r = { id: ++seq, created_at: new Date().toISOString(), ...row };
        if (t === "materials") Object.assign(r, { uploaded_by: me.id, uploader_email: me.email });
        if (t === "threads") Object.assign(r, { author_id: me.id, author_email: me.email, reply_count: 0, last_activity: r.created_at });
        if (t === "posts") { Object.assign(r, { author_id: me.id, author_email: me.email });
          const th = db.threads.find((x) => x.id === r.thread_id); if (th) { th.reply_count++; th.last_activity = r.created_at; } }
        if (t === "announcements") r.author_email = me.email;
        db[t].push(r); return [r];
      },
      async upsert(t, row) {
        const keys = t === "coverage" ? ["email", "section", "module"] : ["email"];
        if (t === "coverage") row.email = row.email || me.email;
        const ex = db[t].find((r) => keys.every((k) => r[k] === row[k]));
        if (ex) Object.assign(ex, row); else db[t].push({ ...row });
        return [row];
      },
      async update(t, m, row) { db[t].filter((r) => match(r, m)).forEach((r) => Object.assign(r, row)); },
      async remove(t, m) {
        if (t === "posts") db.posts.filter((r) => match(r, m)).forEach((p) => { const th = db.threads.find((x) => x.id === p.thread_id); if (th) th.reply_count--; });
        db[t] = db[t].filter((r) => !match(r, m));
      },
      async upload(file) { const p = "demo/" + (++seq); blobs[p] = URL.createObjectURL(file); return p; },
      async fileUrl(path) { if (blobs[path]) return blobs[path]; throw new Error("Demo mode: sample files are placeholders."); },
      async deleteFile() {}
    };
  }

  window.API = LIVE ? liveApi() : demoApi();
})();
