/* ═══════════════════════════════════════════════════════════════
   BUMPY: THE LAST FROG — a swamp arcade in three acts
   ═══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const W = 1280;
  const H = 720;
  const TAU = Math.PI * 2;
  const Art = window.BumpyArt;
  const Sfx = window.BumpyAudio;

  const GROUND_Y = 612;
  const PAD_Y = 634;
  const PLAYER_MIN = 178;
  const PLAYER_MAX = 1102;

  const clamp = Art.clamp;
  const lerp = Art.lerp;
  const easeOutCubic = Art.easeOutCubic;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randi = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

  /* ─────────────────────────── The three acts ─────────────────────────── */

  const ACTS = [
    {
      id: "silent", numeral: "I", name: "THE SILENT SWAMP", palette: "dusk", music: "calm",
      kicker: "THE HUNT BEGINS",
      storyTitle: "A world with <span>no croak left.</span>",
      storyCopy: "Bumpy wakes to a swamp that has forgotten how to sing. No birds. No crickets. No other frogs. Just wings—billions of them, blotting out the moon. He is the last frog on earth. For the first time, the flies should be the ones afraid.",
      whisper: "“One frog. One tongue. What could possibly go wrong?”",
      enter: "WADE IN",
      tip: "AIM WITH YOUR MOUSE · CLICK OR SPACE TO LICK · A / D TO HOP",
      tipTouch: "TAP A FLY TO LICK · USE THE ARROWS TO HOP",
      tipTime: 17,
      broodRate: 0.46, missSwarm: 5.0, podSwarm: 8, hatchSwarm: 6.5, catchSwarm: 2.7,
      eggFirst: 5.0, eggEvery: 9.5, eggHatch: 7.2, maxEggs: 2, eggTypes: ["drone"],
      pods: [],
      waves: [
        { flies: ["drone", "drone", "drone", "drone", "drone"], title: "THEY ARE WATCHING" },
        { flies: ["drone", "drone", "drone", "drone", "dart", "dart"], title: "THE FIRST DARTS" },
        { flies: ["drone", "drone", "drone", "drone", "dart", "dart", "dart"], title: "LEAVE NONE TO BREED" }
      ]
    },
    {
      id: "learns", numeral: "II", name: "THE SWARM LEARNS", palette: "ember", music: "tense",
      kicker: "MEANWHILE, DEEPER IN THE SWAMP",
      storyTitle: "They are done <span>running.</span>",
      storyCopy: "The easy ones are gone. The survivors hover just out of reach, glowing like lanterns beside the spore pods. Darts carve the air. Guards wear armour made of their own dead. And somewhere beyond the reeds, something has started giving orders.",
      whisper: "“They’re not scattering anymore. They’re leading him somewhere.”",
      enter: "FOLLOW THE SWARM",
      tip: "DARTS ZIG-ZAG · GUARDS NEED TWO LICKS · SPORE PODS BURN",
      tipTouch: "TAP TO LICK · GUARDS NEED TWO LICKS · AVOID THE GREEN PODS",
      tipTime: 10,
      broodRate: 0.6, missSwarm: 5.6, podSwarm: 9, hatchSwarm: 7, catchSwarm: 2.9,
      eggFirst: 4.2, eggEvery: 7.8, eggHatch: 6.4, maxEggs: 2, eggTypes: ["drone", "drone", "dart"],
      pods: [[312, 312], [640, 250], [968, 318]],
      waves: [
        { flies: ["drone", "drone", "drone", "dart", "dart", "bait"], title: "THEY LEARNED TO HIDE" },
        { flies: ["guard", "guard", "bait", "bait", "dart"], title: "ARMOR AND LANTERNS" },
        { flies: ["drone", "dart", "dart", "bait", "bait", "guard"], title: "THE COURT FORMS" },
        { flies: ["guard", "guard", "drone", "drone", "dart", "dart", "bait"], title: "NO SAFE LILY PAD" }
      ]
    },
    {
      id: "queen", numeral: "III", name: "THE QUEEN’S NEST", palette: "blood", music: "boss",
      kicker: "AT THE HEART OF THE SWARM",
      storyTitle: "Every swarm has <span>a heart.</span>",
      storyCopy: "At the top of the swamp hangs the Queen, vast and glittering, her court circling like a crown. Her brood pulses with new flies. Her spore bombs rain from the sky. Eat through her guard, bring her down—and do not stop until she is spent.",
      whisper: "“When the Queen falls, the swarm falls with her.”",
      enter: "FACE THE QUEEN",
      tip: "STRIKE THE QUEEN · DODGE THE SPORE BOMBS · FINISH HER WHEN SHE FALLS",
      tipTouch: "TAP THE QUEEN TO STRIKE · DODGE THE SPORE BOMBS · FINISH HER",
      tipTime: 11,
      broodRate: 0.66, missSwarm: 6.0, podSwarm: 9, hatchSwarm: 7, catchSwarm: 3.0,
      eggFirst: 999, eggEvery: 999, eggHatch: 7, maxEggs: 0, eggTypes: ["drone"],
      pods: [[236, 322], [1044, 318], [408, 394], [872, 386]],
      boss: { hp: 10 },
      waves: []
    }
  ];

  const FLY_POINTS = { drone: 100, dart: 150, bait: 180, guard: 300, egg: 40, queenHit: 250, queen: 5000 };
  const FLY_SPEEDS = {
    drone: [98, 138], dart: [268, 322], bait: [120, 160], guard: [78, 112]
  };
  /* ─────────────────────────── DOM references ─────────────────────────── */

  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const canvas = $("game");
  const ctx = canvas.getContext("2d", { alpha: false });
  const el = {
    hud: $("hud"), actNum: $("hud-act-num"), actName: $("hud-act-name"),
    heftPanel: $("heft-panel"), heftName: $("heft-name"), heftHint: $("heft-hint"), heftPips: $("heft-pips"),
    swarmPanel: $("swarm-panel"), swarmStatus: $("swarm-status"), swarmPct: $("swarm-pct"),
    swarmProgress: $("swarm-progress"), swarmFill: $("swarm-fill"), swarmCaption: $("swarm-caption"),
    bossBar: $("boss-bar"), bossPips: $("boss-pips"), bossHp: $("boss-hp"),
    score: $("hud-score"), combo: $("hud-combo"),
    btnPause: $("btn-pause"), btnMute: $("btn-mute"), btnTitleMute: $("btn-title-mute"),
    tipBar: $("tip-bar"), tipText: $("tip-text"),
    banner: $("banner"), bannerKicker: $("banner-kicker"), bannerTitle: $("banner-title"),
    touchControls: $("touch-controls"), touchLeft: $("touch-left"), touchRight: $("touch-right"),
    titleBest: $("title-best"), titleEndings: $("title-endings"), titleFoot: $("title-foot"),
    screenHowto: $("screen-howto"), screenStory: $("screen-story"), screenPause: $("screen-pause"),
    screenGameover: $("screen-gameover"), screenChoice: $("screen-choice"), screenEnding: $("screen-ending"),
    storyClear: $("story-clear"), storyNumeral: $("story-numeral"), storyKicker: $("story-kicker"),
    storyTitle: $("story-title"), storyCopy: $("story-copy"), storyWhisper: $("story-whisper"),
    storyStats: $("story-stats"), storyGoLabel: $("story-go-label"), storyNote: $("story-note"),
    goActNum: $("go-act-num"), gameoverCopy: $("gameover-copy"), gameoverStats: $("gameover-stats"),
    endingKicker: $("ending-kicker"), endingTitle: $("ending-title"), endingCopy: $("ending-copy"),
    endingWhisper: $("ending-whisper"), endingStats: $("ending-stats"),
    btnPauseSound: $("btn-pause-sound")
  };

  const SCREEN_IDS = {
    title: "screen-title", howto: "screen-howto", story: "screen-story", pause: "screen-pause",
    gameover: "screen-gameover", choice: "screen-choice", ending: "screen-ending"
  };

  /* ─────────────────────────── Persistent bits ─────────────────────────── */

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem("bumpy." + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (err) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem("bumpy." + key, JSON.stringify(value)); } catch (err) { /* private mode */ }
    }
  };

  const saved = {
    best: Math.max(0, Number(store.get("best", 0)) || 0),
    endings: (() => {
      const e = store.get("endings", []);
      return Array.isArray(e) ? e.filter((x) => x === "eat" || x === "spare") : [];
    })(),
    muted: store.get("muted", false) === true,
    seenHowto: store.get("seenHowto", false) === true
  };

  /* ─────────────────────────── Runtime state ─────────────────────────── */

  let mode = "title";              // title | howto | story | playing | paused | gameover | choice | ending
  let howtoReturn = "title";       // title | pause
  let actIndex = 0;
  let play = null;
  let run = null;
  let storyCtx = null;
  let endingT = 0;                 // time since ending began, for scene animation
  let endingFlavor = null;         // extra ambient seeds
  let viewTime = 0;
  let lastTs = 0;
  let dpr = 1;
  let isTouch = false;
  let transitionLock = 0;

  const input = {
    left: false, right: false,
    pointer: { x: 700, y: 255 },
    pointerActive: false, pointerInside: false, touchId: null
  };

  const hudCache = {
    actKey: "", score: -1, comboKey: "", swarmPct: -1, swarmStatus: "", swarmLevel: "",
    heft: -1, bossKey: "", tipLeft: null
  };

  /* ─────────────────────────── Player math ─────────────────────────── */

  function heftForMeals(meals) {
    const thresholds = [0, 6, 14, 24, 36];
    let h = 0;
    for (let i = 0; i < thresholds.length; i++) if (meals >= thresholds[i]) h = i;
    return h;
  }

  function playerStats(heft) {
    return {
      heft,
      reach: 392 + 26 * heft,
      cooldown: 0.44 + 0.055 * heft,
      speed: 560 - 60 * heft,
      scale: 1 + 0.055 * heft,
      padRx: 104 + 10 * heft,
      padRy: 25 + 2 * heft
    };
  }

  function newRun() {
    return {
      score: 0, meals: 0, catches: 0, shots: 0, misses: 0, eggsEaten: 0, fliesEaten: 0,
      podsHit: 0, maxCombo: 0, time: 0, heftLevel: 0, ending: null, retries: 0, snapshot: null
    };
  }

  function snapshotRun() {
    return {
      score: run.score, meals: run.meals, catches: run.catches, shots: run.shots, misses: run.misses,
      eggsEaten: run.eggsEaten, fliesEaten: run.fliesEaten, podsHit: run.podsHit,
      maxCombo: run.maxCombo, time: run.time, heftLevel: run.heftLevel
    };
  }

  function restoreRun(snap) {
    if (!snap) return;
    Object.assign(run, {
      score: snap.score, meals: snap.meals, catches: snap.catches, shots: snap.shots, misses: snap.misses,
      eggsEaten: snap.eggsEaten, fliesEaten: snap.fliesEaten, podsHit: snap.podsHit,
      maxCombo: snap.maxCombo, time: snap.time, heftLevel: snap.heftLevel, ending: null
    });
  }

  function accuracy() {
    if (!run || !run.shots) return 0;
    return clamp(Math.round(100 * (run.shots - run.misses - run.podsHit) / run.shots), 0, 100);
  }

  function saveBest() {
    if (run && run.score > saved.best) {
      saved.best = run.score;
      store.set("best", saved.best);
    }
  }

  /* ─────────────────────────── Stage scaling ─────────────────────────── */

  function resizeStage() {
    const rect = stage.getBoundingClientRect();
    const u = rect.width / W;
    stage.style.setProperty("--u", u.toFixed(4) + "px");
    dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const bw = Math.round(W * dpr);
    const bh = Math.round(H * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
  }

  /* ─────────────────────────── Pointer input ─────────────────────────── */

  function pointerToWorld(e) {
    const rect = stage.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - rect.left) / rect.width) * W, 0, W),
      y: clamp(((e.clientY - rect.top) / rect.height) * H, 0, H)
    };
  }

  function updatePointer(e) {
    const p = pointerToWorld(e);
    input.pointer.x = p.x;
    input.pointer.y = p.y;
    input.pointerActive = true;
  }

  /* ─────────────────────────── Screen plumbing ─────────────────────────── */

  function setMode(next) {
    mode = next;
    stage.dataset.state = next;
  }

  function openScreen(name) {
    for (const key of Object.keys(SCREEN_IDS)) {
      const node = $(SCREEN_IDS[key]);
      if (!node) continue;
      if (key === name) {
        node.hidden = false;
        node.classList.remove("is-open");
        void node.offsetWidth;
        node.classList.add("is-open");
        node.querySelectorAll(".howto-card, .pause-card, .result-card").forEach((c) => c.classList.add("is-open"));
      } else {
        node.hidden = true;
        node.classList.remove("is-open");
        node.querySelectorAll(".howto-card, .pause-card, .result-card").forEach((c) => c.classList.remove("is-open"));
      }
    }
  }

  function focusIn(selector) {
    window.setTimeout(() => {
      const node = typeof selector === "string" ? document.querySelector(selector) : selector;
      if (node && typeof node.focus === "function") {
        try { node.focus({ preventScroll: true }); } catch (err) { node.focus(); }
      }
    }, 40);
  }

  function hideGameUI() {
    el.hud.hidden = true;
    el.tipBar.hidden = true;
    el.touchControls.hidden = true;
    el.banner.classList.remove("show");
    el.swarmPanel.classList.remove("warn", "danger", "hit", "boss-enraged");
    el.bossBar.hidden = true;
    el.swarmCaption.style.display = "";
  }

  function updateTitleMeta() {
    el.titleBest.textContent = fmt(saved.best);
    const unique = Array.from(new Set(saved.endings));
    el.titleEndings.textContent = unique.length + " / 2";
  }

  function setMute(m, silent) {
    saved.muted = !!m;
    Sfx.setMuted(saved.muted);
    stage.classList.toggle("muted", saved.muted);
    el.btnMute.setAttribute("aria-label", saved.muted ? "Unmute sound" : "Mute sound");
    el.btnTitleMute.setAttribute("aria-label", saved.muted ? "Unmute sound" : "Mute sound");
    el.btnPauseSound.textContent = "SOUND: " + (saved.muted ? "OFF" : "ON");
    store.set("muted", saved.muted);
    if (!silent) Sfx.play("ui");
  }

  function toggleMute() {
    setMute(!saved.muted, false);
  }

  function showBanner(kicker, title, tone, duration) {
    el.bannerKicker.textContent = kicker || "";
    el.bannerTitle.textContent = title || "";
    el.banner.className = "banner" + (tone ? " " + tone : "");
    el.banner.style.animationDuration = (duration || 2.2) + "s";
    void el.banner.offsetWidth;
    el.banner.classList.add("show");
  }

  function statHTML(items) {
    return items.map((it) =>
      `<div class="stat${it.gold ? " gold" : ""}"><span>${it.label}</span><strong>${it.value}</strong></div>`
    ).join("");
  }

  function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  /* ─────────────────────────── HUD ─────────────────────────── */

  const HEFT_ROMAN = ["I", "II", "III", "IV", "V"];
  const HEFT_HINTS = ["JUST RIGHT", "LONGER REACH", "BIGGER REACH", "HEAVYWEIGHT", "SWAMP UNIT"];

  function flashSwarmBar() {
    el.swarmPanel.classList.remove("hit");
    void el.swarmPanel.offsetWidth;
    el.swarmPanel.classList.add("hit");
  }

  function updateHud(force) {
    if (!play || el.hud.hidden) return;
    const act = ACTS[play.actIndex];
    const actKey = act.id;
    if (force || hudCache.actKey !== actKey) {
      hudCache.actKey = actKey;
      el.actNum.textContent = act.numeral;
      el.actName.textContent = act.name;
    }
    const heft = play.player.heft;
    if (force || hudCache.heft !== heft) {
      hudCache.heft = heft;
      el.heftName.textContent = HEFT_ROMAN[heft];
      el.heftHint.textContent = HEFT_HINTS[heft];
      const pips = el.heftPips.children;
      for (let i = 0; i < pips.length; i++) pips[i].classList.toggle("on", i <= heft);
    }
    const score = Math.round(run.score);
    if (force || hudCache.score !== score) {
      hudCache.score = score;
      el.score.textContent = fmt(score);
    }
    const pct = clamp(play.swarm, 0, 100);
    const pctInt = Math.floor(pct);
    const level = pct >= 82 ? "danger" : pct >= 60 ? "warn" : "calm";
    const status = pct >= 82 ? "FRENZY!" : pct >= 60 ? "SWARMING" : pct >= 35 ? "BUZZING" : "STIRRING";
    if (force || Math.abs(hudCache.swarmPct - pct) > 0.04) {
      hudCache.swarmPct = pct;
      el.swarmFill.style.width = pct.toFixed(1) + "%";
    }
    if (force || hudCache.swarmPctInt !== pctInt) {
      hudCache.swarmPctInt = pctInt;
      el.swarmPct.textContent = pctInt + "%";
      el.swarmProgress.setAttribute("aria-valuenow", String(pctInt));
    }
    if (force || hudCache.swarmStatus !== status) {
      hudCache.swarmStatus = status;
      el.swarmStatus.textContent = status;
    }
    if (force || hudCache.swarmLevel !== level) {
      hudCache.swarmLevel = level;
      el.swarmPanel.classList.toggle("warn", level === "warn");
      el.swarmPanel.classList.toggle("danger", level === "danger");
    }
    // chain pill
    const showCombo = play.combo >= 2 && play.comboTimer > 0 && !(play.boss && (play.boss.state === "spent" || play.boss.state === "swallow"));
    const comboKey = showCombo ? play.combo + "|" + (play.combo >= 5 ? "hot" : "cool") : "off";
    if (force || hudCache.comboKey !== comboKey) {
      hudCache.comboKey = comboKey;
      if (showCombo) {
        el.combo.textContent = "CHAIN ×" + play.combo;
        el.combo.classList.add("show");
        el.combo.classList.toggle("hot", play.combo >= 5);
      } else {
        el.combo.classList.remove("show", "hot");
      }
    }
    // boss health
    const boss = play.boss;
    if (boss) {
      const maxHp = boss.maxHp;
      if (force || hudCache.bossMax !== maxHp) {
        hudCache.bossMax = maxHp;
        el.bossPips.innerHTML = Array.from({ length: maxHp }, () => "<i></i>").join("");
      }
      const bkey = boss.hp + "|" + (boss.enraged ? "e" : "n") + "|" + boss.state;
      if (force || hudCache.bossKey !== bkey) {
        hudCache.bossKey = bkey;
        const pips = el.bossPips.children;
        for (let i = 0; i < pips.length; i++) pips[i].classList.toggle("lost", i >= boss.hp);
        el.bossHp.textContent = boss.state === "spent" || boss.state === "swallow" ? "0" : String(Math.max(0, boss.hp));
        el.swarmPanel.classList.toggle("boss-enraged", !!boss.enraged && boss.state === "fight");
      }
      el.bossBar.hidden = false;
      el.swarmCaption.style.display = "none";
    } else if (force || hudCache.bossShown) {
      el.bossBar.hidden = true;
      el.swarmCaption.style.display = "";
    }
    hudCache.bossShown = !!boss;
  }

  /* ─────────────────────────── Story screens ─────────────────────────── */

  function openStory(type, nextAct, cleared) {
    actIndex = nextAct;
    const act = ACTS[nextAct];
    storyCtx = { type, nextAct, cleared: cleared || null };
    play = null;
    setMode("story");
    hideGameUI();
    el.storyClear.hidden = type !== "between";
    if (type === "between" && cleared) {
      el.storyClear.textContent = "ACT " + cleared.actNumeral + " CLEARED · " + fmt(cleared.score) + " PTS";
      el.storyStats.hidden = false;
      el.storyStats.innerHTML = statHTML([
        { label: "Flies eaten", value: fmt(run.fliesEaten), gold: true },
        { label: "Best chain", value: "×" + run.maxCombo },
        { label: "Accuracy", value: accuracy() + "%" },
        { label: "Act time", value: formatTime(cleared.time) }
      ]);
    } else {
      el.storyStats.hidden = true;
      el.storyStats.innerHTML = "";
    }
    el.storyNumeral.textContent = act.numeral;
    el.storyKicker.textContent = act.kicker;
    el.storyTitle.innerHTML = act.storyTitle;
    el.storyCopy.textContent = act.storyCopy;
    el.storyWhisper.textContent = act.whisper;
    el.storyGoLabel.textContent = type === "between" ? "ENTER ACT " + act.numeral : act.enter;
    el.storyNote.textContent = isTouch ? "Tap a fly to lick · arrow buttons to hop" : "A / D to hop · Mouse to aim · Click to lick";
    Sfx.setDucked(false);
    Sfx.setMusic(act.music);
    openScreen("story");
    focusIn("#btn-story-go");
  }

  function beginActFromStory() {
    if (mode !== "story" || !storyCtx) return;
    const next = storyCtx.nextAct;
    actIndex = next;
    run.snapshot = snapshotRun();
    hideGameUI();
    setupAct(actIndex);
    setMode("playing");
    openScreen(null);
    el.hud.hidden = false;
    el.touchControls.hidden = !isTouch;
    Sfx.setDucked(false);
    Sfx.setMusic(ACTS[actIndex].music);
    blurActive();
  }

  function startRun() {
    Sfx.unlock();
    Sfx.play("ui");
    run = newRun();
    endingFlavor = null;
    openStory("intro", 0);
  }

  function goTitle() {
    setMode("title");
    play = null;
    run = null;
    storyCtx = null;
    hideGameUI();
    updateTitleMeta();
    Sfx.setDucked(false);
    Sfx.setMusic("title");
    openScreen("title");
    Sfx.play("back");
    focusIn("#btn-start");
  }

  /* ─────────────────────────── Pause / how-to ─────────────────────────── */

  function pauseGame() {
    if (mode !== "playing" || !play || play.swallow) return;
    setMode("paused");
    input.left = false;
    input.right = false;
    el.touchControls.hidden = true;
    el.banner.classList.remove("show");
    Sfx.setDucked(true);
    Sfx.play("ui");
    openScreen("pause");
    focusIn("#btn-resume");
  }

  function resumeGame() {
    if (mode !== "paused" || !play) return;
    setMode("playing");
    openScreen(null);
    el.touchControls.hidden = !isTouch;
    Sfx.setDucked(false);
    Sfx.play("ui");
    lastTs = performance.now();
    blurActive();
  }

  function restartAct() {
    if (!run || !play && mode !== "gameover" && mode !== "paused") return;
    if (mode === "paused" && play && play.swallow) return;
    Sfx.unlock();
    Sfx.setDucked(false);
    restoreRun(run.snapshot);
    run.retries = (run.retries || 0) + 1;
    hideGameUI();
    setupAct(actIndex);
    setMode("playing");
    openScreen(null);
    el.hud.hidden = false;
    el.touchControls.hidden = !isTouch;
    Sfx.setMusic(ACTS[actIndex].music);
    Sfx.play("ui");
    blurActive();
  }

  function openHowto(from) {
    Sfx.unlock();
    Sfx.play("ui");
    howtoReturn = from === "pause" ? "pause" : "title";
    setMode("howto");
    openScreen("howto");
    focusIn("#btn-howto-close");
  }

  function closeHowto() {
    Sfx.unlock();
    Sfx.play("back");
    if (howtoReturn === "pause" && play) {
      setMode("paused");
      openScreen("pause");
      focusIn("#btn-pause-howto");
    } else {
      setMode("title");
      openScreen("title");
      focusIn("#btn-howto");
    }
  }

  /* ─────────────────────────── Game over ─────────────────────────── */

  function triggerGameOver() {
    if (mode !== "playing") return;
    setMode("gameover");
    input.left = false;
    input.right = false;
    saveBest();
    const act = ACTS[actIndex];
    const bossLost = play && play.boss && play.boss.state === "spent";
    el.goActNum.textContent = act.numeral;
    el.gameoverCopy.textContent = bossLost
      ? "So close. The Queen’s brood closes over the lily pad before Bumpy can finish the job. The swamp goes quiet again—for all the wrong reasons."
      : "A billion wings close over the lily pad. The swamp goes quiet again—for all the wrong reasons.";
    el.gameoverStats.innerHTML = statHTML([
      { label: "Score", value: fmt(run.score), gold: true },
      { label: "Flies eaten", value: fmt(run.fliesEaten) },
      { label: "Best chain", value: "×" + run.maxCombo },
      { label: "Accuracy", value: accuracy() + "%" }
    ]);
    hideGameUI();
    Sfx.setDucked(false);
    Sfx.setMusic(null);
    Sfx.play("lose");
    openScreen("gameover");
    focusIn("#btn-retry");
  }

  /* ─────────────────────────── Endings ─────────────────────────── */

  function goChoice() {
    setMode("choice");
    endingT = 0;
    endingFlavor = { wingSeeds: Array.from({ length: 7 }, () => ({ ph: Math.random() * TAU, sp: 0.2 + Math.random() * 0.4, off: Math.random() })) };
    hideGameUI();
    Sfx.setDucked(false);
    Sfx.setMusic("dawn");
    Sfx.play("choice");
    openScreen("choice");
    focusIn("#screen-choice");
  }

  function chooseEnding(kind) {
    if (mode !== "choice" || (kind !== "eat" && kind !== "spare")) return;
    Sfx.unlock();
    run.ending = kind;
    if (!saved.endings.includes(kind)) {
      saved.endings.push(kind);
      store.set("endings", saved.endings);
    }
    saveBest();
    updateTitleMeta();
    setMode("ending");
    endingT = 0;
    const eat = kind === "eat";
    el.endingKicker.textContent = "ENDING " + (eat ? "1" : "2") + " OF 2 · " + (eat ? "THE LAST BITE" : "THE ONLY OTHER THING ALIVE");
    el.endingTitle.innerHTML = eat ? "THE LAST <span>BITE.</span>" : "THE ONLY OTHER <span>THING ALIVE.</span>";
    el.endingCopy.textContent = eat
      ? "Bumpy chews. The last fly is gone. The swamp is finally, perfectly silent—no hum, no wings, no buzz. He is the last frog on earth, and the only living thing left to hear it."
      : "Bumpy lets it live. The fly circles once, then settles between his eyes like it owns the place. One day it will lay eggs. One day there will be a swarm again. He decides that is a problem for a future frog.";
    el.endingWhisper.textContent = eat
      ? "“He won. He is also completely alone.”"
      : "“The swamp is still not quiet. Good.”";
    el.endingStats.innerHTML = statHTML([
      { label: "Score", value: fmt(run.score), gold: true },
      { label: "Flies eaten", value: fmt(run.fliesEaten) },
      { label: "Best chain", value: "×" + run.maxCombo },
      { label: "Accuracy", value: accuracy() + "%" }
    ]);
    hideGameUI();
    openScreen("ending");
    Sfx.play(eat ? "gulp" : "win");
    focusIn("#btn-play-again");
  }

  /* ─────────────────────────── Act setup ─────────────────────────── */

  function frogMouth(p) {
    const pl = p.player;
    return Art.bumpyMouth({ x: pl.x, baseY: pl.baseY, heft: pl.heft, bob: pl.bob || 0 });
  }

  function setupAct(index) {
    const act = ACTS[index];
    const heft = heftForMeals(run.meals);
    run.heftLevel = heft;
    const st0 = playerStats(heft);
    const now = performance.now();
    lastTs = now;
    play = {
      actIndex: index, t: 0,
      player: {
        x: 640, baseY: GROUND_Y, heft, stun: 0, tongueCd: 0, gulp: 0,
        blink: 0, blinkT: rand(1.4, 3.2), blinking: 0, bob: 0, hopPhase: 0, hopAmp: 0, moving: false,
        mouthOpen: 0, hitFlash: 0, padRx: st0.padRx, padRy: st0.padRy
      },
      tongue: {
        active: false, phase: "idle", dirX: 0, dirY: -1, tipDist: 0, targetDist: 0,
        tipX: 0, tipY: 0, carried: null, hitSomething: false
      },
      swarm: 8,
      flies: [], eggs: [], clouds: [], bombs: [], particles: [], floaters: [], pendingSpawns: [], pods: [],
      boss: null, swallow: null,
      waveIndex: 0, waveActive: false, intermission: 1.7, eggTimer: act.eggFirst,
      combo: 0, comboTimer: 0,
      shakeT: 0, shakeDur: 0.01, shakeMag: 0,
      flash: null,
      tipLeft: act.tipTime,
      tipFade: false,
      finished: false,
      dead: false
    };
    play.pods = act.pods.map(([x, y], i) => ({
      x, y, active: true, respawn: 0, phase: i * 2.1 + 0.45, scale: 0.01, palette: Art.PALETTES[act.palette]
    }));

    if (act.boss) {
      play.boss = {
        x: 640, y: -170, startX: 640, startY: -170, t: 0, enterT: 0,
        hp: act.boss.hp, maxHp: act.boss.hp, state: "enter",
        enraged: false, enragedShown: false, hitFlash: 0, invuln: 0,
        alpha: 0, scale: 0.72,
        spawnTimer: 4.2, pulseTimer: 7.0, attackTimer: 5.2,
        spentT: 0, swallowT: 0, minionIndex: 0
      };
      play.pendingSpawns.push(
        { type: "guard", delay: 0.55, x: 470, y: 235, opts: { escort: true, escortAngle: Math.PI } },
        { type: "guard", delay: 0.78, x: 810, y: 235, opts: { escort: true, escortAngle: 0 } }
      );
    }

    // reset the HUD cache and paint everything fresh
    hudCache.actKey = ""; hudCache.score = -1; hudCache.comboKey = ""; hudCache.swarmPct = -1;
    hudCache.swarmPctInt = -1; hudCache.swarmStatus = ""; hudCache.swarmLevel = ""; hudCache.heft = -1;
    hudCache.bossKey = ""; hudCache.bossMax = -1; hudCache.bossShown = !!play.boss;
    el.swarmPanel.classList.remove("warn", "danger", "hit", "boss-enraged");
    el.hud.hidden = false;
    el.tipBar.hidden = false;
    el.tipBar.classList.remove("fade");
    el.tipText.textContent = isTouch ? act.tipTouch : act.tip;
    updateHud(true);
    if (act.boss) {
      showBanner("ACT " + act.numeral + " · SHE IS WAITING", act.name, "berry", 2.25);
    } else {
      showBanner("ACT " + act.numeral + " · " + act.kicker, act.name, "gold", 2.1);
    }
  }

  /* ─────────────────────────── Feedback helpers ─────────────────────────── */

  function addShake(mag, dur) {
    if (!play) return;
    if (mag >= play.shakeMag || play.shakeT <= 0) {
      play.shakeMag = mag;
      play.shakeDur = dur;
      play.shakeT = dur;
    }
  }

  function flashScreen(rgb, alpha) {
    if (play) play.flash = { color: rgb, a: alpha };
  }

  function addFloater(text, x, y, color, size) {
    if (!play) return;
    play.floaters.push({ text, x, y, color: color || "#fff4d9", size: size || 20, life: 1.05, maxLife: 1.05, vy: -46 });
    if (play.floaters.length > 24) play.floaters.shift();
  }

  function burst(x, y, count, opts) {
    if (!play) return;
    opts = opts || {};
    const colors = opts.colors || ["#ffd166", "#fff3c4", "#ffb347"];
    const sMin = (opts.speed && opts.speed[0]) || 60;
    const sMax = (opts.speed && opts.speed[1]) || 220;
    const zMin = (opts.size && opts.size[0]) || 2;
    const zMax = (opts.size && opts.size[1]) || 5;
    const lMin = (opts.life && opts.life[0]) || 0.3;
    const lMax = (opts.life && opts.life[1]) || 0.7;
    const baseAngle = opts.angle != null ? opts.angle : 0;
    const spread = opts.angle != null ? (opts.spread != null ? opts.spread : Math.PI) : TAU;
    const gravity = opts.gravity != null ? opts.gravity : 180;
    const drag = opts.drag != null ? opts.drag : 1.3;
    for (let i = 0; i < count; i++) {
      const a = opts.angle != null ? baseAngle + rand(-spread, spread) : rand(0, TAU);
      const sp = rand(sMin, sMax);
      const life = rand(lMin, lMax);
      play.particles.push({
        x: x + rand(-4, 4), y: y + rand(-4, 4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life, maxLife: life, size: rand(zMin, zMax), color: pick(colors), gravity, drag,
        shape: opts.shape || "circle", rot: rand(0, TAU), vr: rand(-9, 9), grow: opts.grow || 0
      });
    }
    if (play.particles.length > 380) play.particles.splice(0, play.particles.length - 380);
  }

  function ringParticle(x, y, color, startR, endR, life) {
    if (!play) return;
    play.particles.push({
      x, y, vx: 0, vy: 0, life, maxLife: life, size: startR, endSize: endR, color,
      gravity: 0, drag: 0, shape: "ring", rot: 0, vr: 0
    });
  }

  function addSwarm(delta, bar) {
    if (!play) return;
    play.swarm = clamp(play.swarm + delta, 0, 100);
    if (bar) flashSwarmBar();
  }

  function resetCombo() {
    if (!play) return;
    if (play.combo !== 0) {
      play.combo = 0;
      play.comboTimer = 0;
    }
  }

  function addComboScore(base, x, y) {
    const p = play;
    p.combo = Math.min(999, p.combo + 1);
    p.comboTimer = 2.6;
    if (p.combo > run.maxCombo) run.maxCombo = p.combo;
    const mult = 1 + 0.2 * Math.min(p.combo - 1, 8);
    const pts = Math.round(base * mult);
    run.score += pts;
    addFloater("+" + fmt(pts) + (p.combo >= 2 ? "  ×" + p.combo : ""), x, y, p.combo >= 5 ? "#ffd166" : "#fff4d9", 20 + Math.min(8, p.combo * 1.3));
    if (p.combo === 3 || p.combo === 6 || p.combo === 9) Sfx.play("combo");
    return pts;
  }

  function updateHeft() {
    const p = play;
    const next = heftForMeals(run.meals);
    if (next > p.player.heft) {
      p.player.heft = next;
      run.heftLevel = next;
      const st = playerStats(next);
      p.player.padRx = st.padRx;
      p.player.padRy = st.padRy;
      const m = frogMouth(p);
      Sfx.play("heft");
      addShake(3.5, 0.22);
      addFloater("HEFT UP!  LONGER REACH", p.player.x, m.y - 92, "#b9f25b", 22);
      burst(p.player.x, p.player.baseY - 80, 16, {
        colors: ["#b9f25b", "#fff3c4", "#8cd94a"], speed: [80, 260], size: [2, 6], life: [0.35, 0.8], gravity: -90, angle: -Math.PI / 2, spread: 1.15
      });
      el.heftPanel.classList.remove("bump");
      void el.heftPanel.offsetWidth;
      el.heftPanel.classList.add("bump");
      window.setTimeout(() => el.heftPanel.classList.remove("bump"), 680);
    }
  }

  function applyStun(duration, fromPod) {
    const p = play;
    const pl = p.player;
    const tg = p.tongue;
    pl.stun = Math.max(pl.stun, duration);
    if (tg.active) {
      tg.active = false;
      tg.phase = "idle";
      tg.carried = null;
      tg.tipDist = 0;
    }
    pl.tongueCd = Math.max(pl.tongueCd, 0.35);
    resetCombo();
    if (!fromPod) {
      addShake(6, 0.25);
      flashScreen("160,240,110", 0.14);
      Sfx.play("miss");
      burst(pl.x, pl.baseY - 70, 14, {
        colors: ["#d7f57d", "#8fe06a", "#f6ffc8"], speed: [60, 240], size: [2, 5.5], life: [0.3, 0.7], gravity: 100
      });
    }
  }

  /* ─────────────────────────── Shooting & catching ─────────────────────────── */

  function tryShoot() {
    if (mode !== "playing" || !play || play.swallow) return;
    const p = play;
    const pl = p.player;
    const tg = p.tongue;
    if (pl.stun > 0 || tg.active || pl.tongueCd > 0) return;
    if (p.boss && p.boss.state === "swallow") return;
    const mouth = frogMouth(p);
    let dx = input.pointer.x - mouth.x;
    let dy = input.pointer.y - mouth.y;
    let len = Math.hypot(dx, dy);
    if (len < 1) { dx = 0; dy = -1; len = 1; }
    const st = playerStats(pl.heft);
    tg.active = true;
    tg.phase = "out";
    tg.dirX = dx / len;
    tg.dirY = dy / len;
    tg.tipDist = 0;
    tg.targetDist = clamp(len, 26, st.reach);
    tg.carried = null;
    tg.hitSomething = false;
    tg.tipX = mouth.x;
    tg.tipY = mouth.y;
    run.shots++;
    Sfx.play("lick");
    burst(mouth.x + tg.dirX * 22, mouth.y + tg.dirY * 22, 3, {
      colors: ["#ff9cbd", "#ffd0df"], speed: [40, 110], size: [1.5, 3], life: [0.15, 0.3], gravity: 0
    });
  }

  function endTongue() {
    const p = play;
    if (!p) return;
    const tg = p.tongue;
    tg.active = false;
    tg.phase = "idle";
    tg.carried = null;
    tg.tipDist = 0;
    tg.hitSomething = false;
    p.player.tongueCd = playerStats(p.player.heft).cooldown;
  }

  function registerMiss() {
    const p = play;
    const act = ACTS[p.actIndex];
    run.misses++;
    resetCombo();
    addSwarm(act.missSwarm, true);
    Sfx.play("miss");
    addShake(2.5, 0.15);
    const m = frogMouth(p);
    addFloater("MISS  +" + act.missSwarm + "%", m.x, m.y - 56, "#ffcf9e", 15);
  }

  function findTongueHit(x1, y1, x2, y2) {
    const p = play;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    let best = null;
    function consider(kind, obj, px, py, radius) {
      const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
      const qx = x1 + dx * t;
      const qy = y1 + dy * t;
      const dd = Math.hypot(px - qx, py - qy);
      if (dd <= radius + 10) {
        if (!best || t < best.t - 1e-5 || (Math.abs(t - best.t) <= 1e-5 && dd < best.dd)) {
          best = { kind, obj, t, dd, x: qx, y: qy, px, py };
        }
      }
    }
    for (const pod of p.pods) if (pod.active && pod.scale > 0.65) consider("pod", pod, pod.x, pod.y, 28);
    for (const egg of p.eggs) consider("egg", egg, egg.x, egg.y, 27);
    for (const f of p.flies) {
      if (f.scatter) continue;
      consider("fly", f, f.x, f.y, (f.radius + 2) * (f.scale != null ? Math.min(1, f.scale + 0.2) : 1));
    }
    const b = p.boss;
    if (b && (b.state === "fight" || b.state === "spent")) {
      consider("boss", b, b.x, b.y + 6, b.state === "spent" ? 60 : 62);
    }
    return best;
  }

  function handleTongueHit(hit, tipX, tipY) {
    const p = play;
    const tg = p.tongue;
    const act = ACTS[p.actIndex];
    tg.hitSomething = true;
    tg.tipX = tipX;
    tg.tipY = tipY;

    if (hit.kind === "pod") {
      const pod = hit.obj;
      pod.active = false;
      pod.scale = 0;
      pod.respawn = 6.4;
      run.podsHit++;
      resetCombo();
      addSwarm(act.podSwarm, true);
      applyStun(1.15, true);
      Sfx.play("pod");
      addShake(10, 0.35);
      flashScreen("160,240,110", 0.2);
      burst(pod.x, pod.y, 24, {
        colors: ["#d7f57d", "#8fe06a", "#f6ffc8", "#2d8a5a"], speed: [80, 330], size: [2, 6.5], life: [0.35, 0.85], gravity: 160
      });
      ringParticle(pod.x, pod.y, "rgba(190,245,120,0.75)", 26, 92, 0.48);
      p.clouds.push({ x: pod.x, y: pod.y, r: 60, life: 2.2, maxLife: 2.2, seed: Math.random() * 10, cosmetic: true });
      addFloater("SPORE BURST!  +" + act.podSwarm + "%", pod.x, pod.y - 40, "#ffd166", 19);
      tg.phase = "back";
      return;
    }

    if (hit.kind === "egg") {
      const egg = hit.obj;
      p.eggs = p.eggs.filter((e) => e !== egg);
      tg.carried = { kind: "egg", x: egg.x, y: egg.y, phase: egg.phase };
      tg.phase = "back";
      burst(egg.x, egg.y, 6, {
        colors: ["#ffe9a8", "#ffd166", "#fffbe8"], speed: [30, 130], size: [2, 4], life: [0.2, 0.45], gravity: 100
      });
      return;
    }

    if (hit.kind === "fly") {
      const f = hit.obj;
      if (f.type === "guard" && f.armor > 0) {
        f.armor = 0;
        f.hitFlash = 1;
        tg.phase = "back";
        Sfx.play("crack");
        addShake(5, 0.2);
        burst(f.x, f.y, 12, {
          colors: ["#ffb3a6", "#ffe08a", "#541a29", "#ffd9c9"], speed: [60, 260], size: [2, 5], life: [0.3, 0.65], gravity: 260
        });
        addFloater("CRACK!", f.x, f.y - 34, "#ffe08a", 19);
        return;
      }
      p.flies = p.flies.filter((x) => x !== f);
      tg.carried = { kind: "fly", type: f.type, x: f.x, y: f.y, angle: f.angle, phase: f.phase };
      tg.phase = "back";
      burst(f.x, f.y, 8, {
        colors: ["#fff3c4", "#ffd166", f.type === "dart" ? "#61e2ff" : f.type === "bait" ? "#ff9166" : "#ffc857"],
        speed: [50, 200], size: [2, 5], life: [0.2, 0.5], gravity: 120
      });
      return;
    }

    if (hit.kind === "boss") {
      const b = hit.obj;
      if (b.state === "spent") {
        startSwallow();
        return;
      }
      if (b.invuln > 0) {
        tg.phase = "back";
        return;
      }
      b.hp = Math.max(0, b.hp - 1);
      b.hitFlash = 1;
      b.invuln = 0.28;
      addComboScore(FLY_POINTS.queenHit, hit.px, hit.py - 46);
      Sfx.play("queenHit");
      addShake(9, 0.3);
      burst(hit.px, hit.py, 18, {
        colors: ["#ffb3d9", "#ffe08a", "#ff7f9e", "#fff3d4"], speed: [90, 350], size: [2, 6.5], life: [0.3, 0.75], gravity: 180
      });
      ringParticle(hit.px, hit.py, "rgba(255,190,220,0.65)", 18, 76, 0.36);
      flashScreen("255,220,190", 0.12);
      if (b.hp <= Math.ceil(b.maxHp / 2) && !b.enraged) {
        b.enraged = true;
        if (!b.enragedShown) {
          b.enragedShown = true;
          Sfx.play("queenEnrage");
          addShake(12, 0.5);
          flashScreen("255,90,110", 0.24);
          showBanner("THE QUEEN IS ENRAGED", "SWAT THE SKIES", "berry", 1.9);
          addFloater("ENRAGED!", b.x, b.y - 118, "#ff9a82", 24);
        }
      }
      if (b.hp <= 0) {
        enterSpent();
        return;
      }
      tg.phase = "back";
    }
  }

  function consumeCarried() {
    const p = play;
    const tg = p.tongue;
    const c = tg.carried;
    if (!c) return;
    tg.carried = null;
    const pl = p.player;
    const act = ACTS[p.actIndex];
    const mouth = frogMouth(p);
    if (c.kind === "fly") {
      const base = FLY_POINTS[c.type] || 100;
      addComboScore(base, mouth.x, mouth.y - 56);
      run.catches++;
      run.fliesEaten++;
      run.meals++;
      addSwarm(-act.catchSwarm, false);
      pl.gulp = 1;
      Sfx.play("catch");
      addShake(c.type === "guard" ? 4 : 2, 0.15);
      burst(mouth.x, mouth.y - 10, c.type === "guard" ? 15 : 9, {
        colors: ["#fff3c4", "#ffd166", "#b9f25b", "#ff9cbd"], speed: [50, 220], size: [2, 5.5], life: [0.25, 0.6],
        gravity: 220, angle: -Math.PI / 2, spread: 1.15
      });
      updateHeft();
    } else if (c.kind === "egg") {
      addComboScore(FLY_POINTS.egg, mouth.x, mouth.y - 52);
      run.catches++;
      run.eggsEaten++;
      addSwarm(-1.5, false);
      pl.gulp = 1;
      Sfx.play("egg");
      burst(mouth.x, mouth.y - 10, 8, {
        colors: ["#fffbe8", "#ffe9a8", "#ffb347"], speed: [40, 170], size: [2, 4.5], life: [0.2, 0.5], gravity: 200
      });
    }
  }

  function updateTongue(dt) {
    const p = play;
    const pl = p.player;
    const tg = p.tongue;
    if (!tg.active) {
      if (pl.tongueCd > 0) pl.tongueCd = Math.max(0, pl.tongueCd - dt);
      return;
    }
    const mouth = frogMouth(p);
    const speedOut = 1780;
    const speedBack = 1640;

    if (tg.phase === "out") {
      const prevDist = tg.tipDist;
      tg.tipDist = Math.min(tg.targetDist, tg.tipDist + speedOut * dt);
      const prevX = mouth.x + tg.dirX * prevDist;
      const prevY = mouth.y + tg.dirY * prevDist;
      const newX = mouth.x + tg.dirX * tg.tipDist;
      const newY = mouth.y + tg.dirY * tg.tipDist;
      tg.tipX = newX;
      tg.tipY = newY;
      const hit = findTongueHit(prevX, prevY, newX, newY);
      if (hit) {
        handleTongueHit(hit, newX, newY);
        if (!play || tg.phase === "idle") return;
      }
      if (tg.phase === "out") {
        if (tg.tipDist >= tg.targetDist - 0.001) tg.phase = "back";
        else return;
      }
    }

    if (tg.phase === "back") {
      tg.tipDist = Math.max(0, tg.tipDist - speedBack * dt);
      tg.tipX = mouth.x + tg.dirX * tg.tipDist;
      tg.tipY = mouth.y + tg.dirY * tg.tipDist;
      if (tg.tipDist <= 0.01) {
        if (tg.carried) {
          consumeCarried();
          if (!play || mode !== "playing") return;
        } else if (!tg.hitSomething) {
          registerMiss();
        }
        endTongue();
      }
    }
  }

  /* ─────────────────────────── Flies: spawning & motion ─────────────────────────── */

  const easeInCubic = (x) => x * x * x;
  const BIRD_Y_MIN = 140;
  const BIRD_Y_MAX = 460;

  function flyPickWaypoint(f) {
    const p = play;
    f.waypointT = rand(1.3, 2.9) * (f.type === "dart" ? 0.72 : 1);
    for (let i = 0; i < 12; i++) {
      const tx = rand(120, W - 120);
      const ty = rand(160, 446);
      if (i < 7 && Math.hypot(tx - f.x, ty - f.y) < 150) continue;
      let blocked = false;
      for (const pod of p.pods) {
        if (pod.active && Math.hypot(tx - pod.x, ty - pod.y) < 92) { blocked = true; break; }
      }
      if (!blocked && f.type !== "bait" && p.boss && p.boss.state !== "spent") {
        if (Math.hypot(tx - p.boss.x, ty - p.boss.y) < 130) blocked = true;
      }
      if (!blocked) { f.tx = tx; f.ty = ty; return; }
    }
    f.tx = rand(150, W - 150);
    f.ty = rand(175, 430);
  }

  function createFly(type, x, y, opts) {
    opts = opts || {};
    const p = play;
    const sp = FLY_SPEEDS[type] || FLY_SPEEDS.drone;
    const enraged = !!(p.boss && p.boss.enraged);
    const speed = rand(sp[0], sp[1]) * (enraged ? 1.14 : 1);
    const f = {
      type, x, y, speed, radius: Art.FLY_RADIUS[type] || 22,
      heading: rand(0, TAU), angle: 0, phase: rand(0, TAU), age: 0,
      armor: type === "guard" ? 1 : 0, hitFlash: 0,
      scale: opts.scale != null ? opts.scale : 0.22, targetScale: opts.targetScale || 1,
      alpha: 0.1, tx: x, ty: y, waypointT: 0, orbit: null,
      escort: opts.escort ? {
        angle: opts.escortAngle != null ? opts.escortAngle : rand(0, TAU),
        radius: 170 + rand(-6, 6), dir: opts.escortDir || 1
      } : null,
      scatter: false, scatterT: 0, scatterAngle: 0, scatterSpeed: 0
    };
    f.angle = f.heading;
    if (!f.escort) flyPickWaypoint(f);
    return f;
  }

  function spawnFlyNow(entry) {
    const p = play;
    const opts = Object.assign({}, entry.opts || {});
    const f = createFly(entry.type, entry.x, entry.y, opts);
    p.flies.push(f);
    if (!f.escort) {
      const job = opts.burstColors || ["#ffe7a6", "#ffd166", "#fff3c4"];
      burst(entry.x, entry.y, 7, {
        colors: job, speed: [30, 140], size: [1.5, 4], life: [0.2, 0.45], gravity: -20
      });
      ringParticle(entry.x, entry.y, "rgba(255, 220, 140, 0.35)", 6, 34, 0.3);
    }
    return f;
  }

  function scatterFly(f) {
    if (f.scatter) return;
    const p = play;
    const bx = p.boss ? p.boss.x : W / 2;
    f.scatter = true;
    f.orbit = null;
    f.escort = null;
    f.scatterT = 0;
    let dx = f.x - bx;
    if (Math.abs(dx) < 90) dx = (Math.random() < 0.5 ? -1 : 1) * rand(90, 160);
    const dir = dx >= 0 ? 1 : -1;
    f.scatterAngle = dir > 0 ? rand(-0.35, 0.25) : Math.PI + rand(-0.25, 0.35);
    f.scatterSpeed = Math.max(300, f.speed * 2.7);
  }

  function updateFlies(dt) {
    const p = play;
    const b = p.boss;
    for (let i = p.flies.length - 1; i >= 0; i--) {
      const f = p.flies[i];
      f.age += dt;
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt * 3.6);
      f.scale += (f.targetScale - f.scale) * Math.min(1, dt * 7);
      f.alpha += (1 - f.alpha) * Math.min(1, dt * 8);

      if (f.scatter) {
        f.scatterT += dt;
        const sp = f.scatterSpeed;
        const vx = Math.cos(f.scatterAngle) * sp;
        const vy = Math.sin(f.scatterAngle) * sp * 0.3 - sp * (0.55 + f.scatterT * 0.85);
        f.x += vx * dt;
        f.y += vy * dt;
        f.angle = Math.atan2(vy, vx);
        f.scale = Math.min(f.targetScale, f.scale + dt * 0.6);
        if (f.y < -110 || f.x < -120 || f.x > W + 120) p.flies.splice(i, 1);
        continue;
      }

      if (f.escort && b) {
        const e = f.escort;
        const orbitSpeed = b.state === "fight" ? (b.enraged ? 0.82 : 0.58) : 0.5;
        e.angle += dt * orbitSpeed * e.dir;
        const squeeze = b.scale != null ? Math.max(0.78, Math.min(1, b.scale)) : 1;
        const nx = b.x + Math.cos(e.angle) * e.radius * squeeze;
        const ny = b.y + 28 + Math.sin(e.angle) * 58 * squeeze;
        const vx = nx - f.x;
        const vy = ny - f.y;
        if (Math.abs(vx) + Math.abs(vy) > 0.02) {
          f.angle = Math.atan2(vy, vx);
          f.heading = f.angle;
        }
        f.x = nx;
        f.y = ny;
        continue;
      }

      if (f.orbit) {
        const pod = f.orbit.pod;
        if (!pod.active || pod.scale < 0.55) {
          f.orbit = null;
          flyPickWaypoint(f);
        } else {
          f.orbit.angle += dt * f.orbit.spd * f.orbit.dir;
          const nx = pod.x + Math.cos(f.orbit.angle) * f.orbit.r;
          const ny = pod.y + Math.sin(f.orbit.angle) * f.orbit.r * 0.56 - 10;
          const vx = nx - f.x;
          const vy = ny - f.y;
          f.x = nx;
          f.y = ny;
          if (Math.abs(vx) + Math.abs(vy) > 0.02) {
            f.angle = Math.atan2(vy, vx);
            f.heading = f.angle;
          }
          continue;
        }
      }

      if (f.type === "bait") {
        let best = null;
        let bestD = 1e9;
        for (const pod of p.pods) {
          if (!pod.active) continue;
          const claimants = p.flies.filter((o) => o !== f && o.orbit && o.orbit.pod === pod).length;
          if (claimants >= 2) continue;
          const dd = Math.hypot(pod.x - f.x, pod.y - f.y) + claimants * 260;
          if (dd < bestD) { bestD = dd; best = pod; }
        }
        if (best) {
          const ang = Math.atan2((f.y - best.y + 10) / 0.56, f.x - best.x);
          f.orbit = {
            pod: best, angle: ang, r: rand(76, 98),
            spd: rand(0.75, 1.08), dir: Math.random() < 0.5 ? -1 : 1
          };
          continue;
        }
      }

      f.waypointT -= dt;
      const dd = Math.hypot(f.tx - f.x, f.ty - f.y);
      if (f.waypointT <= 0 || dd < 28) flyPickWaypoint(f);

      let desired = Math.atan2(f.ty - f.y, f.tx - f.x);
      if (f.x < 104) desired = rand(-0.5, 0.5);
      else if (f.x > W - 104) desired = Math.PI + rand(-0.5, 0.5);
      else if (f.y < 152) desired = Math.PI / 2 + rand(-0.35, 0.35);
      else if (f.y > 450) desired = -Math.PI / 2 + rand(-0.35, 0.35);

      const turnRate = (f.type === "dart" ? 5.4 : f.type === "guard" ? 2.1 : 3.1) * dt;
      let diff = desired - f.heading;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      f.heading += clamp(diff, -turnRate, turnRate);

      const wobble = f.type === "dart"
        ? Math.sin(f.age * 6.6 + f.phase) * 0.82
        : f.type === "guard" ? Math.sin(f.age * 1.4 + f.phase) * 0.12 : Math.sin(f.age * 1.9 + f.phase) * 0.3;
      const moveAngle = f.heading + wobble;
      f.angle = moveAngle;
      const sp = f.speed * (1 + Math.sin(f.age * 2.1 + f.phase) * 0.12);
      f.x = clamp(f.x + Math.cos(moveAngle) * sp * dt, 86, W - 86);
      f.y = clamp(f.y + Math.sin(moveAngle) * sp * dt, BIRD_Y_MIN, BIRD_Y_MAX);
    }
  }

  /* ─────────────────────────── Waves & pending spawns ─────────────────────────── */

  function pickSpawnPoint() {
    const p = play;
    let best = null;
    let bestScore = -1e9;
    for (let i = 0; i < 16; i++) {
      const x = rand(170, W - 170);
      const y = rand(168, 434);
      let score = 1e9;
      for (const f of p.flies) score = Math.min(score, Math.hypot(f.x - x, f.y - y));
      for (const e of p.eggs) score = Math.min(score, Math.hypot(e.x - x, e.y - y));
      for (const pod of p.pods) if (pod.active) score = Math.min(score, Math.hypot(pod.x - x, pod.y - y) - 26);
      if (p.boss) score = Math.min(score, Math.hypot(p.boss.x - x, p.boss.y - y) - 80);
      if (score > bestScore) { bestScore = score; best = { x, y }; }
      if (score > 118) break;
    }
    return best;
  }

  function startWave() {
    const p = play;
    const act = ACTS[p.actIndex];
    const wave = act.waves[p.waveIndex];
    if (!wave) return;
    p.waveActive = true;
    wave.flies.forEach((type, i) => {
      const pos = pickSpawnPoint();
      p.pendingSpawns.push({
        type, source: "wave", delay: 0.12 + i * 0.13, x: pos.x, y: pos.y,
        opts: { scale: 0.2 }
      });
    });
    const last = p.waveIndex === act.waves.length - 1;
    showBanner("WAVE " + (p.waveIndex + 1) + " OF " + act.waves.length, wave.title, last ? "gold" : "lime", 2.0);
    Sfx.play("ui");
  }

  function updatePendingSpawns(dt) {
    const p = play;
    for (let i = p.pendingSpawns.length - 1; i >= 0; i--) {
      const s = p.pendingSpawns[i];
      s.delay -= dt;
      if (s.delay <= 0) {
        p.pendingSpawns.splice(i, 1);
        spawnFlyNow(s);
      }
    }
  }

  function finishAct() {
    const p = play;
    if (p.finished) return;
    const act = ACTS[p.actIndex];
    p.finished = true;
    p.finishT = 1.2;
    for (const e of p.eggs) {
      burst(e.x, e.y, 5, {
        colors: ["#ffe9a8", "#ffd166", "#fffbe8"], speed: [30, 130], size: [2, 4], life: [0.2, 0.45], gravity: 30
      });
    }
    p.eggs = [];
    resetCombo();
    saveBest();
    Sfx.play("win");
    flashScreen("255, 240, 200", 0.18);
    showBanner("ACT " + act.numeral + " CLEARED", "THE SWAMP EXHALES", "lime", 2.0);
  }

  function advanceAct() {
    const p = play;
    if (!p) return;
    const idx = p.actIndex;
    saveBest();
    if (idx >= ACTS.length - 1) { goChoice(); return; }
    openStory("between", idx + 1, { actNumeral: ACTS[idx].numeral, score: run.score, time: run.time });
  }

  function updateProgression(dt) {
    const p = play;
    const act = ACTS[p.actIndex];
    if (p.finished) {
      p.finishT -= dt;
      if (p.finishT <= 0 && mode === "playing") advanceAct();
      return;
    }
    if (act.boss) return;
    if (p.waveActive) {
      if (p.pendingSpawns.length === 0 && p.flies.length === 0) {
        p.waveActive = false;
        p.waveIndex++;
        if (p.waveIndex >= act.waves.length) {
          finishAct();
        } else {
          Sfx.play("combo");
          p.intermission = 1.75;
        }
      }
      return;
    }
    if (p.waveIndex < act.waves.length) {
      p.intermission -= dt;
      if (p.intermission <= 0) startWave();
    }
  }

  /* ─────────────────────────── Pods ─────────────────────────── */

  function updatePods(dt) {
    const p = play;
    for (const pod of p.pods) {
      if (pod.active) {
        pod.scale += (1 - pod.scale) * Math.min(1, dt * 6.5);
        if (pod.scale > 0.995) pod.scale = 1;
      } else if (pod.respawn > 0) {
        pod.respawn -= dt;
        if (pod.respawn <= 0) {
          pod.respawn = 0;
          pod.active = true;
          pod.scale = 0.06;
          ringParticle(pod.x, pod.y, "rgba(185, 242, 91, 0.6)", 8, 72, 0.45);
          Sfx.play("combo");
        }
      }
    }
  }

  /* ─────────────────────────── Eggs ─────────────────────────── */

  function spawnEgg() {
    const p = play;
    const act = ACTS[p.actIndex];
    const type = act.eggTypes[randi(0, act.eggTypes.length - 1)];
    let spot = null;
    for (let i = 0; i < 16; i++) {
      const x = rand(170, W - 170);
      const y = rand(176, 432);
      let ok = true;
      for (const pod of p.pods) {
        if (pod.active && Math.hypot(pod.x - x, pod.y - y) < 100) { ok = false; break; }
      }
      if (!ok) continue;
      for (const e of p.eggs) {
        if (Math.hypot(e.x - x, e.y - y) < 130) { ok = false; break; }
      }
      if (!ok) continue;
      for (const f of p.flies) {
        if (Math.hypot(f.x - x, f.y - y) < 62) { ok = false; break; }
      }
      if (!ok) continue;
      spot = { x, y };
      break;
    }
    if (!spot) spot = { x: rand(180, W - 180), y: rand(180, 420) };
    p.eggs.push({ x: spot.x, y: spot.y, timer: act.eggHatch, maxTimer: act.eggHatch, phase: rand(0, TAU), type });
    burst(spot.x, spot.y, 6, {
      colors: ["#ffe9a8", "#ffd166", "#fffbe8"], speed: [20, 90], size: [2, 4], life: [0.25, 0.5], gravity: 10
    });
    ringParticle(spot.x, spot.y, "rgba(255, 220, 140, 0.4)", 6, 42, 0.35);
  }

  function updateEggs(dt) {
    const p = play;
    const act = ACTS[p.actIndex];
    if (act.maxEggs <= 0) return;
    if (!p.finished) {
      p.eggTimer -= dt;
      if (p.eggTimer <= 0) {
        if (p.eggs.length < act.maxEggs) {
          spawnEgg();
          p.eggTimer = act.eggEvery * rand(0.85, 1.15);
        } else {
          p.eggTimer = 1.0;
        }
      }
    }
    for (let i = p.eggs.length - 1; i >= 0; i--) {
      const egg = p.eggs[i];
      egg.timer -= dt;
      if (egg.timer > 0) continue;
      p.eggs.splice(i, 1);
      if (p.finished) continue;
      resetCombo();
      addSwarm(act.hatchSwarm, true);
      Sfx.play("warn");
      addShake(4, 0.22);
      flashScreen("255, 170, 90", 0.13);
      p.flies.push(createFly(egg.type, egg.x, egg.y, { scale: 0.26 }));
      burst(egg.x, egg.y, 15, {
        colors: ["#ffe9a8", "#ffd166", "#8fe06a", "#fffbe8"], speed: [60, 240], size: [2, 5], life: [0.3, 0.65], gravity: 190
      });
      ringParticle(egg.x, egg.y, "rgba(255, 200, 120, 0.6)", 14, 76, 0.4);
      addFloater("HATCHED!  +" + act.hatchSwarm + "%", egg.x, egg.y - 34, "#ffb37a", 19);
    }
  }

  /* ─────────────────────────── Bombs & clouds ─────────────────────────── */

  function spawnBossBombs(count) {
    const p = play;
    const pl = p.player;
    const b = p.boss;
    for (let i = 0; i < count; i++) {
      let tx = i === 0 ? pl.x + rand(-34, 34) : pl.x + rand(-190, 190);
      tx = clamp(tx, 132, W - 132);
      let tries = 0;
      while (tries++ < 8 && p.bombs.some((o) => Math.abs(o.toX - tx) < 74)) {
        tx = clamp(pl.x + rand(-230, 230), 132, W - 132);
      }
      const sx = clamp(b.x + rand(-80, 80), 80, W - 80);
      p.bombs.push({
        sx, sy: Math.max(40, b.y + 34), x: sx, y: Math.max(40, b.y + 34),
        toX: tx, toY: PAD_Y - 8, t: 0, dur: b.enraged ? 1.08 : 1.3,
        rot: rand(0, TAU), vr: rand(-5, 5), r: 11, trailT: 0
      });
    }
    Sfx.play("warn");
    addFloater("SPORE BOMBS!", pl.x, pl.baseY - 196, "#ffb37a", 19);
  }

  function updateBombs(dt) {
    const p = play;
    for (let i = p.bombs.length - 1; i >= 0; i--) {
      const bomb = p.bombs[i];
      bomb.t += dt / bomb.dur;
      bomb.rot += bomb.vr * dt;
      const k = clamp(bomb.t, 0, 1);
      bomb.x = lerp(bomb.sx, bomb.toX, k);
      bomb.y = lerp(bomb.sy, bomb.toY, k * k * 0.6 + k * 0.4);
      bomb.trailT -= dt;
      if (bomb.trailT <= 0) {
        bomb.trailT = 0.05;
        p.particles.push({
          x: bomb.x + rand(-3, 3), y: bomb.y + rand(-3, 3), vx: rand(-14, 14), vy: rand(-22, 4),
          life: 0.42, maxLife: 0.42, size: rand(2.5, 5), color: Math.random() < 0.4 ? "#e9ffbe" : "#a7e55f",
          gravity: -30, drag: 1.4, shape: "circle", rot: 0, vr: 0
        });
      }
      if (bomb.t >= 1) {
        p.bombs.splice(i, 1);
        p.clouds.push({
          x: bomb.toX, y: PAD_Y - 10, r: rand(62, 74), life: 2.5, maxLife: 2.5,
          seed: Math.random() * 10, hit: false, cosmetic: false
        });
        addShake(4, 0.2);
        burst(bomb.toX, PAD_Y - 12, 14, {
          colors: ["#d7f57d", "#8fe06a", "#f6ffc8", "#4c9a55"], speed: [50, 230], size: [2, 6], life: [0.3, 0.7], gravity: 120
        });
        ringParticle(bomb.toX, PAD_Y - 6, "rgba(190, 245, 120, 0.6)", 16, 86, 0.4);
      }
    }
  }

  function updateClouds(dt) {
    const p = play;
    const pl = p.player;
    for (let i = p.clouds.length - 1; i >= 0; i--) {
      const c = p.clouds[i];
      c.life -= dt;
      if (!c.cosmetic && !c.hit && c.life > 0.4 && Math.abs(pl.x - c.x) < c.r * 0.78) {
        c.hit = true;
        addSwarm(5, true);
        applyStun(0.85, true);
        Sfx.play("miss");
        addShake(6, 0.3);
        flashScreen("170, 240, 110", 0.15);
        addFloater("SPORE CLOUD!  +5%", pl.x, pl.baseY - 134, "#c8f07a", 19);
        burst(pl.x, pl.baseY - 64, 12, {
          colors: ["#d7f57d", "#8fe06a", "#f6ffc8"], speed: [50, 200], size: [2, 5], life: [0.3, 0.6], gravity: 60
        });
      }
      if (c.life <= 0) p.clouds.splice(i, 1);
    }
  }

  /* ─────────────────────────── The Queen's fight ─────────────────────────── */

  function enterSpent() {
    const p = play;
    const b = p.boss;
    b.hp = 0;
    b.state = "spent";
    b.spentT = 0;
    b.invuln = 999;
    b.hitFlash = 1;
    b.enraged = false;
    resetCombo();
    p.pendingSpawns = [];
    p.bombs = [];
    p.clouds = p.clouds.filter((c) => c.cosmetic);
    for (const f of p.flies) scatterFly(f);
    p.swarm = Math.min(p.swarm, 46);
    Sfx.play("queenSpent");
    addShake(14, 0.65);
    flashScreen("255, 235, 190", 0.34);
    burst(b.x, b.y + 10, 36, {
      colors: ["#ffb3d9", "#ffe08a", "#ff7f9e", "#fff3d4", "#b9f25b"], speed: [100, 440], size: [2.5, 8], life: [0.45, 1.1], gravity: 200
    });
    ringParticle(b.x, b.y + 14, "rgba(255, 225, 160, 0.75)", 50, 310, 0.7);
    ringParticle(b.x, b.y + 14, "rgba(255, 150, 210, 0.6)", 30, 220, 0.55);
    addFloater("THE QUEEN IS SPENT!", b.x, Math.max(80, b.y - 118), "#ffd166", 28);
    showBanner("SHE IS SPENT", "LICK HER · END THIS", "gold", 2.2);
  }

  function startSwallow() {
    const p = play;
    const b = p.boss;
    const pl = p.player;
    const tg = p.tongue;
    if (p.swallow || b.state !== "spent") return;
    tg.active = false;
    tg.phase = "idle";
    tg.carried = null;
    tg.tipDist = 0;
    tg.hitSomething = true;
    pl.tongueCd = 99;
    resetCombo();
    input.left = false;
    input.right = false;
    b.state = "swallow";
    b.swallowT = 0;
    p.swallow = { t: 0, dur: 2.05, gulped: false, fromX: b.x, fromY: b.y, fromScale: b.scale || 1 };
    Sfx.play("queenHit");
    addShake(8, 0.3);
    burst(b.x, b.y + 46, 20, {
      colors: ["#ffe08a", "#fff3d4", "#ffb3d9"], speed: [70, 300], size: [2, 6], life: [0.3, 0.7], gravity: 120
    });
    ringParticle(b.x, b.y + 48, "rgba(255, 240, 190, 0.8)", 20, 120, 0.45);
    addFloater("GOT HER!", b.x, Math.max(70, b.y - 100), "#fff3c4", 26);
  }

  function updateSwallow(dt) {
    const p = play;
    const sw = p.swallow;
    if (!sw) return;
    const b = p.boss;
    const pl = p.player;
    sw.t += dt;
    const mouth = frogMouth(p);
    const k = easeInCubic(clamp(sw.t / 1.18, 0, 1));
    b.x = lerp(sw.fromX, mouth.x, k);
    b.y = lerp(sw.fromY, mouth.y, k);
    b.scale = lerp(sw.fromScale, 0.05, k);
    b.alpha = sw.t < 1.04 ? 1 : clamp(1 - (sw.t - 1.04) / 0.26, 0, 1);
    pl.mouthOpen = 1;
    if (sw.t < 1.1) {
      b.x += Math.sin(sw.t * 46) * 2.4 * (1 - k);
    }
    if (!sw.gulped && sw.t >= 1.12) {
      sw.gulped = true;
      Sfx.play("gulp");
      addShake(10, 0.45);
      flashScreen("255, 230, 190", 0.3);
      burst(mouth.x, mouth.y, 28, {
        colors: ["#ffb3d9", "#ffe08a", "#ff7f9e", "#b9f25b", "#fff3d4"], speed: [90, 360], size: [2, 7], life: [0.35, 0.9], gravity: 260
      });
      ringParticle(mouth.x, mouth.y, "rgba(255, 220, 160, 0.7)", 30, 180, 0.5);
      addFloater("+5,000 · THE QUEEN", mouth.x, mouth.y - 70, "#ffd166", 28);
      run.score += FLY_POINTS.queen;
      run.catches += 1;
      run.fliesEaten += 1;
      run.meals += 1;
      pl.gulp = 1;
    }
    if (sw.t >= sw.dur) {
      p.swallow = null;
      if (mode === "playing") goChoice();
    }
  }

  function updateBoss(dt) {
    const p = play;
    const b = p.boss;
    if (!b) return;
    b.t += dt;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4.5);
    if (b.invuln > 0 && b.state !== "spent" && b.state !== "swallow") {
      b.invuln = Math.max(0, b.invuln - dt);
    }

    if (b.state === "enter") {
      b.enterT += dt;
      const k = easeOutCubic(clamp(b.enterT / 2.6, 0, 1));
      b.x = lerp(b.startX, 640, k);
      b.y = lerp(b.startY, 196, k);
      b.alpha = clamp(b.enterT / 0.7, 0, 1);
      b.scale = lerp(0.74, 1, k);
      if (b.enterT >= 2.6) {
        b.state = "fight";
        b.spawnTimer = 3.4;
        b.pulseTimer = 6.0;
        b.attackTimer = 3.6;
        showBanner("THE QUEEN AWAKENS", "STRIKE HER · SURVIVE THE SWARM", "berry", 2.2);
        Sfx.play("queenEnrage");
        addShake(6, 0.4);
        ringParticle(b.x, b.y + 16, "rgba(255, 130, 200, 0.65)", 50, 300, 0.7);
      }
      return;
    }

    if (b.state === "fight") {
      const en = !!b.enraged;
      b.x = 640 + Math.sin(b.t * (en ? 0.98 : 0.64)) * 112 + Math.sin(b.t * 1.7 + 1) * (en ? 20 : 9);
      b.y = 196 + Math.sin(b.t * (en ? 2.0 : 1.25)) * (en ? 13 : 9);
      b.scale = 1;
      b.alpha = 1;

      // call up new minions
      const minionCount = p.flies.filter((f) => !f.escort).length + p.pendingSpawns.filter((s) => s.source === "boss").length;
      const cap = en ? 4 : 3;
      b.spawnTimer -= dt;
      if (b.spawnTimer <= 0) {
        if (minionCount < cap) {
          const pool = en ? ["drone", "dart", "bait", "dart", "bait"] : ["drone", "drone", "dart", "bait"];
          const type = pick(pool);
          const side = Math.random() < 0.5 ? -1 : 1;
          const sx = clamp(b.x + side * rand(56, 96), 140, W - 140);
          const sy = b.y + rand(44, 64);
          p.pendingSpawns.push({
            type, source: "boss", delay: 0.42, x: sx, y: sy,
            opts: { scale: 0.22, targetScale: 1 }
          });
          ringParticle(sx, sy, "rgba(255, 150, 210, 0.55)", 6, 46, 0.35);
          Sfx.play("combo");
          b.spawnTimer = en ? rand(2.1, 2.8) : rand(3.3, 4.2);
        } else {
          b.spawnTimer = 0.9;
        }
      }

      // brood pulse
      b.pulseTimer -= dt;
      if (b.pulseTimer <= 0) {
        b.pulseTimer = en ? rand(4.5, 5.3) : rand(6.6, 7.5);
        const gain = en ? 9 : 7;
        addSwarm(gain, true);
        addShake(en ? 8 : 5, 0.35);
        flashScreen("255, 120, 180", 0.16);
        Sfx.play("pulse");
        ringParticle(b.x, b.y + 20, "rgba(255, 130, 200, 0.7)", 40, 260, 0.6);
        ringParticle(b.x, b.y + 20, "rgba(255, 205, 130, 0.55)", 20, 160, 0.45);
        addFloater("BROOD PULSE  +" + gain + "%", b.x, Math.min(560, b.y + 124), "#ffb3d9", 20);
        burst(b.x, b.y + 50, 18, {
          colors: ["#ffb3d9", "#ff8ad0", "#ffe08a", "#c86bff"], speed: [80, 320], size: [2, 6], life: [0.35, 0.8], gravity: 60
        });
      }

      // spore bombs
      b.attackTimer -= dt;
      if (b.attackTimer <= 0) {
        b.attackTimer = en ? rand(3.0, 3.8) : rand(4.8, 5.8);
        spawnBossBombs(en ? 3 : 2);
      }
      return;
    }

    if (b.state === "spent") {
      b.spentT += dt;
      const relax = 1 - Math.exp(-2.4 * dt);
      const slow = 1 - Math.exp(-1.6 * dt);
      b.x = lerp(b.x, 640 + Math.sin(b.t * 0.8) * 26, relax);
      b.y = lerp(b.y, 328 + Math.sin(b.t * 1.7) * 7, slow);
      b.scale = lerp(b.scale, 1.03, 1 - Math.exp(-3 * dt));
      b.alpha = 1;
      // faint dying motes
      if (Math.random() < dt * 16) {
        p.particles.push({
          x: b.x + rand(-42, 42), y: b.y + rand(-20, 70), vx: rand(-16, 16), vy: rand(-54, -18),
          life: rand(0.5, 1.0), maxLife: 1.0, size: rand(2, 4.5), color: Math.random() < 0.5 ? "#ffe08a" : "#ffb3d9",
          gravity: -26, drag: 1.2, shape: "circle", rot: 0, vr: 0
        });
      }
      return;
    }
    // "swallow" is driven by updateSwallow
  }

  /* ─────────────────────────── Per-frame simulation ─────────────────────────── */

  function updateParticles(dt) {
    const p = play;
    for (let i = p.particles.length - 1; i >= 0; i--) {
      const q = p.particles[i];
      q.life -= dt;
      if (q.life <= 0) { p.particles.splice(i, 1); continue; }
      if (q.shape === "ring") continue;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy += (q.gravity || 0) * dt;
      if (q.drag) {
        const d = Math.exp(-q.drag * dt);
        q.vx *= d;
        q.vy *= d;
      }
      q.rot += q.vr * dt;
    }
    for (let i = p.floaters.length - 1; i >= 0; i--) {
      const f = p.floaters[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.exp(-1.9 * dt);
      if (f.life <= 0) p.floaters.splice(i, 1);
    }
  }

  function updatePlayer(dt) {
    const p = play;
    const pl = p.player;
    const tg = p.tongue;
    const st = playerStats(pl.heft);
    if (pl.stun > 0) pl.stun = Math.max(0, pl.stun - dt);
    let move = 0;
    if (pl.stun <= 0) {
      if (input.left) move -= 1;
      if (input.right) move += 1;
    }
    const moving = move !== 0;
    if (moving) {
      pl.x = clamp(pl.x + move * st.speed * dt, PLAYER_MIN, PLAYER_MAX);
      pl.hopPhase += dt * 9.6;
      pl.hopAmp = Math.min(1, (pl.hopAmp || 0) + dt * 9);
    } else {
      pl.hopAmp = Math.max(0, (pl.hopAmp || 0) - dt * 8);
    }
    const hop = Math.abs(Math.sin(pl.hopPhase)) * 15 * (pl.hopAmp || 0);
    const idle = Math.sin(p.t * 2.2) * 1.4;
    pl.bob = -hop + idle * (1 - (pl.hopAmp || 0));
    pl.moving = moving;

    const targetOpen = tg.active ? 1 : (pl.gulp > 0 ? 0.9 : 0);
    pl.mouthOpen = (pl.mouthOpen || 0) + (targetOpen - (pl.mouthOpen || 0)) * Math.min(1, dt * (tg.active ? 28 : 11));
    if (pl.gulp > 0) pl.gulp = Math.max(0, pl.gulp - dt * 2.6);

    pl.blinkT -= dt;
    if (pl.blinkT <= 0) {
      pl.blink = 1;
      pl.blinkT = rand(1.9, 4.6);
    }
    pl.blink = Math.max(0, (pl.blink || 0) - dt * 7);
    if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt * 3);
  }

  function updatePlay(dt) {
    const p = play;
    if (!p) return;
    const act = ACTS[p.actIndex];
    p.t += dt;
    run.time += dt;

    if (p.tipLeft > 0) {
      p.tipLeft -= dt;
      if (p.tipLeft <= 0.55 && !p.tipFade) {
        p.tipFade = true;
        el.tipBar.classList.add("fade");
      }
      if (p.tipLeft <= 0) {
        p.tipLeft = 0;
        el.tipBar.hidden = true;
      }
    }
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) { p.comboTimer = 0; p.combo = 0; }
    }
    if (p.shakeT > 0) {
      p.shakeT = Math.max(0, p.shakeT - dt);
      if (p.shakeT === 0) p.shakeMag = 0;
    }
    if (p.flash) {
      p.flash.a -= dt * 2.6;
      if (p.flash.a <= 0) p.flash = null;
    }

    updatePlayer(dt);
    updateTongue(dt);
    if (!play) return;
    updateSwallow(dt);
    if (!play || mode !== "playing") return;

    updatePods(dt);
    updateEggs(dt);
    updatePendingSpawns(dt);
    updateBoss(dt);
    updateFlies(dt);
    updateBombs(dt);
    updateClouds(dt);
    updateParticles(dt);
    updateProgression(dt);
    if (!play || mode !== "playing") return;

    const bossCalm = !!(p.boss && (p.boss.state === "spent" || p.boss.state === "swallow"));
    if (bossCalm) {
      p.swarm = Math.max(0, p.swarm - dt * 20);
    } else if (!p.finished && !(p.boss && p.boss.state === "enter")) {
      const pressure = p.boss && p.boss.enraged ? 1.32 : 1;
      p.swarm += act.broodRate * pressure * dt;
    }
    if (p.swarm >= 100 && !bossCalm && !p.finished) {
      p.swarm = 100;
      updateHud(false);
      triggerGameOver();
      return;
    }
    updateHud(false);
  }

  /* ─────────────────────────── Particle & floater painting ─────────────────────────── */

  function drawParticles(ctx, p, tp) {
    for (const q of p.particles) {
      const k = clamp(q.life / q.maxLife, 0, 1);
      if (q.shape === "ring") {
        const r = lerp(q.size, q.endSize, easeOutCubic(1 - k));
        ctx.save();
        ctx.globalAlpha = k * 0.9;
        ctx.strokeStyle = q.color;
        ctx.lineWidth = 2.5 + 4.5 * k;
        ctx.beginPath();
        ctx.arc(q.x, q.y, Math.max(0.5, r), 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 1.3);
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot || 0);
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(0, 0, q.size * (0.5 + 0.5 * k), 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const f of p.floaters) {
      const k = clamp(f.life / f.maxLife, 0, 1);
      const age = f.maxLife - f.life;
      const pop = age < 0.16 ? 0.72 + easeOutCubic(age / 0.16) * 0.34 : 1 + Math.min(0.06, (age - 0.16) * 0.08);
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 1.8);
      ctx.translate(f.x, f.y);
      ctx.scale(pop, pop);
      ctx.font = `800 ${f.size}px "Baloo 2", "Trebuchet MS", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(18, 10, 22, 0.82)";
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }

  /* ─────────────────────────── Gameplay scene ─────────────────────────── */

  function renderPlay(t) {
    const p = play;
    const act = ACTS[p.actIndex];
    const pal = act.palette;
    const tp = p.t;
    const pl = p.player;
    const tg = p.tongue;

    Art.drawBackdrop(ctx, pal);
    Art.drawAtmosphere(ctx, pal, t);

    const shakeK = p.shakeT > 0 ? p.shakeMag * Math.pow(p.shakeT / p.shakeDur, 1.5) : 0;
    const shx = shakeK ? Math.sin(t * 97) * shakeK : 0;
    const shy = shakeK ? Math.cos(t * 83) * shakeK * 0.8 : 0;

    ctx.save();
    ctx.translate(shx, shy);

    // pods sit on the water
    for (const pod of p.pods) if (pod.active) Art.drawPod(ctx, pod, tp);

    // incoming spore bomb landing zones
    for (const bomb of p.bombs) {
      Art.drawWarning(ctx, bomb.toX, bomb.toY + 8, clamp(bomb.t, 0, 1), 74, tp);
    }

    // the Queen
    if (p.boss && p.boss.alpha > 0.01) Art.drawQueen(ctx, p.boss, tp);

    // eggs
    for (const egg of p.eggs) Art.drawEgg(ctx, egg, tp);

    // flies
    for (const f of p.flies) Art.drawFly(ctx, f, tp);

    // toxic clouds
    for (const c of p.clouds) Art.drawCloud(ctx, c, tp);

    // Bumpy's lily pad
    Art.drawPad(ctx, pl.x, PAD_Y, pl.padRx || 104, pl.padRy || 25, tp, { phase: 0.6 });

    // Bumpy
    Art.drawBumpy(ctx, {
      x: pl.x, baseY: pl.baseY, heft: pl.heft, bob: pl.bob, mouthOpen: pl.mouthOpen,
      aimX: input.pointer.x, aimY: input.pointer.y, stun: pl.stun, blink: pl.blink
    }, tp);

    // tongue + whatever is stuck to it
    if (tg.active) {
      const mouth = frogMouth(p);
      const tip = { x: tg.tipX, y: tg.tipY };
      Art.drawTongue(ctx, mouth, tip, !!tg.carried, tp, pl.stun > 0);
      const c = tg.carried;
      if (c) {
        const jx = Math.sin(tp * 44) * 1.6;
        const jy = Math.cos(tp * 37) * 1.6;
        if (c.kind === "fly") {
          Art.drawFly(ctx, {
            type: c.type, x: tip.x + jx, y: tip.y + jy,
            angle: (c.angle || 0) + 0.55 + Math.sin(tp * 28) * 0.22,
            phase: c.phase || 0, age: tp, scale: 0.8, alpha: 0.96, armor: 0, hitFlash: 0, vx: 0, vy: 0
          }, tp);
        } else if (c.kind === "egg") {
          Art.drawEgg(ctx, {
            x: tip.x + jx, y: tip.y + jy, timer: c.timer != null ? c.timer : 2, maxTimer: c.maxTimer || 2, phase: c.phase || 0
          }, tp);
        }
      }
    }

    // falling bombs
    for (const bomb of p.bombs) {
      if (bomb.t > 0.06) Art.drawBomb(ctx, bomb, tp);
    }

    drawParticles(ctx, p, tp);
    ctx.restore();

    // foreground reeds frame the scene
    Art.drawForeground(ctx, pal);

    // the swarm closes in: red vignette at high pressure
    if (p.swarm >= 76 && mode === "playing") {
      const k = clamp((p.swarm - 76) / 24, 0, 1);
      const pulse = 0.55 + 0.45 * Math.sin(t * (4 + k * 3.5));
      const vg = ctx.createRadialGradient(W / 2, 380, 330, W / 2, 380, 770);
      vg.addColorStop(0, "rgba(210, 40, 70, 0)");
      vg.addColorStop(1, `rgba(215, 36, 70, ${(0.1 + 0.22 * k) * pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    // screen flash
    if (p.flash) {
      ctx.fillStyle = `rgba(${p.flash.color}, ${clamp(p.flash.a, 0, 1)})`;
      ctx.fillRect(-24, -24, W + 48, H + 48);
    }

    // aiming reticle
    if (mode === "playing" && !p.swallow) {
      const ptr = input.pointer;
      let danger = false;
      for (const pod of p.pods) {
        if (pod.active && pod.scale > 0.6 && Math.hypot(pod.x - ptr.x, pod.y - ptr.y) < 62) { danger = true; break; }
      }
      const ready = !tg.active && pl.tongueCd <= 0.02 && pl.stun <= 0;
      const hidden = !input.pointerInside || pl.stun > 0;
      Art.drawReticle(ctx, ptr.x, ptr.y, t, ready, danger, hidden);
    }
  }

  /* ─────────────────────────── Title / story / ending scenes ─────────────────────────── */

  function ambientContext() {
    if (mode === "title" || (mode === "howto" && howtoReturn !== "pause")) return { kind: "title", palette: "dawn" };
    if (mode === "story" && storyCtx) return { kind: "story", palette: ACTS[storyCtx.nextAct].palette, act: storyCtx.nextAct };
    if (mode === "choice") return { kind: "choice", palette: "dawn" };
    if (mode === "ending") return { kind: "ending", palette: "dawn" };
    return { kind: "title", palette: "dawn" };
  }

  function ambientBlink(t, offset) {
    const ph = (t * 0.33 + offset) % 1;
    return ph > 0.94 ? Math.sin(((ph - 0.94) / 0.06) * Math.PI) : 0;
  }

  function orbitPoint(cx, cy, rx, ry, sp, ph, t) {
    const a = t * sp + ph;
    return {
      x: cx + Math.cos(a) * rx + Math.sin(t * 0.7 + ph * 1.7) * 14,
      y: cy + Math.sin(a) * ry + Math.cos(t * 0.9 + ph * 2.3) * 9
    };
  }

  function makeOrbitFly(type, cx, cy, rx, ry, sp, ph, t, extra) {
    const p1 = orbitPoint(cx, cy, rx, ry, sp, ph, t);
    const p2 = orbitPoint(cx, cy, rx, ry, sp, ph, t + 0.04);
    return Object.assign({
      type, x: p1.x, y: p1.y, angle: Math.atan2(p2.y - p1.y, p2.x - p1.x),
      phase: ph * 3.1 + 0.4, age: t + ph, scale: 1, alpha: 1,
      armor: type === "guard" ? 1 : 0, hitFlash: 0, vx: 0, vy: 0
    }, extra || null);
  }

  function makePodOrbiter(x, y, r, sp, ph, t, type) {
    const a = t * sp + ph;
    const dir = sp >= 0 ? 1 : -1;
    return {
      type: type || "bait", x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.54 - 8,
      angle: a + (dir > 0 ? Math.PI / 2 : -Math.PI / 2), phase: ph * 1.7 + 0.5, age: t + ph,
      scale: 1, alpha: 1, armor: 0, hitFlash: 0, vx: 0, vy: 0
    };
  }

  function drawAmbient(t) {
    const c = ambientContext();
    const palName = c.palette;
    const pal = Art.PALETTES[palName];
    Art.drawBackdrop(ctx, palName);
    Art.drawAtmosphere(ctx, palName, t);

    const story = c.kind === "story";
    const heft = story ? heftForMeals(run ? run.meals : 0)
      : (c.kind === "ending" && run && run.ending === "eat") ? 3 : 2;
    const scale = Art.bumpyScale(heft);
    const bx = story ? 958 : c.kind === "choice" ? 964 : c.kind === "ending" ? 986 : 956;
    const flies = [];
    const pods = [];
    let queen = null;
    let aimX = bx - 150;
    let aimY = 262;
    let glow = null;

    if (c.kind === "title") {
      flies.push(makeOrbitFly("drone", 812, 246, 74, 42, 0.5, 0.2, t));
      flies.push(makeOrbitFly("bait", 1034, 178, 62, 36, 0.38, 1.9, t));
      flies.push(makeOrbitFly("dart", 1104, 300, 56, 30, 0.8, 3.4, t));
      flies.push(makeOrbitFly("drone", 690, 160, 84, 34, 0.32, 2.6, t, { alpha: 0.6, scale: 0.8 }));
      flies.push(makeOrbitFly("drone", 1178, 130, 46, 26, 0.36, 4.2, t, { alpha: 0.55, scale: 0.72 }));
      aimX = flies[0].x;
      aimY = flies[0].y;
    } else if (story) {
      if (c.act === 0) {
        const specs = [
          ["drone", 974, 252, 108, 62, 0.42, 0.3], ["drone", 1016, 268, 128, 74, -0.34, 2.1],
          ["drone", 932, 232, 82, 48, 0.5, 4.0], ["dart", 1058, 206, 86, 44, 0.72, 1.2],
          ["drone", 1024, 186, 70, 38, 0.46, 5.1], ["drone", 1156, 150, 50, 26, 0.4, 3.3, 0.62, 0.78]
        ];
        for (const s of specs) {
          flies.push(makeOrbitFly(s[0], s[1], s[2], s[3], s[4], s[5], s[6], t, s[7] != null ? { alpha: s[7], scale: s[8] } : null));
        }
      } else if (c.act === 1) {
        pods.push({ x: 812, y: 348, active: true, scale: 1, phase: 0.4, palette: pal });
        pods.push({ x: 1092, y: 316, active: true, scale: 1, phase: 2.2, palette: pal });
        flies.push(makePodOrbiter(812, 348, 86, 0.8, 0.5, t));
        flies.push(makePodOrbiter(1092, 316, 82, -0.72, 2.0, t));
        flies.push(makeOrbitFly("guard", 968, 230, 102, 52, 0.38, 0.9, t));
        flies.push(makeOrbitFly("guard", 996, 262, 118, 58, 0.32, 3.2, t));
        flies.push(makeOrbitFly("dart", 1022, 194, 100, 46, 0.8, 4.4, t));
        flies.push(makeOrbitFly("drone", 1156, 172, 56, 30, 0.44, 1.6, t, { alpha: 0.75, scale: 0.85 }));
      } else {
        const qy = 252 + Math.sin(t * 1.2) * 8;
        queen = { x: 1008, y: qy, state: "fight", alpha: 1, scale: 0.9, enraged: false, hitFlash: 0, t };
        pods.push({ x: 772, y: 368, active: true, scale: 0.82, phase: 1.1, palette: pal });
        for (const off of [0.3, Math.PI + 0.3]) {
          const a = t * 0.5 + off;
          const nx = queen.x + Math.cos(a) * 158;
          const ny = qy + 28 + Math.sin(a) * 54;
          flies.push({
            type: "guard", x: nx, y: ny, angle: Math.atan2(Math.cos(a) * 54, -Math.sin(a) * 158),
            phase: off, age: t + off, scale: 1.05, alpha: 1, armor: 1, hitFlash: 0, vx: 0, vy: 0
          });
        }
        flies.push(makeOrbitFly("dart", 846, 184, 70, 36, 0.8, 2.0, t));
        flies.push(makePodOrbiter(772, 368, 74, 0.85, 1.2, t));
      }
      aimX = flies.length ? flies[0].x : 830;
      aimY = flies.length ? flies[0].y : 250;
    } else if (c.kind === "choice") {
      const fx = 874 + Math.sin(t * 1.1) * 12;
      const fy = 392 + Math.sin(t * 2.0) * 9;
      flies.push({
        type: "drone", x: fx, y: fy, angle: -0.15 + Math.sin(t * 1.6) * 0.3, phase: 0.3, age: t,
        scale: 1.2, alpha: 1, armor: 0, hitFlash: 0, vx: 0, vy: 0
      });
      glow = { x: fx, y: fy };
      aimX = fx;
      aimY = fy;
    } else if (c.kind === "ending") {
      if (run && run.ending === "eat") {
        aimX = bx - 130;
        aimY = 240;
      } else {
        aimX = bx - 150;
        aimY = 300;
      }
    }

    if (glow) {
      const gr = ctx.createRadialGradient(glow.x, glow.y, 4, glow.x, glow.y, 94);
      gr.addColorStop(0, `rgba(255, 232, 160, ${0.32 + 0.08 * Math.sin(t * 2.4)})`);
      gr.addColorStop(1, "rgba(255, 232, 160, 0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(glow.x, glow.y, 94, 0, TAU);
      ctx.fill();
    }

    for (const pod of pods) Art.drawPod(ctx, pod, t);
    if (queen) Art.drawQueen(ctx, queen, t);
    for (const f of flies) Art.drawFly(ctx, f, t);

    // hero pad + Bumpy
    Art.drawPad(ctx, bx, PAD_Y + 4, 104 + 10 * heft, 25 + 2 * heft, t, { phase: 0.7 });
    Art.drawBumpy(ctx, {
      x: bx, baseY: GROUND_Y + 2, heft,
      bob: Math.sin(t * 2.0) * 1.8 + (c.kind === "choice" ? Math.sin(t * 5.2) * 0.7 : 0),
      mouthOpen: 0, aimX, aimY, stun: 0,
      blink: ambientBlink(t, c.kind === "ending" ? 0.2 : 0.7)
    }, t);

    // ending 2: the last fly settles on Bumpy's head
    if (c.kind === "ending" && run && run.ending === "spare") {
      const perchY = GROUND_Y + 2 - 138 * scale + Math.sin(t * 2.4) * 2.2;
      const px = bx - 2 + Math.sin(t * 1.3) * 4;
      Art.drawFly(ctx, {
        type: "drone", x: px, y: perchY, angle: Math.PI - 0.2 + Math.sin(t * 1.7) * 0.13,
        phase: 0.4, age: t, scale: 1.02, alpha: 1, armor: 0, hitFlash: 0, vx: 0, vy: 0
      }, t);
    }

    Art.drawForeground(ctx, palName);
  }

  /* ─────────────────────────── Frame ─────────────────────────── */

  function render() {
    const t = viewTime;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    const gameplayVisible = (mode === "playing" || mode === "paused" || mode === "gameover" ||
      (mode === "howto" && howtoReturn === "pause")) && !!play;
    if (gameplayVisible) renderPlay(t);
    else drawAmbient(t);

    // pause / gameover dimmer over a frozen world
    if (mode === "paused") {
      ctx.fillStyle = "rgba(3, 12, 11, 0.42)";
      ctx.fillRect(0, 0, W, H);
    }
  }

  /* ─────────────────────────── Input ─────────────────────────── */

  function blurActive() {
    const ae = document.activeElement;
    if (ae && ae !== document.body && typeof ae.blur === "function") {
      try { ae.blur(); } catch (err) { /* ignore */ }
    }
  }

  function adoptTouch() {
    if (isTouch) return;
    isTouch = true;
    stage.classList.add("touch");
    if (mode === "playing" && play) el.touchControls.hidden = false;
  }

  function onPointerMove(e) {
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      if (mode === "playing") {
        adoptTouch();
        updatePointer(e);
        input.pointerInside = true;
      }
      return;
    }
    const rect = stage.getBoundingClientRect();
    const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    input.pointerInside = inside;
    if (inside) updatePointer(e);
  }

  function onCanvasPointerDown(e) {
    if (mode !== "playing" || !play) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    Sfx.unlock();
    if (e.pointerType === "touch" || e.pointerType === "pen") adoptTouch();
    updatePointer(e);
    input.pointerInside = true;
    input.touchId = e.pointerId;
    tryShoot();
    if (e.cancelable) e.preventDefault();
  }

  function onCanvasPointerUp(e) {
    if (e.pointerType === "mouse") return;
    input.pointerInside = false;
    if (input.touchId === e.pointerId) input.touchId = null;
  }

  function onKeyDown(e) {
    const key = e.key;
    const lower = key.length === 1 ? key.toLowerCase() : key;
    const isMove = lower === "a" || lower === "d" || key === "ArrowLeft" || key === "ArrowRight";
    if (isMove) {
      if (mode === "playing" || mode === "paused") {
        if (lower === "a" || key === "ArrowLeft") input.left = true;
        if (lower === "d" || key === "ArrowRight") input.right = true;
        if (mode === "playing" && e.cancelable) e.preventDefault();
      }
      return;
    }
    if (e.repeat) return;
    if (key === " " || key === "Spacebar" || e.code === "Space") {
      if (mode === "playing") {
        if (e.cancelable) e.preventDefault();
        Sfx.unlock();
        tryShoot();
      }
      return;
    }
    if (lower === "p" || key === "Escape") {
      if (e.cancelable) e.preventDefault();
      if (mode === "playing") pauseGame();
      else if (mode === "paused") resumeGame();
      else if (mode === "howto") closeHowto();
      return;
    }
    if (lower === "m") {
      Sfx.unlock();
      toggleMute();
    }
  }

  function onKeyUp(e) {
    const key = e.key;
    const lower = key.length === 1 ? key.toLowerCase() : key;
    if (lower === "a" || key === "ArrowLeft") input.left = false;
    if (lower === "d" || key === "ArrowRight") input.right = false;
  }

  function bindHoldButton(node, prop) {
    if (!node) return;
    const down = (e) => {
      if (e.cancelable) e.preventDefault();
      Sfx.unlock();
      if (mode !== "playing") return;
      input[prop] = true;
      node.classList.add("active");
      try { node.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    };
    const up = () => {
      input[prop] = false;
      node.classList.remove("active");
    };
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    node.addEventListener("lostpointercapture", up);
    node.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function on(node, fn) {
    if (!node) return;
    node.addEventListener("click", (e) => {
      Sfx.unlock();
      fn(e);
    });
  }

  function bindButtons() {
    on($("btn-start"), () => startRun());
    on($("btn-howto"), () => openHowto("title"));
    on($("btn-howto-close"), () => closeHowto());
    on($("btn-howto-done"), () => closeHowto());
    on($("btn-story-go"), () => beginActFromStory());
    on($("btn-pause"), () => pauseGame());
    on($("btn-resume"), () => resumeGame());
    on($("btn-pause-howto"), () => openHowto("pause"));
    on($("btn-restart"), () => restartAct());
    on($("btn-pause-sound"), () => toggleMute());
    on($("btn-quit"), () => goTitle());
    on($("btn-mute"), () => toggleMute());
    on($("btn-title-mute"), () => toggleMute());
    on($("btn-retry"), () => restartAct());
    on($("btn-go-title"), () => goTitle());
    on($("btn-eat-last"), () => chooseEnding("eat"));
    on($("btn-spare-last"), () => chooseEnding("spare"));
    on($("btn-play-again"), () => { endingFlavor = null; startRun(); });
    on($("btn-ending-title"), () => goTitle());
  }

  /* ─────────────────────────── Main loop ─────────────────────────── */

  function frame(ts) {
    window.requestAnimationFrame(frame);
    const now = typeof ts === "number" ? ts : performance.now();
    let dt = (now - lastTs) / 1000;
    lastTs = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 0.05) dt = 0.05;
    viewTime += dt;
    if (mode === "playing" && play) {
      updatePlay(dt);
    }
    render();
  }

  /* ─────────────────────────── Boot ─────────────────────────── */

  function init() {
    resizeStage();
    isTouch = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    stage.classList.toggle("touch", isTouch);
    Sfx.setMuted(saved.muted);
    setMute(saved.muted, true);

    bindButtons();
    bindHoldButton(el.touchLeft, "left");
    bindHoldButton(el.touchRight, "right");

    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") input.pointerInside = false;
    });
    canvas.addEventListener("pointerdown", onCanvasPointerDown);
    canvas.addEventListener("pointerup", onCanvasPointerUp);
    canvas.addEventListener("pointercancel", onCanvasPointerUp);
    canvas.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") input.pointerInside = false;
    });
    stage.addEventListener("contextmenu", (e) => e.preventDefault());

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", resizeStage);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => resizeStage());
      ro.observe(stage);
    }
    window.addEventListener("blur", () => {
      input.left = false;
      input.right = false;
      el.touchLeft.classList.remove("active");
      el.touchRight.classList.remove("active");
      if (mode === "playing") pauseGame();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && mode === "playing") pauseGame();
    });
    // Any first gesture is allowed to wake the audio engine.
    const wake = () => { Sfx.unlock(); };
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);

    // Make sure web fonts are ready before painting floating scores.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { /* fonts now cached for canvas */ }).catch(() => {});
    }

    goTitle();
    lastTs = performance.now();
    viewTime = 0;
    window.requestAnimationFrame(frame);

    // Gently pre-paint the other acts' scenery while the title is showing,
    // so the story cards never hitch the first time a new palette appears.
    try {
      const scratch = document.createElement("canvas");
      scratch.width = W;
      scratch.height = H;
      const sctx = scratch.getContext("2d");
      const queue = ["ember", "blood"];
      const idle = window.requestIdleCallback
        ? (fn) => window.requestIdleCallback(fn, { timeout: 2500 })
        : (fn) => window.setTimeout(fn, 220);
      const prewarm = () => {
        const name = queue.shift();
        if (!name) return;
        try {
          Art.drawBackdrop(sctx, name);
          Art.drawForeground(sctx, name);
        } catch (err) { /* scenery will simply build on demand */ }
        idle(prewarm);
      };
      idle(prewarm);
    } catch (err) { /* non-fatal */ }
  }

  /* ─────────────────────────── Test / tinkering hook ─────────────────────────── */

  window.__bumpy = {
    get snapshot() {
      return {
        mode, actIndex,
        swarm: play ? play.swarm : null,
        boss: play && play.boss ? { hp: play.boss.hp, maxHp: play.boss.maxHp, state: play.boss.state, enraged: play.boss.enraged, x: play.boss.x, y: play.boss.y, scale: play.boss.scale, alpha: play.boss.alpha } : null,
        flyCount: play ? play.flies.length : 0,
        flies: play ? play.flies.map((f) => ({
          type: f.type, x: Math.round(f.x * 10) / 10, y: Math.round(f.y * 10) / 10,
          heading: f.heading, speed: f.speed, scale: Math.round(f.scale * 100) / 100,
          escort: !!f.escort, orbit: !!f.orbit, scatter: f.scatter, armor: f.armor
        })) : [],
        eggCount: play ? play.eggs.length : 0,
        eggs: play ? play.eggs.map((e) => ({ x: e.x, y: e.y, timer: e.timer, type: e.type })) : [],
        pods: play ? play.pods.map((p) => ({ x: p.x, y: p.y, active: p.active, scale: p.scale, respawn: p.respawn })) : [],
        bombs: play ? play.bombs.map((b) => ({ toX: b.toX, x: b.x, y: b.y, t: b.t })) : [],
        clouds: play ? play.clouds.map((c) => ({ x: c.x, y: c.y, r: c.r, life: c.life, cosmetic: !!c.cosmetic, hit: !!c.hit })) : [],
        swallow: play && play.swallow ? { t: play.swallow.t, dur: play.swallow.dur } : null,
        waveIndex: play ? play.waveIndex : null,
        waveActive: play ? play.waveActive : null,
        finished: play ? play.finished : null,
        player: play ? { x: play.player.x, y: play.player.baseY, heft: play.player.heft, stun: play.player.stun, cd: play.player.tongueCd } : null,
        tongue: play ? { active: play.tongue.active, phase: play.tongue.phase, dist: play.tongue.tipDist } : null,
        run: run ? { score: run.score, meals: run.meals, catches: run.catches, shots: run.shots, misses: run.misses, eggsEaten: run.eggsEaten, fliesEaten: run.fliesEaten, podsHit: run.podsHit, maxCombo: run.maxCombo, ending: run.ending } : null,
        saved: { best: saved.best, endings: saved.endings.slice(), muted: saved.muted }
      };
    },
    start() { if (mode === "title") startRun(); },
    begin() { beginActFromStory(); },
    skipToAct(i) {
      if (!run) run = newRun();
      actIndex = Math.max(0, Math.min(ACTS.length - 1, i));
      run.snapshot = snapshotRun();
      hideGameUI();
      setupAct(actIndex);
      openScreen(null);
      setMode("playing");
      el.hud.hidden = false;
      el.touchControls.hidden = !isTouch;
      Sfx.setMusic(ACTS[actIndex].music);
      blurActive();
      lastTs = performance.now();
    },
    clearWave() {
      if (!play) return;
      play.pendingSpawns = [];
      play.flies = [];
    },
    setSwarm(v) { if (play) play.swarm = clamp(v, 0, 100); },
    setBossHp(n) {
      if (play && play.boss && play.boss.state === "fight") {
        const b = play.boss;
        b.hp = Math.max(0, Math.min(b.maxHp, n));
        b.enraged = b.hp <= Math.ceil(b.maxHp / 2) && b.hp > 0;
        if (b.hp <= 0) enterSpent();
      }
    },
    forceSpent() {
      if (!play || !play.boss) return;
      const b = play.boss;
      if (b.state === "enter") {
        b.x = 640; b.y = 196; b.scale = 1; b.alpha = 1; b.state = "fight";
        b.spawnTimer = 3.4; b.pulseTimer = 6; b.attackTimer = 3.6;
      }
      if (b.state === "fight") { b.hp = 0; enterSpent(); }
    },
    setMeals(n) { if (run) run.meals = Math.max(0, n | 0); },
    pause() { pauseGame(); },
    resume() { resumeGame(); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
