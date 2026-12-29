/* Interactive client-side controller for the tasavvuf research atlas.
 * Zero external runtime dependencies — works over file:// and GitHub Pages.
 */
(function () {
  "use strict";

  const ATLAS = window.TASAVVUF_ATLAS;
  if (!ATLAS) {
    document.body.innerHTML =
      "<p style='padding:2rem;font-family:sans-serif'>atlas-bundle.js yüklenemedi. Lütfen <code>python scripts/build_atlas_data.py</code> çalıştırın.</p>";
    return;
  }

  const STORAGE_THEME = "tasavvuf_theme_v1";
  const STORAGE_CURRICULUM = "tasavvuf_curriculum_v1";

  const state = {
    view: "atlas",
    chapterId: null,
    eraFilter: "all",
    kronolojiQuery: "",
    categoryFilter: "all",
    letterFilter: "all",
    sozlukQuery: "",
    verdictFilter: "all",
    tenkitQuery: "",
    bibSectionFilter: "all",
    kaynakcaQuery: "",
    doneItems: loadDoneItems(),
  };

  function loadDoneItems() {
    try {
      const raw = localStorage.getItem(STORAGE_CURRICULUM);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveDoneItems() {
    try {
      localStorage.setItem(STORAGE_CURRICULUM, JSON.stringify([...state.doneItems]));
    } catch {
      /* ignore storage errors in restricted browsing */
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function norm(str) {
    return String(str || "")
      .toLocaleLowerCase("tr-TR")
      .replace(/â/g, "a")
      .replace(/î/g, "i")
      .replace(/û/g, "u");
  }

  /* ---------- Minimal safe Markdown renderer ---------- */
  function resolveChapterByRelPath(currentPath, relHref) {
    const clean = relHref.split("#")[0];
    if (!clean.endsWith(".md")) return null;
    const baseParts = currentPath.split("/").slice(0, -1);
    const relParts = clean.split("/");
    const out = [...baseParts];
    for (const part of relParts) {
      if (part === "" || part === ".") continue;
      if (part === "..") out.pop();
      else out.push(part);
    }
    const targetPath = out.join("/");
    return ATLAS.bolumler.find((b) => b.path === targetPath) || null;
  }

  function formatInline(raw, currentPath) {
    let s = escapeHtml(raw);
    // inline code first using placeholders
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codes.length;
      codes.push(`<code>${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });
    // links [label](href)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const decodedHref = href.replace(/&amp;/g, "&");
      if (decodedHref.startsWith("http://") || decodedHref.startsWith("https://")) {
        return `<a href="${escapeHtml(decodedHref)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
      if (decodedHref.endsWith("README.md") || decodedHref === "../README.md") {
        return `<a href="#atlas" data-go-view="atlas">${label}</a>`;
      }
      const target = resolveChapterByRelPath(currentPath, decodedHref);
      if (target) {
        return `<a href="#bolum/${escapeHtml(target.id)}" data-open-chapter="${escapeHtml(target.id)}">${label}</a>`;
      }
      return label;
    });
    s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codes[Number(i)]);
    return s;
  }

  function renderMarkdown(md, currentPath) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code / mermaid block
      if (trimmed.startsWith("```")) {
        const lang = trimmed.slice(3).trim();
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        if (lang === "mermaid") {
          out.push(
            `<div class="diagram-card"><div class="diagram-card-label">Kavramsal Akış Diyagramı (Mermaid)</div><pre>${escapeHtml(
              codeLines.join("\n")
            )}</pre></div>`
          );
        } else {
          out.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
        }
        continue;
      }

      // Horizontal rule
      if (/^-{3,}$/.test(trimmed)) {
        out.push("<hr />");
        i++;
        continue;
      }

      // Headings
      const hm = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hm) {
        const level = hm[1].length;
        out.push(`<h${level}>${formatInline(hm[2], currentPath)}</h${level}>`);
        i++;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith(">")) {
        const qLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          qLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        const qHtml = qLines
          .filter((l) => l.length > 0)
          .map((l) => `<p>${formatInline(l, currentPath)}</p>`)
          .join("");
        out.push(`<blockquote>${qHtml}</blockquote>`);
        continue;
      }

      // Table
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
          rows.push(
            lines[i]
              .trim()
              .slice(1, -1)
              .split("|")
              .map((c) => c.trim())
          );
          i++;
        }
        if (rows.length >= 2) {
          const header = rows[0];
          const bodyRows = rows.slice(1).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
          const th = header.map((c) => `<th>${formatInline(c, currentPath)}</th>`).join("");
          const tb = bodyRows
            .map((r) => `<tr>${r.map((c) => `<td>${formatInline(c, currentPath)}</td>`).join("")}</tr>`)
            .join("");
          out.push(`<div class="table-scroll"><table><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>`);
        }
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(`<li>${formatInline(lines[i].trim().replace(/^[-*]\s+/, ""), currentPath)}</li>`);
          i++;
        }
        out.push(`<ul>${items.join("")}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(`<li>${formatInline(lines[i].trim().replace(/^\d+\.\s+/, ""), currentPath)}</li>`);
          i++;
        }
        out.push(`<ol>${items.join("")}</ol>`);
        continue;
      }

      // Paragraph
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !lines[i].trim().startsWith("#") &&
        !lines[i].trim().startsWith(">") &&
        !lines[i].trim().startsWith("|") &&
        !lines[i].trim().startsWith("```") &&
        !/^[-*]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !/^-{3,}$/.test(lines[i].trim())
      ) {
        pLines.push(lines[i].trim());
        i++;
      }
      out.push(`<p>${formatInline(pLines.join(" "), currentPath)}</p>`);
    }

    return out.join("\n");
  }

  /* ---------- Theme ---------- */
  function initTheme() {
    let saved = "parchment";
    try {
      saved = localStorage.getItem(STORAGE_THEME) || "parchment";
    } catch {
      /* ignore */
    }
    applyTheme(saved);
    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "night" ? "parchment" : "night";
      applyTheme(next);
      try {
        localStorage.setItem(STORAGE_THEME, next);
      } catch {
        /* ignore */
      }
    });
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.getElementById("theme-icon").textContent = theme === "night" ? "☀" : "☾";
  }

  /* ---------- Routing & views ---------- */
  function setView(viewName, chapterId = null, updateHash = true) {
    state.view = viewName;
    if (chapterId) state.chapterId = chapterId;

    document.querySelectorAll(".view").forEach((el) => {
      el.classList.toggle("is-active", el.id === `view-${viewName}`);
    });
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const target = btn.dataset.view;
      btn.classList.toggle("is-active", target === viewName || (viewName === "bolum" && target === "atlas"));
    });

    if (viewName === "bolum" && state.chapterId) {
      renderChapter(state.chapterId);
    }

    if (updateHash) {
      const hash = viewName === "bolum" && state.chapterId ? `#bolum/${state.chapterId}` : `#${viewName}`;
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash || hash === "atlas") {
      setView("atlas", null, false);
    } else if (hash.startsWith("bolum/")) {
      const cid = hash.slice(6);
      if (ATLAS.markdown[cid]) setView("bolum", cid, false);
      else setView("atlas", null, false);
    } else if (["kronoloji", "sozluk", "tenkit", "kaynakca"].includes(hash)) {
      setView(hash, null, false);
    } else {
      setView("atlas", null, false);
    }
  }

  /* ---------- Atlas overview ---------- */
  function renderAtlas() {
    const totalWords = ATLAS.bolumler.reduce((acc, b) => acc + b.word_count, 0);
    const stats = [
      { value: ATLAS.bolumler.length, label: "Araştırma Bölümü & Belge" },
      { value: ATLAS.kavramlar.length, label: "Istılah / Kavram Maddesi" },
      { value: ATLAS.kronoloji.length, label: "Kronolojik Kırılma Noktası" },
      { value: ATLAS.kaynakca.length, label: "Klasik & Akademik Eser" },
      { value: ATLAS.apokrif.length, label: "Metin Tenkidi Vakası" },
      { value: `${Math.round(totalWords / 1000 * 10) / 10}k`, label: "Yaklaşık Kelime Hacmi" },
    ];
    document.getElementById("hero-stats").innerHTML = stats
      .map((s) => `<div class="stat-card"><strong>${s.value}</strong><span>${escapeHtml(s.label)}</span></div>`)
      .join("");

    const html = ATLAS.repo.modules
      .map((mod) => {
        const items = ATLAS.bolumler.filter((b) => b.module === mod.id);
        if (!items.length) return "";
        const cards = items
          .map(
            (b) => `
            <button class="chapter-card" type="button" data-open-chapter="${escapeHtml(b.id)}">
              <div class="chapter-card-meta">
                <span>${escapeHtml(b.path.split("/")[0])}</span>
                <span>~${b.reading_minutes} dk</span>
              </div>
              <h3>${escapeHtml(b.title)}</h3>
              <p>${escapeHtml(b.summary || "İncelemek için açın.")}</p>
              <span class="chapter-card-foot">Bölümü Oku →</span>
            </button>`
          )
          .join("");
        return `<div class="module-group"><h2>${escapeHtml(mod.title)}</h2><div class="cards-grid">${cards}</div></div>`;
      })
      .join("");
    document.getElementById("atlas-modules").innerHTML = html;
  }

  /* ---------- Reader ---------- */
  function renderReaderTree(activeId) {
    const html = ATLAS.repo.modules
      .map((mod) => {
        const items = ATLAS.bolumler.filter((b) => b.module === mod.id);
        if (!items.length) return "";
        return `<div class="tree-group">
          <p class="tree-group-title">${escapeHtml(mod.title)}</p>
          ${items
            .map(
              (b) =>
                `<button class="tree-link ${b.id === activeId ? "is-active" : ""}" type="button" data-open-chapter="${escapeHtml(
                  b.id
                )}">${escapeHtml(b.title.split(":")[0])}</button>`
            )
            .join("")}
        </div>`;
      })
      .join("");
    document.getElementById("reader-tree").innerHTML = html;
  }

  function renderChapter(chapterId) {
    const idx = ATLAS.bolumler.findIndex((b) => b.id === chapterId);
    if (idx === -1) return;
    const chapter = ATLAS.bolumler[idx];
    renderReaderTree(chapterId);

    document.getElementById("reader-meta").innerHTML = `
      <span class="badge">${escapeHtml(chapter.module_title)}</span>
      <span>${escapeHtml(chapter.path)}</span>
      <span>${chapter.word_count} kelime</span>
      <span>~${chapter.reading_minutes} dk okuma</span>
    `;
    document.getElementById("reader-content").innerHTML = renderMarkdown(ATLAS.markdown[chapterId], chapter.path);

    const prev = ATLAS.bolumler[idx - 1];
    const next = ATLAS.bolumler[idx + 1];
    document.getElementById("reader-pager").innerHTML = `
      <div>${
        prev
          ? `<button class="secondary-btn" type="button" data-open-chapter="${escapeHtml(prev.id)}">← ${escapeHtml(
              prev.title.split(":")[0]
            )}</button>`
          : ""
      }</div>
      <div>${
        next
          ? `<button class="primary-btn" type="button" data-open-chapter="${escapeHtml(next.id)}">${escapeHtml(
              next.title.split(":")[0]
            )} →</button>`
          : ""
      }</div>
    `;
  }

  /* ---------- Timeline ---------- */
  function renderKronolojiFilters() {
    const eras = [...new Set(ATLAS.kronoloji.map((k) => `${k.era_index}|${k.era}`))];
    const html = [
      `<button class="pill is-active" data-era="all" type="button">Tümü (${ATLAS.kronoloji.length})</button>`,
      ...eras.map((e) => {
        const [idx, title] = e.split("|");
        const short = title.split(" (")[0];
        return `<button class="pill" data-era="${idx}" type="button">${escapeHtml(short)}</button>`;
      }),
    ].join("");
    document.getElementById("kronoloji-eras").innerHTML = html;
  }

  function renderKronoloji() {
    const q = norm(state.kronolojiQuery);
    const items = ATLAS.kronoloji.filter((k) => {
      if (state.eraFilter !== "all" && String(k.era_index) !== state.eraFilter) return false;
      if (!q) return true;
      return norm(`${k.date} ${k.title} ${k.significance} ${k.era}`).includes(q);
    });
    if (!items.length) {
      document.getElementById("kronoloji-list").innerHTML = `<div class="empty-state">Eşleşen kronoloji kaydı bulunamadı.</div>`;
      return;
    }
    document.getElementById("kronoloji-list").innerHTML = items
      .map(
        (k) => `
        <article class="timeline-item">
          <div class="timeline-top">
            <span class="timeline-date">${escapeHtml(k.date)}</span>
            <h3>${escapeHtml(k.title)}</h3>
            <span class="timeline-era">${escapeHtml(k.era)}</span>
          </div>
          <p>${escapeHtml(k.significance)}</p>
        </article>`
      )
      .join("");
  }

  /* ---------- Glossary ---------- */
  function renderSozlukFilters() {
    const cats = [...new Set(ATLAS.kavramlar.map((k) => k.category))];
    document.getElementById("sozluk-categories").innerHTML = [
      `<button class="pill is-active" data-cat="all" type="button">Tümü (${ATLAS.kavramlar.length})</button>`,
      ...cats.map((c) => `<button class="pill" data-cat="${escapeHtml(c)}" type="button">${escapeHtml(c)}</button>`),
    ].join("");

    const letters = [...new Set(ATLAS.kavramlar.map((k) => k.letter))];
    document.getElementById("sozluk-az").innerHTML = [
      `<button class="az-btn is-active" data-letter="all" type="button">Tümü</button>`,
      ...letters.map((l) => `<button class="az-btn" data-letter="${escapeHtml(l)}" type="button">${escapeHtml(l)}</button>`),
    ].join("");
  }

  function renderSozluk() {
    const q = norm(state.sozlukQuery);
    const items = ATLAS.kavramlar.filter((k) => {
      if (state.categoryFilter !== "all" && k.category !== state.categoryFilter) return false;
      if (state.letterFilter !== "all" && k.letter !== state.letterFilter) return false;
      if (!q) return true;
      return norm(`${k.term} ${k.category} ${k.definition}`).includes(q);
    });
    if (!items.length) {
      document.getElementById("sozluk-grid").innerHTML = `<div class="empty-state">Eşleşen kavram bulunamadı.</div>`;
      return;
    }
    document.getElementById("sozluk-grid").innerHTML = items
      .map(
        (k) => `
        <article class="term-card">
          <div class="term-head">
            <h3>${escapeHtml(k.term)}</h3>
            <span class="cat-badge">${escapeHtml(k.category)}</span>
          </div>
          <p>${escapeHtml(k.definition)}</p>
        </article>`
      )
      .join("");
  }

  /* ---------- Apocryphal cases ---------- */
  function verdictClass(verdict) {
    const v = norm(verdict);
    if (v.includes("dogrulan")) return "verdict-verified";
    if (v.includes("kurgu") || v.includes("yanlis atif")) return "verdict-fiction";
    if (v.includes("ceviri")) return "verdict-translation";
    if (v.includes("varyant")) return "verdict-variant";
    return "verdict-disputed";
  }

  function renderTenkitFilters() {
    const verdicts = [...new Set(ATLAS.apokrif.map((v) => v.verdict))];
    document.getElementById("tenkit-verdicts").innerHTML = [
      `<button class="pill is-active" data-verdict="all" type="button">Tümü (${ATLAS.apokrif.length})</button>`,
      ...verdicts.map((v) => `<button class="pill" data-verdict="${escapeHtml(v)}" type="button">${escapeHtml(v)}</button>`),
    ].join("");
  }

  function renderTenkit() {
    const q = norm(state.tenkitQuery);
    const items = ATLAS.apokrif.filter((v) => {
      if (state.verdictFilter !== "all" && v.verdict !== state.verdictFilter) return false;
      if (!q) return true;
      return norm(`${v.quote} ${v.attributed_to} ${v.verdict} ${v.finding}`).includes(q);
    });
    if (!items.length) {
      document.getElementById("tenkit-grid").innerHTML = `<div class="empty-state">Eşleşen vaka bulunamadı.</div>`;
      return;
    }
    document.getElementById("tenkit-grid").innerHTML = items
      .map(
        (v) => `
        <article class="case-card">
          <span class="verdict-badge ${verdictClass(v.verdict)}">${escapeHtml(v.verdict)}</span>
          <p class="case-quote">${escapeHtml(v.quote)}</p>
          <p class="case-attr"><strong>Atfedilen:</strong> ${escapeHtml(v.attributed_to)}</p>
          <p class="case-finding">${escapeHtml(v.finding)}</p>
        </article>`
      )
      .join("");
  }

  /* ---------- Curriculum & bibliography ---------- */
  function renderCurriculum() {
    const total = ATLAS.okuma.length;
    const done = ATLAS.okuma.filter((o) => state.doneItems.has(o.id)).length;
    document.getElementById("curriculum-progress-text").textContent = `${done} / ${total} tamamlandı`;
    document.getElementById("curriculum-progress-fill").style.width = total ? `${Math.round((done / total) * 100)}%` : "0%";

    document.getElementById("curriculum-list").innerHTML = ATLAS.okuma
      .map((o) => {
        const checked = state.doneItems.has(o.id);
        return `
          <label class="curr-item ${checked ? "is-done" : ""}">
            <input type="checkbox" data-curr-id="${escapeHtml(o.id)}" ${checked ? "checked" : ""} />
            <div>
              <div class="curr-level">${escapeHtml(o.level)}</div>
              <div class="curr-title">${escapeHtml(o.title)}</div>
              <div class="curr-meta">${escapeHtml(o.author_or_path)} · ${escapeHtml(o.focus)}</div>
            </div>
          </label>`;
      })
      .join("");
  }

  function renderKaynakcaFilters() {
    const sections = [...new Set(ATLAS.kaynakca.map((r) => r.section))];
    document.getElementById("kaynakca-sections").innerHTML = [
      `<button class="pill is-active" data-bib="all" type="button">Tümü (${ATLAS.kaynakca.length})</button>`,
      ...sections.map((s) => `<button class="pill" data-bib="${escapeHtml(s)}" type="button">${escapeHtml(s)}</button>`),
    ].join("");
  }

  function renderKaynakca() {
    const q = norm(state.kaynakcaQuery);
    const items = ATLAS.kaynakca.filter((r) => {
      if (state.bibSectionFilter !== "all" && r.section !== state.bibSectionFilter) return false;
      if (!q) return true;
      return norm(`${r.raw} ${r.section}`).includes(q);
    });
    if (!items.length) {
      document.getElementById("kaynakca-list").innerHTML = `<div class="empty-state">Eşleşen kaynak bulunamadı.</div>`;
      return;
    }
    document.getElementById("kaynakca-list").innerHTML = items
      .map(
        (r) => `
        <article class="bib-card">
          <div class="bib-section">${escapeHtml(r.section)}</div>
          <p class="bib-raw">${escapeHtml(r.raw)}</p>
        </article>`
      )
      .join("");
  }

  /* ---------- Global search modal ---------- */
  function openSearch() {
    const modal = document.getElementById("search-modal");
    modal.hidden = false;
    const input = document.getElementById("global-search-input");
    input.value = "";
    renderSearchResults("");
    setTimeout(() => input.focus(), 20);
  }

  function closeSearch() {
    document.getElementById("search-modal").hidden = true;
  }

  function renderSearchResults(query) {
    const q = norm(query).trim();
    const results = [];

    if (!q) {
      ATLAS.bolumler.slice(0, 6).forEach((b) => {
        results.push({ kind: "Bölüm", title: b.title, sub: b.module_title, action: () => setView("bolum", b.id) });
      });
    } else {
      ATLAS.bolumler.forEach((b) => {
        const body = ATLAS.markdown[b.id] || "";
        if (norm(`${b.title} ${b.summary} ${body}`).includes(q)) {
          results.push({ kind: "Bölüm", title: b.title, sub: b.module_title, action: () => setView("bolum", b.id) });
        }
      });
      ATLAS.kavramlar.forEach((k) => {
        if (norm(`${k.term} ${k.definition} ${k.category}`).includes(q)) {
          results.push({
            kind: "Kavram",
            title: k.term,
            sub: `${k.category} — ${k.definition.slice(0, 95)}...`,
            action: () => {
              state.sozlukQuery = k.term;
              state.categoryFilter = "all";
              state.letterFilter = "all";
              document.getElementById("sozluk-search").value = k.term;
              syncActivePills("#sozluk-categories", "cat", "all");
              syncActiveAz("all");
              renderSozluk();
              setView("sozluk");
            },
          });
        }
      });
      ATLAS.kronoloji.forEach((k) => {
        if (norm(`${k.date} ${k.title} ${k.significance}`).includes(q)) {
          results.push({
            kind: "Kronoloji",
            title: `${k.date} — ${k.title}`,
            sub: k.significance,
            action: () => {
              state.kronolojiQuery = k.title;
              state.eraFilter = "all";
              document.getElementById("kronoloji-search").value = k.title;
              syncActivePills("#kronoloji-eras", "era", "all");
              renderKronoloji();
              setView("kronoloji");
            },
          });
        }
      });
      ATLAS.apokrif.forEach((v) => {
        if (norm(`${v.quote} ${v.attributed_to} ${v.finding}`).includes(q)) {
          results.push({
            kind: "Metin Tenkidi",
            title: v.quote,
            sub: `${v.verdict} · ${v.attributed_to}`,
            action: () => {
              state.tenkitQuery = v.attributed_to;
              state.verdictFilter = "all";
              document.getElementById("tenkit-search").value = v.attributed_to;
              syncActivePills("#tenkit-verdicts", "verdict", "all");
              renderTenkit();
              setView("tenkit");
            },
          });
        }
      });
      ATLAS.kaynakca.forEach((r) => {
        if (norm(r.raw).includes(q)) {
          results.push({
            kind: "Kaynakça",
            title: r.author,
            sub: r.raw,
            action: () => {
              state.kaynakcaQuery = r.author;
              state.bibSectionFilter = "all";
              document.getElementById("kaynakca-search").value = r.author;
              syncActivePills("#kaynakca-sections", "bib", "all");
              renderKaynakca();
              setView("kaynakca");
            },
          });
        }
      });
    }

    const container = document.getElementById("global-search-results");
    if (!results.length) {
      container.innerHTML = `<div class="empty-state">"${escapeHtml(query)}" için sonuç bulunamadı.</div>`;
      return;
    }
    const capped = results.slice(0, 28);
    container.innerHTML = capped
      .map(
        (r, idx) => `
        <button class="result-item" type="button" data-res-idx="${idx}">
          <div class="result-kind">${escapeHtml(r.kind)}</div>
          <div class="result-title">${escapeHtml(r.title)}</div>
          <div class="result-sub">${escapeHtml(r.sub)}</div>
        </button>`
      )
      .join("");
    container.querySelectorAll(".result-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeSearch();
        capped[Number(btn.dataset.resIdx)].action();
      });
    });
  }

  function syncActivePills(selector, dataKey, value) {
    document.querySelectorAll(`${selector} .pill`).forEach((p) => {
      p.classList.toggle("is-active", p.dataset[dataKey] === value);
    });
  }

  function syncActiveAz(letter) {
    document.querySelectorAll("#sozluk-az .az-btn").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.letter === letter);
    });
  }

  /* ---------- Event wiring ---------- */
  function bindEvents() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.dataset.view));
    });
    document.getElementById("brand-link").addEventListener("click", (e) => {
      e.preventDefault();
      setView("atlas");
    });
    document.getElementById("back-to-atlas-btn").addEventListener("click", () => setView("atlas"));

    document.addEventListener("click", (e) => {
      const chBtn = e.target.closest("[data-open-chapter]");
      if (chBtn) {
        e.preventDefault();
        setView("bolum", chBtn.dataset.openChapter);
        return;
      }
      const vwBtn = e.target.closest("[data-go-view]");
      if (vwBtn) {
        e.preventDefault();
        setView(vwBtn.dataset.goView);
      }
    });

    document.getElementById("kronoloji-eras").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.eraFilter = pill.dataset.era;
      syncActivePills("#kronoloji-eras", "era", state.eraFilter);
      renderKronoloji();
    });
    document.getElementById("kronoloji-search").addEventListener("input", (e) => {
      state.kronolojiQuery = e.target.value;
      renderKronoloji();
    });

    document.getElementById("sozluk-categories").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.categoryFilter = pill.dataset.cat;
      syncActivePills("#sozluk-categories", "cat", state.categoryFilter);
      renderSozluk();
    });
    document.getElementById("sozluk-az").addEventListener("click", (e) => {
      const btn = e.target.closest(".az-btn");
      if (!btn) return;
      state.letterFilter = btn.dataset.letter;
      syncActiveAz(state.letterFilter);
      renderSozluk();
    });
    document.getElementById("sozluk-search").addEventListener("input", (e) => {
      state.sozlukQuery = e.target.value;
      renderSozluk();
    });

    document.getElementById("tenkit-verdicts").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.verdictFilter = pill.dataset.verdict;
      syncActivePills("#tenkit-verdicts", "verdict", state.verdictFilter);
      renderTenkit();
    });
    document.getElementById("tenkit-search").addEventListener("input", (e) => {
      state.tenkitQuery = e.target.value;
      renderTenkit();
    });

    document.getElementById("curriculum-list").addEventListener("change", (e) => {
      const cb = e.target.closest("input[data-curr-id]");
      if (!cb) return;
      const id = cb.dataset.currId;
      if (cb.checked) state.doneItems.add(id);
      else state.doneItems.delete(id);
      saveDoneItems();
      renderCurriculum();
    });

    document.getElementById("kaynakca-sections").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.bibSectionFilter = pill.dataset.bib;
      syncActivePills("#kaynakca-sections", "bib", state.bibSectionFilter);
      renderKaynakca();
    });
    document.getElementById("kaynakca-search").addEventListener("input", (e) => {
      state.kaynakcaQuery = e.target.value;
      renderKaynakca();
    });

    document.getElementById("open-search-btn").addEventListener("click", openSearch);
    document.getElementById("close-search-btn").addEventListener("click", closeSearch);
    document.getElementById("search-backdrop").addEventListener("click", closeSearch);
    document.getElementById("global-search-input").addEventListener("input", (e) => {
      renderSearchResults(e.target.value);
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      } else if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
        e.preventDefault();
        openSearch();
      } else if (e.key === "Escape") {
        closeSearch();
      }
    });

    window.addEventListener("hashchange", handleHash);
  }

  /* ---------- Bootstrap ---------- */
  initTheme();
  renderAtlas();
  renderKronolojiFilters();
  renderKronoloji();
  renderSozlukFilters();
  renderSozluk();
  renderTenkitFilters();
  renderTenkit();
  renderCurriculum();
  renderKaynakcaFilters();
  renderKaynakca();
  bindEvents();
  handleHash();
})();
