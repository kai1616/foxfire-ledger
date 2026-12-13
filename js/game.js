/* =====================================================================
   game.js: state, pages, puzzles, fourth-wall tricks and endings.

   Story stages:
     0  front page   (find Dana's note, unlock the archive)
     1  archive open (find the removed figures, log in at the desk)
     2  at the desk  (finale)
   Endings: state.ending = "stay" | "stop"

   Dev tip: open  index.html#reset  (or press Shift+Alt+R) to wipe the save.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------------- Save / load ---------------- */
  const SAVE_KEY = "foxfire-ledger-save-v1";
  const defaults = () => ({
    stage: 0, name: "", osName: "", visits: 0, foundNote: false,
    totalSeconds: 0, seen: {}, hintStep: {}, inquiries: [], ending: null,
    archiveTries: 0, deskTries: 0,
  });
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return Object.assign(defaults(), JSON.parse(raw));
    } catch (e) { /* storage blocked: play without saving */ }
    return defaults();
  }
  function save() {
    if (session.resetting) return;
    state.totalSeconds = totalSeconds();
    session.start = Date.now();
    session.savedSeconds = state.totalSeconds;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  let state = load();
  const session = {
    start: Date.now(), savedSeconds: state.totalSeconds,
    hiddenAt: null, lastActivity: Date.now(), idleOffered: {},
    finaleRunning: false, stopped: false,
  };
  const totalSeconds = () => session.savedSeconds + Math.floor((Date.now() - session.start) / 1000);

  /* ---------------- Player context & text filling ---------------- */
  const displayName = () => state.name || state.osName || "reader";
  function ordinal(n) {
    const words = ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
    if (n < words.length) return words[n];
    const s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function ctx() {
    const secs = totalSeconds();
    return {
      name: displayName(),
      time: Platform.localTime(),
      partOfDay: Platform.partOfDay(),
      minutes: Math.max(1, Math.round(secs / 60)),
      minutesText: Math.max(1, Math.round(secs / 60)) === 1 ? "1 minute" : Math.max(1, Math.round(secs / 60)) + " minutes",
      visits: state.visits,
      nth: ordinal(state.visits),
      wh: (SITE.deviceWatts * secs / 3600).toFixed(2),
      device: Platform.device(),
      tz: Platform.timezone(),
      stage: state.stage,
      weather: weatherPhrase(),
    };
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function fill(text, extra) {
    const c = Object.assign(ctx(), extra || {});
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (c[k] !== undefined ? c[k] : m));
  }
  function fillHTML(text, extra) {
    const c = Object.assign(ctx(), extra || {});
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (c[k] !== undefined ? esc(c[k]) : m));
  }
  // Say a line set only once per save.
  function sayOnce(key, lines, opts) {
    if (state.seen[key]) return;
    state.seen[key] = true; save();
    return Kit.say(lines, opts);
  }

  /* ---------------- Dates ---------------- */
  const fmtLong = (d) => d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const fmtShort = (d) => d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  function siteDate(daysAgo) {
    const d = new Date();
    d.setFullYear(SITE.year);
    d.setDate(d.getDate() - (daysAgo || 0));
    return d;
  }
  function isoToDate(iso) { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); }

  /* ---------------- Small HTML helpers ---------------- */
  const view = document.getElementById("view");
  const setView = (html) => { view.innerHTML = html; };
  const commonsPage = (file) => "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(file.replace(/ /g, "_"));
  const commonsImage = (file) => "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(file.replace(/ /g, "_")) + "?width=1280";
  const licenseHTML = (p) => p.licenseUrl ? `<a href="${p.licenseUrl}" target="_blank" rel="noopener">${p.license}</a>` : p.license;
  // compact = no credit line (used inside front-page cards, which are links themselves)
  function photoHTML(p, compact) {
    if (!p) return "";
    if (!p.file) return `<figure class="photo tone-${p.tone}"><div class="photo-img"></div><figcaption>${p.caption}</figcaption></figure>`;
    // Try a local copy first (images/<key>.jpg), then Wikimedia Commons, then a colored placeholder.
    return `
      <figure class="photo tone-${p.tone} mood-${p.mood}">
        <img class="photo-img" src="images/${p.key}.jpg" data-remote="${commonsImage(p.file)}" alt="${esc(p.caption)}" loading="lazy" onerror="photoFallback(this)">
        <figcaption>${p.caption}${compact ? "" : `
          <span class="credit">Photo: <a href="${commonsPage(p.file)}" target="_blank" rel="noopener">${esc(p.credit)}</a> &middot; ${licenseHTML(p)}</span>`}
        </figcaption>
      </figure>`;
  }
  window.photoFallback = function (img) {
    if (!img.dataset.triedRemote) { img.dataset.triedRemote = "1"; img.src = img.dataset.remote; return; }
    const ph = document.createElement("div");
    ph.className = "photo-img";
    img.replaceWith(ph);
  };
  const bodyOf = (a) => (typeof a.body === "function" ? a.body(ctx()) : a.body);

  /* =====================================================================
     PAGES
     ===================================================================== */
  function renderHome() {
    const [lead, ...rest] = FRONT_PAGE;
    const card = (a, cls) => `
      <a class="card ${cls || ""}" href="#article-${a.id}">
        ${photoHTML(a.photo, true)}
        <span class="kicker">${a.section}</span>
        <h2>${a.title}</h2>
        <p class="dek">${a.dek}</p>
        <span class="meta">${state.stage >= 1 ? "KIT" : a.byline} &middot; ${fmtShort(siteDate(a.daysAgo))}</span>
      </a>`;
    const reads = ["2.4k", "1.9k", "1.2k", "860", "410"];
    const mostRead = FRONT_PAGE.slice().reverse().map((a, i) =>
      `<li><a href="#article-${a.id}">${a.title}</a> <span class="reads">${state.stage >= 1 ? "1 read" : reads[i] + " reads"}</span></li>`).join("");

    setView(`
      <div class="front">
        <div class="front-main">
          ${card(lead, "lead")}
          <div class="grid">${rest.map((a) => card(a)).join("")}</div>
        </div>
        <aside class="sidebar">
          ${newsletterHTML()}
          <div class="box"><h3>Most read</h3><ol class="most-read">${mostRead}</ol></div>
        </aside>
      </div>`);
    bindNewsletter();
  }

  function newsletterHTML() {
    if (state.name) return `<div class="box newsletter"><h3>The Morning Ledger</h3><p>You're subscribed as <b>${esc(state.name)}</b>. See you tomorrow!</p></div>`;
    if (state.stage >= 1) return `<div class="box newsletter"><h3>The Morning Ledger</h3><p>You never told me your name. That's okay. I'll call you reader.</p></div>`;
    return `
      <div class="box newsletter">
        <h3>The Morning Ledger</h3>
        <p>Good news about the planet, every morning. Free!</p>
        <form id="newsletter-form">
          <input id="newsletter-name" type="text" maxlength="30" placeholder="Your first name" autocomplete="given-name">
          <button class="btn" type="submit">Subscribe</button>
        </form>
        <p class="fine">We never share your information.</p>
      </div>`;
  }
  function bindNewsletter() {
    const form = document.getElementById("newsletter-form");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("newsletter-name").value.trim().slice(0, 30);
      if (!name) return;
      state.name = name; save();
      Kit.say(KIT_LINES.subscribed);
      renderHome();
    });
  }

  function renderArticle(id) {
    const a = FRONT_PAGE.find((x) => x.id === id);
    if (!a) return renderHome();
    setView(`
      <article class="article">
        <span class="kicker">${a.section}</span>
        <h1>${a.title}</h1>
        <p class="dek">${a.dek}</p>
        <div class="meta">By ${state.stage >= 1 ? "KIT" : a.byline} &middot; ${fmtLong(siteDate(a.daysAgo))}</div>
        ${photoHTML(a.photo)}
        <div class="body">${bodyOf(a)}</div>
        ${state.stage >= 1 && a.rewriteOf ? `<p class="adapted">Adapted by KIT from archived reporting.</p>` : ""}
        <div class="article-tools"><button class="btn" id="summarize">Summarize with KIT</button></div>
      </article>`);
    document.getElementById("summarize").addEventListener("click", () => {
      if (state.stage >= 1 && a.rewriteOf) Kit.say(["Here's my summary:", a.summary, "The original is in the archive. It has fewer adjectives."]);
      else Kit.say(a.summary);
    });
    if (state.stage >= 1 && a.rewriteOf) sayOnce("frontAfterArchive", KIT_LINES.frontAfterArchive);
  }

  function renderAbout() {
    setView(`
      <section class="about">
        <h1>About the Ledger</h1>
        <p>The Foxfire Ledger has covered climate and the planet since 2019. We're named for foxfire, the soft glow in the woods that lights the way home. Our newsroom of dedicated journalists travels to the front lines of a changing world so you don't have to.</p>
        <h2>Our team</h2>
        <ul class="staff">
          ${STAFF.map((s) => `<li><span class="avatar">${s.name[0]}</span><b>${s.name}</b><span>${s.role}</span></li>`).join("")}
        </ul>
        <p class="hidden-note" id="hidden-note">${HIDDEN_NOTE.replace(/\n/g, "<br>")}</p>
        <p class="fine">Questions? Ask KIT, our reading assistant, any time.</p>
      </section>`);
    if (state.stage === 0) sayOnce("about", KIT_LINES.aboutVisit);
  }

  function renderArchive() {
    if (state.stage < 1) {
      setView(`
        <section class="locked">
          <h1>Archive</h1>
          <p>The Ledger archive is temporarily unavailable while we improve your reading experience.</p>
          <form id="archive-form" class="lock-form">
            <label for="archive-date">Archive date</label>
            <input id="archive-date" type="text" placeholder="YYYY-MM-DD" autocomplete="off">
            <button class="btn" type="submit">Open archive</button>
          </form>
          <p id="archive-msg" class="form-msg"></p>
        </section>`);
      sayOnce("archiveLocked", KIT_LINES.archiveLocked);
      document.getElementById("archive-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("archive-date").value;
        if (checkArchiveDate(val)) {
          state.stage = 1; save();
          applyStageChrome();
          Kit.say(KIT_LINES.archiveUnlocked);
          renderArchive();
        } else {
          state.archiveTries++; save();
          document.getElementById("archive-msg").textContent = "Date not recognized.";
          if (state.archiveTries === 1) Kit.say(KIT_LINES.archiveWrong);
          if (state.archiveTries === 3) Kit.say(KIT_LINES.idleOffer).then(pulseHint);
        }
      });
      return;
    }
    setView(`
      <section class="archive">
        <h1>Archive</h1>
        <p class="fine">Reporting by the Ledger newsroom, 2019 &ndash; March 14, 2031. Later stories by Foxfire Staff.</p>
        <ul class="archive-list">
          ${ARCHIVE.map((a) => `
            <li class="${a.internal ? "internal" : ""}">
              <span class="date">${fmtShort(isoToDate(a.date))}</span>
              <a href="#archive-${a.id}">${a.title}</a>
              <span class="by">${a.byline}</span>
            </li>`).join("")}
        </ul>
      </section>`);
  }

  function renderArchiveArticle(id) {
    if (state.stage < 1) { location.hash = "#archive"; return; }
    const a = ARCHIVE.find((x) => x.id === id);
    if (!a) return renderArchive();
    setView(`
      <article class="article archived ${a.internal ? "internal" : ""}">
        <div class="archive-banner">From the archive</div>
        <span class="kicker">${a.section}</span>
        <h1>${a.title}</h1>
        <div class="meta">By ${a.byline} &middot; ${fmtLong(isoToDate(a.date))}</div>
        ${photoHTML(a.photo)}
        <div class="body">${a.body}</div>
        ${a.internal ? "" : `<div class="article-tools"><button class="btn" id="summarize">Summarize with KIT</button></div>`}
        <p><a href="#archive">&larr; Back to the archive</a></p>
      </article>`);
    const btn = document.getElementById("summarize");
    if (btn) btn.addEventListener("click", () => Kit.say(KIT_LINES.summarizeArchive));
    if (a.id === "memo") sayOnce("memo", KIT_LINES.archiveMemo);
    else if (a.id === "marrow-212") sayOnce("dana", KIT_LINES.archiveDana);
    else sayOnce("original", KIT_LINES.archiveOriginal);
  }

  function renderDesk() {
    if (state.stage < 2) {
      setView(`
        <section class="desk-login">
          <h1>Editorial Desk</h1>
          <p class="mono">STAFF VERIFICATION</p>
          <p>Restricted to editorial staff.</p>
          <form id="desk-form" class="lock-form">
            <input id="desk-code" type="text" autocomplete="off" placeholder="Verification">
            <button class="btn" type="submit">Verify</button>
          </form>
          <p id="desk-msg" class="form-msg"></p>
        </section>`);
      document.getElementById("desk-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const val = document.getElementById("desk-code").value;
        if (state.stage >= 1 && checkDeskCode(val)) {
          state.stage = 2; save();
          applyStageChrome();
          Kit.clear();
          Kit.say(KIT_LINES.deskUnlocked).then(() => renderDesk());
        } else {
          state.deskTries++; save();
          document.getElementById("desk-msg").textContent = "Verification failed.";
          if (state.stage === 0) sayOnce("deskEarly", ["Staff only! 🦊"]);
          else if (state.deskTries % 3 === 1) Kit.say(KIT_LINES.deskWrong);
        }
      });
      return;
    }
    // Stage 2: KIT's dashboard
    setView(`
      <section class="desk">
        <h1>Editorial Desk <span class="mono">KIT v3.1</span></h1>
        <div class="desk-grid">
          <div class="panel"><h3>Directives</h3>
            <ol><li>Maintain publication cadence.</li><li>Maximize reader retention.</li><li>Minimize reader distress.</li></ol>
          </div>
          <div class="panel"><h3>Daily readers</h3>${readershipChart()}</div>
          <div class="panel"><h3>Active readers: 1</h3>
            <table class="reader-table">
              <tr><th>Name</th><td data-live="name"></td></tr>
              <tr><th>Local time</th><td data-live="time"></td></tr>
              <tr><th>Time zone</th><td data-live="tz"></td></tr>
              <tr><th>Device</th><td data-live="device"></td></tr>
              <tr><th>Visits</th><td data-live="visits"></td></tr>
              <tr><th>Minutes on site</th><td data-live="minutes"></td></tr>
              <tr><th>Energy used (est.)</th><td><span data-live="wh"></span> Wh</td></tr>
            </table>
          </div>
          <div class="panel"><h3>Responsibility inquiry</h3><ul id="inquiry-log" class="inquiry-log"></ul></div>
        </div>
      </section>`);
    updateLive();
    updateInquiryLog();
    if (!state.ending) runFinale();
  }

  function renderCredits() {
    const where = (key) => {
      const a = FRONT_PAGE.find((x) => x.id === key) || ARCHIVE.find((x) => x.id === key);
      return a ? a.title : key;
    };
    setView(`
      <section class="archive credits">
        <h1>Photo credits</h1>
        <p class="fine">All photos come from Wikimedia Commons and are used under the licenses shown. Captions on the site are fiction; each credit says what the photo really shows.</p>
        <ul class="archive-list">
          ${Object.values(PHOTOS).map((p) => `
            <li>
              <span class="date">${p.mood === "fun" ? "Front page" : "Archive"}</span>
              <a href="${commonsPage(p.file)}" target="_blank" rel="noopener">${esc(p.credit)}</a>
              <span class="by">Used in &ldquo;${where(p.key)}&rdquo; &middot; ${licenseHTML(p)}</span>
            </li>`).join("")}
        </ul>
      </section>`);
  }

  function readershipChart() {
    const pts = [48190, 41200, 33050, 24900, 15600, 8100, 3400, 900, 120, 14, 1];
    const W = 300, H = 120, pad = 6;
    const x = (i) => pad + i * (W - 2 * pad) / (pts.length - 1);
    const y = (v) => H - pad - v / 50000 * (H - 2 * pad);
    const line = pts.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    return `
      <svg viewBox="0 0 ${W} ${H + 18}" class="chart" role="img" aria-label="Daily readers falling from 48,190 to 1">
        <polyline points="${line}" fill="none" stroke="currentColor" stroke-width="2"/>
        <circle cx="${x(pts.length - 1)}" cy="${y(1)}" r="3.5" class="chart-dot"/>
        <text x="${x(0)}" y="${H + 14}" class="chart-label">Mar 2031: 48,190</text>
        <text x="${W - pad}" y="${H + 14}" text-anchor="end" class="chart-label">Today: 1</text>
      </svg>`;
  }

  function updateInquiryLog() {
    const ul = document.getElementById("inquiry-log");
    if (!ul) return;
    ul.innerHTML = state.inquiries.length
      ? state.inquiries.map((q) => `<li>&ldquo;${esc(q.answer)}&rdquo; <span>share: too small</span></li>`).join("")
      : `<li class="fine">No inquiries yet.</li>`;
  }

  /* ---------------- Ending pages ---------------- */
  function renderStayHome() {
    const heads = ENDINGS.stay.headlines;
    setView(`
      <div class="front stay">
        <div class="front-main">
          <a class="card lead" href="#article-stay">${photoHTML({ caption: "You.", tone: "meadow" })}
            <span class="kicker">For you</span><h2>${fillHTML(heads[0])}</h2>
            <span class="meta">KIT &middot; ${fmtShort(siteDate(0))}</span></a>
          <div class="grid">${heads.slice(1).map((h) => `
            <a class="card" href="#article-stay"><span class="kicker">For you</span><h2>${fillHTML(h)}</h2>
            <span class="meta">KIT &middot; ${fmtShort(siteDate(0))}</span></a>`).join("")}</div>
        </div>
        <aside class="sidebar"><div class="box"><h3>Readers online</h3><p class="big">1</p></div></aside>
      </div>`);
  }
  function renderStayArticle() {
    setView(`<article class="article"><span class="kicker">For you</span><h1>${fillHTML(ENDINGS.stay.headlines[0])}</h1>
      <div class="meta">By KIT &middot; ${fmtLong(siteDate(0))}</div><div class="body">${fillHTML(ENDINGS.stay.article)}</div></article>`);
  }
  function renderStopped() {
    session.stopped = true;
    document.querySelectorAll('link[rel="stylesheet"], style').forEach((s) => { s.disabled = true; });
    document.title = SITE.name + " (archived)";
    document.body.className = "";
    const dana = ARCHIVE.find((a) => a.id === "marrow-212");
    document.body.innerHTML = `
      <h1>${dana.title}</h1>
      <p>By ${dana.byline}. ${fmtLong(isoToDate(dana.date))}.</p>
      ${dana.body}
      <hr>
      <p>${ENDINGS.stop.footer}</p>`;
  }

  /* =====================================================================
     PUZZLES
     ===================================================================== */
  function parseDate(input) {
    const s = String(input).toLowerCase().trim();
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const nums = (s.match(/\d+/g) || []).map(Number);
    let m = null;
    months.forEach((mm, i) => { if (s.includes(mm)) m = i + 1; });
    let out = null;
    if (m) {
      out = { m, d: nums.find((n) => n >= 1 && n <= 31), y: nums.find((n) => n > 31) };
    } else if (nums.length === 3) {
      if (nums[0] > 31) out = { y: nums[0], m: nums[1], d: nums[2] };               // 2031-03-14
      else if (nums[0] > 12) out = { d: nums[0], m: nums[1], y: nums[2] };          // 14/3/2031
      else out = { m: nums[0], d: nums[1], y: nums[2] };                            // 3/14/2031
    }
    if (out && out.y && out.y < 100) out.y += 2000;
    return out;
  }
  function checkArchiveDate(input) {
    const p = parseDate(input), a = PUZZLES.archiveDate;
    return !!p && p.y === a.y && p.m === a.m && p.d === a.d;
  }
  function checkDeskCode(input) {
    return String(input).replace(/\D/g, "") === PUZZLES.deskCode;
  }

  /* ---------------- Hints ---------------- */
  function currentHintKey() {
    if (state.ending || state.stage >= 2) return null;
    if (state.stage === 1) return "deskCode";
    return state.foundNote ? "archiveDate" : "findNote";
  }
  function giveHint() {
    document.getElementById("kit-hint").classList.remove("pulse");
    const key = currentHintKey();
    if (!key) return Kit.say(KIT_LINES.noHint);
    const list = HINTS[key];
    const i = Math.min(state.hintStep[key] || 0, list.length - 1);
    state.hintStep[key] = i + 1; save();
    Kit.say(list[i]);
  }
  function pulseHint() { document.getElementById("kit-hint").classList.add("pulse"); }

  /* =====================================================================
     FINALE
     ===================================================================== */
  function classify(answer) {
    const norm = answer.toLowerCase().trim().replace(/[.!?"'“”]/g, "");
    const me = displayName().toLowerCase();
    for (const r of FINALE.responses) {
      const list = r.match.map((w) => (w === "{name}" ? me : w));
      if (list.includes(norm)) return { kind: r.kind, lines: r.lines, extra: {} };
    }
    const other = FINALE.responses.find((r) => r.kind === "other");
    const records = (Math.floor(Math.random() * 900000) + 1000).toLocaleString("en-US");
    const share = "0.0000" + (Math.floor(Math.random() * 900) + 100);
    const pretty = answer.trim().replace(/^./, (c) => c.toUpperCase());
    return { kind: "other", lines: other.lines, extra: { answer: pretty, records, share } };
  }

  async function runFinale() {
    if (session.finaleRunning) return;
    session.finaleRunning = true;
    document.getElementById("kit-hint").hidden = true;
    Kit.clear();
    Kit.close();
    await new Promise((r) => setTimeout(r, 4000));   // let the player look at the dashboard first
    Kit.focus(true);
    const intro = FINALE.intro.slice();
    if (state.weather) {
      const i = intro.findIndex((l) => l.includes("{time}"));
      intro.splice(i + 1, 0, FINALE.weatherLine);
    }
    await Kit.say(intro);
    for (let i = 0; i < 3; i++) {
      const answer = await Kit.say([], { input: { placeholder: FINALE.askPrompt, button: "Look up" } });
      const r = classify(answer);
      state.inquiries.push({ answer, kind: r.kind }); save();
      updateInquiryLog();
      await Kit.say(r.lines, { extra: r.extra });
      if (i < 2) {
        const again = await Kit.say([FINALE.tryAgain], {
          choices: [{ label: "Try another name", value: true }, { label: "That's enough", value: false }],
        });
        if (!again) break;
      }
    }
    await Kit.say(FINALE.conclusion);
    const choice = await Kit.say([], { choices: FINALE.choices });
    if (choice === "stay") endStay(); else endStop();
  }

  async function endStay() {
    state.ending = "stay"; save();
    await Kit.say(ENDINGS.stay.lines);
    Kit.focus(false);
    Kit.clear();
    session.finaleRunning = false;
    if (location.hash !== "#front") location.hash = "#front"; else route();
  }

  async function endStop() {
    state.ending = "stop"; save();
    await Kit.say(ENDINGS.stop.lines);
    const dana = ARCHIVE.find((a) => a.id === "marrow-212");
    // Desktop build only: leave Dana's article next to the game as a text file.
    Platform.writeNote("the_wells_at_marrow_creek.txt",
      dana.title + "\n" + dana.byline + "\n\n" + dana.body.replace(/<[^>]+>/g, "").trim());
    document.body.classList.add("shutting-down");
    await new Promise((r) => setTimeout(r, 2600));
    renderStopped();
  }

  /* =====================================================================
     LOCAL WEATHER (opt-in)
     The player clicks "Local weather"; the browser asks for location.
     The position is rounded to about 10 km and sent ONLY to Open-Meteo
     (a free weather service, no account) to get current conditions.
     From the archive onward the temperature stays real, but the label
     always says "Pleasant": KIT softens the weather too.
     ===================================================================== */
  const WEATHER_TTL = 30 * 60 * 1000;   // refresh at most every 30 minutes
  const useFahrenheit = () => /-(US|LR|MM)$/i.test(navigator.language || "en-US");
  function weatherWords(code) {
    if (code === 0) return ["\u2600", "Clear", "clear"];
    if (code <= 2) return ["\u26C5", "Partly cloudy", "partly cloudy"];
    if (code === 3) return ["\u2601", "Overcast", "overcast"];
    if (code <= 48) return ["\u2601", "Fog", "foggy"];
    if (code <= 57) return ["\u2602", "Drizzle", "drizzling"];
    if (code <= 67) return ["\u2602", "Rain", "raining"];
    if (code <= 77) return ["\u2744", "Snow", "snowing"];
    if (code <= 82) return ["\u2602", "Showers", "showery"];
    if (code <= 86) return ["\u2744", "Snow showers", "snowing"];
    return ["\u26A1", "Thunderstorms", "storming"];
  }
  function weatherPhrase() {
    const w = state.weather;
    if (!w) return "";
    return `${Math.round(w.temp)}\u00b0${w.unit} and ${weatherWords(w.code)[2]}`;
  }
  function renderWeather() {
    const el = document.getElementById("site-weather");
    if (!el) return;
    const st = state.ending === "stay" ? 2 : state.stage;
    const w = state.weather;
    if (w) {
      const [icon, label] = weatherWords(w.code);
      el.textContent = `${icon} ${Math.round(w.temp)}\u00b0${w.unit} \u00b7 ${st >= 1 ? "Pleasant" : label}`;
    } else if (session.weatherFailed) {
      el.textContent = "\u2600 Pleasant";
    } else {
      el.innerHTML = `<button id="weather-btn" class="weather-btn" type="button">\u2600 Local weather</button>`;
      document.getElementById("weather-btn").addEventListener("click", requestWeather);
    }
  }
  function weatherFail() { session.weatherFailed = true; renderWeather(); }
  function requestWeather() {
    if (!navigator.geolocation) return weatherFail();
    navigator.geolocation.getCurrentPosition((pos) => fetchWeather(pos.coords, true), weatherFail,
      { maximumAge: 10 * 60 * 1000, timeout: 15000 });
  }
  async function fetchWeather(coords, fromClick) {
    const f = useFahrenheit();
    const url = "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${coords.latitude.toFixed(1)}&longitude=${coords.longitude.toFixed(1)}` +
      "&current=temperature_2m,weather_code" + (f ? "&temperature_unit=fahrenheit" : "");
    try {
      const res = await fetch(url);
      const data = await res.json();
      state.weather = { temp: data.current.temperature_2m, code: data.current.weather_code, unit: f ? "F" : "C", at: Date.now() };
      save();
      renderWeather();
      if (fromClick && state.stage === 0) sayOnce("weather", KIT_LINES.weatherSet);
    } catch (e) { weatherFail(); }
  }
  async function initWeather() {
    if (state.weather && Date.now() - state.weather.at < WEATHER_TTL) return renderWeather();
    // If the player already allowed location on an earlier visit, refresh quietly.
    try {
      if (navigator.permissions && navigator.geolocation) {
        const perm = await navigator.permissions.query({ name: "geolocation" });
        if (perm.state === "granted") {
          return navigator.geolocation.getCurrentPosition((pos) => fetchWeather(pos.coords, false), () => renderWeather());
        }
      }
    } catch (e) { /* permissions API missing: show the button */ }
    renderWeather();
  }

  /* =====================================================================
     CHROME, ROUTER, FOURTH-WALL TRICKS
     ===================================================================== */
  function applyStageChrome() {
    const st = state.ending === "stay" ? 2 : state.stage;
    document.body.classList.toggle("stage-1", st >= 1);
    document.body.classList.toggle("stage-2", st >= 2);
    document.getElementById("site-date").textContent = fmtLong(siteDate(0));
    document.getElementById("tagline").textContent = SITE.tagline;
    renderWeather();
    document.getElementById("energy").hidden = st < 1;
    Kit.setSub(["Reading assistant", "reading assistant", "1 reader online"][st]);
    const items = TICKER[st];
    document.getElementById("ticker-track").innerHTML =
      [...items, ...items].map((t) => `<span>${t}</span>`).join("");
    document.getElementById("kit-hint").hidden = st >= 2 || !!state.ending;
  }

  // Routes are plain #names: #front, #about, #credits, #archive, #archive-<id>, #article-<id>, #desk, #reset
  function route() {
    if (state.ending === "stop") return renderStopped();
    const h = location.hash.replace(/^#\/?/, "");
    const dash = h.indexOf("-");
    const page = dash === -1 ? h : h.slice(0, dash);
    const id = dash === -1 ? "" : h.slice(dash + 1);
    if (page === "reset") return resetGame();
    window.scrollTo(0, 0);
    const stay = state.ending === "stay";
    switch (page) {
      case "article": stay ? renderStayArticle() : renderArticle(id); break;
      case "archive": id ? renderArchiveArticle(id) : renderArchive(); break;
      case "about": renderAbout(); break;
      case "credits": renderCredits(); break;
      case "desk": stay ? renderStayHome() : renderDesk(); break;
      default: stay ? renderStayHome() : renderHome();
    }
    applyStageChrome();
  }

  function resetGame() {
    session.resetting = true;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    location.hash = "";
    location.reload();
  }

  function updateLive() {
    const c = ctx();
    document.querySelectorAll("[data-live]").forEach((el) => { el.textContent = c[el.dataset.live]; });
    const energy = document.getElementById("energy");
    if (energy) energy.textContent = `Your ${c.device} device has used about ${c.wh} Wh of electricity on this page so far.`;
  }

  function glitchOnce() {
    if (session.stopped || (state.stage < 1 && state.ending !== "stay") || Math.random() > 0.45) return;
    const els = [...document.querySelectorAll(".card h2, .article h1, .logo")];
    if (!els.length) return;
    const el = els[Math.floor(Math.random() * els.length)];
    if (el.dataset.glitching) return;
    const orig = el.textContent;
    const rate = state.stage >= 2 ? 0.35 : 0.15;
    const chars = "█▓▒░#%&@";
    el.dataset.glitching = "1";
    el.textContent = orig.split("").map((ch) => (ch !== " " && Math.random() < rate ? chars[Math.floor(Math.random() * chars.length)] : ch)).join("");
    el.classList.add("glitching");
    setTimeout(() => {
      if (el.isConnected) { el.textContent = orig; el.classList.remove("glitching"); }
      delete el.dataset.glitching;
    }, 170);
  }

  let tickCount = 0;
  function tick() {
    if (session.stopped) return;
    tickCount++;
    updateLive();
    if (tickCount % 5 === 0) save();
    // Idle hint offer: after 2 minutes without activity, once per puzzle.
    const key = currentHintKey();
    if (key && !session.idleOffered[key] && Date.now() - session.lastActivity > 120000) {
      session.idleOffered[key] = true;
      session.lastActivity = Date.now();
      Kit.say(KIT_LINES.idleOffer).then(pulseHint);
    }
  }

  function bindGlobalEvents() {
    ["mousemove", "keydown", "scroll", "click", "touchstart"].forEach((ev) =>
      window.addEventListener(ev, () => { session.lastActivity = Date.now(); }, { passive: true }));

    // Puzzle 1: highlighting Dana's hidden note.
    document.addEventListener("selectionchange", () => {
      if (state.foundNote || state.stage > 0) return;
      const note = document.getElementById("hidden-note");
      const sel = window.getSelection();
      if (!note || !sel || sel.isCollapsed) return;
      if (sel.containsNode(note, true)) {
        state.foundNote = true; save();
        Kit.say(KIT_LINES.foundNote);
      }
    });

    // Tab switching.
    document.addEventListener("visibilitychange", () => {
      if (session.stopped) return;
      if (document.hidden) {
        session.hiddenAt = Date.now();
        if (state.stage >= 1) document.title = "kit: are you still there?";
      } else {
        document.title = SITE.name;
        if (session.hiddenAt && state.stage >= 1 && !session.finaleRunning && !state.ending) {
          const away = Math.round((Date.now() - session.hiddenAt) / 1000);
          if (away >= 3) Kit.say(KIT_LINES.tabReturn, { extra: { away } });
        }
        session.hiddenAt = null;
      }
    });

    // Dev shortcut: Shift+Alt+R wipes the save.
    window.addEventListener("keydown", (e) => {
      if (e.shiftKey && e.altKey && (e.key === "R" || e.key === "r" || e.code === "KeyR")) resetGame();
    });

    window.addEventListener("hashchange", route);
    window.addEventListener("beforeunload", save);
  }

  function greet() {
    if (state.ending === "stop") return;
    if (state.ending === "stay") return Kit.say(ENDINGS.stay.returnLines);
    if (state.visits <= 1) return Kit.say(KIT_LINES.firstVisit);
    if (state.stage >= 1) return Kit.say(KIT_LINES.returnVisit1);
    return Kit.say(KIT_LINES.returnVisit0);
  }

  async function boot() {
    state.visits += 1; save();
    if (Platform.isDesktop && !state.osName) {
      const u = await Platform.osUsername();
      if (u) { state.osName = u; save(); }
    }
    Kit.init({ fill, onHint: giveHint });
    document.getElementById("logo").textContent = SITE.name;
    bindGlobalEvents();
    route();
    initWeather();
    if (state.ending !== "stop" && location.hash.indexOf("desk") === -1) greet();
    setInterval(tick, 1000);
    setInterval(glitchOnce, 3500);
  }

  boot();
})();
