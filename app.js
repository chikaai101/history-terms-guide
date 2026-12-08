/*
 * 高中历史大题答题术语速查库 - 前端交互逻辑（独立版）
 * 图标来源：Lucide Icons (ISC License)
 */
(function () {
  "use strict";

  const DB = window.HISTORY_SUBJECTIVE_DB;
  if (!DB) {
    document.getElementById("cardsGrid").innerHTML =
      '<div class="empty-state"><p class="empty-title">大题术语数据包未加载</p><p class="empty-desc">请确认 data/subjective-bundle.js 存在且与 index.html 同目录结构。</p></div>';
    return;
  }

  const state = {
    era: "all",
    theme: "all",
    qtype: "all",
    query: "",
    printMode: "compact",
    selectedIds: new Set(),
  };

  const els = {
    statsLine: document.getElementById("statsLine"),
    eraTrack: document.getElementById("eraTrack"),
    themeTrack: document.getElementById("themeTrack"),
    qtypeTrack: document.getElementById("qtypeTrack"),
    searchInput: document.getElementById("searchInput"),
    btnReset: document.getElementById("btnReset"),
    btnEmptyReset: document.getElementById("btnEmptyReset"),
    activeSummaryText: document.getElementById("activeSummaryText"),
    matchCountText: document.getElementById("matchCountText"),
    selectedCountBadge: document.getElementById("selectedCountBadge"),
    btnClearSelection: document.getElementById("btnClearSelection"),
    btnModeCompact: document.getElementById("btnModeCompact"),
    btnModeFull: document.getElementById("btnModeFull"),
    btnCopyVisible: document.getElementById("btnCopyVisible"),
    btnPrintSelected: document.getElementById("btnPrintSelected"),
    btnPrintVisible: document.getElementById("btnPrintVisible"),
    patternSection: document.getElementById("patternSection"),
    eraTemplateSection: document.getElementById("eraTemplateSection"),
    cardsGrid: document.getElementById("cardsGrid"),
    emptyState: document.getElementById("emptyState"),
    printModeTag: document.getElementById("printModeTag"),
    printFilterMeta: document.getElementById("printFilterMeta"),
    printDateMeta: document.getElementById("printDateMeta"),
    toast: document.getElementById("toast"),
  };

  const eraMap = new Map(DB.taxonomy.eras.map((e) => [e.id, e]));
  const themeMap = new Map(DB.taxonomy.themes.map((t) => [t.id, t]));
  const qtypeMap = new Map(DB.taxonomy.questionTypes.map((q) => [q.id, q]));
  const eraTemplateMap = new Map(DB.eraTemplates.map((t) => [t.era, t]));
  const patternMap = new Map(DB.questionPatterns.map((p) => [p.questionType, p]));

  const ICONS = {
    copy: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
    check: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    plus: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  };

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2200);
  }

  function updatePillIndicator(trackEl) {
    const indicator = trackEl.querySelector(".pill-indicator");
    const activeBtn = trackEl.querySelector(".pill-btn.is-active");
    if (!indicator || !activeBtn) return;

    indicator.style.width = activeBtn.offsetWidth + "px";
    indicator.style.height = activeBtn.offsetHeight + "px";
    indicator.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
    indicator.style.opacity = "1";
  }

  function refreshAllIndicators() {
    updatePillIndicator(els.eraTrack);
    updatePillIndicator(els.themeTrack);
    updatePillIndicator(els.qtypeTrack);
  }

  const eraGroupLabels = new Map((DB.taxonomy.eraGroups || []).map((g) => [g.id, g.label]));

  function buildTrack(trackEl, items, currentValue, onSelect, withEraDividers) {
    const frag = document.createDocumentFragment();
    let prevGroup = null;
    items.forEach((item) => {
      if (withEraDividers && prevGroup !== item.group) {
        if (prevGroup) {
          const div = document.createElement("span");
          div.className = "era-divider";
          div.setAttribute("aria-hidden", "true");
          frag.appendChild(div);
        }
        const grpLabel = eraGroupLabels.get(item.group);
        if (grpLabel && item.group !== "scope") {
          const tag = document.createElement("span");
          tag.className = "era-group-tag";
          tag.textContent = grpLabel;
          tag.setAttribute("aria-hidden", "true");
          frag.appendChild(tag);
        }
      }
      prevGroup = item.group;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn" + (currentValue === item.id ? " is-active" : "");
      btn.dataset.value = item.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", currentValue === item.id ? "true" : "false");
      if (item.period) {
        btn.title = `${item.label}（${item.period}）`;
      }
      btn.textContent = item.label;
      btn.addEventListener("click", () => onSelect(item.id));
      frag.appendChild(btn);
    });
    trackEl.appendChild(frag);
  }

  function renderTracks() {
    buildTrack(
      els.eraTrack,
      DB.taxonomy.eras,
      state.era,
      (val) => {
        state.era = val;
        syncTrackActive(els.eraTrack, val);
        renderAll();
      },
      true
    );

    buildTrack(
      els.themeTrack,
      DB.taxonomy.themes,
      state.theme,
      (val) => {
        state.theme = val;
        syncTrackActive(els.themeTrack, val);
        renderAll();
      },
      false
    );

    buildTrack(
      els.qtypeTrack,
      DB.taxonomy.questionTypes,
      state.qtype,
      (val) => {
        state.qtype = val;
        syncTrackActive(els.qtypeTrack, val);
        renderAll();
      },
      false
    );
  }

  function syncTrackActive(trackEl, value) {
    trackEl.querySelectorAll(".pill-btn").forEach((btn) => {
      const active = btn.dataset.value === value;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    updatePillIndicator(trackEl);
  }

  function matchesCard(card) {
    if (state.theme !== "all" && card.theme !== state.theme) return false;

    if (state.era !== "all") {
      const hasDirectEra = card.eras.includes(state.era);
      const hasAnchorEra = (card.eraAnchors || []).some((a) => a.era === state.era);
      const isGeneralMatch = state.era === "general" && card.eras.includes("general");
      if (!hasDirectEra && !hasAnchorEra && !isGeneralMatch) return false;
    }

    if (state.qtype !== "all" && !card.questionTypes.includes(state.qtype)) return false;

    if (state.query.trim()) {
      const kw = state.query.trim().toLowerCase();
      const haystack = [
        card.title,
        themeMap.get(card.theme)?.label || "",
        ...(card.coreTerms || []),
        ...(card.eraAnchors || []).flatMap((a) => [a.label, ...(a.terms || [])]),
        ...(card.signalMap || []).flatMap((s) => [s.signal, s.term]),
        card.pitfall || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(kw)) return false;
    }
    return true;
  }

  function renderPatternSection() {
    if (state.qtype === "all") {
      els.patternSection.hidden = true;
      els.patternSection.innerHTML = "";
      return;
    }
    const pat = patternMap.get(state.qtype);
    if (!pat) {
      els.patternSection.hidden = true;
      return;
    }
    els.patternSection.hidden = false;
    els.patternSection.innerHTML = `
      <div class="guide-header">
        <div class="guide-title-wrap">
          <span class="guide-tag">题型通用公式</span>
          <h3 class="guide-title">${escapeHtml(pat.title)}</h3>
        </div>
      </div>
      <div class="signal-chips">
        ${pat.signalWords.map((w) => `<span class="signal-chip">设问词：${escapeHtml(w)}</span>`).join("")}
      </div>
      <div class="guide-grid">
        <div class="guide-box">
          <h4>三步破题结构</h4>
          <ul>${pat.structure.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
        </div>
        <div class="guide-box">
          <h4>高频通用起手句式</h4>
          <ul>${pat.starterTerms.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
        </div>
      </div>
      <div class="pitfall-box detail-only" style="margin-top:10px;">
        <strong>阅卷避坑：</strong>${escapeHtml(pat.pitfall)}
      </div>
    `;
  }

  function renderEraTemplateSection() {
    if (state.era === "all" || state.era === "general") {
      els.eraTemplateSection.hidden = true;
      els.eraTemplateSection.innerHTML = "";
      return;
    }
    const tpl = eraTemplateMap.get(state.era);
    if (!tpl) {
      els.eraTemplateSection.hidden = true;
      return;
    }

    const showBg = state.qtype === "all" || state.qtype === "background_cause" || state.qtype === "essay_source";
    const showImpact = state.qtype === "all" || state.qtype === "impact_significance" || state.qtype === "evaluation_lesson";

    if (!showBg && !showImpact) {
      els.eraTemplateSection.hidden = true;
      els.eraTemplateSection.innerHTML = "";
      return;
    }

    const blocks = [];
    if (showBg) {
      blocks.push(`
        <div class="guide-box">
          <h4>该时代背景/原因四维术语</h4>
          <ul>
            ${tpl.background.politics.map((x) => `<li><strong>政治：</strong>${escapeHtml(x)}</li>`).join("")}
            ${tpl.background.economy.map((x) => `<li><strong>经济：</strong>${escapeHtml(x)}</li>`).join("")}
            ${tpl.background.culture.map((x) => `<li><strong>思想：</strong>${escapeHtml(x)}</li>`).join("")}
            ${tpl.background.relations.map((x) => `<li><strong>民族/外交：</strong>${escapeHtml(x)}</li>`).join("")}
          </ul>
        </div>
      `);
    }
    if (showImpact) {
      blocks.push(`
        <div class="guide-box">
          <h4>该时代影响/意义四维术语</h4>
          <ul>
            ${tpl.impact.politics.map((x) => `<li><strong>政治：</strong>${escapeHtml(x)}</li>`).join("")}
            ${tpl.impact.economy.map((x) => `<li><strong>经济：</strong>${escapeHtml(x)}</li>`).join("")}
            ${tpl.impact.culture.map((x) => `<li><strong>思想：</strong>${escapeHtml(x)}</li>`).join("")}
            ${tpl.impact.relations.map((x) => `<li><strong>民族/对外：</strong>${escapeHtml(x)}</li>`).join("")}
          </ul>
        </div>
      `);
    }

    els.eraTemplateSection.hidden = false;
    els.eraTemplateSection.innerHTML = `
      <div class="guide-header">
        <div class="guide-title-wrap">
          <span class="guide-tag">时代大背景速查</span>
          <h3 class="guide-title">${escapeHtml(tpl.eraLabel)} · ${escapeHtml(tpl.overall)}</h3>
        </div>
      </div>
      <div class="guide-grid">${blocks.join("")}</div>
    `;
  }

  function sortAnchorsForCurrentEra(anchors) {
    if (!anchors || !anchors.length) return [];
    if (state.era === "all" || state.era === "general") return anchors;
    return [...anchors].sort((a, b) => {
      const aMatch = a.era === state.era ? 0 : 1;
      const bMatch = b.era === state.era ? 0 : 1;
      return aMatch - bMatch;
    });
  }

  function formatCardForCopy(card) {
    const lines = [`【${card.title}】`];
    lines.push("核心得分术语：");
    card.coreTerms.forEach((t, idx) => lines.push(`${idx + 1}. ${t}`));
    const anchors = sortAnchorsForCurrentEra(card.eraAnchors);
    if (anchors.length) {
      lines.push("时代史实锚点：");
      anchors.forEach((a) => lines.push(`- [${a.label}] ${a.terms.join("；")}`));
    }
    if (card.pitfall) {
      lines.push(`避坑提醒：${card.pitfall}`);
    }
    return lines.join("\n");
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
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
      showToast("复制失败，请手动选中复制");
    }
    document.body.removeChild(ta);
  }

  function renderCards(filteredCards) {
    els.cardsGrid.innerHTML = "";
    if (!filteredCards.length) {
      els.emptyState.hidden = false;
      return;
    }
    els.emptyState.hidden = true;

    const frag = document.createDocumentFragment();
    filteredCards.forEach((card, idx) => {
      const article = document.createElement("article");
      const isSelected = state.selectedIds.has(card.id);
      article.className = "term-card" + (isSelected ? " is-selected" : "");
      article.style.setProperty("--stagger-index", String(Math.min(idx, 14)));

      const themeName = themeMap.get(card.theme)?.label || card.theme;
      const qtypeBadges = card.questionTypes
        .map((q) => `<span class="badge-qtype">${escapeHtml(qtypeMap.get(q)?.label || q)}</span>`)
        .join("");

      const orderedAnchors = sortAnchorsForCurrentEra(card.eraAnchors);
      const anchorsHtml = orderedAnchors.length
        ? `<div class="card-block">
            <h4>分时代史实锚点</h4>
            <div class="anchors-list">
              ${orderedAnchors
                .map((a) => {
                  const matched = state.era !== "all" && a.era === state.era;
                  return `<div class="anchor-item${matched ? " is-era-match" : ""}">
                    <span class="anchor-era">${escapeHtml(a.label)}</span>${escapeHtml(a.terms.join("；"))}
                  </div>`;
                })
                .join("")}
            </div>
          </div>`
        : "";

      const signalsHtml =
        card.signalMap && card.signalMap.length
          ? `<div class="card-block detail-only">
              <h4>材料信号词对照</h4>
              <div class="signal-list">
                ${card.signalMap
                  .map(
                    (s) =>
                      `<div class="signal-row"><span class="signal-key">见${escapeHtml(s.signal)}</span> → ${escapeHtml(s.term)}</div>`
                  )
                  .join("")}
              </div>
            </div>`
          : "";

      const pitfallHtml = card.pitfall
        ? `<div class="pitfall-box detail-only"><strong>易错避坑：</strong>${escapeHtml(card.pitfall)}</div>`
        : "";

      article.innerHTML = `
        <div class="card-top">
          <div>
            <div class="card-badges">
              <span class="badge-theme">${escapeHtml(themeName)}</span>
              ${qtypeBadges}
            </div>
            <h3 class="card-title">${escapeHtml(card.title)}</h3>
          </div>
          <div class="card-actions no-print">
            <button type="button" class="mini-btn" data-action="copy" title="复制本卡术语">${ICONS.copy}<span>复制</span></button>
            <button type="button" class="mini-btn${isSelected ? " is-checked" : ""}" data-action="select" title="加入或移出打印清单">
              ${isSelected ? ICONS.check : ICONS.plus}<span>${isSelected ? "已选" : "加入打印"}</span>
            </button>
          </div>
        </div>

        <div class="card-block">
          <h4>考场规范得分术语</h4>
          <ul class="terms-list">
            ${card.coreTerms.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
          </ul>
        </div>

        ${anchorsHtml}
        ${signalsHtml}
        ${pitfallHtml}
      `;

      article.querySelector('[data-action="copy"]').addEventListener("click", () => {
        copyText(formatCardForCopy(card), `已复制「${card.title}」术语`);
      });

      article.querySelector('[data-action="select"]').addEventListener("click", () => {
        if (state.selectedIds.has(card.id)) {
          state.selectedIds.delete(card.id);
        } else {
          state.selectedIds.add(card.id);
        }
        updateSelectionUI();
        renderAll();
      });

      frag.appendChild(article);
    });
    els.cardsGrid.appendChild(frag);
  }

  function updateSelectionUI() {
    const count = state.selectedIds.size;
    els.selectedCountBadge.textContent = String(count);
    els.btnClearSelection.hidden = count === 0;
  }

  function updateSummary(filteredCards) {
    const eraName = eraMap.get(state.era)?.label || "全部时代";
    const themeName = themeMap.get(state.theme)?.label || "全部类型";
    const qtypeName = qtypeMap.get(state.qtype)?.label || "全部题型";
    const qPart = state.query.trim() ? ` · 搜索“${state.query.trim()}”` : "";
    const summaryStr = `${eraName} · ${themeName} · ${qtypeName}${qPart}`;

    els.activeSummaryText.textContent = summaryStr;
    els.matchCountText.textContent = `匹配 ${filteredCards.length} 张专题术语卡`;
    els.printFilterMeta.textContent = `筛选条件：${summaryStr}`;
    const today = new Date();
    els.printDateMeta.textContent = `打印日期：${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  }

  function renderAll() {
    const filtered = DB.themeCards.filter(matchesCard);
    updateSummary(filtered);
    renderPatternSection();
    renderEraTemplateSection();
    renderCards(filtered);
    window.__CURRENT_FILTERED_CARDS = filtered;
  }

  function setPrintMode(mode) {
    state.printMode = mode;
    document.body.classList.toggle("print-compact", mode === "compact");
    document.body.classList.toggle("print-full", mode === "full");
    els.btnModeCompact.classList.toggle("is-active", mode === "compact");
    els.btnModeFull.classList.toggle("is-active", mode === "full");
    els.printModeTag.textContent = mode === "compact" ? "精简背诵版" : "完整讲评版";
  }

  function resetFilters() {
    state.era = "all";
    state.theme = "all";
    state.qtype = "all";
    state.query = "";
    els.searchInput.value = "";
    syncTrackActive(els.eraTrack, "all");
    syncTrackActive(els.themeTrack, "all");
    syncTrackActive(els.qtypeTrack, "all");
    renderAll();
  }

  els.searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    renderAll();
  });

  els.btnReset.addEventListener("click", resetFilters);
  els.btnEmptyReset.addEventListener("click", resetFilters);

  els.btnModeCompact.addEventListener("click", () => setPrintMode("compact"));
  els.btnModeFull.addEventListener("click", () => setPrintMode("full"));

  els.btnClearSelection.addEventListener("click", () => {
    state.selectedIds.clear();
    updateSelectionUI();
    renderAll();
    showToast("已清空打印清单");
  });

  els.btnCopyVisible.addEventListener("click", () => {
    const list = window.__CURRENT_FILTERED_CARDS || [];
    if (!list.length) {
      showToast("当前没有可复制的术语卡片");
      return;
    }
    const text = list.map(formatCardForCopy).join("\n\n--------------------\n\n");
    copyText(text, `已复制当前 ${list.length} 张卡片的全部术语`);
  });

  els.btnPrintVisible.addEventListener("click", () => {
    document.body.classList.remove("printing-selected");
    window.print();
  });

  let restoringAfterPrint = false;
  els.btnPrintSelected.addEventListener("click", () => {
    if (state.selectedIds.size === 0) {
      showToast("请先点击卡片右上角“加入打印”，再打印清单");
      return;
    }
    const selectedCards = DB.themeCards.filter((c) => state.selectedIds.has(c.id));
    restoringAfterPrint = true;
    document.body.classList.add("printing-selected");
    els.printFilterMeta.textContent = `自定义打印清单（共 ${selectedCards.length} 张专题卡）`;
    renderCards(selectedCards);
    window.print();
  });

  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing-selected");
    if (restoringAfterPrint) {
      restoringAfterPrint = false;
      renderAll();
    }
  });

  window.addEventListener("resize", refreshAllIndicators);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refreshAllIndicators);
  }

  els.statsLine.textContent = `已收录 ${DB.meta.cardCount} 个高频专题卡 · ${DB.meta.eraTemplateCount} 个时代模板 · ${DB.meta.patternCount} 大题型公式`;
  renderTracks();
  setPrintMode("compact");
  updateSelectionUI();
  renderAll();
  requestAnimationFrame(refreshAllIndicators);
})();
