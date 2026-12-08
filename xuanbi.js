/*
 * 高中历史选择性必修1/2/3专题专业术语词典 - 前端交互逻辑（高二独立版）
 * 图标来源：Lucide Icons (ISC License)
 */
(function () {
  "use strict";

  const DB = window.HISTORY_XUANBI_DB;
  if (!DB) {
    document.getElementById("cardsGrid").innerHTML =
      '<div class="empty-state"><p class="empty-title">选必专题数据包未加载</p><p class="empty-desc">请确认 data/xuanbi-bundle.js 存在且与 xuanbi.html 同目录结构。</p></div>';
    return;
  }

  const state = {
    book: "all",
    unit: "all",
    query: "",
    onlyHot: false,
    printMode: "compact",
    printWithAnswers: false,
    selectedIds: new Set(),
  };

  const els = {
    statsLine: document.getElementById("statsLine"),
    bookTrack: document.getElementById("bookTrack"),
    unitTrack: document.getElementById("unitTrack"),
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

  const bookMap = new Map(DB.taxonomy.xuanbiBooks.map((b) => [b.id, b]));
  const unitMap = new Map(DB.taxonomy.xuanbiUnits.map((u) => [u.id, u]));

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
    updatePillIndicator(els.bookTrack);
    updatePillIndicator(els.unitTrack);
  }

  function renderBookTrack() {
    const frag = document.createDocumentFragment();
    DB.taxonomy.xuanbiBooks.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn" + (state.book === b.id ? " is-active" : "");
      btn.dataset.value = b.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", state.book === b.id ? "true" : "false");
      btn.textContent = b.label;
      btn.addEventListener("click", () => {
        state.book = b.id;
        // If current selected unit doesn't belong to selected book, reset unit to all
        if (state.unit !== "all") {
          const uObj = unitMap.get(state.unit);
          if (uObj && state.book !== "all" && uObj.book !== state.book) {
            state.unit = "all";
          }
        }
        syncTrackActive(els.bookTrack, state.book);
        renderUnitTrack();
        renderAll();
      });
      frag.appendChild(btn);
    });
    els.bookTrack.appendChild(frag);
  }

  function renderUnitTrack() {
    // Keep indicator, remove existing buttons/dividers
    els.unitTrack.querySelectorAll(".pill-btn, .era-divider, .era-group-tag").forEach((n) => n.remove());
    const visibleUnits = DB.taxonomy.xuanbiUnits.filter(
      (u) => u.id === "all" || state.book === "all" || u.book === state.book
    );
    const frag = document.createDocumentFragment();
    let prevBook = null;
    const bookShort = { xb1: "选必一", xb2: "选必二", xb3: "选必三" };
    visibleUnits.forEach((u) => {
      if (state.book === "all" && u.book !== "all" && prevBook !== u.book) {
        if (prevBook) {
          const div = document.createElement("span");
          div.className = "era-divider";
          div.setAttribute("aria-hidden", "true");
          frag.appendChild(div);
        }
        const tag = document.createElement("span");
        tag.className = "era-group-tag";
        tag.textContent = bookShort[u.book] || u.book;
        tag.setAttribute("aria-hidden", "true");
        frag.appendChild(tag);
      }
      prevBook = u.book;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill-btn" + (state.unit === u.id ? " is-active" : "");
      btn.dataset.value = u.id;
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", state.unit === u.id ? "true" : "false");
      btn.textContent = u.label;
      btn.addEventListener("click", () => {
        state.unit = u.id;
        syncTrackActive(els.unitTrack, u.id);
        renderAll();
      });
      frag.appendChild(btn);
    });
    els.unitTrack.appendChild(frag);
    requestAnimationFrame(() => updatePillIndicator(els.unitTrack));
  }

  function syncTrackActive(trackEl, value) {
    trackEl.querySelectorAll(".pill-btn").forEach((btn) => {
      const active = btn.dataset.value === value;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
    updatePillIndicator(trackEl);
  }

  function getVisibleEntries(unitObj) {
    const entries = unitObj.entries || [];
    return state.onlyHot ? entries.filter((e) => e.hot) : entries;
  }

  function matchesUnit(unitObj) {
    if (state.book !== "all" && unitObj.book !== state.book) return false;
    if (state.unit !== "all" && unitObj.unit !== state.unit) return false;
    if (getVisibleEntries(unitObj).length === 0) return false;

    if (state.query.trim()) {
      const kw = state.query.trim().toLowerCase();
      const haystack = [
        unitObj.title,
        bookMap.get(unitObj.book)?.label || "",
        unitObj.quickRule || "",
        ...getVisibleEntries(unitObj).flatMap((e) => [e.term, e.meaning, e.signal, e.boundary, e.examNote || ""]),
        ...(unitObj.examples || []).flatMap((q) => [q.source || "", q.stem, ...(q.options || []), ...(q.hitTerms || []), q.analysis || ""]),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(kw)) return false;
    }
    return true;
  }

  function formatUnitForCopy(unitObj) {
    const lines = [`【${unitObj.title}】`];
    if (unitObj.quickRule) {
      lines.push(`口诀：${unitObj.quickRule}`);
    }
    getVisibleEntries(unitObj).forEach((e, idx) => {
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

  function renderUnits(filteredUnits) {
    els.cardsGrid.innerHTML = "";
    if (!filteredUnits.length) {
      els.emptyState.hidden = false;
      return;
    }
    els.emptyState.hidden = true;

    const frag = document.createDocumentFragment();
    filteredUnits.forEach((unitObj, idx) => {
      const article = document.createElement("article");
      const isSelected = state.selectedIds.has(unitObj.id);
      article.className = "term-card" + (isSelected ? " is-selected" : "");
      article.style.setProperty("--stagger-index", String(Math.min(idx, 12)));

      const bookName = bookMap.get(unitObj.book)?.label || unitObj.book;
      const entries = getVisibleEntries(unitObj);
      const examples = unitObj.examples || [];
      const realCount = examples.filter((e) => e.isRealGaokao).length;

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

      const examplesHtml = examples.length
        ? `<div class="examples-box detail-only">
            <div class="examples-head">
              <h4>高三课堂精讲例题（${examples.length} 题${realCount ? ` · 含 ${realCount} 道高考原题` : ""}）</h4>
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
              <span class="badge-theme">${escapeHtml(bookName)}</span>
              <span class="badge-qtype">${entries.length} 个专业术语</span>
              ${examples.length ? `<span class="badge-qtype">${examples.length} 道精讲例题</span>` : ""}
            </div>
            <h3 class="card-title">${escapeHtml(unitObj.title)}</h3>
          </div>
          <div class="card-actions no-print">
            <button type="button" class="mini-btn" data-action="copy" title="复制本单元专业术语">${ICONS.copy}<span>复制</span></button>
            <button type="button" class="mini-btn${isSelected ? " is-checked" : ""}" data-action="select" title="加入或移出打印清单">
              ${isSelected ? ICONS.check : ICONS.plus}<span>${isSelected ? "已选" : "加入打印"}</span>
            </button>
          </div>
        </div>

        ${unitObj.quickRule ? `<div class="quick-rule">口诀：${escapeHtml(unitObj.quickRule)}</div>` : ""}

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
        copyText(formatUnitForCopy(unitObj), `已复制「${unitObj.title}」专业术语`);
      });

      article.querySelector('[data-action="select"]').addEventListener("click", () => {
        if (state.selectedIds.has(unitObj.id)) {
          state.selectedIds.delete(unitObj.id);
        } else {
          state.selectedIds.add(unitObj.id);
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

  function updateSummary(filteredUnits) {
    const bookName = bookMap.get(state.book)?.label || "全部三册";
    const unitName = unitMap.get(state.unit)?.label || "全部单元";
    const hotPart = state.onlyHot ? " · 仅★高频必考" : "";
    const qPart = state.query.trim() ? ` · 搜索“${state.query.trim()}”` : "";
    const summaryStr = `${bookName} · ${unitName}${hotPart}${qPart}`;
    const termCount = filteredUnits.reduce((sum, u) => sum + getVisibleEntries(u).length, 0);

    els.activeSummaryText.textContent = summaryStr;
    els.matchCountText.textContent = `匹配 ${filteredUnits.length} 个选必单元（共 ${termCount} 个专业术语）`;
    els.printFilterMeta.textContent = `筛选条件：${summaryStr}`;
    const today = new Date();
    els.printDateMeta.textContent = `打印日期：${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  }

  function renderAll() {
    const filtered = DB.xuanbiUnits.filter(matchesUnit);
    updateSummary(filtered);
    renderUnits(filtered);
    window.__CURRENT_FILTERED_UNITS = filtered;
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
    state.book = "all";
    state.unit = "all";
    state.query = "";
    state.onlyHot = false;
    els.searchInput.value = "";
    els.btnOnlyHot.classList.remove("is-toggled");
    els.btnOnlyHot.setAttribute("aria-pressed", "false");
    syncTrackActive(els.bookTrack, "all");
    renderUnitTrack();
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
    const list = window.__CURRENT_FILTERED_UNITS || [];
    if (!list.length) {
      showToast("当前没有可复制的单元词库");
      return;
    }
    const text = list.map(formatUnitForCopy).join("\n\n--------------------\n\n");
    copyText(text, `已复制当前 ${list.length} 个单元全部专业术语`);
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
    const selectedUnits = DB.xuanbiUnits.filter((u) => state.selectedIds.has(u.id));
    restoringAfterPrint = true;
    document.body.classList.add("printing-selected");
    els.printFilterMeta.textContent = `自定义打印清单（共 ${selectedUnits.length} 个选必单元）`;
    renderUnits(selectedUnits);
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

  const totalEx = DB.xuanbiUnits.reduce((s, u) => s + (u.examples || []).length, 0);
  const realEx = DB.xuanbiUnits.reduce((s, u) => s + (u.examples || []).filter((e) => e.isRealGaokao).length, 0);
  els.statsLine.textContent = `高二同步专版 · ${DB.meta.unitCount} 个选必单元 · ${DB.meta.termCount} 个专业术语 · ${totalEx} 道防剧透例题（含 ${realEx} 道高考原题）`;
  renderBookTrack();
  renderUnitTrack();
  setPrintMode("compact");
  updateSelectionUI();
  renderAll();
  requestAnimationFrame(refreshAllIndicators);
})();
