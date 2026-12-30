/* Unified Live Gift Draw & Goblet of Fire Stage App
 * Cross-tab real-time sync via BroadcastChannel + localStorage
 */
(() => {
  "use strict";

  const STORAGE_KEY = "ny_gift_draw_merged_v1";
  const CHANNEL_NAME = "ny_gift_draw_sync_v1";
  const SESSION_RECEIPT_KEY = "ny_gift_draw_last_entry";

  // Sample placeholder data (from Stitch exports — clearly demo records)
  function createSeedState() {
    const now = Date.now();
    const fmt = (ms) => new Date(ms).toLocaleTimeString("th-TH", { hour12: false });
    const entries = [
      { id: "e-042", number: "042", name: "มิ้นต์ · กัญญารัตน์", studentId: "", group: "ปี 2", note: "กล่องสีฟ้า ผูกโบว์ทอง", time: fmt(now - 90_000), timestamp: now - 90_000, status: "waiting", isNew: true },
      { id: "e-118", number: "118", name: "โฟล์ค · ธนากร", studentId: "", group: "ปี 1", note: "", time: fmt(now - 140_000), timestamp: now - 140_000, status: "waiting", isNew: true },
      { id: "e-064a", number: "064", name: "พลอย · ชนิกานต์", studentId: "", group: "ปี 3", note: "เลขซ้ำ รอทีมของขวัญตรวจ", time: fmt(now - 260_000), timestamp: now - 260_000, status: "duplicate", isNew: false },
      { id: "e-064b", number: "064", name: "กาย · วรวุฒิ", studentId: "", group: "ปี 2", note: "", time: fmt(now - 310_000), timestamp: now - 310_000, status: "waiting", isNew: false },
      { id: "e-021", number: "021", name: "ฟ้าใส · ภัทรวดี", studentId: "", group: "ปี 1", note: "", time: fmt(now - 420_000), timestamp: now - 420_000, status: "waiting", isNew: false },
      { id: "e-073", number: "073", name: "บีม · ศิรวิทย์", studentId: "", group: "ปี 3", note: "", time: fmt(now - 480_000), timestamp: now - 480_000, status: "waiting", isNew: false },
      { id: "e-035", number: "035", name: "เนย · ปนัดดา", studentId: "", group: "ปี 2", note: "", time: fmt(now - 540_000), timestamp: now - 540_000, status: "waiting", isNew: false },
      { id: "e-091", number: "091", name: "อ.สุพัตรา", studentId: "", group: "อาจารย์/บุคลากร", note: "", time: fmt(now - 600_000), timestamp: now - 600_000, status: "waiting", isNew: false },
      { id: "e-014", number: "014", name: "นนท์ · ชญานนท์", studentId: "", group: "ปี 1", note: "", time: fmt(now - 650_000), timestamp: now - 650_000, status: "waiting", isNew: false },
      { id: "e-058", number: "058", name: "แยม · พิมพ์ชนก", studentId: "", group: "ปี 2", note: "", time: fmt(now - 700_000), timestamp: now - 700_000, status: "waiting", isNew: false },
      { id: "e-082", number: "082", name: "มิกซ์ · กิตติภพ", studentId: "", group: "ปี 3", note: "", time: fmt(now - 760_000), timestamp: now - 760_000, status: "waiting", isNew: false },
      { id: "e-107", number: "107", name: "อ.ดร.สมเกียรติ", studentId: "", group: "อาจารย์/บุคลากร", note: "", time: fmt(now - 820_000), timestamp: now - 820_000, status: "waiting", isNew: false },
      { id: "e-009", number: "009", name: "เต้ · ณัฐพล", studentId: "", group: "ปี 1", note: "", time: fmt(now - 890_000), timestamp: now - 890_000, status: "waiting", isNew: false },
      { id: "e-047", number: "047", name: "จีน · กัญญาณัฐ", studentId: "", group: "ปี 2", note: "", time: fmt(now - 950_000), timestamp: now - 950_000, status: "waiting", isNew: false },
      // Already drawn earlier to showcase queue ordering immediately
      { id: "e-017", number: "017", name: "ต้นกล้า · พีรพัฒน์", studentId: "", group: "ปี 1", note: "", time: fmt(now - 1_200_000), timestamp: now - 1_200_000, status: "drawn", isNew: false },
      { id: "e-089", number: "089", name: "อ.ดร.ธนกฤต", studentId: "", group: "อาจารย์/บุคลากร", note: "", time: fmt(now - 1_260_000), timestamp: now - 1_260_000, status: "drawn", isNew: false },
      { id: "e-104", number: "104", name: "ข้าวฟ่าง · ณัฐณิชา", studentId: "", group: "ปี 3", note: "", time: fmt(now - 1_320_000), timestamp: now - 1_320_000, status: "drawn", isNew: false },
      { id: "e-055", number: "055", name: "บอส · ภูมิพัฒน์", studentId: "", group: "ปี 1", note: "", time: fmt(now - 1_380_000), timestamp: now - 1_380_000, status: "drawn", isNew: false },
      { id: "e-031", number: "031", name: "น้ำหวาน · รินรดา", studentId: "", group: "ปี 2", note: "", time: fmt(now - 1_440_000), timestamp: now - 1_440_000, status: "drawn", isNew: false },
    ];

    const drawnQueue = [
      { queueNo: 1, round: 1, isBonus: false, entryId: "e-031", number: "031", name: "น้ำหวาน · รินรดา", group: "ปี 2", time: fmt(now - 420_000), status: "delivered", nameVisibleOverride: null },
      { queueNo: 2, round: 1, isBonus: false, entryId: "e-017", number: "017", name: "ต้นกล้า · พีรพัฒน์", group: "ปี 1", time: fmt(now - 418_000), status: "delivered", nameVisibleOverride: null },
      { queueNo: 3, round: 1, isBonus: false, entryId: "e-089", number: "089", name: "อ.ดร.ธนกฤต", group: "อาจารย์/บุคลากร", time: fmt(now - 416_000), status: "calling", nameVisibleOverride: null },
      { queueNo: 4, round: 1, isBonus: false, entryId: "e-104", number: "104", name: "ข้าวฟ่าง · ณัฐณิชา", group: "ปี 3", time: fmt(now - 414_000), status: "calling", nameVisibleOverride: null },
      { queueNo: 5, round: 1, isBonus: false, entryId: "e-055", number: "055", name: "บอส · ภูมิพัฒน์", group: "ปี 1", time: fmt(now - 412_000), status: "absent", nameVisibleOverride: null },
    ];

    return {
      lang: "th",
      batchSize: 3, // 1 | 3 | 5
      showNamesGlobal: true,
      noDuplicates: true,
      bonusInterval: 10,
      round: 1,
      stageMode: "draw", // "idle" | "draw" | "bonus"
      lastDrawSeqIds: [1, 2, 3, 4, 5],
      lastDrawToken: 1, // bumps on every new draw to replay ejection animation
      unseenNewCount: 2,
      lastSyncedAt: now,
      entries,
      drawnQueue,
      undoStack: [],
    };
  }

  const SIMULATED_NAMES = [
    { name: "พีช · วรัญญา", group: "ปี 1" },
    { name: "เจ · ภานุพงศ์", group: "ปี 2" },
    { name: "ไอซ์ · ธิดารัตน์", group: "ปี 3" },
    { name: "กัส · กิตติคุณ", group: "ปี 1" },
    { name: "อ.ปิยะพงษ์", group: "อาจารย์/บุคลากร" },
    { name: "มายด์ · พัชราภา", group: "ปี 2" },
    { name: "ปอนด์ · ธีรภัทร", group: "ปี 3" },
    { name: "เฟิร์น · กนกวรรณ", group: "ปี 1" },
  ];

  const I18N = {
    th: {
      event_name: "งานเลี้ยงปีใหม่สาขา",
      live_connected: "เชื่อมต่อระบบสด",
      reg_title: "ยืนยันหมายเลขของขวัญ",
      reg_num_label: "หมายเลขของขวัญของคุณ",
      reg_num_hint: "กรอกหมายเลขที่ได้รับจากจุดรับของขวัญ",
      reg_name_label: "ชื่อ-นามสกุล หรือ ชื่อเล่น",
      reg_id_label: "รหัสนักศึกษา / รหัสอ้างอิง",
      reg_group_label: "ชั้นปี / กลุ่ม",
      reg_note_label: "หมายเหตุเพิ่มเติม",
      reg_confirm_check: "ฉันได้ส่งมอบของขวัญที่จุดรับเรียบร้อยแล้ว",
      reg_submit: "ยืนยันและส่งเข้าสู่ระบบสุ่ม",
      reg_done_title: "ยืนยันสำเร็จ",
      optional: "ไม่บังคับ",
      console_title: "ระบบสุ่มของขวัญ · Live Console",
      btn_refresh: "รีเฟรชทันที",
      btn_open_stage: "เปิดหน้าจอโปรเจกเตอร์",
    },
    en: {
      event_name: "Department New Year Party",
      live_connected: "Live Sync",
      reg_title: "Confirm Gift Number",
      reg_num_label: "Your Gift Number",
      reg_num_hint: "Enter the number received at the gift counter",
      reg_name_label: "Full Name or Nickname",
      reg_id_label: "Student / Reference ID",
      reg_group_label: "Year / Group",
      reg_note_label: "Additional Note",
      reg_confirm_check: "I have handed my gift to the gift counter",
      reg_submit: "Confirm & Enter Gift Draw",
      reg_done_title: "Confirmed",
      optional: "Optional",
      console_title: "Gift Draw · Live Console",
      btn_refresh: "Refresh Now",
      btn_open_stage: "Open Projector Stage",
    },
  };

  let state = loadState();
  let lastRenderedDrawToken = 0; // tracks when to play ejection animation
  let currentFilter = "all";
  let currentSearch = "";
  let queueSortDesc = true;
  let editingRegId = null;
  let selectedRegGroup = "ปี 2";

  const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.entries) && Array.isArray(parsed.drawnQueue)) {
          return parsed;
        }
      }
    } catch (_) { /* fallback to seed */ }
    const seed = createSeedState();
    saveStateRaw(seed);
    return seed;
  }

  function saveStateRaw(next) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (_) { /* ignore quota */ }
  }

  function commitState(eventType = "update") {
    state.lastSyncedAt = Date.now();
    saveStateRaw(state);
    if (channel) {
      channel.postMessage({ type: eventType, at: state.lastSyncedAt });
    }
    renderAll();
  }

  function reloadFromStorage(showToastMsg = false) {
    const prevToken = state.lastDrawToken;
    state = loadState();
    renderAll(state.lastDrawToken !== prevToken);
    if (showToastMsg) {
      showToast("ซิงก์ข้อมูลล่าสุดเรียบร้อยแล้ว", "success");
    }
  }

  if (channel) {
    channel.addEventListener("message", (ev) => {
      const prevLen = state.entries.length;
      const prevToken = state.lastDrawToken;
      state = loadState();
      const hasNewEntry = state.entries.length > prevLen;
      renderAll(state.lastDrawToken !== prevToken);
      if (hasNewEntry && getActiveView() === "console") {
        showToast("มีผู้ส่งรายชื่อยืนยันหมายเลขเข้ามาใหม่!", "info");
      }
    });
  }

  window.addEventListener("storage", (ev) => {
    if (ev.key === STORAGE_KEY) {
      const prevToken = state.lastDrawToken;
      state = loadState();
      renderAll(state.lastDrawToken !== prevToken);
    }
  });

  // --- Helpers ---
  const $ = (id) => document.getElementById(id);
  const padNum = (raw) => {
    const digits = String(raw || "").replace(/\D/g, "").slice(0, 3);
    if (!digits) return "";
    return digits.padStart(3, "0");
  };
  const nowTimeStr = () => new Date().toLocaleTimeString("th-TH", { hour12: false });
  const escapeHtml = (str) =>
    String(str ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  function showToast(message, variant = "info") {
    const root = $("toast-root");
    if (!root) return;
    const bgClass =
      variant === "success" ? "bg-success-container text-on-success-container border-success" :
      variant === "warning" ? "bg-warning-container text-on-warning-container border-accent-gold" :
      variant === "error" ? "bg-error-container text-on-error-container border-error" :
      "bg-dark-surface text-dark-on-surface border-primary";
    const el = document.createElement("div");
    el.className = `pointer-events-auto toast-in flex items-center gap-sm px-lg py-sm rounded-lg border shadow-xl font-label text-label-md ${bgClass}`;
    el.textContent = message;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 220ms ease-out";
      setTimeout(() => el.remove(), 250);
    }, 2800);
  }

  // --- Routing ---
  function getActiveView() {
    const h = (location.hash || "").replace("#", "").toLowerCase();
    if (h === "register" || h === "console" || h === "stage") return h;
    return "console";
  }

  function navigateTo(view) {
    if (!["register", "console", "stage"].includes(view)) view = "console";
    if (location.hash !== "#" + view) {
      location.hash = view;
    } else {
      applyView(view);
    }
  }

  function applyView(view) {
    ["register", "console", "stage"].forEach((v) => {
      const el = $(`view-${v}`);
      if (el) el.hidden = v !== view;
    });
    document.body.classList.toggle("is-stage-view", view === "stage");
    document.body.classList.toggle("is-register-view", view === "register");
    document.body.classList.toggle("bg-dark-surface", view === "stage");
    document.body.classList.toggle("bg-light-surface", view !== "stage");

    document.querySelectorAll(".nav-pill").forEach((btn) => {
      const active = btn.dataset.goto === view;
      btn.classList.toggle("bg-primary", active);
      btn.classList.toggle("text-on-primary", active);
      btn.classList.toggle("text-dark-on-surface-muted", !active);
    });

    if (view === "stage") {
      initEmbers();
      renderStage(false);
    }
  }

  window.addEventListener("hashchange", () => applyView(getActiveView()));
  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qrModal = $("qr-modal");
      if (qrModal) qrModal.hidden = true;
      navigateTo(btn.dataset.goto);
    });
  });

  // --- Language Toggle ---
  document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.langBtn;
      commitState("lang");
    });
  });

  function applyI18n() {
    const dict = I18N[state.lang] || I18N.th;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.textContent = dict[key];
    });
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      const active = btn.dataset.langBtn === state.lang;
      btn.classList.toggle("bg-primary", active);
      btn.classList.toggle("text-on-primary", active);
      btn.classList.toggle("text-light-on-surface-muted", !active);
    });
  }

  // --- Core Logic: Draw / Undo / Bonus / Name Visibility ---
  function isNameVisibleForItem(item) {
    if (typeof item.nameVisibleOverride === "boolean") return item.nameVisibleOverride;
    return state.showNamesGlobal;
  }

  function getRoundsUntilBonus() {
    const rem = state.bonusInterval - (state.round % state.bonusInterval);
    return rem === 0 ? state.bonusInterval : rem;
  }

  function pushUndoSnapshot() {
    const snap = {
      round: state.round,
      stageMode: state.stageMode,
      lastDrawSeqIds: [...state.lastDrawSeqIds],
      entries: JSON.parse(JSON.stringify(state.entries)),
      drawnQueue: JSON.parse(JSON.stringify(state.drawnQueue)),
    };
    state.undoStack = [...state.undoStack.slice(-7), snap];
  }

  function pickRandom(list, count) {
    const pool = [...list];
    const picked = [];
    while (picked.length < count && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
  }

  function triggerDraw(forceBonus = false) {
    let eligible = state.entries.filter((e) => e.status === "waiting");
    if (!state.noDuplicates && eligible.length === 0) {
      eligible = state.entries.filter((e) => e.status !== "duplicate");
    }

    if (eligible.length === 0) {
      showToast("ไม่มีหมายเลขที่รอสุ่มในระบบแล้ว (เพิ่มรายชื่อหรือปิดโหมดไม่สุ่มซ้ำ)", "warning");
      return;
    }

    const nextRound = state.round + 1;
    const isBonusRound = forceBonus || (nextRound % state.bonusInterval === 0);
    const drawCount = isBonusRound ? 1 : Math.min(state.batchSize, eligible.length);
    const picked = pickRandom(eligible, drawCount);

    pushUndoSnapshot();

    const maxQ = state.drawnQueue.reduce((m, q) => Math.max(m, q.queueNo), 0);
    const newSeqIds = [];
    const timeStr = nowTimeStr();

    picked.forEach((entry, idx) => {
      const queueNo = maxQ + idx + 1;
      newSeqIds.push(queueNo);
      entry.status = "drawn";
      entry.isNew = false;
      state.drawnQueue.push({
        queueNo,
        round: nextRound,
        isBonus: isBonusRound,
        entryId: entry.id,
        number: entry.number,
        name: entry.name,
        group: entry.group,
        time: timeStr,
        status: "calling", // calling | delivered | absent
        nameVisibleOverride: null,
      });
    });

    state.round = nextRound;
    state.stageMode = isBonusRound ? "bonus" : "draw";
    state.lastDrawSeqIds = newSeqIds;
    state.lastDrawToken = (state.lastDrawToken || 0) + 1;
    state.unseenNewCount = 0;

    commitState("draw");
    showToast(
      isBonusRound
        ? `รอบพิเศษที่ ${nextRound}! เปลวไฟทองพ่นซองเงินรางวัลแล้ว`
        : `สุ่มรอบที่ ${nextRound} สำเร็จ (${picked.length} รายชื่อ)`,
      "success"
    );
  }

  function undoLastDraw() {
    if (!state.undoStack.length) {
      showToast("ไม่มีรอบล่าสุดให้ย้อนกลับ", "warning");
      return;
    }
    const snap = state.undoStack.pop();
    state.round = snap.round;
    state.stageMode = snap.stageMode;
    state.lastDrawSeqIds = snap.lastDrawSeqIds;
    state.entries = snap.entries;
    state.drawnQueue = snap.drawnQueue;
    state.lastDrawToken = (state.lastDrawToken || 0) + 1;
    commitState("undo");
    showToast("ย้อนกลับไปรอบก่อนหน้าแล้ว", "info");
  }

  function setStageIdle() {
    state.stageMode = "idle";
    commitState("idle");
  }

  function setBatchSize(size) {
    if (![1, 3, 5].includes(size)) return;
    state.batchSize = size;
    commitState("settings");
  }

  function setShowNamesGlobal(val, clearOverrides = false) {
    state.showNamesGlobal = Boolean(val);
    if (clearOverrides) {
      state.drawnQueue.forEach((q) => { q.nameVisibleOverride = null; });
    }
    commitState("privacy");
  }

  function toggleItemNameVisibility(queueNo) {
    const item = state.drawnQueue.find((q) => q.queueNo === queueNo);
    if (!item) return;
    const current = isNameVisibleForItem(item);
    item.nameVisibleOverride = !current;
    commitState("privacy");
  }

  function cycleQueueStatus(queueNo) {
    const item = state.drawnQueue.find((q) => q.queueNo === queueNo);
    if (!item) return;
    const order = ["calling", "delivered", "absent"];
    const nextIdx = (order.indexOf(item.status) + 1) % order.length;
    item.status = order[nextIdx];
    commitState("queue");
  }

  // --- VIEW 1: REGISTER HANDLERS ---
  function initRegisterView() {
    const numInput = $("reg-gift-number");
    const nameInput = $("reg-name");
    const groupInput = $("reg-group");
    const form = $("register-form");
    const feedback = $("reg-num-feedback-text");

    function showReceiptFor(entryId) {
      const entry = state.entries.find((e) => e.id === entryId);
      if (!entry) return;
      $("receipt-number").textContent = entry.number;
      $("receipt-name").textContent = entry.name;
      $("receipt-group").textContent = entry.group || "";
      form.hidden = true;
      $("reg-receipt-card").hidden = false;
      window.scrollTo(0, 0);
    }

    const lastId = sessionStorage.getItem(SESSION_RECEIPT_KEY);
    if (lastId) showReceiptFor(lastId);

    numInput.addEventListener("input", () => {
      numInput.value = numInput.value.replace(/\D/g, "").slice(0, 3);
      feedback.textContent = "รอสตาฟแจ้งหมายเลข แล้วกรอกที่นี่";
      $("reg-form-error").hidden = true;
    });

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const padded = padNum(numInput.value);
      const name = nameInput.value.trim();
      const group = groupInput.value;
      const errBox = $("reg-form-error");
      const errText = $("reg-form-error-text");
      if (!name || !group || !padded) {
        errText.textContent = !name ? "กรุณากรอกชื่อเล่น" : !group ? "กรุณาเลือกชั้นปี / กลุ่ม" : "กรุณากรอกหมายเลขที่ได้รับจากสตาฟ";
        errBox.hidden = false;
        (!name ? nameInput : !group ? groupInput : numInput).focus();
        return;
      }
      if (state.entries.some((e) => e.number === padded)) {
        errText.textContent = "หมายเลขนี้มีผู้ลงทะเบียนแล้ว กรุณาตรวจสอบกับสตาฟ";
        errBox.hidden = false;
        numInput.focus();
        return;
      }
      errBox.hidden = true;
      const entry = {
        id: "e-" + Date.now() + "-" + Math.floor(Math.random() * 100),
        number: padded, name, studentId: "", group, note: "",
        time: nowTimeStr(), timestamp: Date.now(), status: "waiting", isNew: true,
      };
      state.entries.unshift(entry);
      state.unseenNewCount = (state.unseenNewCount || 0) + 1;
      sessionStorage.setItem(SESSION_RECEIPT_KEY, entry.id);
      commitState("register");
      showReceiptFor(entry.id);
    });
  }

  // --- VIEW 2: CONSOLE HANDLERS ---
  function initConsoleView() {
    // Manual refresh
    $("console-refresh-btn").addEventListener("click", () => {
      const icon = $("console-refresh-icon");
      icon.classList.remove("spin-once");
      void icon.offsetWidth;
      icon.classList.add("spin-once");
      state.unseenNewCount = 0;
      saveStateRaw(state);
      reloadFromStorage(true);
    });

    // Open projector stage in new tab for dual-screen
    $("console-open-stage-btn").addEventListener("click", () => {
      const url = location.href.split("#")[0] + "#stage";
      const win = window.open(url, "_blank");
      if (!win) navigateTo("stage");
    });

    // Duplicate KPI card click filters table
    $("kpi-dup-btn").addEventListener("click", () => {
      currentFilter = "duplicate";
      renderRegistryTable();
      updateFilterChips();
    });

    // Arrival banner view button
    $("live-arrival-view-btn").addEventListener("click", () => {
      state.unseenNewCount = 0;
      currentFilter = "new";
      commitState("seen");
      updateFilterChips();
    });

    // Search
    $("registry-search").addEventListener("input", (ev) => {
      currentSearch = ev.target.value.trim().toLowerCase();
      renderRegistryTable();
    });

    // Filter chips
    document.querySelectorAll(".filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter;
        updateFilterChips();
        renderRegistryTable();
      });
    });

    // Simulate incoming entry
    $("btn-simulate-entry").addEventListener("click", () => {
      const used = new Set(state.entries.map((e) => e.number));
      let num;
      for (let i = 0; i < 40; i++) {
        const candidate = padNum(Math.floor(Math.random() * 199) + 1);
        if (!used.has(candidate)) {
          num = candidate;
          break;
        }
      }
      if (!num) num = padNum(Math.floor(Math.random() * 199) + 1);
      const profile = SIMULATED_NAMES[Math.floor(Math.random() * SIMULATED_NAMES.length)];
      const entry = {
        id: "e-" + Date.now(),
        number: num,
        name: profile.name,
        studentId: "",
        group: profile.group,
        note: "จำลองส่งแบบเรียลไทม์",
        time: nowTimeStr(),
        timestamp: Date.now(),
        status: used.has(num) ? "duplicate" : "waiting",
        isNew: true,
      };
      state.entries.unshift(entry);
      state.unseenNewCount = (state.unseenNewCount || 0) + 1;
      commitState("register");
      showToast(`มีรายชื่อใหม่เข้ามาระบบ: #${entry.number} ${entry.name}`, "info");
    });

    // Reset demo data
    $("btn-reset-demo").addEventListener("click", () => {
      if (!confirm("ต้องการรีเซ็ตข้อมูลตัวอย่างและคิวสุ่มทั้งหมดกลับค่าเริ่มต้นหรือไม่?")) return;
      state = createSeedState();
      sessionStorage.removeItem(SESSION_RECEIPT_KEY);
      commitState("reset");
      showToast("รีเซ็ตข้อมูลตัวอย่างเรียบร้อย", "info");
    });

    // Batch size buttons (1 / 3 / 5)
    document.querySelectorAll(".batch-btn").forEach((btn) => {
      btn.addEventListener("click", () => setBatchSize(Number(btn.dataset.batch)));
    });

    // Global name visibility toggle
    $("toggle-show-names").addEventListener("click", () => {
      setShowNamesGlobal(!state.showNamesGlobal, false);
    });
    $("btn-hide-all-names").addEventListener("click", () => {
      setShowNamesGlobal(false, true);
      showToast("ซ่อนชื่อทั้งหมดบนจอเวทีแล้ว (แสดงเฉพาะหมายเลข)", "info");
    });
    $("btn-show-all-names").addEventListener("click", () => {
      setShowNamesGlobal(true, true);
      showToast("เปิดแสดงชื่อทั้งหมดบนจอเวทีแล้ว", "success");
    });

    // No-duplicate toggle
    $("toggle-no-dup").addEventListener("click", () => {
      state.noDuplicates = !state.noDuplicates;
      commitState("settings");
    });

    // Draw controls
    $("btn-draw-now").addEventListener("click", () => triggerDraw(false));
    $("btn-draw-bonus").addEventListener("click", () => triggerDraw(true));
    $("btn-stage-idle").addEventListener("click", () => setStageIdle());
    $("btn-undo-draw").addEventListener("click", () => undoLastDraw());

    // Queue sort toggle
    $("btn-queue-sort").addEventListener("click", () => {
      queueSortDesc = !queueSortDesc;
      $("queue-sort-label").textContent = queueSortDesc ? "ล่าสุดก่อน" : "คิวแรก → หลัง";
      renderQueueList();
    });

    // CSV export
    $("btn-export-csv").addEventListener("click", () => {
      const header = ["คิวที่", "รอบที่", "ประเภท", "หมายเลขของขวัญ", "ชื่อผู้เข้าร่วม", "กลุ่ม", "เวลา", "สถานะ"];
      const rows = [...state.drawnQueue]
        .sort((a, b) => a.queueNo - b.queueNo)
        .map((q) => [
          q.queueNo,
          q.round,
          q.isBonus ? "รอบพิเศษ" : "ของขวัญ",
          "#" + q.number,
          `"${(q.name || "").replace(/"/g, '""')}"`,
          q.group,
          q.time,
          q.status === "delivered" ? "แจกแล้ว" : q.status === "absent" ? "ไม่อยู่ในห้อง" : "กำลังเรียก",
        ]);
      const csv = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gift-draw-queue.csv";
      a.click();
      URL.revokeObjectURL(url);
      showToast("ดาวน์โหลดไฟล์ CSV คิวแจกของขวัญแล้ว", "success");
    });

    // Edit modal handlers
    $("edit-modal-close").addEventListener("click", closeEditModal);
    $("edit-cancel-btn").addEventListener("click", closeEditModal);
    $("edit-form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const id = $("edit-entry-id").value;
      const entry = state.entries.find((e) => e.id === id);
      if (!entry) return;
      entry.number = padNum($("edit-number").value) || entry.number;
      entry.name = $("edit-name").value.trim() || entry.name;
      entry.group = $("edit-group").value;
      entry.status = $("edit-status").value;
      entry.note = $("edit-note").value.trim();

      // Sync name/number into queue if already drawn
      state.drawnQueue.forEach((q) => {
        if (q.entryId === entry.id) {
          q.number = entry.number;
          q.name = entry.name;
          q.group = entry.group;
        }
      });

      closeEditModal();
      commitState("edit");
      showToast("บันทึกการแก้ไขเรียบร้อย", "success");
    });

    // Sync timer text tick
    setInterval(() => {
      const el = $("console-sync-text");
      if (!el) return;
      const sec = Math.max(0, Math.floor((Date.now() - state.lastSyncedAt) / 1000));
      el.textContent =
        sec < 2
          ? "Real-time Sync ปกติ · อัปเดตเมื่อสักครู่"
          : `Real-time Sync ปกติ · อัปเดตเมื่อ ${sec} วิที่แล้ว`;
    }, 1000);
  }

  function updateFilterChips() {
    document.querySelectorAll(".filter-chip").forEach((btn) => {
      const f = btn.dataset.filter;
      const active = f === currentFilter;
      if (f === "duplicate") {
        btn.className = active
          ? "filter-chip px-md py-xs rounded-full bg-accent-gold text-on-accent-gold font-label text-label-md ring-2 ring-accent-gold/40"
          : "filter-chip px-md py-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md";
      } else {
        btn.className = active
          ? "filter-chip px-md py-xs rounded-full bg-primary text-on-primary font-label text-label-md"
          : "filter-chip px-md py-xs rounded-full bg-light-surface-subtle text-light-on-surface-muted font-label text-label-md hover:bg-light-surface";
      }
    });
  }

  function openEditModal(entryId) {
    const entry = state.entries.find((e) => e.id === entryId);
    if (!entry) return;
    $("edit-entry-id").value = entry.id;
    $("edit-number").value = entry.number;
    $("edit-name").value = entry.name;
    $("edit-group").value = entry.group;
    $("edit-status").value = entry.status;
    $("edit-note").value = entry.note || "";
    $("edit-modal").hidden = false;
  }

  function closeEditModal() {
    $("edit-modal").hidden = true;
  }

  function renderConsole() {
    const total = state.entries.length;
    const waiting = state.entries.filter((e) => e.status === "waiting").length;
    const drawn = state.entries.filter((e) => e.status === "drawn").length;
    const dup = state.entries.filter((e) => e.status === "duplicate").length;
    const pct = total > 0 ? Math.round((drawn / total) * 100) : 0;

    $("kpi-total").textContent = `${total} คน`;
    $("kpi-waiting").textContent = `${waiting} หมายเลข`;
    $("kpi-drawn").textContent = `${drawn} หมายเลข`;
    $("kpi-progress-pct").textContent = `${pct}%`;
    $("kpi-progress-bar").style.width = `${pct}%`;
    $("kpi-duplicates").textContent = `${dup} รายการ`;

    const newBadge = $("kpi-new-badge");
    const newCount = state.unseenNewCount || 0;
    newBadge.textContent = `+${newCount} ใหม่`;
    newBadge.hidden = newCount === 0;

    const banner = $("live-arrival-banner");
    if (newCount > 0) {
      banner.hidden = false;
      $("live-arrival-text").textContent = `มีผู้ส่งรายชื่อเข้ามาใหม่ ${newCount} คน`;
    } else {
      banner.hidden = true;
    }

    // Batch size segmented control
    document.querySelectorAll(".batch-btn").forEach((btn) => {
      const active = Number(btn.dataset.batch) === state.batchSize;
      btn.className = active
        ? "batch-btn px-md py-xs rounded-full bg-primary text-on-primary font-label text-label-md transition-colors shadow-sm"
        : "batch-btn px-md py-xs rounded-full text-light-on-surface-muted font-label text-label-md hover:text-light-on-surface transition-colors";
    });

    // Show/hide names toggle
    const nameSwitch = $("toggle-show-names");
    nameSwitch.setAttribute("aria-checked", String(state.showNamesGlobal));
    nameSwitch.className = state.showNamesGlobal
      ? "w-12 h-7 rounded-full bg-primary p-xs flex items-center justify-end transition-colors shrink-0"
      : "w-12 h-7 rounded-full bg-light-outline p-xs flex items-center justify-start transition-colors shrink-0";
    $("toggle-name-icon").textContent = state.showNamesGlobal ? "visibility" : "visibility_off";
    $("toggle-name-icon").className = state.showNamesGlobal
      ? "material-symbols-outlined text-title-lg text-primary"
      : "material-symbols-outlined text-title-lg text-light-on-surface-muted";
    $("toggle-name-desc").textContent = state.showNamesGlobal
      ? "บนจอตอนนี้: แสดงหมายเลข + ลำดับแจก + ชื่อ"
      : "บนจอตอนนี้: ซ่อนชื่อ (แสดงเฉพาะหมายเลข)";

    // No-dup toggle
    const nodupSwitch = $("toggle-no-dup");
    nodupSwitch.setAttribute("aria-checked", String(state.noDuplicates));
    nodupSwitch.className = state.noDuplicates
      ? "w-12 h-7 rounded-full bg-success p-xs flex items-center justify-end transition-colors shrink-0"
      : "w-12 h-7 rounded-full bg-light-outline p-xs flex items-center justify-start transition-colors shrink-0";

    // Bonus countdown
    const rem = getRoundsUntilBonus();
    const progPct = ((state.bonusInterval - rem) / state.bonusInterval) * 100;
    $("bonus-countdown-pill").textContent =
      rem === state.bonusInterval && state.stageMode === "bonus"
        ? "รอบพิเศษทำงานอยู่!"
        : `อีก ${rem} รอบ`;
    $("bonus-progress-bar").style.width = `${Math.max(8, progPct)}%`;

    // Round card
    $("console-round-heading").textContent =
      state.stageMode === "idle"
        ? `พักหน้าจอ · พร้อมสุ่มรอบที่ ${state.round + 1}`
        : `รอบที่ ${state.round} · พร้อมสุ่มรอบที่ ${state.round + 1}`;
    $("btn-draw-now-label").textContent = `จุดเปลวไฟสุ่ม ${state.batchSize} รายชื่อ`;
    $("btn-undo-draw").disabled = state.undoStack.length === 0;

    renderRegistryTable();
    renderQueueList();
  }

  function renderRegistryTable() {
    const tbody = $("registry-tbody");
    const filtered = state.entries.filter((e) => {
      if (currentFilter === "new" && !e.isNew) return false;
      if (currentFilter === "waiting" && e.status !== "waiting") return false;
      if (currentFilter === "drawn" && e.status !== "drawn") return false;
      if (currentFilter === "duplicate" && e.status !== "duplicate") return false;
      if (currentSearch) {
        const hay = `${e.number} ${e.name} ${e.group} ${e.note || ""}`.toLowerCase();
        if (!hay.includes(currentSearch)) return false;
      }
      return true;
    });

    $("registry-count-label").textContent = `แสดง ${filtered.length} จาก ${state.entries.length}`;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="px-lg py-2xl text-center font-body text-body-md text-light-on-surface-muted">ไม่พบรายชื่อที่ตรงเงื่อนไข</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((e) => {
        const rowBg = e.isNew && e.status !== "duplicate" ? "bg-primary-tint/75" : "";
        const numBadge =
          e.status === "duplicate"
            ? "bg-warning-container text-on-warning-container"
            : e.status === "drawn"
            ? "bg-light-surface-subtle text-light-on-surface"
            : "bg-light-surface-card border border-primary-container text-on-primary-container";
        const statusPill =
          e.status === "duplicate"
            ? `<span class="inline-flex items-center px-sm py-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">เลขซ้ำต้องตรวจ</span>`
            : e.status === "drawn"
            ? `<span class="inline-flex items-center px-sm py-xs rounded-full bg-success-container text-on-success-container font-label text-label-sm">สุ่มแล้ว</span>`
            : `<span class="inline-flex items-center px-sm py-xs rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">รอสุ่ม</span>`;
        const newTag = e.isNew
          ? `<span class="px-sm py-xs rounded-full bg-primary text-on-primary font-label text-label-sm">ใหม่</span>`
          : "";

        return `
          <tr class="${rowBg} hover:bg-light-surface-subtle/60 transition-colors">
            <td class="px-md py-sm">
              <span class="inline-flex items-center px-sm py-xs rounded-sm font-label text-label-lg tabular-nums ${numBadge}">#${escapeHtml(e.number)}</span>
            </td>
            <td class="px-md py-sm">
              <div class="flex flex-wrap items-center gap-xs">
                <span class="font-body text-body-md text-light-on-surface font-semibold">${escapeHtml(e.name)}</span>
                ${newTag}
              </div>
              ${e.note ? `<span class="block font-label text-label-sm text-light-on-surface-muted">${escapeHtml(e.note)}</span>` : ""}
            </td>
            <td class="px-md py-sm">
              <span class="px-sm py-xs rounded-sm bg-light-surface-subtle font-label text-label-sm text-light-on-surface-muted whitespace-nowrap">${escapeHtml(e.group)}</span>
            </td>
            <td class="px-md py-sm font-body text-body-md text-light-on-surface-muted tabular-nums whitespace-nowrap">${escapeHtml(e.time)}</td>
            <td class="px-md py-sm whitespace-nowrap">${statusPill}</td>
            <td class="px-md py-sm text-right whitespace-nowrap">
              <div class="inline-flex items-center gap-xs">
                <button type="button" data-action="edit" data-id="${escapeHtml(e.id)}" aria-label="แก้ไข" class="p-xs rounded-sm text-light-on-surface-muted hover:bg-light-surface-card hover:text-primary">
                  <span class="material-symbols-outlined text-title-md">edit</span>
                </button>
                <button type="button" data-action="delete" data-id="${escapeHtml(e.id)}" aria-label="ลบ" class="p-xs rounded-sm text-light-on-surface-muted hover:bg-error-container hover:text-error">
                  <span class="material-symbols-outlined text-title-md">delete</span>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll("[data-action='edit']").forEach((btn) => {
      btn.addEventListener("click", () => openEditModal(btn.dataset.id));
    });
    tbody.querySelectorAll("[data-action='delete']").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = state.entries.find((e) => e.id === btn.dataset.id);
        if (!entry) return;
        if (!confirm(`ลบหมายเลข #${entry.number} (${entry.name}) ออกจากรายชื่อหรือไม่?`)) return;
        state.entries = state.entries.filter((e) => e.id !== btn.dataset.id);
        commitState("delete");
        showToast("ลบรายชื่อเรียบร้อย", "info");
      });
    });
  }

  function renderQueueList() {
    const container = $("queue-list");
    $("queue-summary-label").textContent = `ทั้งหมด ${state.drawnQueue.length} คิว · เรียงตามลำดับการแจก`;

    if (state.drawnQueue.length === 0) {
      container.innerHTML = `<p class="py-xl text-center font-body text-body-md text-light-on-surface-muted">ยังไม่มีรายชื่อที่สุ่มออก — กด “จุดเปลวไฟสุ่ม” เพื่อเริ่มคิวแรก</p>`;
      return;
    }

    const items = [...state.drawnQueue].sort((a, b) =>
      queueSortDesc ? b.queueNo - a.queueNo : a.queueNo - b.queueNo
    );

    container.innerHTML = items
      .map((q) => {
        const visible = isNameVisibleForItem(q);
        const statusCls =
          q.status === "delivered"
            ? "bg-success-container text-on-success-container"
            : q.status === "absent"
            ? "bg-warning-container text-on-warning-container"
            : "bg-primary-tint text-on-primary-container";
        const statusLabel =
          q.status === "delivered" ? "แจกแล้ว" : q.status === "absent" ? "ไม่อยู่ในห้อง" : "กำลังเรียก";
        const numCls = q.isBonus
          ? "bg-gold-container text-on-gold-container border border-accent-gold"
          : "bg-primary-tint text-on-primary-container";

        return `
          <div class="py-sm flex items-center justify-between gap-sm">
            <div class="flex items-center gap-sm min-w-0">
              <span class="shrink-0 w-14 text-center px-xs py-xs rounded-sm bg-light-surface-subtle text-light-on-surface-muted font-label text-label-sm tabular-nums">คิว ${q.queueNo}</span>
              <span class="shrink-0 px-sm py-xs rounded-sm font-label text-label-md tabular-nums ${numCls}">#${escapeHtml(q.number)}</span>
              <div class="flex flex-col min-w-0">
                <div class="flex items-center gap-xs">
                  <span class="font-body text-body-md text-light-on-surface font-semibold truncate">${escapeHtml(q.name)}</span>
                  ${q.isBonus ? `<span class="px-xs rounded bg-accent-gold text-on-accent-gold font-label text-[11px]">พิเศษ</span>` : ""}
                </div>
                <span class="font-label text-label-sm text-light-on-surface-muted tabular-nums">รอบ ${q.round} · ${escapeHtml(q.time)} · ${visible ? "แสดงชื่อบนจอ" : "ซ่อนชื่ออยู่"}</span>
              </div>
            </div>

            <div class="flex items-center gap-xs shrink-0">
              <button type="button" data-eye-q="${q.queueNo}" title="${visible ? "ซ่อนชื่อรายการนี้บนจอ" : "เปิดชื่อรายการนี้บนจอ"}"
                class="p-xs rounded-sm border ${visible ? "border-primary-container bg-primary-tint text-primary" : "border-light-outline-subtle bg-light-surface-subtle text-light-on-surface-muted"} hover:opacity-85">
                <span class="material-symbols-outlined text-title-md">${visible ? "visibility" : "visibility_off"}</span>
              </button>
              <button type="button" data-status-q="${q.queueNo}" title="คลิกเพื่อสลับสถานะการแจก"
                class="px-sm py-xs rounded-full font-label text-label-sm whitespace-nowrap ${statusCls} hover:opacity-85">
                ${statusLabel}
              </button>
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-eye-q]").forEach((btn) => {
      btn.addEventListener("click", () => toggleItemNameVisibility(Number(btn.dataset.eyeQ)));
    });
    container.querySelectorAll("[data-status-q]").forEach((btn) => {
      btn.addEventListener("click", () => cycleQueueStatus(Number(btn.dataset.statusQ)));
    });
  }

  // --- VIEW 3: GOBLET OF FIRE PROJECTOR STAGE ---
  function initStageView() {
    $("stage-refresh-btn").addEventListener("click", () => {
      const icon = $("stage-refresh-icon");
      icon.classList.remove("spin-once");
      void icon.offsetWidth;
      icon.classList.add("spin-once");
      reloadFromStorage(true);
    });

    $("stage-name-toggle-btn").addEventListener("click", () => {
      setShowNamesGlobal(!state.showNamesGlobal, false);
    });

    $("stage-idle-prompt").addEventListener("click", () => triggerDraw(false));
    $("stage-bonus-badge-btn").addEventListener("click", () => triggerDraw(true));

    document.querySelectorAll(".stage-batch-btn").forEach((btn) => {
      btn.addEventListener("click", () => setBatchSize(Number(btn.dataset.stageBatch)));
    });

    // QR Modal
    $("stage-qr-btn").addEventListener("click", () => ($("qr-modal").hidden = false));
    $("qr-modal-close").addEventListener("click", () => ($("qr-modal").hidden = true));
    $("qr-modal").addEventListener("click", (ev) => {
      if (ev.target === $("qr-modal")) $("qr-modal").hidden = true;
    });

    // Keyboard shortcuts when viewing stage
    document.addEventListener("keydown", (ev) => {
      if (getActiveView() !== "stage") return;
      if (ev.target.matches("input, textarea, select")) return;
      if (ev.code === "Space") {
        ev.preventDefault();
        triggerDraw(false);
      } else if (ev.key.toLowerCase() === "v") {
        setShowNamesGlobal(!state.showNamesGlobal, false);
      } else if (ev.key.toLowerCase() === "i") {
        setStageIdle();
      } else if (ev.key.toLowerCase() === "b") {
        triggerDraw(true);
      } else if (ev.key.toLowerCase() === "h") {
        document.body.classList.toggle("hud-hidden");
      }
    });
  }

  function renderStage(animateEjection = false) {
    const mode = state.stageMode || "idle";
    $("stage-bg-idle").classList.toggle("is-active", mode === "idle");
    $("stage-bg-draw").classList.toggle("is-active", mode === "draw");
    $("stage-bg-bonus").classList.toggle("is-active", mode === "bonus");

    const total = state.entries.length;
    const drawn = state.entries.filter((e) => e.status === "drawn").length;
    const waiting = state.entries.filter((e) => e.status === "waiting").length;
    const pct = total > 0 ? Math.round((drawn / total) * 100) : 0;

    $("stage-live-count").textContent = `รายชื่อสดพร้อมสุ่ม · ${waiting} คน`;
    $("stage-round-text").textContent = `รอบที่ ${state.round}`;
    $("stage-progress-text").textContent = `${drawn} / ${total}`;
    $("stage-progress-bar").style.width = `${pct}%`;

    const isBonus = mode === "bonus";
    $("stage-bonus-banner").hidden = !isBonus;
    $("stage-round-dot").className = isBonus ? "w-2 h-2 rounded-full bg-accent-gold" : "w-2 h-2 rounded-full bg-primary";
    $("stage-round-pill").classList.toggle("border-accent-gold", isBonus);
    $("stage-progress-bar").className = isBonus
      ? "h-full rounded-full bg-accent-gold transition-all duration-500"
      : "h-full rounded-full bg-primary transition-all duration-500";
    $("stage-fire-icon-wrap").className = isBonus
      ? "flex items-center justify-center w-8 h-8 rounded-full bg-accent-gold/25 text-accent-gold"
      : "flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 text-primary";

    // Name privacy button
    $("stage-name-toggle-icon").textContent = state.showNamesGlobal ? "visibility" : "visibility_off";
    $("stage-name-toggle-icon").className = state.showNamesGlobal
      ? "material-symbols-outlined text-title-md text-success"
      : "material-symbols-outlined text-title-md text-accent-gold";
    $("stage-name-toggle-label").textContent = state.showNamesGlobal ? "เปิดแสดงชื่ออยู่" : "ซ่อนชื่ออยู่";

    // Batch mode pills
    document.querySelectorAll(".stage-batch-btn").forEach((btn) => {
      const active = Number(btn.dataset.stageBatch) === state.batchSize;
      btn.className = active
        ? "stage-batch-btn px-sm py-xs rounded-full bg-primary text-on-primary font-label text-label-sm"
        : "stage-batch-btn px-sm py-xs rounded-full text-dark-on-surface-muted font-label text-label-sm hover:text-dark-on-surface";
    });

    // Bonus badge
    const rem = getRoundsUntilBonus();
    $("stage-bonus-badge-text").textContent = isBonus
      ? "เปลวไฟทองทำงาน · ซองเงินรางวัลพิเศษ"
      : `อีก ${rem} รอบ → เปลวไฟทอง · ซองเงินรางวัลพิเศษ`;

    // Idle vs Draw vs Bonus centerpiece
    const idlePrompt = $("stage-idle-prompt");
    const slipsContainer = $("stage-slips-container");
    const trailsSvg = $("stage-trails-svg");

    const shouldAnimate = animateEjection || state.lastDrawToken !== lastRenderedDrawToken;

    if (mode === "idle") {
      idlePrompt.hidden = false;
      $("stage-idle-prompt-text").textContent = `พร้อมสุ่มทีละ ${state.batchSize} รายชื่อ · กด Space หรือคลิกเพื่อจุดเปลวไฟ`;
      slipsContainer.innerHTML = "";
      trailsSvg.innerHTML = "";
    } else {
      idlePrompt.hidden = true;
      const activeItems = state.lastDrawSeqIds
        .map((qNo) => state.drawnQueue.find((q) => q.queueNo === qNo))
        .filter(Boolean)
        .sort((a, b) => a.queueNo - b.queueNo);

      if (shouldAnimate && getActiveView() === "stage") {
        triggerFlashAndBurst(isBonus);
      }

      if (isBonus && activeItems.length > 0) {
        renderBonusEnvelope(activeItems[0], shouldAnimate, trailsSvg, slipsContainer);
      } else {
        renderParchmentSlips(activeItems, shouldAnimate, trailsSvg, slipsContainer);
      }
    }

    lastRenderedDrawToken = state.lastDrawToken;

    // Recent ordered queue strip in bottom dock
    const recentWrap = $("stage-recent-chips");
    const recent = [...state.drawnQueue].sort((a, b) => b.queueNo - a.queueNo).slice(0, 5).reverse();
    if (recent.length === 0) {
      recentWrap.innerHTML = `<span class="font-label text-label-sm text-dark-on-surface-muted">—</span>`;
    } else {
      recentWrap.innerHTML = recent
        .map((q) => {
          const badge = q.isBonus
            ? "bg-accent-gold text-on-accent-gold"
            : "bg-warning-container border border-accent-gold text-light-on-surface";
          return `<span class="font-label text-label-sm px-sm py-xs rounded-sm tabular-nums ${badge}">#${q.queueNo}: #${escapeHtml(q.number)}</span>`;
        })
        .join(`<span class="text-dark-on-surface-muted font-label text-label-sm">→</span>`);
    }
  }

  function renderBonusEnvelope(item, animate, trailsSvg, container) {
    trailsSvg.innerHTML = `
      <path class="trail-path ${animate ? "animate" : ""}" d="M600 410 Q 600 220 600 90" stroke="#E5A930" stroke-width="4" opacity="0.92"></path>
      <path class="trail-path ${animate ? "animate" : ""}" d="M600 410 Q 520 230 555 110" stroke="#FFF4DA" stroke-width="2" stroke-dasharray="6 6" opacity="0.7"></path>
      <path class="trail-path ${animate ? "animate" : ""}" d="M600 410 Q 680 230 645 110" stroke="#FFF4DA" stroke-width="2" stroke-dasharray="6 6" opacity="0.7"></path>
    `;

    const visible = isNameVisibleForItem(item);
    container.innerHTML = `
      <article data-slip-q="${item.queueNo}" class="bonus-envelope ${animate ? "is-ejecting" : ""} cursor-pointer relative w-full max-w-[400px] bg-gold-container border-2 border-accent-gold rounded-xl overflow-hidden shadow-2xl ring-4 ring-accent-gold/40">
        <div class="bg-accent-gold px-lg py-sm flex items-center justify-between gap-md">
          <div class="flex items-center gap-sm text-on-accent-gold">
            <span class="material-symbols-outlined text-title-md" style="font-variation-settings:'FILL' 1;">mail</span>
            <span class="font-label text-label-lg">ซองเงินรางวัล · คิวรวม #${item.queueNo}</span>
          </div>
          <span class="font-label text-label-md px-md py-xs rounded-full bg-on-accent-gold text-accent-gold">${escapeHtml(item.group)}</span>
        </div>
        <div class="px-xl py-xl flex flex-col items-center text-center gap-sm bg-warning-container">
          <p class="font-stage text-stage-hero text-light-on-surface tabular-nums">#${escapeHtml(item.number)}</p>
          ${visible
            ? `<h2 class="name-reveal-anim font-headline text-headline-lg text-light-on-surface text-balance">${escapeHtml(item.name)}</h2>`
            : `<div class="inline-flex items-center gap-xs px-lg py-sm rounded-full bg-dark-surface/10 border border-accent-gold/60 text-on-warning-container font-label text-label-md">
                 <span class="material-symbols-outlined text-title-md">lock</span>
                 <span>ซ่อนชื่อ · คลิกหรือเปิดจากแผงควบคุม</span>
               </div>`
          }
          <div class="mt-xs inline-flex items-center gap-xs px-md py-xs rounded-full bg-gold-container border border-accent-gold text-on-gold-container">
            <span class="material-symbols-outlined text-label-lg" style="font-variation-settings:'FILL' 1;">workspace_premium</span>
            <span class="font-label text-label-md">ผู้โชคดีประจำรอบพิเศษ</span>
          </div>
        </div>
      </article>
    `;
    bindSlipClick(container);
  }

  function renderParchmentSlips(items, animate, trailsSvg, container) {
    const n = items.length;
    if (n === 0) {
      trailsSvg.innerHTML = "";
      container.innerHTML = "";
      return;
    }

    // Arc targets for SVG trails
    const targets =
      n === 1
        ? [{ x: 600, y: 110, color: "#E5A930", w: 3 }]
        : n === 3
        ? [
            { x: 260, y: 155, color: "#38BDF8", w: 2.5 },
            { x: 600, y: 100, color: "#E5A930", w: 3.5 },
            { x: 940, y: 155, color: "#38BDF8", w: 2.5 },
          ]
        : [
            { x: 140, y: 175, color: "#38BDF8", w: 2 },
            { x: 370, y: 130, color: "#E5A930", w: 2.5 },
            { x: 600, y: 95, color: "#E5A930", w: 3.5 },
            { x: 830, y: 130, color: "#E5A930", w: 2.5 },
            { x: 1060, y: 175, color: "#38BDF8", w: 2 },
          ];

    trailsSvg.innerHTML = targets
      .map(
        (t) =>
          `<path class="trail-path ${animate ? "animate" : ""}" d="M600 410 Q ${(600 + t.x) / 2} ${t.y + 110} ${t.x} ${t.y}" stroke="${t.color}" stroke-width="${t.w}" stroke-dasharray="${animate ? "600" : "6 6"}" opacity="0.82"></path>`
      )
      .join("");

    const gridCls =
      n === 1
        ? "flex justify-center"
        : n === 3
        ? "grid grid-cols-1 md:grid-cols-3 gap-xl max-w-[1060px] w-full items-start"
        : "grid grid-cols-2 lg:grid-cols-5 gap-md lg:gap-lg max-w-[1320px] w-full items-start";

    const cardsHtml = items
      .map((item, idx) => {
        const orderNo = idx + 1;
        const visible = isNameVisibleForItem(item);
        const mid = (n - 1) / 2;
        const dist = idx - mid;
        const isCenter = n === 1 || Math.abs(dist) < 0.1;

        const rotDeg = n === 1 ? 0 : dist * (n === 5 ? 1.8 : 2.2);
        const mtClass =
          n === 1 ? "" :
          n === 3 ? (isCenter ? "" : "md:mt-xl") :
          Math.abs(dist) === 2 ? "lg:mt-2xl" : Math.abs(dist) === 1 ? "lg:mt-lg" : "";
        const ejectX = Math.round(-dist * 110) + "px";
        const delayMs = idx * 140 + "ms";
        const finalScale = isCenter && n > 1 ? 1.05 : 1;

        const numClass =
          n === 1
            ? "font-stage text-stage-hero text-light-on-surface tabular-nums"
            : n === 3
            ? "font-stage text-stage-number text-light-on-surface tabular-nums"
            : "font-display text-display-lg text-light-on-surface tabular-nums";

        const padClass = n === 1 ? "px-2xl py-xl w-full max-w-[440px]" : n === 3 ? "px-xl py-xl" : "px-lg py-lg";

        return `
          <article data-slip-q="${item.queueNo}"
            style="--final-rot:${rotDeg}deg; --final-scale:${finalScale}; --eject-x:${ejectX}; --eject-rot-start:${-rotDeg * 2}deg; --eject-delay:${delayMs};"
            class="parchment-slip ${animate ? "is-ejecting" : ""} ${mtClass} ${padClass} cursor-pointer border-2 ${isCenter ? "border-accent-gold ring-4 ring-accent-gold/35 z-10" : "border-accent-gold/85"} rounded-xl flex flex-col items-center text-center gap-sm">
            <!-- Sequential Handoff Order Ribbon -->
            <div class="w-full flex items-center justify-between gap-xs">
              <span class="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-dark-surface text-dark-on-surface font-label text-label-sm tabular-nums">
                ลำดับที่ ${orderNo}
              </span>
              <span class="font-label text-label-sm text-on-gold-container tabular-nums">คิว #${item.queueNo}</span>
            </div>

            <p class="${numClass}">#${escapeHtml(item.number)}</p>

            ${visible
              ? `<div class="name-reveal-anim flex flex-col items-center gap-xs w-full">
                   <h2 class="font-headline ${n === 1 ? "text-headline-lg" : n === 3 ? "text-headline-md" : "text-title-md"} text-light-on-surface text-balance leading-snug">
                     ${escapeHtml(item.name)}
                   </h2>
                   <span class="px-sm py-xs rounded-full bg-gold-container text-on-gold-container font-label text-label-sm">
                     ${escapeHtml(item.group)}
                   </span>
                 </div>`
              : `<div class="w-full flex flex-col items-center gap-xs pt-xs">
                   <div class="w-full inline-flex items-center justify-center gap-xs px-md py-sm rounded-lg bg-dark-surface/10 border border-dashed border-accent-gold/70 text-on-warning-container font-label text-label-sm">
                     <span class="material-symbols-outlined text-label-lg">visibility_off</span>
                     <span>ซ่อนชื่อ (รอผู้ควบคุมเปิด)</span>
                   </div>
                 </div>`
            }
          </article>
        `;
      })
      .join("");

    container.innerHTML = `<div class="${gridCls}">${cardsHtml}</div>`;
    bindSlipClick(container);
  }

  function bindSlipClick(container) {
    container.querySelectorAll("[data-slip-q]").forEach((card) => {
      card.addEventListener("click", () => {
        toggleItemNameVisibility(Number(card.dataset.slipQ));
      });
    });
  }

  // --- Ember Spark Particles Canvas ---
  let emberCtx = null;
  let embers = [];
  let emberAnimStarted = false;

  function initEmbers() {
    const canvas = $("ember-canvas");
    if (!canvas) return;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    if (!emberAnimStarted) {
      window.addEventListener("resize", resize);
      emberCtx = canvas.getContext("2d");
      for (let i = 0; i < 42; i++) {
        embers.push(makeEmber(canvas.width, canvas.height, false));
      }
      emberAnimStarted = true;
      requestAnimationFrame(tickEmbers);
    }
  }

  function makeEmber(w, h, burst = false) {
    const isGold = state.stageMode === "bonus" || Math.random() < 0.35;
    return {
      x: w * 0.5 + (Math.random() - 0.5) * (burst ? 160 : 420),
      y: burst ? h * 0.68 : h * (0.35 + Math.random() * 0.65),
      vx: (Math.random() - 0.5) * (burst ? 7.5 : 0.7),
      vy: -(burst ? 4 + Math.random() * 6 : 0.6 + Math.random() * 1.4),
      r: burst ? 2.2 + Math.random() * 3.2 : 1.4 + Math.random() * 2.2,
      life: burst ? 48 + Math.random() * 36 : 100 + Math.random() * 160,
      maxLife: burst ? 84 : 260,
      color: isGold ? "229,169,48" : "56,189,248",
      burst,
    };
  }

  function triggerFlashAndBurst(isBonus) {
    const flash = $("goblet-flash");
    if (flash) {
      flash.classList.toggle("is-bonus", isBonus);
      flash.classList.remove("animate");
      void flash.offsetWidth;
      flash.classList.add("animate");
    }
    const canvas = $("ember-canvas");
    if (canvas) {
      for (let i = 0; i < 56; i++) {
        embers.push(makeEmber(canvas.width, canvas.height, true));
      }
    }
  }

  function tickEmbers() {
    const canvas = $("ember-canvas");
    if (canvas && emberCtx && getActiveView() === "stage") {
      const w = canvas.width;
      const h = canvas.height;
      emberCtx.clearRect(0, 0, w, h);
      for (let i = embers.length - 1; i >= 0; i--) {
        const p = embers[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1;
        const alpha = Math.max(0, Math.min(1, p.life / (p.burst ? 50 : 90)));
        emberCtx.beginPath();
        emberCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        emberCtx.fillStyle = `rgba(${p.color}, ${alpha * 0.85})`;
        emberCtx.fill();
        if (p.life <= 0 || p.y < -20) {
          if (p.burst) {
            embers.splice(i, 1);
          } else {
            embers[i] = makeEmber(w, h, false);
            embers[i].y = h * 0.85 + Math.random() * 80;
          }
        }
      }
    }
    requestAnimationFrame(tickEmbers);
  }

  function renderAll(animateStage = false) {
    applyI18n();
    renderConsole();
    if (getActiveView() === "stage") {
      renderStage(animateStage);
    }
  }

  // --- Boot ---
  initRegisterView();
  initConsoleView();
  initStageView();
  renderAll(false);
  applyView(getActiveView());
})();
