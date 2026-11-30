(() => {
  const JUNCTION_LAT = 12.971599;
  const JUNCTION_LNG = 77.594656;
  const EARTH_RADIUS_M = 6371000;
  const PAST_CLEAR_DISTANCE_M = -215;

  const ROAD_RULES_CUES = [
    {
      title: "SAFE DRIVING & AWARENESS",
      tip: "Keep a safe speed, signal early, watch for two-wheelers & pedestrians, and never use a phone while driving.",
      voice:
        "Every road user has a role in keeping the road safe. Drivers should travel at a safe speed, follow signs and lane markings, leave enough space to stop, and check mirrors and signal before turning or changing lanes. Watch for pedestrians, cyclists, and two-wheelers. Don’t use a phone while driving, drive under the influence, or overtake where it’s unsafe."
    },
    {
      title: "SIGNALS & PEDESTRIAN CROSSINGS",
      tip: "Stop before the stop line on red, prepare to stop on yellow, and yield to pedestrians at crossings.",
      voice:
        "At a traffic light, red means stop before the stop line. Yellow means prepare to stop if it’s safe; don’t speed up to beat the light. Green means proceed only when the way is clear—check for people still crossing and follow any directions from a traffic officer. At crossings, give pedestrians time and space to cross."
    },
    {
      title: "EMERGENCY VEHICLE PRIORITY",
      tip: "Stay calm, signal, and pull safely aside for emergency vehicles—never jump a red light into the junction.",
      voice:
        "When an ambulance with its emergency lights or siren on approaches, stay calm. Check around you, signal, and move safely toward the side to leave it a clear path. Don’t block it, follow closely behind it, or make a sudden or dangerous move. Never enter an intersection against a red light to make room; wait until it’s safe and follow the traffic officer’s instructions."
    },
    {
      title: "GEAR, READINESS & MINDSET",
      tip: "Buckle up or wear a helmet, obey speed limits & police signals, and drive predictably.",
      voice:
        "Wear a seat belt in a car and a helmet on a two-wheeler. Follow posted speed limits, keep your vehicle in safe condition, and obey police directions, signs, and road markings. Safe driving means being predictable, patient, and alert."
    }
  ];

  const $ = (id) => document.getElementById(id);

  const els = {
    headerSimBadge: $("headerSimBadge"),
    statusBanner: $("statusBanner"),
    statusTitle: $("statusTitle"),
    statusDesc: $("statusDesc"),
    statusDriverAlert: $("statusDriverAlert"),
    canvas: $("roadCanvas"),
    startOverlay: $("startOverlay"),
    completeOverlay: $("completeOverlay"),
    completeSub: $("completeSub"),
    overlayStartBtn: $("overlayStartBtn"),
    runAgainBtn: $("runAgainBtn"),
    resetFromCompleteBtn: $("resetFromCompleteBtn"),
    startBtn: $("startBtn"),
    pauseBtn: $("pauseBtn"),
    resumeBtn: $("resumeBtn"),
    resetBtn: $("resetBtn"),
    vehicleSelect: $("vehicleSelect"),
    speedRange: $("speedRange"),
    speedVal: $("speedVal"),
    distanceRange: $("distanceRange"),
    distanceVal: $("distanceVal"),
    demoScaleRange: $("demoScaleRange"),
    demoScaleVal: $("demoScaleVal"),
    masterSoundToggle: $("masterSoundToggle"),
    sirenToggle: $("sirenToggle"),
    buzzerToggle: $("buzzerToggle"),
    voiceToggle: $("voiceToggle"),
    volumeRange: $("volumeRange"),
    volumeVal: $("volumeVal"),
    vehStatusText: $("vehStatusText"),
    vehStatusSub: $("vehStatusSub"),
    distanceText: $("distanceText"),
    distanceSub: $("distanceSub"),
    speedReadout: $("speedReadout"),
    speedSub: $("speedSub"),
    etaText: $("etaText"),
    etaSub: $("etaSub"),
    signalText: $("signalText"),
    signalSub: $("signalSub"),
    stageReadout: $("stageReadout"),
    stageReadoutSub: $("stageReadoutSub"),
    sirenState: $("sirenState"),
    buzzerState: $("buzzerState"),
    gpsState: $("gpsState"),
    gpsSub: $("gpsSub"),
    eventList: $("eventList"),
    eventCount: $("eventCount"),
    clearEventsBtn: $("clearEventsBtn"),
    vehLat: $("vehLat"),
    vehLng: $("vehLng"),
    havDist: $("havDist"),
    toastStack: $("toastStack"),
    statTripTime: $("statTripTime"),
    statPriorityHeld: $("statPriorityHeld"),
    statWaited: $("statWaited"),
    statAlerts: $("statAlerts"),
    stageItems: Array.from(document.querySelectorAll(".stage-item"))
  };

  if (!els.canvas) return;
  const ctx = els.canvas.getContext("2d");
  if (!ctx) return;

  const W = els.canvas.width;
  const H = els.canvas.height;
  const ROAD_TOP = 128;
  const ROAD_BOTTOM = 232;
  const ROAD_MID_Y = (ROAD_TOP + ROAD_BOTTOM) / 2;
  const JUNC_X = 630;
  const JUNC_W = 104;
  const JUNC_CENTER_X = JUNC_X + JUNC_W / 2;
  const STOP_LINE_WEST = JUNC_X - 20;
  const STOP_LINE_EAST = JUNC_X + JUNC_W + 20;
  const STOP_LINE_NORTH = ROAD_TOP - 20;
  const STOP_LINE_SOUTH = ROAD_BOTTOM + 20;

  const LANE_EB_INNER_Y = ROAD_MID_Y - 22;
  const LANE_EB_OUTER_Y = ROAD_TOP + 9;
  const LANE_WB_INNER_Y = ROAD_MID_Y + 8;
  const LANE_WB_OUTER_Y = ROAD_BOTTOM - 22;
  const LANE_SB_X = JUNC_X + 18;
  const LANE_NB_X = JUNC_X + JUNC_W - 33;

  // Minimum horizontal and vertical clearance (px) between any two vehicles
  const MIN_GAP_X = 16;
  const MIN_GAP_Y = 14;

  function roundRect(x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  let audioCtx = null;
  let sirenOsc = null;
  let sirenGain = null;
  let sirenLfo = null;
  let buzzerInterval = null;

  function ensureAudio() {
    if (!els.masterSoundToggle || !els.masterSoundToggle.checked) return null;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function getGainLevel() {
    const v = els.volumeRange ? Number(els.volumeRange.value) : 70;
    return Math.max(0.001, (Math.min(100, Math.max(0, v)) / 100) * 0.22);
  }

  function playBeep(freq = 880, duration = 0.14) {
    if (!els.masterSoundToggle?.checked || !els.buzzerToggle?.checked) return;
    const ac = ensureAudio();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      gain.gain.setValueAtTime(getGainLevel(), ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ac.currentTime + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + duration);
    } catch (_) {}
  }

  function startBuzzerLoop() {
    stopBuzzerLoop();
    if (!els.masterSoundToggle?.checked || !els.buzzerToggle?.checked) return;
    playBeep(960, 0.12);
    buzzerInterval = setInterval(() => {
      if (state.mode === "running" && (state.stage === 2 || state.stage === 3)) {
        playBeep(960, 0.12);
      }
    }, 950);
  }

  function stopBuzzerLoop() {
    if (buzzerInterval) {
      clearInterval(buzzerInterval);
      buzzerInterval = null;
    }
  }

  function startSiren() {
    if (!els.masterSoundToggle?.checked || !els.sirenToggle?.checked) {
      stopSiren();
      return;
    }
    const ac = ensureAudio();
    if (!ac || sirenOsc) return;
    try {
      sirenOsc = ac.createOscillator();
      sirenGain = ac.createGain();
      sirenLfo = ac.createOscillator();
      const lfoGain = ac.createGain();

      sirenOsc.type = "sawtooth";
      sirenOsc.frequency.setValueAtTime(640, ac.currentTime);

      sirenLfo.type = "sine";
      sirenLfo.frequency.setValueAtTime(2.2, ac.currentTime);
      lfoGain.gain.setValueAtTime(190, ac.currentTime);

      sirenGain.gain.setValueAtTime(getGainLevel() * 0.45, ac.currentTime);

      sirenLfo.connect(lfoGain);
      lfoGain.connect(sirenOsc.frequency);
      sirenOsc.connect(sirenGain);
      sirenGain.connect(ac.destination);

      sirenOsc.start();
      sirenLfo.start();
    } catch (_) {
      stopSiren();
    }
  }

  function stopSiren() {
    [sirenOsc, sirenLfo].forEach((node) => {
      if (node) {
        try { node.stop(); node.disconnect(); } catch (_) {}
      }
    });
    if (sirenGain) {
      try { sirenGain.disconnect(); } catch (_) {}
    }
    sirenOsc = null;
    sirenLfo = null;
    sirenGain = null;
  }

  function speak(text) {
    if (!els.masterSoundToggle?.checked || !els.voiceToggle?.checked) return;
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      const rawVol = Number(els.volumeRange?.value ?? 70) / 100;
      utter.volume = Math.min(1, Math.max(0, rawVol));
      window.speechSynthesis.speak(utter);
    } catch (_) {}
  }

  const state = {
    mode: "idle",
    vehicle: "Ambulance",
    targetSpeedKmh: 60,
    currentSpeedKmh: 0,
    startDistanceM: 1000,
    distanceM: 1000,
    prevDistanceM: 1000,
    demoScale: 2.5,
    stage: 0,
    signalPhase: "MAIN_GREEN",
    phaseTimerSec: 0,
    tipIndex: 0,
    tipTimerSec: 0,
    firedStages: new Set(),
    loggedMilestones: new Set(),
    simElapsedSec: 0,
    priorityHeldSec: 0,
    waitedSec: 0,
    alertsCount: 0,
    events: [],
    vehicles: []
  };

  function getActiveRuleCue() {
    if (state.stage === 2 || state.stage === 3) return ROAD_RULES_CUES[2];
    if (state.stage === 1) return ROAD_RULES_CUES[1];
    if (state.stage === 4) return ROAD_RULES_CUES[3];
    return ROAD_RULES_CUES[state.tipIndex % ROAD_RULES_CUES.length];
  }

  function createTrafficVehicles() {
    return [
      { id: "eb1", dir: "E", lane: "EB_OUTER", x: 185, y: LANE_EB_OUTER_Y, w: 30, h: 14, speed: 44, color: "#0284c7" },
      { id: "eb2", dir: "E", lane: "EB_INNER", x: 375, y: LANE_EB_INNER_Y, w: 30, h: 14, speed: 44, color: "#eab308" },

      { id: "wb1", dir: "W", lane: "WB_INNER", x: 110, y: LANE_WB_INNER_Y, w: 30, h: 14, speed: 46, color: "#8b5cf6" },
      { id: "wb2", dir: "W", lane: "WB_OUTER", x: 255, y: LANE_WB_OUTER_Y, w: 30, h: 14, speed: 46, color: "#0ea5e9" },
      { id: "wb3", dir: "W", lane: "WB_INNER", x: 405, y: LANE_WB_INNER_Y, w: 30, h: 14, speed: 46, color: "#0d9488" },
      { id: "wb4", dir: "W", lane: "WB_OUTER", x: 555, y: LANE_WB_OUTER_Y, w: 30, h: 14, speed: 46, color: "#cbd5e1" },

      { id: "sb1", dir: "S", lane: "SB", x: LANE_SB_X, y: 58, w: 14, h: 24, speed: 40, color: "#8b5cf6" },
      { id: "sb2", dir: "S", lane: "SB", x: LANE_SB_X, y: 10, w: 14, h: 24, speed: 40, color: "#cbd5e1" },

      { id: "nb1", dir: "N", lane: "NB", x: LANE_NB_X, y: 268, w: 14, h: 24, speed: 42, color: "#0d9488" },
      { id: "nb2", dir: "N", lane: "NB", x: LANE_NB_X, y: 318, w: 14, h: 24, speed: 42, color: "#0ea5e9" }
    ];
  }

  function getEmergencyRect() {
    const pxPerMeter = (JUNC_CENTER_X - 42) / Math.max(500, state.startDistanceM);
    const ambX = Math.max(24, Math.min(W - 36, JUNC_CENTER_X - state.distanceM * pxPerMeter)) - 23;
    const ambY = LANE_EB_INNER_Y - 1;
    return { x: ambX, y: ambY, w: 46, h: 16 };
  }

  // Checks if two rectangles violate horizontal or vertical clearance
  function boxesTooClose(a, b) {
    return (
      a.x < b.x + b.w + MIN_GAP_X &&
      a.x + a.w + MIN_GAP_X > b.x &&
      a.y < b.y + b.h + MIN_GAP_Y &&
      a.y + a.h + MIN_GAP_Y > b.y
    );
  }

  function isPositionClear(candidate, movingCar, allCars, ambRect) {
    if (ambRect && boxesTooClose(candidate, ambRect)) {
      return false;
    }
    for (const other of allCars) {
      if (other.id === movingCar.id) continue;
      if (boxesTooClose(candidate, other)) {
        return false;
      }
    }
    return true;
  }

  function nowTime() {
    return new Date().toTimeString().slice(0, 8);
  }

  function addEvent(message, tone = "info") {
    state.events.unshift({ time: nowTime(), message, tone });
    if (state.events.length > 80) state.events.pop();
    renderEvents();
  }

  function renderEvents() {
    if (!els.eventList || !els.eventCount) return;
    els.eventCount.textContent = String(state.events.length);
    if (!state.events.length) {
      els.eventList.innerHTML = `<li class="event-item"><span class="event-time">${nowTime()}</span><span>Event history cleared</span></li>`;
      return;
    }
    els.eventList.innerHTML = state.events
      .map((ev) => {
        const cls =
          ev.tone === "warn"
            ? "ev-warn"
            : ev.tone === "danger"
            ? "ev-danger"
            : ev.tone === "success"
            ? "ev-success"
            : "";
        return `<li class="event-item ${cls}"><span class="event-time">${ev.time}</span><span>${ev.message}</span></li>`;
      })
      .join("");
  }

  function pushToast(tag, title, body, variant = "") {
    if (!els.toastStack) return;
    state.alertsCount += 1;
    const toast = document.createElement("div");
    toast.className = `toast ${variant}`.trim();
    toast.innerHTML = `
      <div class="toast-header"><span>${tag}</span><span>${nowTime()}</span></div>
      <div class="toast-title">${title}</div>
      <div class="toast-body">${body}</div>
    `;
    els.toastStack.prepend(toast);
    while (els.toastStack.children.length > 3) {
      els.toastStack.removeChild(els.toastStack.lastChild);
    }
    setTimeout(() => toast.remove(), 5500);
  }

  function haversineDistance(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
  }

  function computeVehicleCoords() {
    const degDeltaLng = (state.distanceM / 1000) * 0.009;
    return {
      lat: JUNCTION_LAT,
      lng: JUNCTION_LNG - degDeltaLng
    };
  }

  function setControlsLocked(locked) {
    if (els.vehicleSelect) els.vehicleSelect.disabled = locked;
    if (els.speedRange) els.speedRange.disabled = locked;
    if (els.distanceRange) els.distanceRange.disabled = locked;
  }

  function updateBannerAndStageUI() {
    els.stageItems.forEach((item) => {
      item.classList.toggle("active", Number(item.dataset.stage) === state.stage);
    });

    if (!els.statusBanner) return;
    els.statusBanner.classList.remove(
      "state-ready",
      "state-stage0",
      "state-stage1",
      "state-stage2",
      "state-stage3",
      "state-cleared"
    );

    const d = Math.max(0, Math.round(state.distanceM));
    const showDriverAlert = state.mode === "running" && (state.stage === 2 || state.stage === 3);
    if (els.statusDriverAlert) {
      els.statusDriverAlert.classList.toggle("hidden", !showDriverAlert);
    }

    const activeRule = getActiveRuleCue();

    if (state.mode === "idle") {
      els.statusBanner.classList.add("state-ready");
      if (els.statusTitle) els.statusTitle.textContent = "SYSTEM READY — NORMAL TRAFFIC";
      if (els.statusDesc) els.statusDesc.textContent = activeRule.tip;
      if (els.signalText) {
        els.signalText.textContent = "MAIN GREEN";
        els.signalText.className = "mini-value signal-green";
      }
      if (els.signalSub) els.signalSub.textContent = "Normal cycle · cross red";
      if (els.stageReadout) els.stageReadout.textContent = "Stage 0";
      if (els.stageReadoutSub) els.stageReadoutSub.textContent = "Normal traffic";
      return;
    }

    if (state.stage === 0) {
      els.statusBanner.classList.add("state-stage0");
      if (els.statusTitle) els.statusTitle.textContent = `STAGE 0 — ${activeRule.title}`;
      if (els.statusDesc) els.statusDesc.textContent = `${state.vehicle} is ${d} m away. ${activeRule.tip}`;
      if (els.signalText) {
        els.signalText.textContent = "MAIN GREEN";
        els.signalText.className = "mini-value signal-green";
      }
      if (els.signalSub) els.signalSub.textContent = "Normal cycle · cross red";
      if (els.stageReadout) els.stageReadout.textContent = "Stage 0";
      if (els.stageReadoutSub) els.stageReadoutSub.textContent = "> 500 m · Normal";
      if (els.sirenState) els.sirenState.textContent = "STANDBY";
      if (els.buzzerState) els.buzzerState.textContent = "STANDBY";
    } else if (state.stage === 1) {
      els.statusBanner.classList.add("state-stage1");
      if (els.statusTitle) els.statusTitle.textContent = `${state.vehicle.toUpperCase()} APPROACHING — ${activeRule.title}`;
      if (els.statusDesc) els.statusDesc.textContent = `Stage 1 · ${d} m away. ${activeRule.tip}`;
      if (els.signalText) {
        els.signalText.textContent =
          state.signalPhase === "CROSS_YELLOW"
            ? "CROSS YELLOW"
            : state.signalPhase === "ALL_RED"
            ? "ALL-RED CLEAR"
            : "PRIORITY GREEN";
        els.signalText.className =
          state.signalPhase === "PRIORITY_GREEN" ? "mini-value signal-green" : "mini-value signal-yellow";
      }
      if (els.signalSub) els.signalSub.textContent = "Safe transition to priority";
      if (els.stageReadout) els.stageReadout.textContent = "Stage 1";
      if (els.stageReadoutSub) els.stageReadoutSub.textContent = "≤ 500 m · Detected";
      if (els.sirenState) els.sirenState.textContent = "STANDBY";
      if (els.buzzerState) els.buzzerState.textContent = "WARNING BEEP";
    } else if (state.stage === 2) {
      els.statusBanner.classList.add("state-stage2");
      if (els.statusTitle) els.statusTitle.textContent = "EMERGENCY VEHICLE APPROACHING — KEEP THE ROUTE CLEAR";
      if (els.statusDesc) els.statusDesc.textContent = `Stage 2 · ${d} m to junction. ${activeRule.tip}`;
      if (els.signalText) {
        els.signalText.textContent = "PRIORITY GREEN";
        els.signalText.className = "mini-value signal-green";
      }
      if (els.signalSub) els.signalSub.textContent = "Main corridor cleared";
      if (els.stageReadout) els.stageReadout.textContent = "Stage 2";
      if (els.stageReadoutSub) els.stageReadoutSub.textContent = "≤ 250 m · Approaching";
      if (els.sirenState) els.sirenState.textContent = "ACTIVE";
      if (els.buzzerState) els.buzzerState.textContent = "ACTIVE";
    } else if (state.stage === 3) {
      els.statusBanner.classList.add("state-stage3");
      if (els.statusTitle) els.statusTitle.textContent = "EMERGENCY VEHICLE PASSING — DO NOT ENTER JUNCTION";
      if (els.statusDesc) els.statusDesc.textContent = `Stage 3 · Priority held. ${activeRule.tip}`;
      if (els.signalText) {
        els.signalText.textContent = "PRIORITY GREEN";
        els.signalText.className = "mini-value signal-green";
      }
      if (els.signalSub) els.signalSub.textContent = "Held until junction clear";
      if (els.stageReadout) els.stageReadout.textContent = "Stage 3";
      if (els.stageReadoutSub) els.stageReadoutSub.textContent = "≤ 50 m · At junction";
      if (els.sirenState) els.sirenState.textContent = "ACTIVE";
      if (els.buzzerState) els.buzzerState.textContent = "ACTIVE";
    } else if (state.stage === 4) {
      els.statusBanner.classList.add("state-cleared");
      if (els.statusTitle) els.statusTitle.textContent = "ROUTE CLEARED — NORMAL TRAFFIC RESUMED";
      if (els.statusDesc) els.statusDesc.textContent = `Emergency sounds stopped. ${activeRule.tip}`;
      if (els.signalText) {
        els.signalText.textContent = "MAIN GREEN";
        els.signalText.className = "mini-value signal-green";
      }
      if (els.signalSub) els.signalSub.textContent = "Priority released";
      if (els.stageReadout) els.stageReadout.textContent = "Cleared";
      if (els.stageReadoutSub) els.stageReadoutSub.textContent = "Normal resumed";
      if (els.sirenState) els.sirenState.textContent = "STANDBY";
      if (els.buzzerState) els.buzzerState.textContent = "STANDBY";
    }
  }

  function logGpsMilestoneIfNeeded() {
    const startMilestone = Math.floor(state.prevDistanceM / 100) * 100;
    const endMilestone = Math.floor(state.distanceM / 100) * 100;
    if (startMilestone === endMilestone) return;

    const step = endMilestone < startMilestone ? -100 : 100;
    for (let m = startMilestone; step < 0 ? m >= endMilestone : m <= endMilestone; m += step) {
      if (m === state.startDistanceM || m === 0 || state.loggedMilestones.has(m)) continue;
      if (
        (step < 0 && m <= state.prevDistanceM && m >= state.distanceM) ||
        (step > 0 && m >= state.prevDistanceM && m <= state.distanceM)
      ) {
        state.loggedMilestones.add(m);
        const degDeltaLng = (m / 1000) * 0.009;
        const lng = (JUNCTION_LNG - degDeltaLng).toFixed(5);
        const lat = JUNCTION_LAT.toFixed(5);
        if (m > 0) {
          addEvent(`GPS position updated - ${lat}, ${lng} (${m} m to junction)`);
        } else if (m < 0) {
          addEvent(`GPS position updated - ${lat}, ${lng} (${Math.abs(m)} m past junction)`);
        }
      }
    }
  }

  function handleStageTransitions(scaledDt) {
    const d = state.distanceM;
    logGpsMilestoneIfNeeded();

    if (state.stage === 0) {
      state.tipTimerSec += scaledDt;
      if (state.tipTimerSec >= 6) {
        state.tipTimerSec = 0;
        state.tipIndex = (state.tipIndex + 1) % ROAD_RULES_CUES.length;
      }
    }

    let nextStage = 0;
    if (d <= -35) nextStage = 4;
    else if (d <= 50) nextStage = 3;
    else if (d <= 250) nextStage = 2;
    else if (d <= 500) nextStage = 1;

    state.stage = nextStage;

    if (nextStage === 1 || nextStage === 2 || nextStage === 3) {
      state.phaseTimerSec += scaledDt;
      if (state.phaseTimerSec < 1.0) state.signalPhase = "CROSS_YELLOW";
      else if (state.phaseTimerSec < 1.8) state.signalPhase = "ALL_RED";
      else state.signalPhase = "PRIORITY_GREEN";
    } else {
      state.signalPhase = "MAIN_GREEN";
      state.phaseTimerSec = 0;
    }

    if (nextStage === 1 && !state.firedStages.has(1)) {
      state.firedStages.add(1);
      playBeep(760, 0.16);
      addEvent(`Emergency vehicle detected - ${Math.round(d)} m from junction`, "warn");
      addEvent("Emergency stage 1 activated", "warn");
      addEvent("Warning beep played", "warn");
      addEvent("Rule cue: Stop before stop line on red & yield at crossings", "warn");
      pushToast("WARNING", `${state.vehicle.toUpperCase()} APPROACHING`, ROAD_RULES_CUES[1].tip);
      speak(ROAD_RULES_CUES[1].voice);
    }

    if (nextStage === 2 && !state.firedStages.has(2)) {
      state.firedStages.add(2);
      state.signalPhase = "PRIORITY_GREEN";
      startSiren();
      startBuzzerLoop();
      addEvent("Signal priority requested - safe transition started", "danger");
      addEvent("Traffic signal changed to emergency priority (green)", "success");
      addEvent("Emergency stage 2 activated", "danger");
      addEvent(`${state.vehicle} siren activated`, "danger");
      addEvent("Warning buzzer activated", "danger");
      pushToast("EMERGENCY", "EMERGENCY VEHICLE APPROACHING", ROAD_RULES_CUES[2].tip, "toast-danger");
      speak(ROAD_RULES_CUES[2].voice);
    }

    if (nextStage === 3 && !state.firedStages.has(3)) {
      state.firedStages.add(3);
      addEvent("Emergency stage 3 activated", "danger");
      addEvent(`Emergency vehicle reached junction (${Math.max(0, Math.round(d))} m)`, "danger");
      pushToast("EMERGENCY", "EMERGENCY VEHICLE PASSING", "Do not enter the junction against a red light to make room.", "toast-danger");
    }

    if (nextStage === 4 && !state.firedStages.has(4)) {
      state.firedStages.add(4);
      stopSiren();
      stopBuzzerLoop();
      playBeep(660, 0.14);
      addEvent("Emergency vehicle passed the junction", "success");
      addEvent("Route cleared — normal traffic resumed", "success");
      addEvent("Siren stopped");
      addEvent("Buzzer stopped");
      pushToast("CLEARED", "ROUTE CLEARED", ROAD_RULES_CUES[3].tip, "toast-success");
      speak(ROAD_RULES_CUES[3].voice);
    }

    if (d <= PAST_CLEAR_DISTANCE_M) {
      completeSimulation();
    }

    updateBannerAndStageUI();
  }

  function completeSimulation() {
    if (state.mode === "completed") return;
    state.mode = "completed";
    state.currentSpeedKmh = 0;
    stopSiren();
    stopBuzzerLoop();

    if (els.pauseBtn) els.pauseBtn.disabled = true;
    if (els.resumeBtn) els.resumeBtn.disabled = true;
    if (els.headerSimBadge) els.headerSimBadge.textContent = "COMPLETED";

    if (els.vehStatusText) els.vehStatusText.textContent = "Trip complete";
    if (els.vehStatusSub) els.vehStatusSub.textContent = "Vehicle has reached the junction";
    if (els.etaText) els.etaText.textContent = "Arrived";
    if (els.etaSub) els.etaSub.textContent = "Vehicle has cleared the junction";
    if (els.gpsState) els.gpsState.textContent = "ENDED";
    if (els.gpsSub) els.gpsSub.textContent = "Vehicle left the area";

    if (els.completeSub) els.completeSub.textContent = `${state.vehicle} cleared junction J-01. Normal traffic resumed.`;
    if (els.statTripTime) els.statTripTime.textContent = `${Math.max(1, Math.round(state.simElapsedSec))} s`;
    if (els.statPriorityHeld) els.statPriorityHeld.textContent = `${Math.max(1, Math.round(state.priorityHeldSec))} s`;
    if (els.statWaited) els.statWaited.textContent = `${Math.max(0, Math.round(state.waitedSec))} s`;
    if (els.statAlerts) els.statAlerts.textContent = String(state.alertsCount);

    els.completeOverlay?.classList.remove("hidden");
    addEvent("Simulation complete", "success");
    pushToast("CLEARED", "Simulation complete", "The emergency vehicle has left the area.", "toast-success");
  }

  function updateTelemetryUI() {
    const coords = computeVehicleCoords();
    const realDist = haversineDistance(coords.lat, coords.lng, JUNCTION_LAT, JUNCTION_LNG);

    if (els.vehLat) els.vehLat.textContent = coords.lat.toFixed(6);
    if (els.vehLng) els.vehLng.textContent = coords.lng.toFixed(6);
    if (els.havDist) els.havDist.textContent = `${realDist.toFixed(1)} m`;

    const absDist = Math.abs(Math.round(state.distanceM));
    if (els.distanceText) els.distanceText.textContent = `${absDist} m`;
    if (els.distanceSub) {
      els.distanceSub.textContent = state.distanceM < 0 ? "Past junction (cleared)" : "To junction J-01";
    }

    if (els.speedReadout) els.speedReadout.textContent = `${Math.round(state.currentSpeedKmh)} km/h`;
    if (els.speedSub) {
      els.speedSub.textContent = `Target ${state.targetSpeedKmh} km/h · demo ${state.demoScale}x`;
    }

    if (state.mode !== "completed" && els.etaText && els.etaSub) {
      if (state.currentSpeedKmh <= 0) {
        els.etaText.textContent = "1 min 00 s";
        els.etaSub.textContent = "Distance ÷ current speed";
      } else if (state.distanceM <= 0) {
        els.etaText.textContent = "Arrived";
        els.etaSub.textContent = "Vehicle has cleared the junction";
      } else {
        const mps = (state.targetSpeedKmh * 1000) / 3600;
        const totalSec = Math.max(0, Math.round(state.distanceM / mps));
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        els.etaText.textContent = `${mins} min ${String(secs).padStart(2, "0")} s`;
        els.etaSub.textContent = "Distance ÷ current speed";
      }
    }
  }

  function clampEastboundX(car, desiredX, ebCars, ambRect) {
    let x = desiredX;
    for (const other of ebCars) {
      if (other.id === car.id || other.lane !== car.lane) continue;
      if (other.x > car.x) {
        x = Math.min(x, other.x - car.w - MIN_GAP_X);
      }
    }
    if (ambRect && car.lane === "EB_INNER" && ambRect.x > car.x) {
      x = Math.min(x, ambRect.x - car.w - MIN_GAP_X);
    }
    return Math.max(car.x, x);
  }

  function clampWestboundX(car, desiredX, wbCars) {
    let x = desiredX;
    for (const other of wbCars) {
      if (other.id === car.id || other.lane !== car.lane) continue;
      if (other.x + other.w < car.x + car.w) {
        x = Math.max(x, other.x + other.w + MIN_GAP_X);
      }
    }
    return Math.min(car.x, x);
  }

  function clampSouthboundY(car, desiredY, sbCars, crossMustStop) {
    let y = desiredY;
    if (crossMustStop && car.y + car.h <= STOP_LINE_NORTH + 2) {
      y = Math.min(y, STOP_LINE_NORTH - car.h);
    }
    for (const other of sbCars) {
      if (other.id === car.id) continue;
      if (other.y > car.y) {
        y = Math.min(y, other.y - car.h - MIN_GAP_Y);
      }
    }
    return Math.max(car.y, y);
  }

  function clampNorthboundY(car, desiredY, nbCars, crossMustStop) {
    let y = desiredY;
    if (crossMustStop && car.y >= STOP_LINE_SOUTH - 2) {
      y = Math.max(y, STOP_LINE_SOUTH);
    }
    for (const other of nbCars) {
      if (other.id === car.id) continue;
      if (other.y + other.h < car.y + car.h) {
        y = Math.max(y, other.y + other.h + MIN_GAP_Y);
      }
    }
    return Math.min(car.y, y);
  }

  function updateTrafficVehicles(scaledDt) {
    const crossMustStop =
      state.mode === "running" &&
      (state.stage === 1 || state.stage === 2 || state.stage === 3);
    const ambRect = state.mode === "running" ? getEmergencyRect() : null;

    const ebCars = state.vehicles.filter((v) => v.dir === "E").sort((a, b) => b.x - a.x);
    for (const car of ebCars) {
      const prevX = car.x;
      let nextX = car.x + car.speed * scaledDt * 0.65;
      if (nextX > W + 16) {
        const leftmostX = Math.min(...ebCars.map((c) => c.x));
        nextX = Math.min(-car.w - 24, leftmostX - car.w - MIN_GAP_X);
      } else {
        nextX = clampEastboundX(car, nextX, ebCars, ambRect);
      }
      const candidate = { ...car, x: nextX };
      car.x = isPositionClear(candidate, car, state.vehicles, ambRect) ? nextX : prevX;
    }

    const wbCars = state.vehicles.filter((v) => v.dir === "W").sort((a, b) => a.x - b.x);
    for (const car of wbCars) {
      const prevX = car.x;
      let nextX = car.x - car.speed * scaledDt * 0.7;
      if (nextX + car.w < -16) {
        const rightmostEdge = Math.max(...wbCars.map((c) => c.x + c.w));
        nextX = Math.max(W + 24, rightmostEdge + MIN_GAP_X);
      } else {
        nextX = clampWestboundX(car, nextX, wbCars);
      }
      const candidate = { ...car, x: nextX };
      car.x = isPositionClear(candidate, car, state.vehicles, ambRect) ? nextX : prevX;
    }

    const sbCars = state.vehicles.filter((v) => v.dir === "S").sort((a, b) => b.y - a.y);
    for (const car of sbCars) {
      const prevY = car.y;
      let nextY = car.y + car.speed * scaledDt * 0.65;
      if (nextY > H + 16 && !crossMustStop) {
        const topmostY = Math.min(...sbCars.map((c) => c.y));
        nextY = Math.min(-car.h - 14, topmostY - car.h - MIN_GAP_Y);
      } else {
        nextY = clampSouthboundY(car, nextY, sbCars, crossMustStop);
      }
      const candidate = { ...car, y: nextY };
      car.y = isPositionClear(candidate, car, state.vehicles, ambRect) ? nextY : prevY;
    }

    const nbCars = state.vehicles.filter((v) => v.dir === "N").sort((a, b) => a.y - b.y);
    for (const car of nbCars) {
      const prevY = car.y;
      let nextY = car.y - car.speed * scaledDt * 0.65;
      if (nextY + car.h < -16 && !crossMustStop) {
        const bottommostEdge = Math.max(...nbCars.map((c) => c.y + c.h));
        nextY = Math.max(H + 14, bottommostEdge + MIN_GAP_Y);
      } else {
        nextY = clampNorthboundY(car, nextY, nbCars, crossMustStop);
      }
      const candidate = { ...car, y: nextY };
      car.y = isPositionClear(candidate, car, state.vehicles, ambRect) ? nextY : prevY;
    }
  }

  function drawCityBlock(x, y, w, h, treePos) {
    ctx.fillStyle = "#162033";
    ctx.strokeStyle = "#25344d";
    ctx.lineWidth = 1;
    roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#475569";
    for (let wx = x + 12; wx < x + w - 12; wx += 14) {
      for (let wy = y + 12; wy < y + h - 12; wy += 16) {
        ctx.fillRect(wx, wy, 4, 4);
      }
    }

    if (treePos) {
      ctx.fillStyle = "#15803d";
      ctx.beginPath();
      ctx.arc(treePos.x, treePos.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSignalHead(x, y, activeLight, label) {
    if (label) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 8px monospace";
      ctx.fillText(label, x, y - 4);
    }
    ctx.fillStyle = "#0a0f18";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    roundRect(x, y, 16, 42, 4);
    ctx.fill();
    ctx.stroke();

    const lights = [
      { key: "red", color: "#ef4444", cy: y + 9 },
      { key: "yellow", color: "#f59e0b", cy: y + 21 },
      { key: "green", color: "#22c55e", cy: y + 33 }
    ];

    lights.forEach((l) => {
      ctx.fillStyle = activeLight === l.key ? l.color : "#1e293b";
      ctx.beginPath();
      ctx.arc(x + 8, l.cy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawRegularCar(v) {
    ctx.fillStyle = v.color;
    roundRect(v.x, v.y, v.w, v.h, 4);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    if (v.dir === "E") {
      ctx.fillRect(v.x + v.w - 7, v.y + 3, 4, v.h - 6);
    } else if (v.dir === "W") {
      ctx.fillRect(v.x + 3, v.y + 3, 4, v.h - 6);
    } else if (v.dir === "S") {
      ctx.fillRect(v.x + 3, v.y + v.h - 7, v.w - 6, 4);
    } else if (v.dir === "N") {
      ctx.fillRect(v.x + 3, v.y + 3, v.w - 6, 4);
    }
  }

  function drawEmergencyVehicle(amb) {
    const { x: ambX, y: ambY, w, h } = amb;
    const isFire = state.vehicle.toLowerCase().includes("fire");
    const isPolice = state.vehicle.toLowerCase().includes("police");

    if (state.mode === "running") {
      ctx.save();
      ctx.strokeStyle = "rgba(239, 68, 68, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(ambX + w, ambY + h / 2);
      ctx.lineTo(JUNC_CENTER_X, ROAD_MID_Y);
      ctx.stroke();
      ctx.restore();
    }

    if (state.mode === "running" && (state.stage === 2 || state.stage === 3)) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.22)";
      roundRect(ambX - 7, ambY - 6, w + 14, h + 12, 8);
      ctx.fill();
    }

    ctx.fillStyle = isFire ? "#dc2626" : isPolice ? "#1e293b" : "#f8fafc";
    ctx.strokeStyle = isPolice ? "#38bdf8" : "#ef4444";
    ctx.lineWidth = 1.5;
    roundRect(ambX, ambY, w, h, 4);
    ctx.fill();
    ctx.stroke();

    if (!isFire && !isPolice) {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(ambX + 9, ambY + 6, 10, 4);
      ctx.fillRect(ambX + 12, ambY + 3, 4, 10);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.fillRect(ambX + 10, ambY + 5, 10, 6);
    }

    const flashRed = Math.floor(performance.now() / 150) % 2 === 0;
    ctx.fillStyle = state.mode === "running" && flashRed ? "#ef4444" : "#38bdf8";
    ctx.fillRect(ambX + 28, ambY - 3, 8, 3);

    const badgeText = state.vehicle.toUpperCase();
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    roundRect(ambX - 2, ambY - 16, Math.max(48, badgeText.length * 6.5 + 10), 12, 4);
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 8px sans-serif";
    ctx.fillText(badgeText, ambX + 3, ambY - 7);
  }

  function distToCanvasX(distM) {
    const pxPerMeter = (JUNC_CENTER_X - 42) / Math.max(500, state.startDistanceM);
    const rawX = JUNC_CENTER_X - distM * pxPerMeter;
    return Math.max(24, Math.min(W - 36, rawX));
  }

  function drawRoadScene() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0d131f";
    ctx.fillRect(0, 0, W, H);

    drawCityBlock(24, 18, 126, 86, { x: 95, y: 115 });
    drawCityBlock(170, 18, 126, 86, null);
    drawCityBlock(316, 18, 126, 86, { x: 452, y: 115 });
    drawCityBlock(462, 18, 126, 86, null);
    drawCityBlock(760, 18, 136, 86, { x: 748, y: 115 });

    drawCityBlock(24, 256, 126, 86, null);
    drawCityBlock(170, 256, 126, 86, { x: 304, y: 245 });
    drawCityBlock(316, 256, 126, 86, null);
    drawCityBlock(462, 256, 126, 86, { x: 616, y: 245 });
    drawCityBlock(760, 256, 136, 86, null);

    const roadH = ROAD_BOTTOM - ROAD_TOP;
    ctx.fillStyle = "#1c2536";
    ctx.fillRect(0, ROAD_TOP, W, roadH);
    ctx.fillRect(JUNC_X, 0, JUNC_W, H);

    const x500 = distToCanvasX(500);
    const x200 = distToCanvasX(200);
    const x50 = distToCanvasX(50);

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
    ctx.beginPath();
    ctx.moveTo(x500, ROAD_TOP);
    ctx.lineTo(x500, ROAD_BOTTOM);
    ctx.moveTo(x200, ROAD_TOP);
    ctx.lineTo(x200, ROAD_BOTTOM);
    ctx.moveTo(x50, ROAD_TOP);
    ctx.lineTo(x50, ROAD_BOTTOM);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#eab308";
    ctx.font = "9px monospace";
    ctx.fillText("500 m · Stage 1", x500 - 22, ROAD_TOP - 6);
    ctx.fillStyle = "#f87171";
    ctx.fillText("200 m · Stage 2", x200 - 22, ROAD_TOP - 6);
    ctx.fillStyle = "#fb7185";
    ctx.fillText("50 m · Stage 3", x50 - 18, ROAD_TOP - 6);

    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(0, ROAD_TOP + 26);
    ctx.lineTo(STOP_LINE_WEST - 10, ROAD_TOP + 26);
    ctx.moveTo(STOP_LINE_EAST + 10, ROAD_TOP + 26);
    ctx.lineTo(W, ROAD_TOP + 26);

    ctx.moveTo(0, ROAD_BOTTOM - 26);
    ctx.lineTo(STOP_LINE_WEST - 10, ROAD_BOTTOM - 26);
    ctx.moveTo(STOP_LINE_EAST + 10, ROAD_BOTTOM - 26);
    ctx.lineTo(W, ROAD_BOTTOM - 26);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ROAD_MID_Y);
    ctx.lineTo(STOP_LINE_WEST - 10, ROAD_MID_Y);
    ctx.moveTo(STOP_LINE_EAST + 10, ROAD_MID_Y);
    ctx.lineTo(W, ROAD_MID_Y);

    ctx.moveTo(JUNC_CENTER_X, 0);
    ctx.lineTo(JUNC_CENTER_X, STOP_LINE_NORTH - 10);
    ctx.moveTo(JUNC_CENTER_X, STOP_LINE_SOUTH + 10);
    ctx.lineTo(JUNC_CENTER_X, H);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "rgba(226, 232, 240, 0.6)";
    for (let y = ROAD_TOP + 6; y < ROAD_BOTTOM - 6; y += 12) {
      ctx.fillRect(STOP_LINE_WEST + 4, y, 10, 6);
      ctx.fillRect(STOP_LINE_EAST - 14, y, 10, 6);
    }
    for (let x = JUNC_X + 6; x < JUNC_X + JUNC_W - 6; x += 12) {
      ctx.fillRect(x, STOP_LINE_NORTH + 4, 6, 10);
      ctx.fillRect(x, STOP_LINE_SOUTH - 14, 6, 10);
    }

    ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(JUNC_CENTER_X, ROAD_MID_Y, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(JUNC_CENTER_X, ROAD_MID_Y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 10px monospace";
    ctx.fillText("J-01", JUNC_CENTER_X - 10, ROAD_MID_Y + 24);

    ctx.fillStyle = "#64748b";
    ctx.font = "bold 10px monospace";
    ctx.fillText("→ EAST", 18, ROAD_TOP + 22);
    ctx.fillText("WEST ←", W - 56, ROAD_BOTTOM - 10);

    const mainLight = state.signalPhase === "ALL_RED" ? "red" : "green";
    const crossLight = state.signalPhase === "CROSS_YELLOW" ? "yellow" : "red";
    drawSignalHead(JUNC_X - 24, ROAD_TOP - 46, mainLight, "MAIN");
    drawSignalHead(JUNC_X + JUNC_W + 8, ROAD_TOP - 46, crossLight, "CROSS");

    state.vehicles.forEach(drawRegularCar);
    drawEmergencyVehicle(getEmergencyRect());
  }

  let lastFrameTime = performance.now();

  function tick(now) {
    const rawDt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (state.mode === "running") {
      const scaledDt = rawDt * state.demoScale;
      state.simElapsedSec += scaledDt;
      state.currentSpeedKmh = state.targetSpeedKmh;

      if (state.stage === 2 || state.stage === 3) {
        state.priorityHeldSec += scaledDt;
      }

      state.prevDistanceM = state.distanceM;
      const mps = (state.targetSpeedKmh * 1000) / 3600;
      state.distanceM = Math.max(PAST_CLEAR_DISTANCE_M, state.distanceM - mps * scaledDt);

      updateTrafficVehicles(scaledDt);
      handleStageTransitions(scaledDt);
    }

    updateTelemetryUI();
    drawRoadScene();
    requestAnimationFrame(tick);
  }

  function startSimulation() {
    ensureAudio();
    state.vehicle = els.vehicleSelect?.value || "Ambulance";
    state.targetSpeedKmh = Number(els.speedRange?.value ?? 60);
    state.startDistanceM = Number(els.distanceRange?.value ?? 1000);
    state.demoScale = Number(els.demoScaleRange?.value ?? 2.5);
    state.distanceM = state.startDistanceM;
    state.prevDistanceM = state.startDistanceM;
    state.currentSpeedKmh = state.targetSpeedKmh;
    state.stage = 0;
    state.signalPhase = "MAIN_GREEN";
    state.phaseTimerSec = 0;
    state.tipIndex = 0;
    state.tipTimerSec = 0;
    state.firedStages.clear();
    state.loggedMilestones.clear();
    state.simElapsedSec = 0;
    state.priorityHeldSec = 0;
    state.waitedSec = 0;
    state.alertsCount = 0;
    state.mode = "running";
    state.vehicles = createTrafficVehicles();

    setControlsLocked(true);
    els.startOverlay?.classList.add("hidden");
    els.completeOverlay?.classList.add("hidden");
    if (els.startBtn) els.startBtn.disabled = true;
    if (els.pauseBtn) els.pauseBtn.disabled = false;
    if (els.resumeBtn) els.resumeBtn.disabled = true;
    if (els.headerSimBadge) els.headerSimBadge.textContent = "RUNNING";

    if (els.vehStatusText) els.vehStatusText.textContent = "En route";
    if (els.vehStatusSub) els.vehStatusSub.textContent = `${state.vehicle} towards J-01`;
    if (els.gpsState) els.gpsState.textContent = "ACTIVE";
    if (els.gpsSub) els.gpsSub.textContent = "Streaming simulated coordinates";

    playBeep(600, 0.12);
    addEvent("Simulation started", "success");
    pushToast("INFO", "Simulation started", ROAD_RULES_CUES[0].tip, "toast-info");
    speak(ROAD_RULES_CUES[0].voice);
    handleStageTransitions(0);
  }

  function pauseSimulation() {
    if (state.mode !== "running") return;
    state.mode = "paused";
    state.currentSpeedKmh = 0;
    stopSiren();
    stopBuzzerLoop();
    if (els.pauseBtn) els.pauseBtn.disabled = true;
    if (els.resumeBtn) els.resumeBtn.disabled = false;
    if (els.headerSimBadge) els.headerSimBadge.textContent = "PAUSED";
    if (els.vehStatusText) els.vehStatusText.textContent = "Paused";
    addEvent("Simulation paused");
  }

  function resumeSimulation() {
    if (state.mode !== "paused") return;
    ensureAudio();
    state.mode = "running";
    state.currentSpeedKmh = state.targetSpeedKmh;
    if (state.stage === 2 || state.stage === 3) {
      startSiren();
      startBuzzerLoop();
    }
    if (els.pauseBtn) els.pauseBtn.disabled = false;
    if (els.resumeBtn) els.resumeBtn.disabled = true;
    if (els.headerSimBadge) els.headerSimBadge.textContent = "RUNNING";
    if (els.vehStatusText) els.vehStatusText.textContent = "En route";
    addEvent("Simulation resumed");
  }

  function resetSimulation() {
    stopSiren();
    stopBuzzerLoop();
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }

    state.mode = "idle";
    state.vehicle = els.vehicleSelect?.value || "Ambulance";
    state.targetSpeedKmh = Number(els.speedRange?.value ?? 60);
    state.startDistanceM = Number(els.distanceRange?.value ?? 1000);
    state.demoScale = Number(els.demoScaleRange?.value ?? 2.5);
    state.distanceM = state.startDistanceM;
    state.prevDistanceM = state.startDistanceM;
    state.currentSpeedKmh = 0;
    state.stage = 0;
    state.signalPhase = "MAIN_GREEN";
    state.phaseTimerSec = 0;
    state.tipIndex = 0;
    state.tipTimerSec = 0;
    state.firedStages.clear();
    state.loggedMilestones.clear();
    state.simElapsedSec = 0;
    state.priorityHeldSec = 0;
    state.waitedSec = 0;
    state.alertsCount = 0;
    state.events = [
      { time: nowTime(), message: "Simulation reset - all values, signals and sounds restored", tone: "info" }
    ];
    state.vehicles = createTrafficVehicles();

    setControlsLocked(false);
    els.startOverlay?.classList.remove("hidden");
    els.completeOverlay?.classList.add("hidden");
    if (els.startBtn) els.startBtn.disabled = false;
    if (els.pauseBtn) els.pauseBtn.disabled = true;
    if (els.resumeBtn) els.resumeBtn.disabled = true;
    if (els.headerSimBadge) els.headerSimBadge.textContent = "READY";

    if (els.vehStatusText) els.vehStatusText.textContent = "Standing by";
    if (els.vehStatusSub) els.vehStatusSub.textContent = state.vehicle;
    if (els.sirenState) els.sirenState.textContent = "STANDBY";
    if (els.buzzerState) els.buzzerState.textContent = "STANDBY";
    if (els.gpsState) els.gpsState.textContent = "IDLE";
    if (els.gpsSub) els.gpsSub.textContent = "Starts with the simulation";
    if (els.toastStack) els.toastStack.innerHTML = "";

    renderEvents();
    updateBannerAndStageUI();
    updateTelemetryUI();
  }

  els.startBtn?.addEventListener("click", startSimulation);
  els.overlayStartBtn?.addEventListener("click", startSimulation);
  els.runAgainBtn?.addEventListener("click", startSimulation);
  els.pauseBtn?.addEventListener("click", pauseSimulation);
  els.resumeBtn?.addEventListener("click", resumeSimulation);
  els.resetBtn?.addEventListener("click", resetSimulation);
  els.resetFromCompleteBtn?.addEventListener("click", resetSimulation);

  els.clearEventsBtn?.addEventListener("click", () => {
    state.events = [];
    renderEvents();
  });

  els.vehicleSelect?.addEventListener("change", () => {
    state.vehicle = els.vehicleSelect.value;
    if (state.mode === "idle" && els.vehStatusSub) {
      els.vehStatusSub.textContent = state.vehicle;
    }
  });

  els.speedRange?.addEventListener("input", () => {
    state.targetSpeedKmh = Number(els.speedRange.value);
    if (els.speedVal) els.speedVal.textContent = `${state.targetSpeedKmh} km/h`;
    updateTelemetryUI();
  });

  els.distanceRange?.addEventListener("input", () => {
    state.startDistanceM = Number(els.distanceRange.value);
    if (els.distanceVal) els.distanceVal.textContent = `${state.startDistanceM} m`;
    if (state.mode === "idle") {
      state.distanceM = state.startDistanceM;
      state.prevDistanceM = state.startDistanceM;
      updateTelemetryUI();
    }
  });

  els.demoScaleRange?.addEventListener("input", () => {
    state.demoScale = Number(els.demoScaleRange.value);
    if (els.demoScaleVal) els.demoScaleVal.textContent = `${state.demoScale}x faster`;
    updateTelemetryUI();
  });

  els.volumeRange?.addEventListener("input", () => {
    if (els.volumeVal) els.volumeVal.textContent = `${els.volumeRange.value}%`;
    if (sirenGain && audioCtx) {
      sirenGain.gain.setTargetAtTime(getGainLevel() * 0.45, audioCtx.currentTime, 0.05);
    }
  });

  els.masterSoundToggle?.addEventListener("change", () => {
    if (!els.masterSoundToggle.checked) {
      stopSiren();
      stopBuzzerLoop();
    } else if (state.mode === "running" && (state.stage === 2 || state.stage === 3)) {
      startSiren();
      startBuzzerLoop();
    }
  });

  els.sirenToggle?.addEventListener("change", () => {
    if (!els.sirenToggle.checked) {
      stopSiren();
    } else if (state.mode === "running" && (state.stage === 2 || state.stage === 3)) {
      startSiren();
    }
  });

  els.buzzerToggle?.addEventListener("change", () => {
    if (!els.buzzerToggle.checked) {
      stopBuzzerLoop();
    } else if (state.mode === "running" && (state.stage === 2 || state.stage === 3)) {
      startBuzzerLoop();
    }
  });

  resetSimulation();
  requestAnimationFrame(tick);
})();