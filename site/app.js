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
  const STORAGE_READ_CHAPTERS = "tasavvuf_read_chapters_v1";
  const STORAGE_FONT_SIZE = "tasavvuf_font_size_v1";

  const state = {
    view: "atlas",
    chapterId: null,
    eraFilter: "all",
    kronolojiQuery: "",
    tarikatMethodFilter: "all",
    tarikatQuery: "",
    tarikatMode: "cards",
    categoryFilter: "all",
    letterFilter: "all",
    sozlukQuery: "",
    sozlukMode: "grid",
    flashcardIdx: 0,
    flashcardFlipped: false,
    flashcardOrder: [],
    verdictFilter: "all",
    tenkitQuery: "",
    bibSectionFilter: "all",
    kaynakcaQuery: "",
    doneItems: loadSet(STORAGE_CURRICULUM),
    readChapters: loadSet(STORAGE_READ_CHAPTERS),
    fontSize: loadFontSize(),
    searchResults: [],
    searchSelectedIdx: 0,
    activeTermModalId: null,
  };

  let toastTimer = null;

  function loadSet(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveSet(key, setObj) {
    try {
      localStorage.setItem(key, JSON.stringify([...setObj]));
    } catch {
      /* ignore storage errors in restricted browsing */
    }
  }

  function loadFontSize() {
    try {
      const v = Number(localStorage.getItem(STORAGE_FONT_SIZE));
      if (v >= 0.86 && v <= 1.24) return v;
    } catch {
      /* ignore */
    }
    return 0.98;
  }

  function applyFontSize() {
    document.documentElement.style.setProperty("--prose-size", `${state.fontSize.toFixed(2)}rem`);
    try {
      localStorage.setItem(STORAGE_FONT_SIZE, state.fontSize.toFixed(2));
    } catch {
      /* ignore */
    }
  }

  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove("is-visible");
      setTimeout(() => {
        el.hidden = true;
      }, 220);
    }, 2400);
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMsg))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch {
      showToast("Panoya kopyalanamadı.");
    }
    document.body.removeChild(ta);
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

  function stripMdPlain(text) {
    return String(text || "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*\*([^*]+)\*\*\*/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function turkishSlug(text) {
    const map = {
      ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", İ: "i",
      ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u",
      â: "a", Â: "a", î: "i", Î: "i", û: "u", Û: "u",
    };
    const cleaned = stripMdPlain(text)
      .split("")
      .map((ch) => map[ch] || ch)
      .join("")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return cleaned || "item";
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
    const codes = [];
    s = s.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codes.length;
      codes.push(`<code>${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });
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
    const slugCounts = {};
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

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

      if (/^-{3,}$/.test(trimmed)) {
        out.push("<hr />");
        i++;
        continue;
      }

      const hm = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hm) {
        const level = hm[1].length;
        let idAttr = "";
        if (level === 2 || level === 3) {
          const base = turkishSlug(hm[2]);
          const count = slugCounts[base] || 0;
          slugCounts[base] = count + 1;
          const hid = count === 0 ? base : `${base}-${count}`;
          idAttr = ` id="sec-${escapeHtml(hid)}"`;
        }
        out.push(`<h${level}${idAttr}>${formatInline(hm[2], currentPath)}</h${level}>`);
        i++;
        continue;
      }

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

      if (/^[-*]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          items.push(`<li>${formatInline(lines[i].trim().replace(/^[-*]\s+/, ""), currentPath)}</li>`);
          i++;
        }
        out.push(`<ul>${items.join("")}</ul>`);
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(`<li>${formatInline(lines[i].trim().replace(/^\d+\.\s+/, ""), currentPath)}</li>`);
          i++;
        }
        out.push(`<ol>${items.join("")}</ol>`);
        continue;
      }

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

  /* ---------- Reading progress bar ---------- */
  function updateReadingProgress() {
    const bar = document.getElementById("reading-progress");
    if (!bar) return;
    if (state.view !== "bolum") {
      bar.style.width = "0%";
      return;
    }
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
    bar.style.width = `${pct.toFixed(1)}%`;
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
    } else if (viewName === "atlas") {
      renderAtlas();
    }

    if (updateHash) {
      const hash = viewName === "bolum" && state.chapterId ? `#bolum/${state.chapterId}` : `#${viewName}`;
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    updateReadingProgress();
  }

  function handleHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash || hash === "atlas") {
      setView("atlas", null, false);
    } else if (hash.startsWith("bolum/")) {
      const cid = hash.slice(6);
      if (ATLAS.markdown[cid]) setView("bolum", cid, false);
      else setView("atlas", null, false);
    } else if (["kronoloji", "tarikatlar", "sozluk", "tenkit", "kaynakca"].includes(hash)) {
      setView(hash, null, false);
    } else {
      setView("atlas", null, false);
    }
  }

  /* ---------- Atlas overview ---------- */
  function renderAtlas() {
    const totalWords = ATLAS.bolumler.reduce((acc, b) => acc + b.word_count, 0);
    const readCount = ATLAS.bolumler.filter((b) => state.readChapters.has(b.id)).length;
    const stats = [
      { value: `${readCount}/${ATLAS.bolumler.length}`, label: "Okunan / Toplam Bölüm" },
      { value: (ATLAS.tarikatlar || []).length, label: "Ekol & Tarikat Profili" },
      { value: ATLAS.kavramlar.length, label: "Istılah / Kavram Maddesi" },
      { value: ATLAS.kronoloji.length, label: "Kronolojik Kırılma Noktası" },
      { value: ATLAS.apokrif.length, label: "Metin Tenkidi Vakası" },
      { value: `${Math.round((totalWords / 1000) * 10) / 10}k`, label: "Yaklaşık Kelime Hacmi" },
    ];
    document.getElementById("hero-stats").innerHTML = stats
      .map((s) => `<div class="stat-card"><strong>${s.value}</strong><span>${escapeHtml(s.label)}</span></div>`)
      .join("");

    const html = ATLAS.repo.modules
      .map((mod) => {
        const items = ATLAS.bolumler.filter((b) => b.module === mod.id);
        if (!items.length) return "";
        const cards = items
          .map((b) => {
            const isRead = state.readChapters.has(b.id);
            return `
            <button class="chapter-card ${isRead ? "is-read" : ""}" type="button" data-open-chapter="${escapeHtml(b.id)}">
              <div class="chapter-card-meta">
                <span>${escapeHtml(b.path.split("/")[0])}</span>
                <span>${isRead ? "✓ Okundu · " : ""}~${b.reading_minutes} dk</span>
              </div>
              <h3>${escapeHtml(b.title)}</h3>
              <p>${escapeHtml(b.summary || "İncelemek için açın.")}</p>
              <span class="chapter-card-foot">${isRead ? "Tekrar Oku →" : "Bölümü Oku →"}</span>
            </button>`;
          })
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
            .map((b) => {
              const isRead = state.readChapters.has(b.id);
              return `<button class="tree-link ${b.id === activeId ? "is-active" : ""}" type="button" data-open-chapter="${escapeHtml(
                b.id
              )}">${isRead ? '<span class="tree-check" aria-label="Okundu">✓</span>' : ""}${escapeHtml(
                b.title.split(":")[0]
              )}</button>`;
            })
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

    const isRead = state.readChapters.has(chapterId);
    const markBtn = document.getElementById("mark-read-btn");
    if (markBtn) {
      markBtn.classList.toggle("is-active", isRead);
      markBtn.textContent = isRead ? "✓ Okundu" : "Okundu İşaretle";
    }

    document.getElementById("reader-meta").innerHTML = `
      <span class="badge">${escapeHtml(chapter.module_title)}</span>
      <span>${escapeHtml(chapter.path)}</span>
      <span>${chapter.word_count} kelime</span>
      <span>~${chapter.reading_minutes} dk okuma</span>
    `;

    // In-page TOC
    const tocEl = document.getElementById("reader-toc");
    const tocItems = (chapter.toc || []).filter((h) => h.level === 2 || h.level === 3);
    if (tocItems.length >= 2) {
      tocEl.hidden = false;
      tocEl.innerHTML = `
        <div class="reader-toc-title">Bölüm İçindekiler</div>
        <div class="reader-toc-links">
          ${tocItems
            .map(
              (h) =>
                `<a href="#sec-${escapeHtml(h.id)}" class="toc-link level-${h.level}" data-scroll-to="sec-${escapeHtml(
                  h.id
                )}">${escapeHtml(h.title)}</a>`
            )
            .join("")}
        </div>
      `;
    } else {
      tocEl.hidden = true;
      tocEl.innerHTML = "";
    }

    document.getElementById("reader-content").innerHTML = renderMarkdown(ATLAS.markdown[chapterId], chapter.path);

    // Related glossary terms
    const relEl = document.getElementById("reader-related-terms");
    const relIds = chapter.related_terms || [];
    const relTerms = relIds
      .map((tid) => ATLAS.kavramlar.find((k) => k.id === tid))
      .filter(Boolean);
    if (relTerms.length) {
      relEl.hidden = false;
      relEl.innerHTML = `
        <div class="related-terms-title">Bu Bölümde Geçen Temel Istılahlar</div>
        <div class="related-terms-chips">
          ${relTerms
            .map(
              (t) =>
                `<button class="term-chip" type="button" data-show-term="${escapeHtml(t.id)}">${escapeHtml(
                  t.term
                )}</button>`
            )
            .join("")}
        </div>
      `;
    } else {
      relEl.hidden = true;
      relEl.innerHTML = "";
    }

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

  /* ---------- Quick Term Modal ---------- */
  function openTermModal(termId) {
    const item = ATLAS.kavramlar.find((k) => k.id === termId);
    if (!item) return;
    state.activeTermModalId = item.id;
    document.getElementById("term-modal-cat").textContent = item.category;
    document.getElementById("term-modal-title").textContent = item.term;
    document.getElementById("term-modal-def").textContent = item.definition;
    document.getElementById("term-modal").hidden = false;
  }

  function closeTermModal() {
    document.getElementById("term-modal").hidden = true;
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

  /* ---------- Schools & Tariqas ---------- */
  function renderTarikatlarFilters() {
    const list = ATLAS.tarikatlar || [];
    const methods = [...new Set(list.map((t) => t.method))];
    document.getElementById("tarikatlar-methods").innerHTML = [
      `<button class="pill is-active" data-method="all" type="button">Tümü (${list.length})</button>`,
      ...methods.map((m) => `<button class="pill" data-method="${escapeHtml(m)}" type="button">${escapeHtml(m)}</button>`),
    ].join("");
  }

  function renderTarikatlar() {
    const list = ATLAS.tarikatlar || [];
    const q = norm(state.tarikatQuery);
    const items = list.filter((t) => {
      if (state.tarikatMethodFilter !== "all" && t.method !== state.tarikatMethodFilter) return false;
      if (!q) return true;
      return norm(`${t.name} ${t.founder} ${t.period} ${t.region} ${t.method} ${t.principle} ${t.reference}`).includes(q);
    });

    const container = document.getElementById("tarikatlar-container");
    if (!items.length) {
      container.innerHTML = `<div class="empty-state">Eşleşen ekol veya tarikat bulunamadı.</div>`;
      return;
    }

    if (state.tarikatMode === "table") {
      container.innerHTML = `
        <div class="table-scroll tarikat-table-wrap">
          <table class="tarikat-table">
            <thead>
              <tr>
                <th>Ekol / Tarikat</th>
                <th>Kurucu / Sembol İsim</th>
                <th>Dönem</th>
                <th>Coğrafya</th>
                <th>Zikir / Usûl</th>
                <th>Ayırt Edici İlke</th>
                <th>Temel Metin</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map(
                  (t) => `
                <tr>
                  <td><strong>${escapeHtml(t.name)}</strong></td>
                  <td>${escapeHtml(t.founder)}</td>
                  <td>${escapeHtml(t.period)}</td>
                  <td>${escapeHtml(t.region)}</td>
                  <td><span class="method-badge">${escapeHtml(t.method)}</span></td>
                  <td>${escapeHtml(t.principle)}</td>
                  <td><em>${escapeHtml(t.reference)}</em></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`;
      return;
    }

    container.innerHTML = `<div class="tarikat-grid">${items
      .map(
        (t) => `
      <article class="tarikat-card">
        <div class="tarikat-head">
          <span class="method-badge">${escapeHtml(t.method)}</span>
          <span class="tarikat-period">${escapeHtml(t.period)}</span>
        </div>
        <h3>${escapeHtml(t.name)}</h3>
        <p class="tarikat-founder"><strong>Kurucu / Sima:</strong> ${escapeHtml(t.founder)}</p>
        <p class="tarikat-region"><strong>Coğrafya:</strong> ${escapeHtml(t.region)}</p>
        <p class="tarikat-principle">${escapeHtml(t.principle)}</p>
        <div class="tarikat-ref"><strong>Temel Metin:</strong> <em>${escapeHtml(t.reference)}</em></div>
      </article>`
      )
      .join("")}</div>`;
  }

  /* ---------- Glossary & Flashcards ---------- */
  function getFilteredKavramlar() {
    const q = norm(state.sozlukQuery);
    return ATLAS.kavramlar.filter((k) => {
      if (state.categoryFilter !== "all" && k.category !== state.categoryFilter) return false;
      if (state.letterFilter !== "all" && k.letter !== state.letterFilter) return false;
      if (!q) return true;
      return norm(`${k.term} ${k.category} ${k.definition}`).includes(q);
    });
  }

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
    const items = getFilteredKavramlar();
    const gridEl = document.getElementById("sozluk-grid");
    const fcEl = document.getElementById("sozluk-flashcard");

    if (state.sozlukMode === "cards") {
      gridEl.hidden = true;
      fcEl.hidden = false;
      renderFlashcard(items);
      return;
    }

    gridEl.hidden = false;
    fcEl.hidden = true;

    if (!items.length) {
      gridEl.innerHTML = `<div class="empty-state">Eşleşen kavram bulunamadı.</div>`;
      return;
    }
    gridEl.innerHTML = items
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

  function renderFlashcard(items) {
    const fcEl = document.getElementById("sozluk-flashcard");
    if (!items.length) {
      fcEl.innerHTML = `<div class="empty-state">Çalışma kartı için eşleşen kavram bulunamadı.</div>`;
      return;
    }
    if (state.flashcardIdx >= items.length) state.flashcardIdx = 0;
    if (state.flashcardIdx < 0) state.flashcardIdx = items.length - 1;
    const item = items[state.flashcardIdx];

    fcEl.innerHTML = `
      <div class="flashcard-meta">
        <span>Kart ${state.flashcardIdx + 1} / ${items.length}</span>
        <span>${escapeHtml(item.category)}</span>
      </div>
      <button class="flashcard ${state.flashcardFlipped ? "is-flipped" : ""}" id="flashcard-btn" type="button" aria-label="Kartı çevir">
        <div class="flashcard-hint">${state.flashcardFlipped ? "TANIM & BAĞLAM" : "ISTILAH (Tanımı görmek için tıklayın)"}</div>
        ${
          state.flashcardFlipped
            ? `<div class="flashcard-back"><h4>${escapeHtml(item.term)}</h4><p>${escapeHtml(item.definition)}</p></div>`
            : `<div class="flashcard-front"><h3>${escapeHtml(item.term)}</h3></div>`
        }
      </button>
      <div class="flashcard-controls">
        <button class="secondary-btn" id="fc-prev" type="button">← Önceki</button>
        <button class="secondary-btn" id="fc-flip" type="button">${state.flashcardFlipped ? "Kavramı Göster" : "Tanımı Göster"}</button>
        <button class="secondary-btn" id="fc-random" type="button">Rastgele</button>
        <button class="primary-btn" id="fc-next" type="button">Sonraki →</button>
      </div>
    `;
  }

  /* ---------- Apocryphal cases ---------- */
  function verdictClass(verdict) {
    const v = norm(verdict);
    if (v.includes("dogrulan")) return "verdict-verified";
    if (v.includes("kurgu") || v.includes("yanlis atif")) return "verdict-fiction";
    if (v.includes("ceviri")) return "verdict-translation";
    if (v.includes("varyant") || v.includes("baglam")) return "verdict-variant";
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
  function findChapterForCurriculum(authorOrPath) {
    const exact = ATLAS.bolumler.find((b) => authorOrPath.includes(b.path));
    if (exact) return exact;
    const folderMatch = authorOrPath.match(/(0[1-4]-[a-z-]+\/)/);
    if (folderMatch) {
      const folder = folderMatch[1].replace(/\/$/, "");
      return ATLAS.bolumler.find((b) => b.module === folder) || null;
    }
    return null;
  }

  function renderCurriculum() {
    const total = ATLAS.okuma.length;
    const done = ATLAS.okuma.filter((o) => state.doneItems.has(o.id)).length;
    document.getElementById("curriculum-progress-text").textContent = `${done} / ${total} tamamlandı`;
    document.getElementById("curriculum-progress-fill").style.width = total ? `${Math.round((done / total) * 100)}%` : "0%";

    document.getElementById("curriculum-list").innerHTML = ATLAS.okuma
      .map((o) => {
        const checked = state.doneItems.has(o.id);
        const linkedChapter = findChapterForCurriculum(o.author_or_path);
        return `
          <div class="curr-item ${checked ? "is-done" : ""}">
            <input type="checkbox" id="cb-${escapeHtml(o.id)}" data-curr-id="${escapeHtml(o.id)}" ${checked ? "checked" : ""} />
            <div class="curr-body">
              <div class="curr-level">${escapeHtml(o.level)}</div>
              <label class="curr-title" for="cb-${escapeHtml(o.id)}">${escapeHtml(o.title)}</label>
              <div class="curr-meta">${escapeHtml(o.author_or_path)} · ${escapeHtml(o.focus)}</div>
            </div>
            ${
              linkedChapter
                ? `<button class="tool-btn curr-open-btn" type="button" data-open-chapter="${escapeHtml(linkedChapter.id)}">Oku →</button>`
                : ""
            }
          </div>`;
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
          <div class="bib-card-top">
            <div class="bib-section">${escapeHtml(r.section)}</div>
            <button class="bib-copy-btn" type="button" data-copy-bib="${escapeHtml(r.raw)}" title="Atıf metnini kopyala">Kopyala</button>
          </div>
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

  function updateSearchSelection() {
    const items = document.querySelectorAll("#global-search-results .result-item");
    items.forEach((el, idx) => {
      el.classList.toggle("is-selected", idx === state.searchSelectedIdx);
      if (idx === state.searchSelectedIdx) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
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
      (ATLAS.tarikatlar || []).forEach((t) => {
        if (norm(`${t.name} ${t.founder} ${t.region} ${t.method} ${t.principle} ${t.reference}`).includes(q)) {
          results.push({
            kind: "Ekol & Tarikat",
            title: t.name,
            sub: `${t.founder} · ${t.method} · ${t.region}`,
            action: () => {
              state.tarikatQuery = t.name;
              state.tarikatMethodFilter = "all";
              document.getElementById("tarikatlar-search").value = t.name;
              syncActivePills("#tarikatlar-methods", "method", "all");
              renderTarikatlar();
              setView("tarikatlar");
            },
          });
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
              state.sozlukMode = "grid";
              syncSozlukModeBtns();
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
      state.searchResults = [];
      state.searchSelectedIdx = 0;
      container.innerHTML = `<div class="empty-state">"${escapeHtml(query)}" için sonuç bulunamadı.</div>`;
      return;
    }
    const capped = results.slice(0, 30);
    state.searchResults = capped;
    state.searchSelectedIdx = 0;
    container.innerHTML = capped
      .map(
        (r, idx) => `
        <button class="result-item ${idx === 0 ? "is-selected" : ""}" type="button" data-res-idx="${idx}">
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

  function syncSozlukModeBtns() {
    document.getElementById("sozluk-mode-grid").classList.toggle("is-active", state.sozlukMode === "grid");
    document.getElementById("sozluk-mode-cards").classList.toggle("is-active", state.sozlukMode === "cards");
  }

  function syncTarikatModeBtns() {
    document.getElementById("tarikat-mode-cards").classList.toggle("is-active", state.tarikatMode === "cards");
    document.getElementById("tarikat-mode-table").classList.toggle("is-active", state.tarikatMode === "table");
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

    // Reader toolbar
    document.getElementById("font-dec-btn").addEventListener("click", () => {
      state.fontSize = Math.max(0.86, +(state.fontSize - 0.06).toFixed(2));
      applyFontSize();
    });
    document.getElementById("font-inc-btn").addEventListener("click", () => {
      state.fontSize = Math.min(1.24, +(state.fontSize + 0.06).toFixed(2));
      applyFontSize();
    });
    document.getElementById("mark-read-btn").addEventListener("click", () => {
      if (!state.chapterId) return;
      if (state.readChapters.has(state.chapterId)) {
        state.readChapters.delete(state.chapterId);
        showToast("Okundu işareti kaldırıldı.");
      } else {
        state.readChapters.add(state.chapterId);
        showToast("Bölüm okundu olarak işaretlendi.");
      }
      saveSet(STORAGE_READ_CHAPTERS, state.readChapters);
      renderChapter(state.chapterId);
    });
    document.getElementById("copy-cite-btn").addEventListener("click", () => {
      const ch = ATLAS.bolumler.find((b) => b.id === state.chapterId);
      if (!ch) return;
      const cite = `"${ch.title}", tasavvuf — Tasavvuf Araştırma, Kronoloji ve İrfan Arşivi (${ch.path}), ${ATLAS.repo.url}`;
      copyToClipboard(cite, "Akademik atıf panoya kopyalandı.");
    });
    document.getElementById("print-chapter-btn").addEventListener("click", () => window.print());

    // Delegated clicks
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
        return;
      }
      const scrollLink = e.target.closest("[data-scroll-to]");
      if (scrollLink) {
        e.preventDefault();
        const target = document.getElementById(scrollLink.dataset.scrollTo);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const termBtn = e.target.closest("[data-show-term]");
      if (termBtn) {
        openTermModal(termBtn.dataset.showTerm);
        return;
      }
      const bibBtn = e.target.closest("[data-copy-bib]");
      if (bibBtn) {
        copyToClipboard(bibBtn.dataset.copyBib, "Kaynakça atfı panoya kopyalandı.");
        return;
      }
    });

    // Quick term modal
    document.getElementById("close-term-btn").addEventListener("click", closeTermModal);
    document.getElementById("term-backdrop").addEventListener("click", closeTermModal);
    document.getElementById("term-modal-goto").addEventListener("click", () => {
      const item = ATLAS.kavramlar.find((k) => k.id === state.activeTermModalId);
      closeTermModal();
      if (!item) return;
      state.sozlukQuery = item.term;
      state.categoryFilter = "all";
      state.letterFilter = "all";
      state.sozlukMode = "grid";
      syncSozlukModeBtns();
      document.getElementById("sozluk-search").value = item.term;
      syncActivePills("#sozluk-categories", "cat", "all");
      syncActiveAz("all");
      renderSozluk();
      setView("sozluk");
    });

    // Timeline filters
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

    // Tariqas filters & mode
    document.getElementById("tarikatlar-methods").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.tarikatMethodFilter = pill.dataset.method;
      syncActivePills("#tarikatlar-methods", "method", state.tarikatMethodFilter);
      renderTarikatlar();
    });
    document.getElementById("tarikatlar-search").addEventListener("input", (e) => {
      state.tarikatQuery = e.target.value;
      renderTarikatlar();
    });
    document.getElementById("tarikat-mode-cards").addEventListener("click", () => {
      state.tarikatMode = "cards";
      syncTarikatModeBtns();
      renderTarikatlar();
    });
    document.getElementById("tarikat-mode-table").addEventListener("click", () => {
      state.tarikatMode = "table";
      syncTarikatModeBtns();
      renderTarikatlar();
    });

    // Glossary filters & flashcards
    document.getElementById("sozluk-categories").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      state.categoryFilter = pill.dataset.cat;
      state.flashcardIdx = 0;
      state.flashcardFlipped = false;
      syncActivePills("#sozluk-categories", "cat", state.categoryFilter);
      renderSozluk();
    });
    document.getElementById("sozluk-az").addEventListener("click", (e) => {
      const btn = e.target.closest(".az-btn");
      if (!btn) return;
      state.letterFilter = btn.dataset.letter;
      state.flashcardIdx = 0;
      state.flashcardFlipped = false;
      syncActiveAz(state.letterFilter);
      renderSozluk();
    });
    document.getElementById("sozluk-search").addEventListener("input", (e) => {
      state.sozlukQuery = e.target.value;
      state.flashcardIdx = 0;
      state.flashcardFlipped = false;
      renderSozluk();
    });
    document.getElementById("sozluk-mode-grid").addEventListener("click", () => {
      state.sozlukMode = "grid";
      syncSozlukModeBtns();
      renderSozluk();
    });
    document.getElementById("sozluk-mode-cards").addEventListener("click", () => {
      state.sozlukMode = "cards";
      state.flashcardFlipped = false;
      syncSozlukModeBtns();
      renderSozluk();
    });
    document.getElementById("sozluk-flashcard").addEventListener("click", (e) => {
      const items = getFilteredKavramlar();
      if (!items.length) return;
      if (e.target.closest("#flashcard-btn") || e.target.closest("#fc-flip")) {
        state.flashcardFlipped = !state.flashcardFlipped;
        renderFlashcard(items);
      } else if (e.target.closest("#fc-prev")) {
        state.flashcardIdx = (state.flashcardIdx - 1 + items.length) % items.length;
        state.flashcardFlipped = false;
        renderFlashcard(items);
      } else if (e.target.closest("#fc-next")) {
        state.flashcardIdx = (state.flashcardIdx + 1) % items.length;
        state.flashcardFlipped = false;
        renderFlashcard(items);
      } else if (e.target.closest("#fc-random")) {
        state.flashcardIdx = Math.floor(Math.random() * items.length);
        state.flashcardFlipped = false;
        renderFlashcard(items);
      }
    });

    // Tenkit filters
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

    // Curriculum & bibliography
    document.getElementById("curriculum-list").addEventListener("change", (e) => {
      const cb = e.target.closest("input[data-curr-id]");
      if (!cb) return;
      const id = cb.dataset.currId;
      if (cb.checked) state.doneItems.add(id);
      else state.doneItems.delete(id);
      saveSet(STORAGE_CURRICULUM, state.doneItems);
      renderCurriculum();
    });
    document.getElementById("reset-curriculum-btn").addEventListener("click", () => {
      state.doneItems.clear();
      saveSet(STORAGE_CURRICULUM, state.doneItems);
      renderCurriculum();
      showToast("Müfredat ilerlemesi sıfırlandı.");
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

    // Search modal
    document.getElementById("open-search-btn").addEventListener("click", openSearch);
    document.getElementById("close-search-btn").addEventListener("click", closeSearch);
    document.getElementById("search-backdrop").addEventListener("click", closeSearch);
    document.getElementById("global-search-input").addEventListener("input", (e) => {
      renderSearchResults(e.target.value);
    });

    document.addEventListener("keydown", (e) => {
      const searchModal = document.getElementById("search-modal");
      const termModal = document.getElementById("term-modal");

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
        return;
      }
      if (!searchModal.hidden) {
        if (e.key === "ArrowDown" && state.searchResults.length) {
          e.preventDefault();
          state.searchSelectedIdx = (state.searchSelectedIdx + 1) % state.searchResults.length;
          updateSearchSelection();
        } else if (e.key === "ArrowUp" && state.searchResults.length) {
          e.preventDefault();
          state.searchSelectedIdx = (state.searchSelectedIdx - 1 + state.searchResults.length) % state.searchResults.length;
          updateSearchSelection();
        } else if (e.key === "Enter" && state.searchResults[state.searchSelectedIdx]) {
          e.preventDefault();
          const chosen = state.searchResults[state.searchSelectedIdx];
          closeSearch();
          chosen.action();
        } else if (e.key === "Escape") {
          closeSearch();
        }
        return;
      }

      if (!termModal.hidden && e.key === "Escape") {
        closeTermModal();
        return;
      }

      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
        e.preventDefault();
        openSearch();
      }
    });

    window.addEventListener("scroll", updateReadingProgress, { passive: true });
    window.addEventListener("hashchange", handleHash);
  }

  /* ---------- Bootstrap ---------- */
  initTheme();
  applyFontSize();
  renderAtlas();
  renderKronolojiFilters();
  renderKronoloji();
  renderTarikatlarFilters();
  renderTarikatlar();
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
