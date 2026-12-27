/**
 * Hardened Core Simulation Engine v2 for "Trường Sinh Tu Đạo" (Static Offline/LAN Edition)
 *
 * Security & Anti-Tamper Controls:
 * - Private WeakMap state & AI config encapsulation (read-only frozen state getter)
 * - In-memory HMAC-SHA256 integrity digest verified before mutations & ticks
 * - Encrypt-then-MAC sealed localStorage (truong_sinh_tu_dao_sealed_v2) + sealed backup recovery
 * - Sealed opaque Save Codes & .tstd files (TSTD2:<cipher>.<mac>) — NO editable plaintext JSON
 * - Strict whitelist schema & progression sanity validator (blocks prototype pollution & hacked values)
 * - Monotonic performance.now() online ticks + wall-vs-perf drift check + 7-day offline cap + rollback guard
 * - Monotonic Pomodoro elapsed timer (immune to system clock fast-forward cheat)
 * - Cryptographically strong RNG via crypto.getRandomValues
 * - Single-tab lock (prevents multi-tab save-scumming / state race conditions)
 * - Sealed AI config storage (raw API key never exposed to DOM)
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});
  const { BigNum, Realms, Data, AICompanion, Security } = TSTD;

  const SEALED_SAVE_KEY = 'truong_sinh_tu_dao_sealed_v2';
  const SEALED_BACKUP_KEY = 'tstd_sealed_backup_v2';
  const LEGACY_SAVE_KEY = 'truong_sinh_tu_dao_save_v1';
  const SEALED_AI_KEY = 'tstd_ai_cfg_sealed_v2';
  const LEGACY_AI_KEY = 'truong_sinh_tu_dao_ai_cfg_v1';

  const MONTHS_PER_REAL_SEC = 1;
  const EPOCH_YEARS = 80;
  const MAX_OFFLINE_SEC = 7 * 24 * 3600;
  const MAX_S = 100000;

  const STATES = new WeakMap();
  const DIGESTS = new WeakMap();
  const AI_CFGS = new WeakMap();
  const META = new WeakMap();

  const BLOCKED_NAME_WORDS = ['dm', 'dcm', 'vl', 'vcl', 'cc', 'cặc', 'lồn', 'địt', 'đụ', 'chó', 'ngu'];

  function nowMs() { return Security ? Security.now() : Date.now(); }
  function perfMs() { return Security ? Security.perfNow() : Date.now(); }
  function rng() { return Security ? Security.randomFloat() : Math.random(); }

  function sanitizeDaoName(input) {
    let clean = Security
      ? Security.sanitizeText(String(input || '').replace(/[<>{}[\]]/g, ''), 24)
      : String(input || '').replace(/[<>{}[\]]/g, '').trim().slice(0, 24);
    if (!clean) return 'Thanh Phong';
    const lower = clean.toLowerCase();
    for (let i = 0; i < BLOCKED_NAME_WORDS.length; i++) {
      if (new RegExp(`(^|\\s)${BLOCKED_NAME_WORDS[i]}(\\s|$)`, 'i').test(lower)) return 'Thanh Phong';
    }
    return clean;
  }

  function createDefaultState() {
    const t = nowMs();
    return {
      version: 2,
      saveSeq: 1,
      initialized: false,
      name: 'Thanh Phong',
      gender: 'male',
      s: 0,
      highestS: 0,
      qi: BigNum.zero(),
      essence: 45,
      age: 18,
      bonusLifespan: 0,
      exposure: 6,
      stance: 'balanced',
      sanctuaryId: 'hut',
      ownedSanctuaries: ['hut'],
      mindArtId: 'quy_tuc',
      ownedMindArts: ['quy_tuc'],
      hasBreakPill: false,
      puppets: 1,
      epochProgress: 0,
      epochPills: 0,
      epochsSurvived: 0,
      isFounder: false,
      autoBreakMinor: false,
      reincarnations: 0,
      daoFruits: 0,
      breathCooldownUntil: 0,
      nextWorldLogAge: 19.5,
      nextEncounterAge: 22,
      nextExposureCheckAge: 24,
      pendingEncounterId: null,
      pendingDynamicEncounter: null,
      lastWorldLogText: '',
      unlockedMemories: ['mem_1'],
      daoHistory: [],
      lifeChronicles: [],
      createdWorlds: [],
      logs: [],
      chatHistory: [],
      lastBubbleText: 'Ngồi yên, thở đều. Trời đất rộng lớn, tâm tĩnh mới là đường xa.',
      spiritMood: 'calm',
      heartTrialBonus: 0,
      heartTrialDoneStep: -1,
      dailyOmen: null,
      focusSession: null,
      focusCompletedCount: 0,
      uiPrefs: { theme: 'dark', fontScale: 'normal' },
      lateNightWarnedDate: '',
      lastTickAt: t,
      createdAt: t
    };
  }

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : fallback;
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  }

  function sanitizeAndValidateState(raw) {
    const st = createDefaultState();
    if (!raw || typeof raw !== 'object') return st;

    const now = nowMs();
    st.version = 2;
    st.saveSeq = clampInt(raw.saveSeq, 1, 1e9, 1);
    st.initialized = raw.initialized === true;
    st.name = sanitizeDaoName(raw.name);
    st.gender = raw.gender === 'female' ? 'female' : 'male';
    st.s = clampInt(raw.s, 0, MAX_S, 0);
    st.highestS = clampInt(raw.highestS, st.s, MAX_S, st.s);

    const realm = Realms.getRealmInfo(st.s);
    const maxQiCap = realm.requiredQi.mul(2.5);
    let parsedQi = BigNum.from(raw.qi || 0);
    if (parsedQi.m < 0 || !Number.isFinite(parsedQi.m) || !Number.isFinite(parsedQi.e)) parsedQi = BigNum.zero();
    if (parsedQi.gt(maxQiCap)) parsedQi = maxQiCap;
    st.qi = parsedQi;

    st.essence = clampNum(raw.essence, 0, 1e15, 45);
    st.age = clampNum(raw.age, 18, 1e9, 18);
    st.bonusLifespan = clampInt(raw.bonusLifespan, 0, 1000000, 0);
    st.exposure = clampNum(raw.exposure, 0, 100, 6);
    st.stance = Data.STANCES.some((x) => x.id === raw.stance) ? raw.stance : 'balanced';

    const validSanctuaries = new Set(['hut']);
    if (Array.isArray(raw.ownedSanctuaries)) {
      for (let i = 0; i < raw.ownedSanctuaries.length; i++) {
        const found = Data.SANCTUARIES.find((x) => x.id === raw.ownedSanctuaries[i]);
        if (found && found.minS <= st.highestS) validSanctuaries.add(found.id);
      }
    }
    st.ownedSanctuaries = Array.from(validSanctuaries);
    st.sanctuaryId = validSanctuaries.has(raw.sanctuaryId) ? raw.sanctuaryId : 'hut';

    const validMinds = new Set(['quy_tuc']);
    if (Array.isArray(raw.ownedMindArts)) {
      for (let i = 0; i < raw.ownedMindArts.length; i++) {
        const found = Data.MIND_ARTS.find((x) => x.id === raw.ownedMindArts[i]);
        if (found && found.minS <= st.highestS) validMinds.add(found.id);
      }
    }
    st.ownedMindArts = Array.from(validMinds);
    st.mindArtId = validMinds.has(raw.mindArtId) ? raw.mindArtId : 'quy_tuc';

    st.hasBreakPill = raw.hasBreakPill === true;
    st.puppets = clampInt(raw.puppets, 0, 999, 1);
    st.epochProgress = clampNum(raw.epochProgress, 0, 100, 0);
    st.epochPills = clampInt(raw.epochPills, 0, 3, 0);
    st.epochsSurvived = clampInt(raw.epochsSurvived, 0, 1000000, 0);
    st.isFounder = raw.isFounder === true;
    st.autoBreakMinor = st.isFounder && raw.autoBreakMinor === true;

    st.reincarnations = clampInt(raw.reincarnations, 0, 10000, 0);
    const maxPlausibleFruits =
      st.reincarnations === 0 || st.highestS < 13
        ? 0
        : st.reincarnations * Math.max(1, Realms.getReincarnationFruits(st.highestS));
    st.daoFruits = clampInt(raw.daoFruits, 0, maxPlausibleFruits, 0);

    st.breathCooldownUntil = clampInt(raw.breathCooldownUntil, 0, now + 10000, 0);
    st.nextWorldLogAge = clampNum(raw.nextWorldLogAge, st.age, st.age + 200, st.age + 2);
    st.nextEncounterAge = clampNum(raw.nextEncounterAge, st.age, st.age + 200, st.age + 4);
    st.nextExposureCheckAge = clampNum(raw.nextExposureCheckAge, st.age, st.age + 200, st.age + 5);

    st.pendingEncounterId =
      typeof raw.pendingEncounterId === 'string' &&
      Data.ENCOUNTERS.some((e) => e.id === raw.pendingEncounterId && Array.isArray(e.tiers) && e.tiers.includes(realm.tierId))
        ? raw.pendingEncounterId
        : null;
    st.pendingDynamicEncounter = null;
    if (!st.pendingEncounterId && raw.pendingDynamicEncounter && typeof raw.pendingDynamicEncounter === 'object') {
      st.pendingDynamicEncounter = AICompanion.buildChronicleEncounter(
        { sanctuaryName: (Data.SANCTUARIES.find((x) => x.id === st.sanctuaryId) || Data.SANCTUARIES[0]).name, age: st.age },
        st.daoHistory && st.daoHistory[0] ? st.daoHistory[0].title : 'Khởi Đạo Nhập Môn'
      );
    }

    st.lastWorldLogText = Security.sanitizeText(raw.lastWorldLogText || '', 300);
    st.unlockedMemories = Data.SPIRIT_MEMORIES.filter((m) => st.highestS >= m.minS).map((m) => m.id);
    if (!st.unlockedMemories.length) st.unlockedMemories = ['mem_1'];

    st.lifeChronicles = [];
    if (Array.isArray(raw.lifeChronicles)) {
      for (let i = 0; i < Math.min(30, raw.lifeChronicles.length); i++) {
        const c = raw.lifeChronicles[i];
        if (!c || typeof c !== 'object') continue;
        st.lifeChronicles.push({
          life: clampInt(c.life, 1, 10000, i + 1),
          peakRealm: Security.sanitizeText(c.peakRealm || '', 60),
          age: clampInt(c.age, 18, 1e9, 18),
          daoFruitsEarned: clampInt(c.daoFruitsEarned, 0, 5000, 0),
          poem: Security.sanitizeText(c.poem || '', 280)
        });
      }
    }

    st.createdWorlds = [];
    if (Array.isArray(raw.createdWorlds)) {
      for (let i = 0; i < Math.min(30, raw.createdWorlds.length); i++) {
        const w = raw.createdWorlds[i];
        if (!w || typeof w !== 'object') continue;
        st.createdWorlds.push({
          name: Security.sanitizeText(w.name || '', 32),
          year: clampInt(w.year, 18, 1e9, Math.floor(st.age)),
          mythos: Security.sanitizeText(w.mythos || '', 240)
        });
      }
    }

    const allowedMoods = new Set(['calm', 'focus', 'rain', 'warm', 'celebrate']);
    st.spiritMood = allowedMoods.has(raw.spiritMood) ? raw.spiritMood : 'calm';
    st.heartTrialDoneStep = clampInt(raw.heartTrialDoneStep, -1, MAX_S, -1);
    st.heartTrialBonus = st.heartTrialDoneStep === st.s ? clampNum(raw.heartTrialBonus, 0, 0.08, 0) : 0;

    st.dailyOmen = null;
    if (raw.dailyOmen && typeof raw.dailyOmen === 'object') {
      const matchedOmen = Data.DAILY_OMENS.find((o) => o.id === raw.dailyOmen.id);
      const dStr = Security.sanitizeText(raw.dailyOmen.date || '', 12);
      if (matchedOmen && /^\d{4}-\d{2}-\d{2}$/.test(dStr)) {
        st.dailyOmen = Object.assign({}, matchedOmen, { date: dStr });
      }
    }

    st.logs = [];
    if (Array.isArray(raw.logs)) {
      const allowedLogTypes = new Set(['world', 'milestone', 'ascension', 'warning', 'encounter']);
      for (let i = 0; i < Math.min(80, raw.logs.length); i++) {
        const item = raw.logs[i];
        if (!item || typeof item !== 'object') continue;
        st.logs.push({
          id: clampNum(item.id, 0, Number.MAX_SAFE_INTEGER, now + i),
          year: clampInt(item.year, 18, 1e9, Math.floor(st.age)),
          text: Security.sanitizeText(item.text || '', 320),
          type: allowedLogTypes.has(item.type) ? item.type : 'world'
        });
      }
    }

    st.daoHistory = [];
    if (Array.isArray(raw.daoHistory)) {
      for (let i = 0; i < Math.min(50, raw.daoHistory.length); i++) {
        const item = raw.daoHistory[i];
        if (!item || typeof item !== 'object') continue;
        st.daoHistory.push({
          id: clampNum(item.id, 0, Number.MAX_SAFE_INTEGER, now + i),
          year: clampInt(item.year, 18, 1e9, Math.floor(st.age)),
          life: clampInt(item.life, 1, 10001, st.reincarnations + 1),
          title: Security.sanitizeText(item.title || '', 80),
          detail: Security.sanitizeText(item.detail || '', 240)
        });
      }
    }

    st.chatHistory = [];
    if (Array.isArray(raw.chatHistory)) {
      for (let i = 0; i < Math.min(50, raw.chatHistory.length); i++) {
        const item = raw.chatHistory[i];
        if (!item || typeof item !== 'object') continue;
        st.chatHistory.push({
          id: clampNum(item.id, 0, Number.MAX_SAFE_INTEGER, now + i),
          role: item.role === 'user' ? 'user' : 'assistant',
          text: Security.sanitizeText(item.text || '', 600),
          source: Security.sanitizeText(item.source || 'local', 24),
          year: clampInt(item.year, 18, 1e9, Math.floor(st.age))
        });
      }
    }

    st.lastBubbleText = Security.sanitizeText(
      raw.lastBubbleText || 'Ngồi yên, thở đều. Trời đất rộng lớn, tâm tĩnh mới là đường xa.',
      300
    );

    st.focusSession = null;
    if (raw.focusSession && typeof raw.focusSession === 'object') {
      const preset = Data.FOCUS_PRESETS.find((p) => p.id === raw.focusSession.presetId);
      if (preset) {
        const durSec = preset.minutes * 60;
        st.focusSession = {
          presetId: preset.id,
          label: preset.label,
          goal: Security.sanitizeText(raw.focusSession.goal || '', 60),
          durationSec: durSec,
          elapsedSec: clampNum(raw.focusSession.elapsedSec, 0, durSec - 1, 0),
          qiPctReward: preset.qiPctReward,
          essenceYears: preset.essenceYears
        };
      }
    }
    st.focusCompletedCount = clampInt(raw.focusCompletedCount, 0, 100000, 0);

    st.uiPrefs = {
      theme: raw.uiPrefs && raw.uiPrefs.theme === 'light' ? 'light' : 'dark',
      fontScale: raw.uiPrefs && raw.uiPrefs.fontScale === 'large' ? 'large' : 'normal'
    };

    st.lateNightWarnedDate = Security.sanitizeText(raw.lateNightWarnedDate || '', 16);
    st.createdAt = clampInt(raw.createdAt, 1577836800000, now, now);
    st.lastTickAt = clampInt(raw.lastTickAt, st.createdAt, now, now);
    return st;
  }

  function defaultAIConfig() {
    return {
      provider: 'local',
      tone: 'friendly',
      proxyUrl: '/api/spirit-chat',
      apiKey: '',
      model: 'gemini-2.5-flash',
      baseUrl: 'https://api.openai.com/v1',
      autoComment: true
    };
  }

  function loadAIConfig() {
    try {
      try { localStorage.removeItem(LEGACY_AI_KEY); } catch (_) {}
      const raw = localStorage.getItem(SEALED_AI_KEY);
      if (!raw) return defaultAIConfig();
      const unsealed = Security.unsealObject(raw, 'aicfg');
      if (!unsealed.ok || !unsealed.data) return defaultAIConfig();
      const p = unsealed.data;
      const allowedProviders = new Set(['local', 'proxy', 'gemini', 'openai']);
      return {
        provider: allowedProviders.has(p.provider) ? p.provider : 'local',
        tone: p.tone === 'classic' ? 'classic' : 'friendly',
        proxyUrl: Security.validateSameOriginProxyPath(p.proxyUrl || '/api/spirit-chat').ok ? p.proxyUrl : '/api/spirit-chat',
        apiKey: Security.sanitizeText(p.apiKey || '', 256),
        model: Security.validateModelName(p.model || 'gemini-2.5-flash').ok ? p.model : 'gemini-2.5-flash',
        baseUrl: Security.validateHttpsEndpoint(p.baseUrl || 'https://api.openai.com/v1').ok ? p.baseUrl : 'https://api.openai.com/v1',
        autoComment: p.autoComment !== false
      };
    } catch (_) {
      return defaultAIConfig();
    }
  }

  function saveAIConfig(cfg) {
    try { localStorage.setItem(SEALED_AI_KEY, Security.sealObject(cfg, 'aicfg')); } catch (_) {}
  }

  function serializeInternalState(st) {
    return {
      version: 2,
      saveSeq: st.saveSeq,
      initialized: st.initialized,
      name: st.name,
      gender: st.gender,
      s: st.s,
      highestS: st.highestS,
      qi: st.qi.toJSON(),
      essence: st.essence,
      age: st.age,
      bonusLifespan: st.bonusLifespan,
      exposure: st.exposure,
      stance: st.stance,
      sanctuaryId: st.sanctuaryId,
      ownedSanctuaries: st.ownedSanctuaries.slice(),
      mindArtId: st.mindArtId,
      ownedMindArts: st.ownedMindArts.slice(),
      hasBreakPill: st.hasBreakPill,
      puppets: st.puppets,
      epochProgress: st.epochProgress,
      epochPills: st.epochPills,
      epochsSurvived: st.epochsSurvived,
      isFounder: st.isFounder,
      autoBreakMinor: st.isFounder && st.autoBreakMinor,
      reincarnations: st.reincarnations,
      daoFruits: st.daoFruits,
      breathCooldownUntil: st.breathCooldownUntil,
      nextWorldLogAge: st.nextWorldLogAge,
      nextEncounterAge: st.nextEncounterAge,
      nextExposureCheckAge: st.nextExposureCheckAge,
      pendingEncounterId: st.pendingEncounterId,
      pendingDynamicEncounter: st.pendingDynamicEncounter ? Object.assign({}, st.pendingDynamicEncounter) : null,
      lastWorldLogText: st.lastWorldLogText,
      unlockedMemories: st.unlockedMemories.slice(),
      daoHistory: st.daoHistory.slice(),
      lifeChronicles: st.lifeChronicles.slice(),
      createdWorlds: st.createdWorlds.slice(),
      logs: st.logs.slice(),
      chatHistory: st.chatHistory.slice(),
      lastBubbleText: st.lastBubbleText,
      spiritMood: st.spiritMood,
      heartTrialBonus: st.heartTrialBonus,
      heartTrialDoneStep: st.heartTrialDoneStep,
      dailyOmen: st.dailyOmen ? Object.assign({}, st.dailyOmen) : null,
      focusSession: st.focusSession ? Object.assign({}, st.focusSession) : null,
      focusCompletedCount: st.focusCompletedCount,
      uiPrefs: Object.assign({}, st.uiPrefs),
      lateNightWarnedDate: st.lateNightWarnedDate,
      lastTickAt: st.lastTickAt,
      createdAt: st.createdAt
    };
  }

  function buildReadOnlyView(st) {
    return Object.freeze({
      version: st.version,
      initialized: st.initialized,
      name: st.name,
      gender: st.gender,
      s: st.s,
      highestS: st.highestS,
      qi: st.qi.clone(),
      essence: st.essence,
      age: st.age,
      bonusLifespan: st.bonusLifespan,
      exposure: st.exposure,
      stance: st.stance,
      sanctuaryId: st.sanctuaryId,
      ownedSanctuaries: Object.freeze(st.ownedSanctuaries.slice()),
      mindArtId: st.mindArtId,
      ownedMindArts: Object.freeze(st.ownedMindArts.slice()),
      hasBreakPill: st.hasBreakPill,
      puppets: st.puppets,
      epochProgress: st.epochProgress,
      epochPills: st.epochPills,
      epochsSurvived: st.epochsSurvived,
      isFounder: st.isFounder,
      autoBreakMinor: st.isFounder && st.autoBreakMinor,
      reincarnations: st.reincarnations,
      daoFruits: st.daoFruits,
      breathCooldownUntil: st.breathCooldownUntil,
      pendingEncounterId: st.pendingEncounterId,
      pendingDynamicEncounter: st.pendingDynamicEncounter ? Object.freeze(Object.assign({}, st.pendingDynamicEncounter)) : null,
      unlockedMemories: Object.freeze(st.unlockedMemories.slice()),
      daoHistory: Object.freeze(st.daoHistory.slice()),
      lifeChronicles: Object.freeze(st.lifeChronicles.slice()),
      createdWorlds: Object.freeze(st.createdWorlds.slice()),
      logs: Object.freeze(st.logs.slice()),
      chatHistory: Object.freeze(st.chatHistory.slice()),
      lastBubbleText: st.lastBubbleText,
      spiritMood: st.spiritMood,
      heartTrialBonus: st.heartTrialBonus,
      heartTrialDoneStep: st.heartTrialDoneStep,
      dailyOmen: st.dailyOmen ? Object.freeze(Object.assign({}, st.dailyOmen)) : null,
      focusSession: st.focusSession ? Object.freeze(Object.assign({}, st.focusSession)) : null,
      focusCompletedCount: st.focusCompletedCount,
      uiPrefs: Object.freeze(Object.assign({}, st.uiPrefs))
    });
  }

  class GameEngine {
    constructor() {
      const initialState = createDefaultState();
      STATES.set(this, initialState);
      DIGESTS.set(this, Security.computeMemoryDigest(serializeInternalState(initialState)));
      AI_CFGS.set(this, loadAIConfig());
      META.set(this, {
        listeners: new Set(),
        lastSaveAt: nowMs(),
        lastPerfMs: perfMs(),
        lastWallMs: nowMs(),
        highExpWarned: false,
        lifespanWarned: false,
        epochWarned: false,
        offlineSummary: null,
        breakthroughPending: false,
        timer: null,
        sessionStartAt: nowMs(),
        tabLock: null,
        tabLockedOut: false,
        lastSealedBackup: null
      });
    }

    get state() { return buildReadOnlyView(STATES.get(this)); }
    get offlineSummary() { return META.get(this).offlineSummary; }
    clearOfflineSummary() { META.get(this).offlineSummary = null; }
    setBreakthroughPending(flag) { META.get(this).breakthroughPending = !!flag; }

    getPublicAIConfig() {
      const cfg = AI_CFGS.get(this);
      return Object.freeze({
        provider: cfg.provider,
        tone: cfg.tone,
        proxyUrl: cfg.proxyUrl,
        hasApiKey: Boolean(cfg.apiKey && cfg.apiKey.length > 0),
        model: cfg.model,
        baseUrl: cfg.baseUrl,
        autoComment: cfg.autoComment
      });
    }

    _commitDigest() {
      const ser = serializeInternalState(STATES.get(this));
      DIGESTS.set(this, Security.computeMemoryDigest(ser));
      return ser;
    }

    _verifyIntegrity() {
      const expected = DIGESTS.get(this);
      const actual = Security.computeMemoryDigest(serializeInternalState(STATES.get(this)));
      if (actual !== expected) {
        const meta = META.get(this);
        if (meta.lastSealedBackup) {
          const restored = Security.unsealObject(meta.lastSealedBackup, 'save');
          if (restored.ok) {
            STATES.set(this, sanitizeAndValidateState(restored.data));
            this._commitDigest();
          }
        }
        this.emit('tamper_detected', {
          reason: 'memory_mismatch',
          msg: 'Phát hiện can thiệp bộ nhớ trái phép! Đã khôi phục trạng thái niêm phong hợp lệ.'
        });
        return false;
      }
      return true;
    }

    on(fn) {
      const listeners = META.get(this).listeners;
      listeners.add(fn);
      return () => listeners.delete(fn);
    }

    emit(event, payload) {
      META.get(this).listeners.forEach((fn) => {
        try { fn(event, payload); } catch (err) { console.error('[Engine listener error]', err); }
      });
    }

    getSanctuary() { return Data.SANCTUARIES.find((x) => x.id === STATES.get(this).sanctuaryId) || Data.SANCTUARIES[0]; }
    getMindArt() { return Data.MIND_ARTS.find((x) => x.id === STATES.get(this).mindArtId) || Data.MIND_ARTS[0]; }
    getStance() { return Data.STANCES.find((x) => x.id === STATES.get(this).stance) || Data.STANCES[1]; }
    getRealm() { return Realms.getRealmInfo(STATES.get(this).s); }
    getMaxLifespan() {
      const r = this.getRealm();
      return r.isImmortalLifespan ? Infinity : r.lifespan + STATES.get(this).bonusLifespan;
    }
    getDaoFruitMult() {
      const f = Math.max(0, Number(STATES.get(this).daoFruits) || 0);
      return f === 0 ? 1.0 : 1 + Math.log2(1 + f * 0.85) * 0.48;
    }
    _getActiveDailyOmen() {
      const st = STATES.get(this);
      if (!st.dailyOmen) return null;
      const today = new Date(nowMs()).toISOString().slice(0, 10);
      return st.dailyOmen.date === today ? st.dailyOmen : null;
    }
    getQiPerSec() {
      const st = STATES.get(this);
      const base = Realms.getNaturalBaseQiPerSec(st.s);
      const calmMult = st.exposure <= 20 ? 1.2 : st.exposure >= 75 ? 0.82 : 1.0;
      const focusMult = st.focusSession ? 1.15 : 1.0;
      const omen = this._getActiveDailyOmen();
      const omenQiMult = omen ? omen.qiMult : 1.0;
      const totalMult = this.getSanctuary().qiMult * this.getMindArt().qiMult * this.getStance().qiMult * calmMult * focusMult * omenQiMult * this.getDaoFruitMult();
      return base.mul(totalMult);
    }
    getEssencePerYear() {
      const st = STATES.get(this);
      const omen = this._getActiveDailyOmen();
      const omenEssMult = omen ? omen.essenceMult : 1.0;
      return Math.round(6.0 * this.getSanctuary().qiMult * Realms.getEconomyScale(st.s) * omenEssMult * 10) / 10;
    }
    getDaoCoreBonus() {
      const ratio = STATES.get(this).qi.ratio(this.getRealm().requiredQi);
      return ratio <= 1 ? 0 : Math.min(0.3, (ratio - 1) * 0.3);
    }
    getBreakthroughChance() {
      const st = STATES.get(this);
      const omen = this._getActiveDailyOmen();
      let chance = this.getRealm().baseBreakChance + this.getDaoCoreBonus() + this.getMindArt().breakBonus + this.getStance().breakBonus;
      if (st.exposure <= 20) chance += 0.1;
      else if (st.exposure >= 60) chance -= (st.exposure - 50) * 0.0045;
      if (st.hasBreakPill) chance += 0.18;
      if (omen && omen.breakBonus > 0) chance += omen.breakBonus;
      if (st.heartTrialDoneStep === st.s && st.heartTrialBonus > 0) chance += Math.min(0.08, st.heartTrialBonus);
      chance += Math.min(0.1, st.daoFruits * 0.02);
      return Math.max(0.15, Math.min(0.999, chance));
    }
    getEpochChance() {
      const st = STATES.get(this);
      let chance = 0.68 + this.getDaoCoreBonus() * 0.8 + this.getMindArt().breakBonus + this.getStance().breakBonus;
      if (st.exposure <= 20) chance += 0.14;
      else if (st.exposure >= 60) chance -= 0.16;
      chance += (st.epochPills || 0) * 0.12;
      chance += Math.min(0.1, st.daoFruits * 0.02);
      return Math.max(0.2, Math.min(0.995, chance));
    }
    getPendingEncounter() {
      const st = STATES.get(this);
      if (st.pendingDynamicEncounter) return st.pendingDynamicEncounter;
      return st.pendingEncounterId ? Data.ENCOUNTERS.find((e) => e.id === st.pendingEncounterId) || null : null;
    }
    getSnapshot() {
      const st = STATES.get(this);
      const realm = this.getRealm();
      return {
        name: st.name,
        gender: st.gender,
        realm,
        qiFormatted: st.qi.format(),
        reqFormatted: realm.requiredQi.format(),
        qiPct: st.qi.ratio(realm.requiredQi),
        daoCoreBonus: this.getDaoCoreBonus(),
        breakChance: this.getBreakthroughChance(),
        hasBreakPill: st.hasBreakPill,
        puppets: st.puppets,
        age: st.age,
        maxLifespan: this.getMaxLifespan(),
        epochProgress: st.epochProgress,
        epochPills: st.epochPills,
        exposure: st.exposure,
        stanceName: this.getStance().name,
        sanctuaryName: this.getSanctuary().name,
        mindArtName: this.getMindArt().name,
        reincarnations: st.reincarnations,
        daoFruits: st.daoFruits,
        pendingEncounter: this.getPendingEncounter(),
        recentLogs: st.logs.slice(0, 6).map((l) => `Năm ${l.year}: ${l.text}`)
      };
    }

    addLog(text, type = 'world') {
      const st = STATES.get(this);
      const entry = { id: nowMs() + rng(), year: Math.floor(st.age), text: Security.sanitizeText(text, 320), type };
      st.logs.unshift(entry);
      if (st.logs.length > 80) st.logs.length = 80;
      this._commitDigest();
      this.emit('log', entry);
    }

    addDaoHistory(title, detail) {
      const st = STATES.get(this);
      st.daoHistory.unshift({
        id: nowMs() + rng(),
        year: Math.floor(st.age),
        life: st.reincarnations + 1,
        title: Security.sanitizeText(title, 80),
        detail: Security.sanitizeText(detail, 240)
      });
      if (st.daoHistory.length > 50) st.daoHistory.length = 50;
      this._commitDigest();
    }

    addChat(role, text, source = 'local') {
      const st = STATES.get(this);
      const cleanText = Security.sanitizeText(text, 1200);
      const msg = { id: nowMs() + rng(), role: role === 'user' ? 'user' : 'assistant', text: cleanText, source, year: Math.floor(st.age) };
      st.chatHistory.push(msg);
      if (st.chatHistory.length > 50) st.chatHistory.shift();
      if (msg.role === 'assistant') st.lastBubbleText = cleanText.slice(0, 300);
      this._commitDigest();
      this.emit('chat', msg);
    }

    async triggerProactiveComment(triggerType, extraSnapshot = {}) {
      const st = STATES.get(this);
      const aiCfg = AI_CFGS.get(this);
      const snap = Object.assign(this.getSnapshot(), extraSnapshot);
      const canRealAI = aiCfg.autoComment && (aiCfg.provider === 'proxy' || (aiCfg.provider !== 'local' && !!aiCfg.apiKey));
      const cfg = canRealAI ? aiCfg : { provider: 'local', tone: aiCfg.tone };
      const res = await AICompanion.askCompanion('', snap, cfg, st.chatHistory, triggerType);
      this.addChat('assistant', res.text, res.source);
      this.emit('spirit_pulse', { text: res.text });
    }

    async sendUserChat(text) {
      if (META.get(this).tabLockedOut) return;
      const clean = Security.sanitizeText(text, 500);
      if (!clean) return;
      const st = STATES.get(this);
      this.addChat('user', clean, 'user');
      this.emit('chat_loading', true);
      const res = await AICompanion.askCompanion(clean, this.getSnapshot(), AI_CFGS.get(this), st.chatHistory, null);
      this.emit('chat_loading', false);
      if (res && res.mood) {
        st.spiritMood = res.mood;
        this._commitDigest();
        this.emit('mood_change', res.mood);
      }
      this.addChat('assistant', res.text, res.source);
      this.save();
    }

    async testAIConnection() {
      return AICompanion.testConnection(AI_CFGS.get(this), this.getSnapshot());
    }

    syncSpiritMemories(announce = false) {
      const st = STATES.get(this);
      const reachS = Math.max(st.s, st.highestS);
      let newlyUnlocked = null;
      for (let i = 0; i < Data.SPIRIT_MEMORIES.length; i++) {
        const mem = Data.SPIRIT_MEMORIES[i];
        if (reachS >= mem.minS && !st.unlockedMemories.includes(mem.id)) {
          st.unlockedMemories.push(mem.id);
          newlyUnlocked = mem;
        }
      }
      this._commitDigest();
      if (newlyUnlocked && announce) {
        this.addLog(`Mở khóa Ký Ức Mặc Ngọc — ${newlyUnlocked.chapter}!`, 'ascension');
        this.triggerProactiveComment('memory_unlock');
      }
    }

    setupCultivator(name, gender) {
      if (META.get(this).tabLockedOut) return;
      const st = STATES.get(this);
      st.name = sanitizeDaoName(name);
      st.gender = gender === 'female' ? 'female' : 'male';
      st.initialized = true;
      st.lastTickAt = nowMs();
      this._commitDigest();
      this.syncSpiritMemories(false);
      if (st.logs.length === 0) this.addLog(`${st.name} tìm thấy gốc tùng thanh vắng nơi chân núi, bắt đầu hít thở dẫn linh khí nhập thể.`, 'milestone');
      if (st.daoHistory.length === 0) this.addDaoHistory('Khởi Đạo Nhập Môn', `${st.name} bắt đầu hành trình tĩnh tọa tại Túp Lều Chân Núi.`);
      if (st.chatHistory.length === 0) this.triggerProactiveComment('welcome');
      this.save();
      this.emit('state');
    }

    setGender(gender) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return;
      STATES.get(this).gender = gender === 'female' ? 'female' : 'male';
      this._commitDigest();
      this.save();
      this.emit('state');
    }

    setName(name) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return;
      STATES.get(this).name = sanitizeDaoName(name);
      this._commitDigest();
      this.save();
      this.emit('state');
    }

    setStance(stanceId) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return;
      if (!Data.STANCES.some((s) => s.id === stanceId)) return;
      STATES.get(this).stance = stanceId;
      this._commitDigest();
      this.save();
      this.emit('state');
    }

    setAutoBreakMinor(enabled) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      if (!st.isFounder) {
        st.autoBreakMinor = false;
        this._commitDigest();
        return { ok: false, msg: 'Auto Đột Phá chỉ dành riêng cho Người Chơi Đầu (Ấn Ký Tiên Phong).' };
      }
      st.autoBreakMinor = !!enabled;
      this._commitDigest();
      this.save();
      this.emit('state');
      return { ok: true };
    }

    unlockFounderPrivilege(code) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      if (!Security.verifyFounderCode(code)) {
        return { ok: false, msg: 'Mã Ấn Ký Tiên Phong không chính xác.' };
      }
      const st = STATES.get(this);
      st.isFounder = true;
      st.autoBreakMinor = true;
      this._commitDigest();
      this.addLog('Kích hoạt Ấn Ký Tiên Phong! Đã mở khóa đặc quyền Auto Đột Phá Toàn Phần.', 'ascension');
      this.save();
      this.emit('state');
      return { ok: true };
    }

    setUIPref(partial) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return;
      const st = STATES.get(this);
      st.uiPrefs = {
        theme: partial && partial.theme ? (partial.theme === 'light' ? 'light' : 'dark') : st.uiPrefs.theme,
        fontScale: partial && partial.fontScale ? (partial.fontScale === 'large' ? 'large' : 'normal') : st.uiPrefs.fontScale
      };
      this._commitDigest();
      this.save();
      this.emit('ui_prefs', st.uiPrefs);
    }

    startFocusSession(presetId, goalText = '') {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const preset = Data.FOCUS_PRESETS.find((p) => p.id === presetId);
      if (!preset) return { ok: false, msg: 'Không tìm thấy mốc tĩnh tâm.' };
      const goal = Security.sanitizeText(String(goalText || '').replace(/[<>{}]/g, ''), 60);
      const st = STATES.get(this);
      st.focusSession = {
        presetId: preset.id,
        label: preset.label,
        goal,
        durationSec: preset.minutes * 60,
        elapsedSec: 0,
        qiPctReward: preset.qiPctReward,
        essenceYears: preset.essenceYears
      };
      st.spiritMood = 'focus';
      this._commitDigest();
      this.emit('mood_change', 'focus');
      this.addLog(`Bắt đầu phiên Bế Quan Tập Trung (${preset.label})${goal ? ` — Mục tiêu: "${goal}"` : ''}. Tốc độ hấp thu +15%!`, 'milestone');
      this.save();
      this.emit('state');
      return { ok: true };
    }

    cancelFocusSession() {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return;
      const st = STATES.get(this);
      if (!st.focusSession) return;
      st.focusSession = null;
      st.spiritMood = 'calm';
      this._commitDigest();
      this.emit('mood_change', 'calm');
      this.save();
      this.emit('state');
    }

    completeFocusSession() {
      const st = STATES.get(this);
      const sess = st.focusSession;
      if (!sess) return;
      st.focusSession = null;
      st.focusCompletedCount = (st.focusCompletedCount || 0) + 1;
      const realm = this.getRealm();
      const qiBonus = realm.requiredQi.mul(sess.qiPctReward || 0.3);
      const essenceBonus = Math.round(this.getEssencePerYear() * (sess.essenceYears || 6));
      st.qi = st.qi.add(qiBonus);
      const maxCap = realm.requiredQi.mul(2.5);
      if (st.qi.gt(maxCap)) st.qi = maxCap;
      st.essence += essenceBonus;
      st.exposure = Math.max(0, st.exposure - 12);
      st.spiritMood = 'celebrate';
      this._commitDigest();
      this.emit('mood_change', 'celebrate');
      const goalNote = sess.goal ? ` (Mục tiêu: "${sess.goal}")` : '';
      this.addLog(`Hoàn thành ${sess.label}${goalNote}! +${qiBonus.format()} ${realm.tier.qiName}, +${essenceBonus.toLocaleString('vi-VN')} ${realm.tier.currency}, -12% Độ Bộc Lộ.`, 'ascension');
      if (sess.goal) {
        this.addDaoHistory('Bế Quan Hoàn Thành', `${sess.label} — "${sess.goal}".`);
      }
      this.emit('focus_complete', { label: sess.label, goal: sess.goal, qiBonus, essenceBonus, realm });
      this.addChat(
        'assistant',
        sess.goal
          ? `Tuyệt vời lắm ${st.name}! Ngươi vừa hoàn thành trọn vẹn ${sess.label} cho mục tiêu "${sess.goal}". Nghỉ mắt uống ngụm nước đi nào!`
          : `Xuất sắc lắm ${st.name}! Hoàn thành trọn vẹn ${sess.label} — giữ được tâm định như vậy quý hơn linh đan!`,
        'local'
      );
      this.save();
      this.emit('state');
    }

    needsHeartTrial() {
      const st = STATES.get(this);
      const realm = this.getRealm();
      return (realm.isMajorBreakthrough || realm.isAscension) && st.heartTrialDoneStep !== st.s;
    }

    submitHeartTrial(answer) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      const realm = this.getRealm();
      if (!realm.isMajorBreakthrough && !realm.isAscension) return { ok: false, msg: 'Chỉ mở trước Đại Cảnh Giới.' };
      if (st.heartTrialDoneStep === st.s) return { ok: false, msg: 'Đã hoàn thành Vấn Đạo cho bậc này.' };
      const clean = Security.sanitizeText(answer, 220);
      if (!clean) return { ok: false, msg: 'Hãy bày tỏ đạo tâm của ngươi.' };
      const evalRes = AICompanion.evaluateHeartTrial(clean);
      st.heartTrialBonus = evalRes.bonus;
      st.heartTrialDoneStep = st.s;
      st.spiritMood = evalRes.mood;
      this._commitDigest();
      this.emit('mood_change', evalRes.mood);
      this.addLog(`[Tâm Ma Vấn Đạo] ${evalRes.reply}`, evalRes.verdict === 'steady' ? 'ascension' : 'milestone');
      this.addChat('assistant', evalRes.reply, 'local');
      this.save();
      this.emit('state');
      return Object.assign({ ok: true }, evalRes);
    }

    castDailyDivination() {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      const today = new Date(nowMs()).toISOString().slice(0, 10);
      if (st.dailyOmen && st.dailyOmen.date === today) {
        return { ok: false, msg: `Hôm nay đã gieo "${st.dailyOmen.name}". Mai quay lại nhé!` };
      }
      const picked = Data.DAILY_OMENS[Math.floor(rng() * Data.DAILY_OMENS.length)];
      st.dailyOmen = Object.assign({}, picked, { date: today });
      if (picked.id === 'que_an_tinh') st.exposure = Math.max(0, st.exposure - 10);
      if (picked.id === 'que_ky_duyen') {
        const realm = this.getRealm();
        const maxCap = realm.requiredQi.mul(2.5);
        st.qi = st.qi.add(realm.requiredQi.mul(0.1));
        if (st.qi.gt(maxCap)) st.qi = maxCap;
      }
      st.spiritMood = 'warm';
      this._commitDigest();
      this.emit('mood_change', 'warm');
      this.addLog(`[Quẻ Thiên Cơ] ${picked.name} — ${picked.desc}`, 'ascension');
      this.addChat('assistant', `Quẻ Thiên Cơ hôm nay ứng vào "${picked.name}"! ${picked.desc}`, 'local');
      this.save();
      this.emit('state');
      return { ok: true, omen: st.dailyOmen };
    }

    nameChaosWorld(worldName) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      if (this.getRealm().tierId !== 'chaos') {
        return { ok: false, msg: 'Chỉ bậc Hồng Mông Cảnh mới đủ đạo vận đặt tên Tiểu Thế Giới.' };
      }
      if (st.createdWorlds.length >= 30) return { ok: false, msg: 'Đã lưu đủ 30 Tiểu Thế Giới trong Tinh Hải.' };
      const clean = Security.sanitizeText(String(worldName || '').replace(/[<>{}[\]]/g, ''), 32);
      if (clean.length < 2) return { ok: false, msg: 'Tên Tiểu Thế Giới cần từ 2 đến 32 ký tự.' };
      const mythos = `Giữa Hồng Mông Tinh Hải, ${st.name} cùng Mặc Ngọc khẽ gọi tên "${clean}" — vạn vật nơi ấy bắt đầu sinh sôi thanh bình.`;
      st.createdWorlds.unshift({ name: clean, year: Math.floor(st.age), mythos });
      st.spiritMood = 'celebrate';
      this._commitDigest();
      this.emit('mood_change', 'celebrate');
      this.addDaoHistory(`Khai Sinh: ${clean}`, mythos);
      this.addLog(mythos, 'ascension');
      this.save();
      this.emit('state');
      return { ok: true, worldName: clean, mythos };
    }

    meditateBreath() {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, remainingMs: 4000 };
      const st = STATES.get(this);
      const now = nowMs();
      if (now < st.breathCooldownUntil) return { ok: false, remainingMs: st.breathCooldownUntil - now };
      st.breathCooldownUntil = now + 4000;
      const gain = this.getQiPerSec().mul(3.5);
      const maxCap = this.getRealm().requiredQi.mul(2.5);
      st.qi = st.qi.add(gain);
      if (st.qi.gt(maxCap)) st.qi = maxCap;
      st.exposure = Math.max(0, st.exposure - 0.8);
      this._commitDigest();
      this.emit('breath', { gain, cooldownMs: 4000 });
      this.emit('state');
      return { ok: true, gain };
    }

    canAttemptBreakthrough() {
      const meta = META.get(this);
      if (meta.tabLockedOut || meta.breakthroughPending) return { ok: false, reason: 'busy' };
      const realm = this.getRealm();
      if (STATES.get(this).qi.lt(realm.requiredQi)) return { ok: false, reason: 'not_enough_qi' };
      return { ok: true, realm, needsTribulationSequence: realm.isMajorBreakthrough || realm.isAscension };
    }

    attemptBreakthrough() {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, reason: 'locked' };
      const st = STATES.get(this);
      const meta = META.get(this);
      const realm = this.getRealm();
      if (st.qi.lt(realm.requiredQi)) return { ok: false, reason: 'not_enough_qi' };

      const chance = this.getBreakthroughChance();
      const roll = rng();
      const usedPill = st.hasBreakPill;
      st.hasBreakPill = false;
      st.heartTrialBonus = 0;
      st.heartTrialDoneStep = -1;

      if (roll <= chance) {
        const excess = st.qi.subFloor(realm.requiredQi).mul(0.22);
        const prevTier = realm.tierId;
        st.s += 1;
        if (st.s > st.highestS) st.highestS = st.s;
        st.qi = excess;
        const nextRealm = this.getRealm();
        const ascended = nextRealm.tierId !== prevTier;
        const essenceReward = Math.round(22 * Realms.getEconomyScale(st.s) * (ascended ? 4.0 : realm.isMajorBreakthrough ? 2.5 : 1.0));
        st.essence += essenceReward;
        this._commitDigest();

        if (ascended) {
          this.addLog(`Thiên kiếp tan biến! ${st.name} chính thức phi thăng ${nextRealm.tierName}, bước vào ${nextRealm.fullName}!`, 'ascension');
          this.addDaoHistory(`Phi Thăng ${nextRealm.tierName}`, `Vượt lôi kiếp bước vào ${nextRealm.fullName}.`);
        } else if (realm.isMajorBreakthrough) {
          this.addLog(`Đạo cơ vững như núi! ${st.name} đột phá đại cảnh giới, đạt tới ${nextRealm.fullName}.`, 'milestone');
          this.addDaoHistory(`Đạt ${nextRealm.majorName}`, `Đột phá thành công đại cảnh giới ${nextRealm.fullName}.`);
        } else {
          this.addLog(`Linh khí tuần hoàn trọn một chu thiên, tiến cảnh ${nextRealm.fullName}.`, 'milestone');
        }
        meta.lifespanWarned = false;
        this.syncSpiritMemories(true);
        this.emit('breakthrough', { success: true, ascended, prevRealm: realm, nextRealm, essenceReward });
        if (ascended || realm.isMajorBreakthrough) this.triggerProactiveComment('breakthrough_success', { justAscended: ascended });
        this.save();
        this.emit('state');
        return { ok: true, success: true, ascended, nextRealm, chance, essenceReward };
      }

      let savedByPuppet = false;
      if ((realm.isMajorBreakthrough || realm.isAscension) && st.puppets > 0) {
        st.puppets -= 1;
        savedByPuppet = true;
        st.qi = realm.requiredQi.mul(0.88);
        this._commitDigest();
        this.addLog(`Đột phá ${realm.fullName} gặp sóng gió! Thế Thân Khôi Lỗi đã gánh trọn thử thách.`, 'warning');
      } else {
        st.qi = realm.requiredQi.mul(0.75);
        if (!realm.isImmortalLifespan) st.age += realm.isAscension ? 14 : realm.isMajorBreakthrough ? 7 : 2;
        this._commitDigest();
        this.addLog(`Đột phá chưa thành (tỉ lệ ${Math.round(chance * 100)}%${usedPill ? ', đã dùng Phá Cảnh Đan' : ''}). Hãy bình tâm nén thêm Đạo Cơ.`, 'warning');
      }
      this.emit('breakthrough', { success: false, savedByPuppet, realm });
      this.triggerProactiveComment('breakthrough_fail');
      if (!realm.isImmortalLifespan && st.age >= this.getMaxLifespan()) {
        st.age = this.getMaxLifespan();
        this._commitDigest();
        this.emit('lifespan_ended');
      }
      this.save();
      this.emit('state');
      return { ok: true, success: false, savedByPuppet, chance };
    }

    attemptEpochTribulation() {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false };
      const st = STATES.get(this);
      const meta = META.get(this);
      const realm = this.getRealm();
      if (!realm.isImmortalLifespan || st.epochProgress < 80) return { ok: false };
      const chance = this.getEpochChance();
      meta.epochWarned = false;
      if (rng() <= chance) {
        st.epochProgress = 0;
        st.epochPills = 0;
        st.epochsSurvived = (st.epochsSurvived || 0) + 1;
        const qiBonus = realm.requiredQi.mul(0.18);
        const essBonus = Math.round(this.getEssencePerYear() * 8);
        st.qi = st.qi.add(qiBonus);
        const maxCap = realm.requiredQi.mul(2.5);
        if (st.qi.gt(maxCap)) st.qi = maxCap;
        st.essence += essBonus;
        this._commitDigest();
        this.addLog(`Vượt qua Kỷ Nguyên Kiếp lần thứ ${st.epochsSurvived}!`, 'ascension');
        this.addDaoHistory(`Vượt Kỷ Nguyên Kiếp #${st.epochsSurvived}`, `Đạo tâm bất động tại ${realm.fullName}.`);
        this.emit('epoch_result', { success: true, savedByPuppet: false });
        this.triggerProactiveComment('epoch_success');
        this.save();
        this.emit('state');
        return { ok: true, success: true };
      }
      let savedByPuppet = false;
      if (st.puppets > 0) {
        st.puppets -= 1;
        savedByPuppet = true;
        st.epochProgress = 12;
      } else {
        st.epochProgress = 20;
        st.qi = st.qi.mul(0.68);
      }
      st.epochPills = 0;
      this._commitDigest();
      this.addLog(savedByPuppet ? 'Thế Thân Khôi Lỗi đã gánh trọn Kỷ Nguyên Kiếp!' : 'Kỷ Nguyên Kiếp làm tiên khí dao động mạnh.', 'warning');
      this.emit('epoch_result', { success: false, savedByPuppet });
      this.save();
      this.emit('state');
      return { ok: true, success: false, savedByPuppet };
    }

    triggerExposureIncident() {
      const st = STATES.get(this);
      const meta = META.get(this);
      const realm = this.getRealm();
      if (st.puppets > 0) {
        st.puppets -= 1;
        st.exposure = Math.max(8, st.exposure - 36);
        this._commitDigest();
        this.addLog('Khí tức quá sáng! Thế Thân Khôi Lỗi hóa hư ảnh đánh lạc hướng kẻ dò xét (-36% Độ Bộc Lộ).', 'warning');
        this.emit('exposure_incident', { savedByPuppet: true });
        this.triggerProactiveComment('exposure_incident', { savedByPuppet: true });
      } else {
        const lostEss = Math.floor(st.essence * 0.12);
        st.essence = Math.max(0, st.essence - lostEss);
        st.qi = st.qi.mul(0.84);
        st.exposure = Math.max(12, st.exposure - 28);
        if (!realm.isImmortalLifespan) st.age += 3;
        this._commitDigest();
        this.addLog(`Độ Bộc Lộ quá cao! Phải tạm lánh sang khe núi yên tĩnh (hao ${lostEss.toLocaleString('vi-VN')} ${realm.tier.currency}).`, 'warning');
        this.emit('exposure_incident', { savedByPuppet: false });
        this.triggerProactiveComment('exposure_incident', { savedByPuppet: false });
      }
      meta.highExpWarned = false;
      this.save();
      this.emit('state');
    }

    selectSanctuary(id) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      const item = Data.SANCTUARIES.find((x) => x.id === id);
      if (!item) return { ok: false, msg: 'Không tìm thấy linh địa.' };
      if (st.s < item.minS) return { ok: false, msg: `Cần đạt ${Realms.getRealmInfo(item.minS).fullName}.` };
      if (!st.ownedSanctuaries.includes(id)) {
        if (st.essence < item.cost) return { ok: false, msg: `Cần ${item.cost.toLocaleString('vi-VN')} ${this.getRealm().tier.currency}.` };
        st.essence -= item.cost;
        st.ownedSanctuaries.push(id);
        this._commitDigest();
        this.addLog(`Dời động phủ tới "${item.name}".`, 'milestone');
      }
      st.sanctuaryId = id;
      this._commitDigest();
      this.save();
      this.emit('sanctuary_change', item);
      this.emit('state');
      return { ok: true };
    }

    selectMindArt(id) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      const item = Data.MIND_ARTS.find((x) => x.id === id);
      if (!item) return { ok: false, msg: 'Không tìm thấy tâm pháp.' };
      if (st.s < item.minS) return { ok: false, msg: `Cần đạt ${Realms.getRealmInfo(item.minS).fullName}.` };
      if (!st.ownedMindArts.includes(id)) {
        if (st.essence < item.cost) return { ok: false, msg: `Cần ${item.cost.toLocaleString('vi-VN')} ${this.getRealm().tier.currency}.` };
        st.essence -= item.cost;
        st.ownedMindArts.push(id);
        this._commitDigest();
        this.addLog(`Lĩnh ngộ tâm pháp "${item.name}".`, 'milestone');
      }
      st.mindArtId = id;
      this._commitDigest();
      this.save();
      this.emit('state');
      return { ok: true };
    }

    getProvisionCost(id) {
      const item = Data.PROVISIONS.find((x) => x.id === id);
      return item ? Math.round(item.baseCost * Realms.getEconomyScale(STATES.get(this).s)) : 0;
    }

    useProvision(id) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      const meta = META.get(this);
      const cost = this.getProvisionCost(id);
      const realm = this.getRealm();
      if (cost <= 0 || st.essence < cost) return { ok: false, msg: `Không đủ ${realm.tier.currency}.` };
      if (id === 'break_pill' && st.hasBreakPill) return { ok: false, msg: 'Đã có sẵn Phá Cảnh Đan.' };
      if (id === 'stealth_talisman' && st.exposure <= 0) return { ok: false, msg: 'Độ Bộc Lộ đã về 0%.' };
      if (id === 'substitute_puppet' && st.puppets >= 999) return { ok: false, msg: 'Đạt giới hạn Khôi Lỗi.' };

      st.essence -= cost;
      if (id === 'stealth_talisman') {
        st.exposure = Math.max(0, st.exposure - 28);
        this._commitDigest();
        this.addLog('Kích hoạt Ẩn Tức Phù (-28% Độ Bộc Lộ).', 'world');
      } else if (id === 'break_pill') {
        st.hasBreakPill = true;
        this._commitDigest();
        this.addLog('Đã chuẩn bị Phá Cảnh Đan (+18% đột phá).', 'milestone');
      } else if (id === 'lifespan_pill') {
        if (realm.isImmortalLifespan) {
          st.epochProgress = Math.max(0, (st.epochProgress || 0) - 35);
          st.epochPills = Math.min(3, (st.epochPills || 0) + 1);
          meta.epochWarned = false;
          this._commitDigest();
          this.addLog('Dùng Định Kiếp Đan (-35% tiến độ Kỷ Nguyên Kiếp).', 'milestone');
        } else {
          st.bonusLifespan += 40;
          meta.lifespanWarned = false;
          this._commitDigest();
          this.addLog('Dùng Dưỡng Thọ Đan (+40 năm Thọ Nguyên).', 'milestone');
        }
      } else if (id === 'substitute_puppet') {
        st.puppets += 1;
        this._commitDigest();
        this.addLog('Chế tạo thêm 1 Thế Thân Khôi Lỗi.', 'milestone');
      }
      this.save();
      this.emit('state');
      return { ok: true };
    }

    resolveEncounter(choiceIndex) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return null;
      const st = STATES.get(this);
      const enc = this.getPendingEncounter();
      if (!enc) return null;
      const choice = enc.choices[choiceIndex];
      if (!choice) return null;
      st.pendingEncounterId = null;
      st.pendingDynamicEncounter = null;
      const ef = choice.effect || {};
      const realm = this.getRealm();
      const failed = Boolean(ef.failChance && rng() < ef.failChance);
      if (ef.exposure) st.exposure = Math.max(0, Math.min(100, st.exposure + ef.exposure));
      let resultText = choice.result;
      let savedByPuppet = false;
      if (failed) {
        if (st.puppets > 0 && choice.tone === 'risky') {
          st.puppets -= 1;
          savedByPuppet = true;
          resultText = (choice.failResult || choice.result) + ' Thế Thân Khôi Lỗi đã đỡ thay an toàn!';
          this._commitDigest();
          this.addLog(`[${enc.title}] ${resultText}`, 'warning');
        } else {
          resultText = choice.failResult || choice.result;
          if (ef.failYears && !realm.isImmortalLifespan) st.age += ef.failYears;
          if (ef.failEpoch && realm.isImmortalLifespan) st.epochProgress = Math.min(99, (st.epochProgress || 0) + ef.failEpoch);
          st.qi = st.qi.mul(0.92);
          this._commitDigest();
          this.addLog(`[${enc.title}] ${resultText}`, 'warning');
        }
      } else {
        if (ef.qiPct) {
          st.qi = st.qi.add(realm.requiredQi.mul(ef.qiPct));
          const maxCap = realm.requiredQi.mul(2.5);
          if (st.qi.gt(maxCap)) st.qi = maxCap;
        }
        if (ef.essenceYears) st.essence += Math.max(15, Math.round(this.getEssencePerYear() * ef.essenceYears));
        else if (ef.essence) st.essence += Math.round(ef.essence * Realms.getEconomyScale(st.s));
        if (ef.epochReduce && realm.isImmortalLifespan) st.epochProgress = Math.max(0, (st.epochProgress || 0) - ef.epochReduce);
        this._commitDigest();
        this.addLog(`[${enc.title}] ${resultText}`, 'encounter');
      }
      this.save();
      this.emit('state');
      return { failed, savedByPuppet, resultText };
    }

    reincarnate(isNaturalExpiration = false) {
      if (META.get(this).tabLockedOut || !this._verifyIntegrity()) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const st = STATES.get(this);
      const meta = META.get(this);
      const earnedFruits = Realms.getReincarnationFruits(st.s);
      if (!isNaturalExpiration && earnedFruits <= 0) {
        return { ok: false, msg: 'Cần đạt tối thiểu Trúc Cơ Sơ Kỳ mới đủ đạo vận ngưng tụ Đạo Quả.' };
      }
      const prevRealm = this.getRealm();
      const poem = AICompanion.composeLifePoem(st.name, prevRealm.fullName, this.getSanctuary().name, st.age, earnedFruits);
      const nextChronicles = st.lifeChronicles.slice(0, 29);
      nextChronicles.unshift({
        life: st.reincarnations + 1,
        peakRealm: prevRealm.fullName,
        age: Math.floor(st.age),
        daoFruitsEarned: earnedFruits,
        poem
      });

      const next = createDefaultState();
      next.saveSeq = st.saveSeq + 1;
      next.initialized = true;
      next.name = st.name;
      next.gender = st.gender;
      next.highestS = Math.max(st.highestS, st.s);
      next.reincarnations = st.reincarnations + 1;
      next.daoFruits = st.daoFruits + earnedFruits;
      next.chatHistory = st.chatHistory.slice(-14);
      next.unlockedMemories = st.unlockedMemories.slice();
      next.daoHistory = st.daoHistory.slice(0, 45);
      next.lifeChronicles = nextChronicles;
      next.createdWorlds = st.createdWorlds.slice(0, 30);
      next.isFounder = st.isFounder === true;
      next.autoBreakMinor = st.isFounder && st.autoBreakMinor === true;
      next.uiPrefs = Object.assign({ theme: 'dark', fontScale: 'normal' }, st.uiPrefs);
      next.focusCompletedCount = st.focusCompletedCount || 0;
      next.createdAt = st.createdAt;
      if (earnedFruits === 0) {
        next.essence = 110;
        next.hasBreakPill = true;
      }
      STATES.set(this, next);
      meta.lifespanWarned = false;
      meta.highExpWarned = false;
      meta.epochWarned = false;
      this._commitDigest();
      const fruitNote = earnedFruits > 0 ? `Ngưng tụ +${earnedFruits} Đạo Quả (tổng ${next.daoFruits}).` : 'Mặc Ngọc giữ sẵn Phá Cảnh Đan & 110 Linh Thạch cho kiếp mới.';
      this.addDaoHistory(`Chuyển Thế Kiếp Thứ ${next.reincarnations + 1}`, `Viên tịch ở ${prevRealm.fullName}. ${fruitNote}`);
      this.addLog(`Chuyển thế luân hồi kiếp thứ ${next.reincarnations + 1}! ${fruitNote}`, 'ascension');
      this.save();
      this.emit('state');
      return { ok: true, earnedFruits };
    }

    stepSimulation(dtSec, isOffline = false) {
      const st = STATES.get(this);
      const meta = META.get(this);
      if (!st.initialized || dtSec <= 0) return null;
      const realm = this.getRealm();
      const maxLife = this.getMaxLifespan();
      let deltaYears = (dtSec * MONTHS_PER_REAL_SEC) / 12;
      let effectiveDt = dtSec;
      if (!realm.isImmortalLifespan && isOffline) {
        const safeCeiling = Math.max(st.age, maxLife - 1);
        if (st.age + deltaYears > safeCeiling) {
          deltaYears = Math.max(0, safeCeiling - st.age);
          effectiveDt = (deltaYears * 12) / MONTHS_PER_REAL_SEC;
        }
      }
      const beforeQi = st.qi.clone();
      let nextQi = beforeQi.add(this.getQiPerSec().mul(effectiveDt));
      const maxCap = realm.requiredQi.mul(2.5);
      if (nextQi.gt(maxCap)) nextQi = maxCap;
      st.qi = nextQi;
      const actualQiGain = nextQi.subFloor(beforeQi);
      const essenceGain = this.getEssencePerYear() * deltaYears;
      st.essence += essenceGain;
      st.age += deltaYears;
      const sanctuary = this.getSanctuary();
      const stance = this.getStance();
      if (stance.exposurePerYear > 0) st.exposure = Math.min(100, st.exposure + stance.exposurePerYear * deltaYears);
      else st.exposure = Math.max(0, st.exposure - sanctuary.stealthPerYear * stance.stealthMult * deltaYears);

      if (realm.isImmortalLifespan) {
        st.epochProgress = Math.min(isOffline ? 95 : 100, (st.epochProgress || 0) + (deltaYears / EPOCH_YEARS) * 100);
      }
      if (st.focusSession && !isOffline) {
        st.focusSession.elapsedSec = (st.focusSession.elapsedSec || 0) + effectiveDt;
      }
      this._commitDigest();

      if (!isOffline) {
        if (st.focusSession && st.focusSession.elapsedSec >= st.focusSession.durationSec) this.completeFocusSession();
        if (st.age >= st.nextWorldLogAge) {
          st.nextWorldLogAge = st.age + 3.2 + rng() * 4.0;
          const pool = Data.WORLD_LOGS[realm.tierId] || Data.WORLD_LOGS.mortal;
          let picked = pool[Math.floor(rng() * pool.length)];
          if (pool.length > 1 && picked === st.lastWorldLogText) picked = pool[(pool.indexOf(picked) + 1) % pool.length];
          st.lastWorldLogText = picked;
          this._commitDigest();
          this.addLog(picked, 'world');
        }
        if (!st.pendingEncounterId && !st.pendingDynamicEncounter && st.age >= st.nextEncounterAge) {
          st.nextEncounterAge = st.age + 7.5 + rng() * 6.5;
          if (st.daoHistory.length >= 2 && rng() < 0.25) {
            const dyn = AICompanion.buildChronicleEncounter(this.getSnapshot(), st.daoHistory[0].title);
            st.pendingDynamicEncounter = dyn;
            this._commitDigest();
            this.emit('encounter', dyn);
          } else {
            const eligible = Data.ENCOUNTERS.filter((e) => Array.isArray(e.tiers) && e.tiers.includes(realm.tierId));
            if (eligible.length) {
              const picked = eligible[Math.floor(rng() * eligible.length)];
              st.pendingEncounterId = picked.id;
              this._commitDigest();
              this.emit('encounter', picked);
            }
          }
        }
        if (st.exposure >= 70 && !meta.highExpWarned) {
          meta.highExpWarned = true;
          this.triggerProactiveComment('high_exposure');
        } else if (st.exposure < 40) meta.highExpWarned = false;

        if (st.exposure >= 75 && st.age >= (st.nextExposureCheckAge || 0)) {
          st.nextExposureCheckAge = st.age + 4.5 + rng() * 3;
          this._commitDigest();
          if (rng() < (st.exposure >= 90 ? 0.55 : 0.28)) this.triggerExposureIncident();
        }
        if (realm.isImmortalLifespan) {
          if (st.epochProgress >= 82 && st.epochProgress < 100 && !meta.epochWarned) {
            meta.epochWarned = true;
            this.triggerProactiveComment('epoch_warn');
          }
          if (st.epochProgress >= 100) this.attemptEpochTribulation();
        } else {
          const left = maxLife - st.age;
          if (left <= 16 && left > 0 && !meta.lifespanWarned) {
            meta.lifespanWarned = true;
            this.triggerProactiveComment('lifespan_warn');
          }
          if (st.age >= maxLife) {
            st.age = maxLife;
            this._commitDigest();
            this.emit('lifespan_ended');
          }
        }
        if (
          st.isFounder &&
          st.autoBreakMinor &&
          !meta.breakthroughPending &&
          st.qi.gte(realm.requiredQi) &&
          (this.getBreakthroughChance() >= 0.95 || st.qi.ratio(realm.requiredQi) >= 1.98)
        ) {
          this.attemptBreakthrough();
        }
      }
      return { qiGain: actualQiGain, essenceGain, deltaYears };
    }

    start() {
      const meta = META.get(this);
      this.load();
      meta.tabLock = Security.createTabLock(() => {
        meta.tabLockedOut = true;
        this.emit('tab_locked');
      });
      meta.lastPerfMs = perfMs();
      meta.lastWallMs = nowMs();
      if (meta.timer) Security.clearInterval(meta.timer);
      meta.timer = Security.setInterval(() => {
        if (meta.tabLockedOut) return;
        const pNow = perfMs();
        const wNow = nowMs();
        const perfDt = Math.max(0, (pNow - meta.lastPerfMs) / 1000);
        const wallDt = (wNow - meta.lastWallMs) / 1000;
        meta.lastPerfMs = pNow;
        meta.lastWallMs = wNow;
        if (!document.hidden && Math.abs(wallDt - perfDt) > 20) {
          this.emit('tamper_detected', { reason: 'clock_jump', msg: 'Phát hiện đồng hồ nhảy bất thường! Tốc độ tu luyện khóa theo chuẩn thực.' });
        }
        const dt = Math.min(1.5, perfDt);
        const st = STATES.get(this);
        if (!this._verifyIntegrity()) return;
        st.lastTickAt = Math.max(st.lastTickAt, wNow);
        if (st.initialized) {
          const realm = this.getRealm();
          if (realm.isImmortalLifespan || st.age < this.getMaxLifespan()) this.stepSimulation(dt, false);
          else this._commitDigest();
          this.emit('tick');
          if (wNow - meta.lastSaveAt >= 5000) this.save();
        } else {
          this._commitDigest();
        }
      }, 150);

      document.addEventListener('visibilitychange', () => {
        if (meta.tabLockedOut) return;
        if (document.hidden) this.save();
        else this.handleResume();
      });
    }

    reclaimTabLock() {
      const meta = META.get(this);
      if (meta.tabLock) meta.tabLock.reclaim();
      meta.tabLockedOut = false;
      meta.lastPerfMs = perfMs();
      meta.lastWallMs = nowMs();
      this.load();
      this.emit('state');
    }

    handleResume() {
      const meta = META.get(this);
      if (meta.tabLockedOut) return;
      const st = STATES.get(this);
      if (!st.initialized) return;
      const wNow = nowMs();
      meta.lastPerfMs = perfMs();
      meta.lastWallMs = wNow;
      if (wNow < st.lastTickAt - 5000) {
        this.emit('tamper_detected', { reason: 'clock_rollback', msg: 'Phát hiện đồng hồ bị chỉnh lùi! Bỏ qua tiến độ ngoại tuyến.' });
        this.emit('state');
        return;
      }
      const rawElapsedSec = (wNow - st.lastTickAt) / 1000;
      const elapsedSec = Math.min(MAX_OFFLINE_SEC, Math.max(0, rawElapsedSec));
      st.lastTickAt = Math.max(st.lastTickAt, wNow);
      this._commitDigest();
      if (elapsedSec >= 60) {
        const res = this.stepSimulation(elapsedSec, true);
        if (res && res.deltaYears > 0) {
          meta.offlineSummary = { realSeconds: elapsedSec, wasCapped: rawElapsedSec > MAX_OFFLINE_SEC, years: res.deltaYears, qiGain: res.qiGain, essenceGain: Math.floor(res.essenceGain) };
          this.emit('offline_return', meta.offlineSummary);
          this.triggerProactiveComment('offline', { offlineYears: res.deltaYears });
        }
        this.save();
      }
      this.emit('state');
    }

    save() {
      const meta = META.get(this);
      if (meta.tabLockedOut || !this._verifyIntegrity()) return;
      try {
        const st = STATES.get(this);
        st.saveSeq = (st.saveSeq || 1) + 1;
        const sealed = Security.sealObject(this._commitDigest(), 'save');
        meta.lastSaveAt = nowMs();
        meta.lastSealedBackup = sealed;
        localStorage.setItem(SEALED_SAVE_KEY, sealed);
        localStorage.setItem(SEALED_BACKUP_KEY, sealed);
        localStorage.removeItem(LEGACY_SAVE_KEY);
      } catch (err) {
        console.warn('[Save failed]', err);
      }
    }

    load() {
      const meta = META.get(this);
      try {
        try { localStorage.removeItem(LEGACY_SAVE_KEY); } catch (_) {}
        const rawPrimary = localStorage.getItem(SEALED_SAVE_KEY);
        const rawBackup = localStorage.getItem(SEALED_BACKUP_KEY);
        if (!rawPrimary && !rawBackup) return;
        let unsealed = rawPrimary ? Security.unsealObject(rawPrimary, 'save') : { ok: false };
        let recoveredFromBackup = false;
        if (!unsealed.ok && rawBackup) {
          const bak = Security.unsealObject(rawBackup, 'save');
          if (bak.ok) { unsealed = bak; recoveredFromBackup = true; }
        }
        if (!unsealed.ok) {
          localStorage.removeItem(SEALED_SAVE_KEY);
          localStorage.removeItem(SEALED_BACKUP_KEY);
          STATES.set(this, createDefaultState());
          this._commitDigest();
          this.emit('tamper_detected', { reason: 'invalid_local_seal', msg: 'Phát hiện dữ liệu bị chỉnh sửa trái phép! Hệ thống từ chối tải dữ liệu giả mạo.' });
          return;
        }
        const validated = sanitizeAndValidateState(unsealed.data);
        STATES.set(this, validated);
        meta.lastSealedBackup = recoveredFromBackup ? rawBackup : rawPrimary;
        this._commitDigest();
        if (recoveredFromBackup) {
          this.save();
          this.emit('tamper_detected', { reason: 'restored_backup', msg: 'Phát hiện dữ liệu chính bị sửa đổi! Đã khôi phục bản sao niêm phong.' });
        }
        if (validated.initialized && validated.lastTickAt) {
          const wNow = nowMs();
          if (wNow < validated.lastTickAt - 5000) {
            this.emit('tamper_detected', { reason: 'clock_rollback', msg: 'Phát hiện chỉnh lùi đồng hồ! Bỏ qua tiến độ ngoại tuyến.' });
            return;
          }
          const rawElapsedSec = (wNow - validated.lastTickAt) / 1000;
          const elapsedSec = Math.min(MAX_OFFLINE_SEC, Math.max(0, rawElapsedSec));
          validated.lastTickAt = Math.max(validated.lastTickAt, wNow);
          this._commitDigest();
          if (elapsedSec >= 60) {
            const res = this.stepSimulation(elapsedSec, true);
            if (res && res.deltaYears > 0) {
              meta.offlineSummary = { realSeconds: elapsedSec, wasCapped: rawElapsedSec > MAX_OFFLINE_SEC, years: res.deltaYears, qiGain: res.qiGain, essenceGain: Math.floor(res.essenceGain) };
              this.triggerProactiveComment('offline', { offlineYears: res.deltaYears });
            }
            this.save();
          }
        }
      } catch (err) {
        console.warn('[Load failed]', err);
      }
    }

    exportSaveCode() {
      if (!this._verifyIntegrity()) return '';
      const full = serializeInternalState(STATES.get(this));
      full.logs = (full.logs || []).slice(0, 6);
      full.chatHistory = (full.chatHistory || []).slice(-4);
      full.daoHistory = (full.daoHistory || []).slice(0, 8);
      return Security.sealObject(full, 'save');
    }

    exportSaveFile() {
      if (!this._verifyIntegrity()) return '';
      return Security.sealObject(serializeInternalState(STATES.get(this)), 'save');
    }

    importSaveCode(code) {
      if (META.get(this).tabLockedOut) return { ok: false, msg: 'Phiên đang tạm khóa.' };
      const raw = String(code || '').trim();
      if (!raw) return { ok: false, msg: 'Chưa dán Mã Save niêm phong hoặc chọn file .tstd.' };
      if (raw.startsWith('{') || raw.startsWith('TSTD1:')) {
        return { ok: false, msg: 'Từ chối file JSON / mã Save chưa niêm phong (chống chỉnh sửa). Chỉ chấp nhận mã TSTD2 hợp lệ.' };
      }
      const unsealed = Security.unsealObject(raw, 'save');
      if (!unsealed.ok) {
        return {
          ok: false,
          msg: unsealed.reason === 'tampered_signature'
            ? 'Mã Save đã bị chỉnh sửa hoặc sai chữ ký HMAC! Hệ thống từ chối nhập.'
            : 'Mã Save niêm phong không hợp lệ hoặc bị cắt thiếu ký tự.'
        };
      }
      const validated = sanitizeAndValidateState(unsealed.data);
      validated.initialized = true;
      validated.lastTickAt = nowMs();
      STATES.set(this, validated);
      this._commitDigest();
      this.save();
      this.emit('ui_prefs', validated.uiPrefs);
      this.emit('state');
      return { ok: true };
    }

    updateAIConfig(partial) {
      const cur = AI_CFGS.get(this);
      const next = Object.assign({}, cur);
      if (partial && typeof partial.provider === 'string' && new Set(['local', 'proxy', 'gemini', 'openai']).has(partial.provider)) next.provider = partial.provider;
      if (partial && typeof partial.tone === 'string') next.tone = partial.tone === 'classic' ? 'classic' : 'friendly';
      if (partial && typeof partial.proxyUrl === 'string' && partial.proxyUrl.trim()) {
        const check = Security.validateSameOriginProxyPath(partial.proxyUrl);
        if (!check.ok) return { ok: false, msg: check.msg };
        next.proxyUrl = check.path;
      }
      if (partial && partial.clearApiKey === true) next.apiKey = '';
      else if (partial && typeof partial.apiKey === 'string' && partial.apiKey.trim()) next.apiKey = Security.sanitizeText(partial.apiKey, 256);
      if (partial && typeof partial.model === 'string' && partial.model.trim()) {
        const mCheck = Security.validateModelName(partial.model);
        if (!mCheck.ok) return { ok: false, msg: mCheck.msg };
        next.model = mCheck.model;
      }
      if (partial && typeof partial.baseUrl === 'string' && partial.baseUrl.trim() && next.provider === 'openai') {
        const uCheck = Security.validateHttpsEndpoint(partial.baseUrl);
        if (!uCheck.ok) return { ok: false, msg: uCheck.msg };
        next.baseUrl = uCheck.url;
      }
      if (partial && typeof partial.autoComment === 'boolean') next.autoComment = partial.autoComment;
      AI_CFGS.set(this, next);
      saveAIConfig(next);
      this.emit('ai_config', this.getPublicAIConfig());
      return { ok: true };
    }

    resetAll() {
      if (META.get(this).tabLockedOut) return;
      try {
        localStorage.removeItem(SEALED_SAVE_KEY);
        localStorage.removeItem(SEALED_BACKUP_KEY);
        localStorage.removeItem(LEGACY_SAVE_KEY);
      } catch (_) {}
      const fresh = createDefaultState();
      STATES.set(this, fresh);
      META.get(this).lastSealedBackup = null;
      this._commitDigest();
      this.emit('ui_prefs', fresh.uiPrefs);
      this.emit('state');
    }
  }

  Object.freeze(GameEngine.prototype);
  TSTD.GameEngine = Object.freeze(GameEngine);
})(window);
