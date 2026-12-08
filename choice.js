/*
 * 高中历史选择题专业术语速查词典 - 前端交互逻辑（24期完整版）
 * 四列词条：专业术语 | 白话释义 | 题干触发信号 | 易混边界
 * 图标来源：Lucide Icons (ISC License)
 */
(function () {
  "use strict";

  const DB = window.HISTORY_CHOICE_DB;
  if (!DB) {
    document.getElementById("cardsGrid").innerHTML =
      '<div class="empty-state"><p class="empty-title">专业术语词典数据包未加载</p><p class="empty-desc">请确认 data/choice-bundle.js 存在且与 choice.html 同目录结构。</p></div>';
    return;
  }

  const state = {
    era: "all",
    choiceCategory: "all",
    query: "",
    onlyHot: false,
    printMode: "compact",
    printWithAnswers: false,
    selectedIds: new Set(),
  };

  const els = {
    statsLine: document.getElementById("statsLine"),
    eraTrack: document.getElementById("eraTrack"),
    choiceCategoryTrack: document.getElementById("choiceCategoryTrack"),
    searchInput: document.getElementById("searchInput"),
    btnReset: document.getElementById("btnReset"),
    btnEmptyReset: document.getElementById("btnEmptyReset"),
    activeSummaryText: document.getElementById("activeSummaryText"),
    matchCountText: document.getElementById("matchCountText"),
    selectedCountBadge: document.getElementById("selectedCountBadge"),
    btnClearSelection: document.getElementById("btnClearSelection"),
    btnModeCompact: document.getElementById("btnModeCompact"),
    btnModeFull: document.getElementById("btnModeFull"),
    btnOnlyHot: document.getElementById("btnOnlyHot"),
    btnTogglePrintAns: document.getElementById("btnTogglePrintAns"),
    btnCopyVisible: document.getElementById("btnCopyVisible"),
    btnPrintSelected: document.getElementById("btnPrintSelected"),
    btnPrintVisible: document.getElementById("btnPrintVisible"),
    cardsGrid: document.getElementById("cardsGrid"),
    emptyState: document.getElementById("emptyState"),
    printModeTag: document.getElementById("printModeTag"),
    printFilterMeta: document.getElementById("printFilterMeta"),
    printDateMeta: document.getElementById("printDateMeta"),
    toast: document.getElementById("toast"),
  };

  const eraMap = new Map(DB.taxonomy.eras.map((e) => [e.id, e]));
  const eraGroupLabels = new Map((DB.taxonomy.eraGroups || []).map((g) => [g.id, g.label]));
  const choiceCatMap = new Map(DB.taxonomy.choiceCategories.map((c) => [c.id, c]));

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
    updatePillIndicator(els.choiceCategoryTrack);
  }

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
      els.choiceCategoryTrack,
      DB.taxonomy.choiceCategories,
      state.choiceCategory,
      (val) => {
        state.choiceCategory = val;
        syncTrackActive(els.choiceCategoryTrack, val);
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

  function getVisibleEntries(group) {
    const entries = group.entries || [];
    return state.onlyHot ? entries.filter((e) => e.hot) : entries;
  }

  function matchesGroup(group) {
    if (state.choiceCategory !== "all" && group.category !== state.choiceCategory) return false;

    if (state.era !== "all") {
      const groupEras = group.eras || [];
      if (state.era === "general") {
        if (!groupEras.includes("general")) return false;
      } else if (!groupEras.includes(state.era)) {
        return false;
      }
    }

    if (getVisibleEntries(group).length === 0) return false;

    if (state.query.trim()) {
      const kw = state.query.trim().toLowerCase();
      const haystack = [
        group.title,
        choiceCatMap.get(group.category)?.label || "",
        group.quickRule || "",
        ...getVisibleEntries(group).flatMap((e) => [e.term, e.meaning, e.signal, e.boundary, e.examNote || ""]),
        ...(group.examples || []).flatMap((q) => [q.stem, ...(q.options || []), ...(q.hitTerms || []), q.analysis || ""]),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(kw)) return false;
    }
    return true;
  }

  function formatGroupForCopy(group) {
    const lines = [`【${group.title}】`];
    if (group.quickRule) {
      lines.push(`口诀：${group.quickRule}`);
    }
    getVisibleEntries(group).forEach((e, idx) => {
      const star = e.hot ? "★" : "";
      let line = `${idx + 1}. 【${star}${e.term}】${e.meaning} | 触发信号：${e.signal} | 易混边界：${e.boundary}`;
      if (e.examNote) {
        line += ` | 高考讲评：${e.examNote}`;
      }
      lines.push(line);
    });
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

  function renderGroups(filteredGroups) {
    els.cardsGrid.innerHTML = "";
    if (!filteredGroups.length) {
      els.emptyState.hidden = false;
      return;
    }
    els.emptyState.hidden = true;

    const frag = document.createDocumentFragment();
    filteredGroups.forEach((group, idx) => {
      const article = document.createElement("article");
      const isSelected = state.selectedIds.has(group.id);
      article.className = "term-card" + (isSelected ? " is-selected" : "");
      article.style.setProperty("--stagger-index", String(Math.min(idx, 12)));

      const catName = choiceCatMap.get(group.category)?.label || group.category;
      const eraList = group.eras || [];
      const eraName = eraList.includes("general")
        ? "通用 / 审题方法"
        : eraList.map((e) => eraMap.get(e)?.label || e).join(" / ");
      const entries = getVisibleEntries(group);

      const rowsHtml = entries
        .map(
          (e) => `
          <tr>
            <td class="choice-trigger">
              ${e.hot ? `<span class="hot-star" title="高考高频必考">★</span><span class="hot-term">${escapeHtml(e.term)}</span>` : escapeHtml(e.term)}
            </td>
            <td class="choice-meaning">
              <div>${escapeHtml(e.meaning)}</div>
              ${e.examNote ? `<div class="exam-note detail-only"><strong>高考讲评：</strong>${escapeHtml(e.examNote)}</div>` : ""}
            </td>
            <td class="choice-answer">${escapeHtml(e.signal)}</td>
            <td class="choice-trap detail-only">${escapeHtml(e.boundary)}</td>
          </tr>`
        )
        .join("");

      const examples = group.examples || [];
      const examplesHtml = examples.length
        ? `<div class="examples-box detail-only">
            <div class="examples-head">
              <h4>高三课堂精讲例题（${examples.length} 题）</h4>
              <span class="examples-tip">上课默认隐藏答案，点击按钮展开解析与命中术语</span>
            </div>
            ${examples
              .map((ex, exIdx) => {
                const optsHtml = (ex.options || [])
                  .map((o) => `<div class="example-opt">${escapeHtml(o)}</div>`)
                  .join("");
                const hitHtml = (ex.hitTerms || [])
                  .map((ht) => `<span class="hit-term-tag">命中术语：${escapeHtml(ht)}</span>`)
                  .join("");
                const srcCls = ex.isRealGaokao ? "example-source is-real-gaokao" : "example-source";
                const srcPrefix = ex.isRealGaokao ? "高考原题 · " : "";
                return `
                <div class="example-item">
                  <div class="example-meta">
                    <span class="${srcCls}">例题 ${exIdx + 1} · ${srcPrefix}${escapeHtml(ex.source || "高三精讲")}</span>
                    <button type="button" class="reveal-btn no-print" data-action="reveal" aria-expanded="false">
                      <span>显示答案与讲评</span>
                    </button>
                  </div>
                  <p class="example-stem">${escapeHtml(ex.stem)}</p>
                  <div class="example-options">${optsHtml}</div>
                  <div class="answer-panel" hidden>
                    <div class="answer-top">
                      <span class="answer-key">正确答案：${escapeHtml(ex.answer)}</span>
                      ${hitHtml}
                    </div>
                    <p class="answer-analysis"><strong>逐项讲评：</strong>${escapeHtml(ex.analysis)}</p>
                  </div>
                </div>`;
              })
              .join("")}
          </div>`
        : "";

      article.innerHTML = `
        <div class="card-top">
          <div>
            <div class="card-badges">
              <span class="badge-theme">${escapeHtml(catName)}</span>
              <span class="badge-qtype">${escapeHtml(eraName)}</span>
              <span class="badge-qtype">${entries.length} 个专业术语</span>
              ${examples.length ? `<span class="badge-qtype">${examples.length} 道精讲例题</span>` : ""}
            </div>
            <h3 class="card-title">${escapeHtml(group.title)}</h3>
          </div>
          <div class="card-actions no-print">
            <button type="button" class="mini-btn" data-action="copy" title="复制本组专业术语">${ICONS.copy}<span>复制</span></button>
            <button type="button" class="mini-btn${isSelected ? " is-checked" : ""}" data-action="select" title="加入或移出打印清单">
              ${isSelected ? ICONS.check : ICONS.plus}<span>${isSelected ? "已选" : "加入打印"}</span>
            </button>
          </div>
        </div>

        ${group.quickRule ? `<div class="quick-rule">口诀：${escapeHtml(group.quickRule)}</div>` : ""}

        <table class="choice-table">
          <thead>
            <tr>
              <th>专业术语</th>
              <th>白话释义</th>
              <th>题干触发信号</th>
              <th class="detail-only">易混边界</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        ${examplesHtml}
      `;

      article.querySelectorAll('[data-action="reveal"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const itemEl = btn.closest(".example-item");
          const panel = itemEl.querySelector(".answer-panel");
          const isHidden = panel.hidden;
          panel.hidden = !isHidden;
          btn.classList.toggle("is-open", isHidden);
          btn.setAttribute("aria-expanded", isHidden ? "true" : "false");
          btn.querySelector("span").textContent = isHidden ? "隐藏答案与讲评" : "显示答案与讲评";
        });
      });

      article.querySelector('[data-action="copy"]').addEventListener("click", () => {
        copyText(formatGroupForCopy(group), `已复制「${group.title}」专业术语`);
      });

      article.querySelector('[data-action="select"]').addEventListener("click", () => {
        if (state.selectedIds.has(group.id)) {
          state.selectedIds.delete(group.id);
        } else {
          state.selectedIds.add(group.id);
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

  function updateSummary(filteredGroups) {
    const eraName = eraMap.get(state.era)?.label || "全部时代";
    const catName = choiceCatMap.get(state.choiceCategory)?.label || "全部领域";
    const hotPart = state.onlyHot ? " · 仅★高频必考" : "";
    const qPart = state.query.trim() ? ` · 搜索“${state.query.trim()}”` : "";
    const summaryStr = `${eraName} · ${catName}${hotPart}${qPart}`;
    const termCount = filteredGroups.reduce((sum, g) => sum + getVisibleEntries(g).length, 0);

    els.activeSummaryText.textContent = summaryStr;
    els.matchCountText.textContent = `匹配 ${filteredGroups.length} 组词典（共 ${termCount} 个专业术语）`;
    els.printFilterMeta.textContent = `筛选条件：${summaryStr}`;
    const today = new Date();
    els.printDateMeta.textContent = `打印日期：${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  }

  function renderAll() {
    const filtered = DB.choiceKeywords.filter(matchesGroup);
    updateSummary(filtered);
    renderGroups(filtered);
    window.__CURRENT_FILTERED_GROUPS = filtered;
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
    state.choiceCategory = "all";
    state.query = "";
    state.onlyHot = false;
    els.searchInput.value = "";
    els.btnOnlyHot.classList.remove("is-toggled");
    els.btnOnlyHot.setAttribute("aria-pressed", "false");
    syncTrackActive(els.eraTrack, "all");
    syncTrackActive(els.choiceCategoryTrack, "all");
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
  els.btnOnlyHot.addEventListener("click", () => {
    state.onlyHot = !state.onlyHot;
    els.btnOnlyHot.classList.toggle("is-toggled", state.onlyHot);
    els.btnOnlyHot.setAttribute("aria-pressed", state.onlyHot ? "true" : "false");
    renderAll();
  });
  els.btnTogglePrintAns.addEventListener("click", () => {
    state.printWithAnswers = !state.printWithAnswers;
    document.body.classList.toggle("print-show-answers", state.printWithAnswers);
    document.body.classList.toggle("print-hide-answers", !state.printWithAnswers);
    els.btnTogglePrintAns.classList.toggle("is-toggled", state.printWithAnswers);
    els.btnTogglePrintAns.setAttribute("aria-pressed", state.printWithAnswers ? "true" : "false");
    showToast(state.printWithAnswers ? "打印完整讲评版时将附带例题答案解析" : "打印时已隐藏例题答案（适合发学生练习）");
  });

  els.btnClearSelection.addEventListener("click", () => {
    state.selectedIds.clear();
    updateSelectionUI();
    renderAll();
    showToast("已清空打印清单");
  });

  els.btnCopyVisible.addEventListener("click", () => {
    const list = window.__CURRENT_FILTERED_GROUPS || [];
    if (!list.length) {
      showToast("当前没有可复制的词条");
      return;
    }
    const text = list.map(formatGroupForCopy).join("\n\n--------------------\n\n");
    copyText(text, `已复制当前 ${list.length} 组全部专业术语`);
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
    const selectedGroups = DB.choiceKeywords.filter((g) => state.selectedIds.has(g.id));
    restoringAfterPrint = true;
    document.body.classList.add("printing-selected");
    els.printFilterMeta.textContent = `自定义打印清单（共 ${selectedGroups.length} 组词典）`;
    renderGroups(selectedGroups);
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

  const totalEx = DB.choiceKeywords.reduce((s, g) => s + (g.examples || []).length, 0);
  els.statsLine.textContent = `已收录 ${DB.meta.choiceCardCount} 组词典 · ${DB.meta.choicePairCount} 个专业术语 · ${totalEx} 道高三防剧透例题（25期）`;
  renderTracks();
  setPrintMode("compact");
  updateSelectionUI();
  renderAll();
  requestAnimationFrame(refreshAllIndicators);
})();
