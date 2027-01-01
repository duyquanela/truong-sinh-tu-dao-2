/**
 * Supabase Server-Authoritative Thin-Client Engine for "Trường Sinh Tu Đạo"
 *
 * ZERO client-side authority:
 * - Never writes or trusts game stats/resources in localStorage.
 * - Stores ONLY an opaque server-signed HMAC-SHA256 session token (X-TSTD-Session).
 * - Every mutation is sent as a whitelisted action to Supabase Edge Function `tstd-game`
 *   backed by PostgreSQL + strict RLS (zero direct browser DB access).
 * - Server computes all Qi, Essence, Breakthrough RNG, Cooldowns, Focus timers,
 *   Founder Auto-Breakthrough, and Offline progress using authoritative server UTC clock.
 * - Client only interpolates visual progress smoothly between 8-second server syncs.
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});
  const { BigNum, Realms, Data, Security } = TSTD;

  const SUPABASE_BASE = 'https://glmlrjposmrrrszwkkiv.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_tYr4pZVxu6bOqDoIkqmjdQ_1TToUgUO';
  const GAME_ENDPOINT = `${SUPABASE_BASE}/functions/v1/tstd-game`;
  const CHAT_ENDPOINT = `${SUPABASE_BASE}/functions/v1/tstd-chat`;
  const SESSION_STORAGE_KEY = 'tstd_cloud_session_v1';

  const MONTHS_PER_REAL_SEC = 1;
  const EPOCH_YEARS = 80;
  const SYNC_INTERVAL_MS = 8000;

  const STATES = new WeakMap();
  const META = new WeakMap();

  function loadSessionToken() {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw && /^v1\.[0-9a-f-]{36}\.\d+\.[A-Za-z0-9_-]{32,64}$/i.test(raw.trim())) {
        return raw.trim();
      }
    } catch (_) {}
    return null;
  }

  function saveSessionToken(token) {
    try {
      if (token) localStorage.setItem(SESSION_STORAGE_KEY, token);
      else localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (_) {}
  }

  function defaultState() {
    return {
      version: 2,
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
      mindStateExp: 0,
      lastTeaDate: null,
      teaBuffUntilMs: null,
      lastTeaWisdom: null,
      soundscape: 'auto',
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
      pendingEncounterId: null,
      pendingDynamicEncounter: null,
      unlockedMemories: ['mem_1'],
      daoHistory: [],
      lifeChronicles: [],
      createdWorlds: [],
      signatureArts: [],
      personality: {
        safeChoices: 0, riskyChoices: 0, stealthUses: 0, surgeUses: 0,
        nightVisits: 0, morningVisits: 0, breathExercises: 0, sleepRituals: 0, lanternsSent: 0
      },
      linhThuc: {
        phaChap: '',
        lapTam: '',
        daoNiem: '',
        veins: { tinh: 0, dinh: 0, duong: 0, minh: 0, thien: 0 },
        streak: 0,
        bestStreak: 0,
        lastCheckInDate: null,
        lastCheckInMode: null,
        tranTamCount: 0,
        lastTranTamMs: null
      },
      sleepPact: null,
      breatheStartedAtMs: null,
      lastBreatheCompletedMs: null,
      lastLanternSentDate: null,
      blessedLanternIds: [],
      logs: [],
      chatHistory: [],
      lastBubbleText: 'Ngồi yên, thở đều. Đang đồng bộ linh địa với máy chủ Supabase...',
      spiritMood: 'calm',
      heartTrialBonus: 0,
      heartTrialDoneStep: -1,
      dailyOmen: null,
      focusSession: null,
      focusCompletedCount: 0,
      uiPrefs: { theme: 'dark', fontScale: 'normal' },
      tone: 'friendly'
    };
  }

  function hydrateServerState(raw) {
    const st = defaultState();
    if (!raw || typeof raw !== 'object') return st;
    st.initialized = raw.initialized === true;
    st.name = String(raw.name || 'Thanh Phong');
    st.gender = raw.gender === 'female' ? 'female' : 'male';
    st.s = Number(raw.s) || 0;
    st.highestS = Math.max(st.s, Number(raw.highestS) || 0);
    st.qi = BigNum.from(raw.qi || 0);
    st.essence = Number(raw.essence) || 0;
    st.age = Number(raw.age) || 18;
    st.bonusLifespan = Number(raw.bonusLifespan) || 0;
    st.exposure = Number(raw.exposure) || 0;
    st.stance = raw.stance || 'balanced';
    st.mindStateExp = Number(raw.mindStateExp) || 0;
    st.lastTeaDate = raw.lastTeaDate ? String(raw.lastTeaDate) : null;
    st.teaBuffUntilMs = raw.teaBuffUntilMs ? Number(raw.teaBuffUntilMs) : null;
    st.lastTeaWisdom = raw.lastTeaWisdom && typeof raw.lastTeaWisdom === 'object' ? Object.assign({}, raw.lastTeaWisdom) : null;
    st.soundscape = raw.soundscape || 'auto';
    st.sanctuaryId = raw.sanctuaryId || 'hut';
    st.ownedSanctuaries = Array.isArray(raw.ownedSanctuaries) ? raw.ownedSanctuaries.slice() : ['hut'];
    st.mindArtId = raw.mindArtId || 'quy_tuc';
    st.ownedMindArts = Array.isArray(raw.ownedMindArts) ? raw.ownedMindArts.slice() : ['quy_tuc'];
    st.hasBreakPill = raw.hasBreakPill === true;
    st.puppets = Number(raw.puppets) || 0;
    st.epochProgress = Number(raw.epochProgress) || 0;
    st.epochPills = Number(raw.epochPills) || 0;
    st.epochsSurvived = Number(raw.epochsSurvived) || 0;
    st.isFounder = raw.isFounder === true;
    st.autoBreakMinor = st.isFounder && raw.autoBreakMinor === true;
    st.reincarnations = Number(raw.reincarnations) || 0;
    st.daoFruits = Number(raw.daoFruits) || 0;
    st.pendingEncounterId = raw.pendingEncounterId || null;
    st.pendingDynamicEncounter = raw.pendingDynamicEncounter ? Object.assign({}, raw.pendingDynamicEncounter) : null;
    st.unlockedMemories = Array.isArray(raw.unlockedMemories) ? raw.unlockedMemories.slice() : ['mem_1'];
    st.daoHistory = Array.isArray(raw.daoHistory) ? raw.daoHistory.slice() : [];
    st.lifeChronicles = Array.isArray(raw.lifeChronicles) ? raw.lifeChronicles.slice() : [];
    st.createdWorlds = Array.isArray(raw.createdWorlds) ? raw.createdWorlds.slice() : [];
    st.signatureArts = Array.isArray(raw.signatureArts) ? raw.signatureArts.slice() : [];
    st.personality = raw.personality && typeof raw.personality === 'object'
      ? Object.assign({
          safeChoices: 0, riskyChoices: 0, stealthUses: 0, surgeUses: 0,
          nightVisits: 0, morningVisits: 0, breathExercises: 0, sleepRituals: 0, lanternsSent: 0
        }, raw.personality)
      : st.personality;
    const rawLt = raw.linhThuc && typeof raw.linhThuc === 'object' ? raw.linhThuc : {};
    const rawVeins = rawLt.veins && typeof rawLt.veins === 'object' ? rawLt.veins : {};
    st.linhThuc = {
      phaChap: typeof rawLt.phaChap === 'string' ? rawLt.phaChap : '',
      lapTam: typeof rawLt.lapTam === 'string' ? rawLt.lapTam : '',
      daoNiem: typeof rawLt.daoNiem === 'string' ? rawLt.daoNiem : '',
      veins: {
        tinh: Number(rawVeins.tinh) || 0,
        dinh: Number(rawVeins.dinh) || 0,
        duong: Number(rawVeins.duong) || 0,
        minh: Number(rawVeins.minh) || 0,
        thien: Number(rawVeins.thien) || 0
      },
      streak: Number(rawLt.streak) || 0,
      bestStreak: Number(rawLt.bestStreak) || 0,
      lastCheckInDate: rawLt.lastCheckInDate ? String(rawLt.lastCheckInDate) : null,
      lastCheckInMode: rawLt.lastCheckInMode === 'steady' || rawLt.lastCheckInMode === 'recover' ? rawLt.lastCheckInMode : null,
      tranTamCount: Number(rawLt.tranTamCount) || 0,
      lastTranTamMs: rawLt.lastTranTamMs ? Number(rawLt.lastTranTamMs) : null
    };
    st.sleepPact = raw.sleepPact && raw.sleepPact.startedAtMs ? { startedAtMs: Number(raw.sleepPact.startedAtMs) } : null;
    st.breatheStartedAtMs = raw.breatheStartedAtMs ? Number(raw.breatheStartedAtMs) : null;
    st.lastBreatheCompletedMs = raw.lastBreatheCompletedMs ? Number(raw.lastBreatheCompletedMs) : null;
    st.lastLanternSentDate = raw.lastLanternSentDate ? String(raw.lastLanternSentDate) : null;
    st.blessedLanternIds = Array.isArray(raw.blessedLanternIds) ? raw.blessedLanternIds.slice() : [];
    st.logs = Array.isArray(raw.logs) ? raw.logs.slice() : [];
    st.chatHistory = Array.isArray(raw.chatHistory) ? raw.chatHistory.slice() : [];
    st.lastBubbleText = String(raw.lastBubbleText || st.lastBubbleText);
    st.spiritMood = raw.spiritMood || 'calm';
    st.heartTrialBonus = Number(raw.heartTrialBonus) || 0;
    st.heartTrialDoneStep = typeof raw.heartTrialDoneStep === 'number' ? raw.heartTrialDoneStep : -1;
    st.dailyOmen = raw.dailyOmen ? Object.assign({}, raw.dailyOmen) : null;
    st.focusSession = raw.focusSession ? Object.assign({}, raw.focusSession) : null;
    st.focusCompletedCount = Number(raw.focusCompletedCount) || 0;
    st.uiPrefs = {
      theme: raw.uiPrefs && raw.uiPrefs.theme === 'light' ? 'light' : 'dark',
      fontScale: raw.uiPrefs && raw.uiPrefs.fontScale === 'large' ? 'large' : 'normal'
    };
    st.tone = raw.tone === 'classic' ? 'classic' : 'friendly';
    return st;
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
      mindStateExp: st.mindStateExp,
      lastTeaDate: st.lastTeaDate,
      teaBuffUntilMs: st.teaBuffUntilMs,
      lastTeaWisdom: st.lastTeaWisdom ? Object.freeze(Object.assign({}, st.lastTeaWisdom)) : null,
      soundscape: st.soundscape,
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
      pendingEncounterId: st.pendingEncounterId,
      pendingDynamicEncounter: st.pendingDynamicEncounter ? Object.freeze(Object.assign({}, st.pendingDynamicEncounter)) : null,
      unlockedMemories: Object.freeze(st.unlockedMemories.slice()),
      daoHistory: Object.freeze(st.daoHistory.slice()),
      lifeChronicles: Object.freeze(st.lifeChronicles.slice()),
      createdWorlds: Object.freeze(st.createdWorlds.slice()),
      signatureArts: Object.freeze(st.signatureArts.slice()),
      personality: Object.freeze(Object.assign({}, st.personality)),
      linhThuc: Object.freeze(Object.assign({}, st.linhThuc, { veins: Object.freeze(Object.assign({}, st.linhThuc.veins)) })),
      sleepPact: st.sleepPact ? Object.freeze(Object.assign({}, st.sleepPact)) : null,
      breatheStartedAtMs: st.breatheStartedAtMs,
      lastBreatheCompletedMs: st.lastBreatheCompletedMs,
      lastLanternSentDate: st.lastLanternSentDate,
      blessedLanternIds: Object.freeze(st.blessedLanternIds.slice()),
      logs: Object.freeze(st.logs.slice()),
      chatHistory: Object.freeze(st.chatHistory.slice()),
      lastBubbleText: st.lastBubbleText,
      spiritMood: st.spiritMood,
      heartTrialBonus: st.heartTrialBonus,
      heartTrialDoneStep: st.heartTrialDoneStep,
      dailyOmen: st.dailyOmen ? Object.freeze(Object.assign({}, st.dailyOmen)) : null,
      focusSession: st.focusSession ? Object.freeze(Object.assign({}, st.focusSession)) : null,
      focusCompletedCount: st.focusCompletedCount,
      uiPrefs: Object.freeze(Object.assign({}, st.uiPrefs)),
      tone: st.tone
    });
  }

  class SupabaseGameEngine {
    constructor() {
      STATES.set(this, defaultState());
      META.set(this, {
        listeners: new Set(),
        offlineSummary: null,
        breakthroughPending: false,
        lastPerfMs: Security ? Security.perfNow() : performance.now(),
        lastSyncAt: 0,
        syncInFlight: false,
        timer: null,
        tabLock: null,
        tabLockedOut: false,
        sessionToken: loadSessionToken(),
        account: null
      });
    }

    get isServerAuthoritative() { return true; }
    get state() { return buildReadOnlyView(STATES.get(this)); }
    get account() { const a = META.get(this).account; return a ? Object.freeze(Object.assign({}, a)) : null; }
    get offlineSummary() { return META.get(this).offlineSummary; }
    clearOfflineSummary() { META.get(this).offlineSummary = null; }
    setBreakthroughPending(flag) { META.get(this).breakthroughPending = !!flag; }

    on(fn) {
      META.get(this).listeners.add(fn);
      return () => META.get(this).listeners.delete(fn);
    }

    emit(event, payload) {
      META.get(this).listeners.forEach((fn) => {
        try { fn(event, payload); } catch (err) { console.error('[Engine listener error]', err); }
      });
    }

    _buildHeaders() {
      const meta = META.get(this);
      const headers = {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
        'X-Requested-With': 'TSTD-Client'
      };
      if (meta.sessionToken) headers['X-TSTD-Session'] = meta.sessionToken;
      return headers;
    }

    async _apiCall(action, payload = {}) {
      const meta = META.get(this);
      if (meta.tabLockedOut) return { ok: false, msg: 'Phiên đang tạm khóa do mở ở thẻ khác.' };
      try {
        const resp = await fetch(GAME_ENDPOINT, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          headers: this._buildHeaders(),
          body: JSON.stringify({ action, payload })
        });
        const data = await resp.json().catch(() => ({ ok: false, msg: `Lỗi máy chủ (${resp.status})` }));

        if (resp.status === 401 && data && data.error === 'invalid_session') {
          meta.sessionToken = null;
          saveSessionToken(null);
          this.emit('tamper_detected', { msg: data.msg || 'Phiên xác thực đã bị can thiệp. Hãy tải lại trang hoặc nhập Mã Chuyển Thiết Bị.' });
          return data;
        }

        if (data && data.sessionToken) {
          meta.sessionToken = String(data.sessionToken);
          saveSessionToken(meta.sessionToken);
        }
        if (data && Object.prototype.hasOwnProperty.call(data, 'account')) {
          meta.account = data.account || null;
        }

        if (data && data.state) {
          STATES.set(this, hydrateServerState(data.state));
          meta.lastSyncAt = Security ? Security.now() : Date.now();
          meta.lastPerfMs = Security ? Security.perfNow() : performance.now();
          if (data.offlineSummary) {
            meta.offlineSummary = {
              realSeconds: data.offlineSummary.realSeconds,
              wasCapped: Boolean(data.offlineSummary.wasCapped),
              years: data.offlineSummary.years,
              qiGain: BigNum.from(data.offlineSummary.qiGain || 0),
              essenceGain: data.offlineSummary.essenceGain,
              sleepPactCompleted: Boolean(data.offlineSummary.sleepPactCompleted)
            };
            this.emit('offline_return', meta.offlineSummary);
          }
          if (data.focusCompleted) this.emit('focus_complete');
          if (data.sleepPactCompleted) this.emit('sleep_pact_complete');
          if (data.lifespanEnded) this.emit('lifespan_ended');
          this.emit('state');
        }
        return data;
      } catch (err) {
        return { ok: false, msg: 'Không kết nối được máy chủ Supabase. Vui lòng kiểm tra mạng.' };
      }
    }

    getSanctuary() { return Data.SANCTUARIES.find((x) => x.id === STATES.get(this).sanctuaryId) || Data.SANCTUARIES[0]; }
    getMindArt() { return Data.MIND_ARTS.find((x) => x.id === STATES.get(this).mindArtId) || Data.MIND_ARTS[0]; }
    getStance() {
      const st = STATES.get(this);
      const found = Data.STANCES.find((x) => x.id === st.stance && st.s >= (x.minS || 0)) || Data.STANCES[1];
      if (found.requiresCalm && st.exposure > 20) {
        return Object.assign({}, found, { qiMult: 1.05, essenceMult: 1.0, breakBonus: 0.02 });
      }
      return found;
    }
    getUnlockedStances() {
      const s = STATES.get(this).s;
      return Data.STANCES.filter((x) => s >= (x.minS || 0));
    }
    getNextLockedStance() {
      const s = STATES.get(this).s;
      return Data.STANCES.find((x) => s < (x.minS || 0)) || null;
    }
    getMindState() {
      const exp = Math.max(0, Number(STATES.get(this).mindStateExp) || 0);
      const list = Data.MIND_STATES || [];
      let cur = list[0] || { level: 0, id: 'so_tam', name: 'Sơ Tâm', icon: '🌱', minExp: 0, qiBonus: 0, breakBonus: 0, desc: '' };
      for (let i = 0; i < list.length; i++) {
        if (exp >= list[i].minExp) cur = list[i];
      }
      const next = list[cur.level + 1] || null;
      return Object.assign({}, cur, { exp: Math.floor(exp), nextMinExp: next ? next.minExp : null, nextName: next ? next.name : null });
    }
    getRealm() { return Realms.getRealmInfo(STATES.get(this).s); }
    getMaxLifespan() {
      const r = this.getRealm();
      return r.isImmortalLifespan ? Infinity : r.lifespan + STATES.get(this).bonusLifespan;
    }
    getDaoFruitMult() {
      const f = Math.max(0, STATES.get(this).daoFruits || 0);
      return f === 0 ? 1.0 : 1 + Math.log2(1 + f * 0.85) * 0.48;
    }
    getSignatureArtMult() {
      const n = Math.min(5, (STATES.get(this).signatureArts || []).length);
      return 1 + n * 0.03;
    }
    getSignatureArtSlots() {
      const s = STATES.get(this).s;
      return s < 4 ? 0 : Math.min(5, 1 + Math.floor((s - 4) / 9));
    }
    getPersonalityTraits() {
      const st = STATES.get(this);
      const p = st.personality || {};
      const traits = [];
      if ((p.safeChoices || 0) >= 2 && (p.safeChoices || 0) >= (p.riskyChoices || 0) * 1.5) traits.push('Thận Trọng Thâm Trầm');
      else if ((p.riskyChoices || 0) >= 2 && (p.riskyChoices || 0) > (p.safeChoices || 0)) traits.push('Ưa Khám Phá Mạo Hiểm');
      if ((p.stealthUses || 0) >= 2 && (p.stealthUses || 0) >= (p.surgeUses || 0)) traits.push('Ẩn Mình Giấu Thế');
      else if ((p.surgeUses || 0) >= 2 && (p.surgeUses || 0) > (p.stealthUses || 0)) traits.push('Dũng Mãnh Tụ Linh');
      if ((p.nightVisits || 0) >= 2 && (p.nightVisits || 0) >= (p.morningVisits || 0)) traits.push('Cú Đêm Tĩnh Tọa');
      else if ((p.morningVisits || 0) >= 2 && (p.morningVisits || 0) > (p.nightVisits || 0)) traits.push('Triêu Dương Đón Nắng');
      if ((p.breathExercises || 0) >= 1) traits.push('Chuyên Tâm Điều Tức');
      if ((p.sleepRituals || 0) >= 1) traits.push('Dưỡng Thần Đúng Giờ');
      if ((p.lanternsSent || 0) >= 1) traits.push('Tâm Thiện Gửi Đèn');
      if ((st.focusCompletedCount || 0) >= 1) traits.push('Định Lực Bế Quan');
      if (!traits.length) traits.push('Sơ Tâm Thanh Tĩnh');
      return traits.slice(0, 4);
    }
    getQiPerSec() {
      const st = STATES.get(this);
      const base = Realms.getNaturalBaseQiPerSec(st.s);
      const calmMult = st.exposure <= 20 ? 1.2 : st.exposure >= 75 ? 0.82 : 1.0;
      const focusMult = st.focusSession ? 1.15 : 1.0;
      const omenQiMult = st.dailyOmen ? (st.dailyOmen.qiMult || 1.0) : 1.0;
      const mindMult = 1 + (this.getMindState().qiBonus || 0);
      const teaMult = st.teaBuffUntilMs && Date.now() < st.teaBuffUntilMs ? 1.1 : 1.0;
      return base.mul(this.getSanctuary().qiMult * this.getMindArt().qiMult * this.getStance().qiMult * calmMult * focusMult * omenQiMult * this.getDaoFruitMult() * this.getSignatureArtMult() * mindMult * teaMult);
    }
    getEssencePerYear() {
      const st = STATES.get(this);
      const omenEssMult = st.dailyOmen ? (st.dailyOmen.essenceMult || 1.0) : 1.0;
      const stanceEssMult = this.getStance().essenceMult || 1.0;
      return Math.round(6.0 * this.getSanctuary().qiMult * Realms.getEconomyScale(st.s) * omenEssMult * stanceEssMult * 10) / 10;
    }
    getDaoCoreBonus() {
      const ratio = STATES.get(this).qi.ratio(this.getRealm().requiredQi);
      return ratio <= 1 ? 0 : Math.min(0.3, (ratio - 1) * 0.3);
    }
    getBreakthroughChance() {
      const st = STATES.get(this);
      const mindBreak = this.getMindState().breakBonus || 0;
      let chance = this.getRealm().baseBreakChance + this.getDaoCoreBonus() + this.getMindArt().breakBonus + this.getStance().breakBonus + mindBreak;
      if (st.exposure <= 20) chance += 0.1;
      else if (st.exposure >= 60) chance -= (st.exposure - 50) * 0.0045;
      if (st.hasBreakPill) chance += 0.18;
      if (st.dailyOmen && st.dailyOmen.breakBonus) chance += st.dailyOmen.breakBonus;
      if (st.heartTrialDoneStep === st.s && st.heartTrialBonus > 0) chance += Math.min(0.08, st.heartTrialBonus);
      chance += Math.min(0.1, st.daoFruits * 0.02);
      return Math.max(0.15, Math.min(0.999, chance));
    }
    getEpochChance() {
      const st = STATES.get(this);
      let chance = 0.68 + this.getDaoCoreBonus() * 0.8 + this.getMindArt().breakBonus + this.getStance().breakBonus + (this.getMindState().breakBonus || 0);
      if (st.exposure <= 20) chance += 0.14;
      else if (st.exposure >= 60) chance -= 0.16;
      chance += (st.epochPills || 0) * 0.12 + Math.min(0.1, st.daoFruits * 0.02);
      return Math.max(0.2, Math.min(0.995, chance));
    }
    getProvisionCost(id) {
      const item = Data.PROVISIONS.find((x) => x.id === id);
      return item ? Math.round(item.baseCost * Realms.getEconomyScale(STATES.get(this).s)) : 0;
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

    canAttemptBreakthrough() {
      const meta = META.get(this);
      if (meta.tabLockedOut || meta.breakthroughPending) return { ok: false, reason: 'busy' };
      const realm = this.getRealm();
      if (STATES.get(this).qi.lt(realm.requiredQi)) return { ok: false, reason: 'not_enough_qi' };
      return { ok: true, realm, needsTribulationSequence: realm.isMajorBreakthrough || realm.isAscension };
    }

    async setupCultivator(name, gender) { return this._apiCall('setup', { name, gender }); }
    async setName(name) { return this._apiCall('set_profile', { name }); }
    async setGender(gender) { return this._apiCall('set_profile', { gender }); }
    async setTone(tone) { return this._apiCall('set_profile', { tone }); }
    async setStance(stanceId) { return this._apiCall('stance', { stanceId }); }
    async setAutoBreakMinor(autoBreakMinor) { return this._apiCall('set_prefs', { autoBreakMinor }); }
    async unlockFounderPrivilege(code) { return this._apiCall('unlock_founder', { code }); }
    async setUIPref(partial) { return this._apiCall('set_prefs', partial || {}); }
    needsHeartTrial() {
      const st = STATES.get(this);
      const realm = this.getRealm();
      return (realm.isMajorBreakthrough || realm.isAscension) && st.heartTrialDoneStep !== st.s;
    }

    async startFocusSession(presetId, goal = '') { return this._apiCall('focus_start', { presetId, goal }); }
    async cancelFocusSession() { return this._apiCall('focus_cancel', {}); }
    async submitHeartTrial(answer) {
      const res = await this._apiCall('heart_trial', { answer });
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async castDailyDivination() {
      const res = await this._apiCall('divination', {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async nameChaosWorld(worldName) {
      const res = await this._apiCall('name_world', { worldName });
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async startBreatheMeditation() {
      return this._apiCall('breathe_start', {});
    }
    async completeBreatheMeditation() {
      const res = await this._apiCall('breathe_complete', {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async startSleepPact() {
      return this._apiCall('sleep_pact_start', {});
    }
    async cancelSleepPact() {
      return this._apiCall('sleep_pact_cancel', {});
    }
    async createSignatureArt(theme) {
      const res = await this._apiCall('create_signature_art', { theme });
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async sendSkyLantern(message) {
      const res = await this._apiCall('lantern_send', { message });
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async catchSkyLantern() {
      const res = await this._apiCall('lantern_catch', {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async blessSkyLantern(lanternId) {
      const res = await this._apiCall('lantern_bless', { lanternId });
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async getLeaderboard() {
      return this._apiCall('leaderboard', {});
    }
    async drinkSpiritTea() {
      const res = await this._apiCall('tea_drink', {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg, data: res.data };
    }
    async saveLinhThuc(payload) {
      const res = await this._apiCall('linh_thuc_save', payload || {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async checkInLinhThuc(mode) {
      const res = await this._apiCall('linh_thuc_checkin', { mode: mode === 'recover' ? 'recover' : 'steady' });
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async completeTranTam() {
      const res = await this._apiCall('linh_thuc_trantam', {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }
    async setSoundscape(soundscape) {
      const res = await this._apiCall('set_soundscape', { soundscape });
      if (res.ok) this.emit('soundscape_change', soundscape);
      return res;
    }
    async registerAccount(payload) {
      return this._apiCall('auth_register', payload || {});
    }
    async loginAccount(payload) {
      return this._apiCall('auth_login', payload || {});
    }
    async changePassword(payload) {
      return this._apiCall('auth_change_password', payload || {});
    }
    async logoutLocalDevice() {
      const meta = META.get(this);
      meta.sessionToken = null;
      meta.account = null;
      saveSessionToken(null);
      STATES.set(this, defaultState());
      this.emit('state');
      return { ok: true };
    }
    async selectSanctuary(id) { return this._apiCall('sanctuary', { id }); }
    async selectMindArt(id) { return this._apiCall('mind_art', { id }); }
    async useProvision(id) { return this._apiCall('provision', { id }); }
    async resetAll() { return this._apiCall('reset', {}); }
    async createTransferCode() { return this._apiCall('transfer_create', {}); }
    async claimTransferCode(code) { return this._apiCall('transfer_claim', { code }); }

    async meditateBreath() {
      const res = await this._apiCall('breath', {});
      if (res.ok && res.actionResult && res.actionResult.gain) {
        return { ok: true, gain: BigNum.from(res.actionResult.gain) };
      }
      return { ok: false, remainingMs: (res.data && res.data.remainingMs) || 2000 };
    }

    async attemptBreakthrough() {
      const res = await this._apiCall('breakthrough', {});
      if (!res.ok) return { ok: false, msg: res.msg };
      const d = res.actionResult || {};
      return Object.assign({ ok: true }, d);
    }

    async attemptEpochTribulation() {
      const res = await this._apiCall('epoch', {});
      if (!res.ok) return { ok: false, msg: res.msg };
      return Object.assign({ ok: true }, res.actionResult || {});
    }

    async resolveEncounter(choiceIndex) {
      const res = await this._apiCall('encounter', { choiceIndex });
      return res.ok ? (res.actionResult || { failed: false }) : null;
    }

    async reincarnate() {
      const res = await this._apiCall('reincarnate', {});
      return res.ok ? Object.assign({ ok: true }, res.actionResult || {}) : { ok: false, msg: res.msg };
    }

    async sendUserChat(text) {
      const clean = Security ? Security.sanitizeText(text, 400) : String(text || '').trim().slice(0, 400);
      if (!clean) return;
      this.emit('chat_loading', true);
      try {
        const resp = await fetch(CHAT_ENDPOINT, {
          method: 'POST',
          mode: 'cors',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          headers: this._buildHeaders(),
          body: JSON.stringify({ userText: clean, tone: STATES.get(this).tone, localHour: new Date().getHours() })
        });
        const data = await resp.json().catch(() => null);
        if (data && data.ok && data.state) {
          STATES.set(this, hydrateServerState(data.state));
          if (data.mood) this.emit('mood_change', data.mood);
          if (data.soundscape) this.emit('soundscape_change', data.soundscape);
          this.emit('chat', { role: 'assistant', text: data.reply });
          this.emit('state');
        }
      } catch (_) {
        this.emit('tamper_detected', { msg: 'Không kết nối được máy chủ Mặc Ngọc AI trên Supabase.' });
      } finally {
        this.emit('chat_loading', false);
      }
    }

    _visualInterpolate(dtSec) {
      const st = STATES.get(this);
      if (!st.initialized || dtSec <= 0) return;
      const realm = this.getRealm();
      if (!realm.isImmortalLifespan && st.age >= this.getMaxLifespan()) return;
      const maxCap = realm.requiredQi.mul(2.5);
      let nextQi = st.qi.add(this.getQiPerSec().mul(dtSec));
      if (nextQi.gt(maxCap)) nextQi = maxCap;
      st.qi = nextQi;
      const dYears = (dtSec * MONTHS_PER_REAL_SEC) / 12;
      st.essence += this.getEssencePerYear() * dYears;
      st.age += dYears;
      if (realm.isImmortalLifespan) st.epochProgress = Math.min(100, st.epochProgress + (dYears / EPOCH_YEARS) * 100);
      if (st.focusSession) st.focusSession.elapsedSec = Math.min(st.focusSession.durationSec, (st.focusSession.elapsedSec || 0) + dtSec);
    }

    async start() {
      const meta = META.get(this);
      if (Security) {
        meta.tabLock = Security.createTabLock(() => {
          meta.tabLockedOut = true;
          this.emit('tab_locked');
        });
      }

      await this._apiCall('sync', { localHour: new Date().getHours() });

      meta.lastPerfMs = Security ? Security.perfNow() : performance.now();
      const setInt = Security ? Security.setInterval : setInterval;
      meta.timer = setInt(() => {
        if (meta.tabLockedOut) return;
        const pNow = Security ? Security.perfNow() : performance.now();
        const dt = Math.min(1.0, Math.max(0, (pNow - meta.lastPerfMs) / 1000));
        meta.lastPerfMs = pNow;
        this._visualInterpolate(dt);
        this.emit('tick');

        const wNow = Security ? Security.now() : Date.now();
        if (!meta.syncInFlight && !document.hidden && wNow - meta.lastSyncAt >= SYNC_INTERVAL_MS) {
          meta.syncInFlight = true;
          this._apiCall('sync', {}).finally(() => { meta.syncInFlight = false; });
        }
      }, 200);

      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && !meta.tabLockedOut) {
          this._apiCall('sync', {});
        }
      });
    }

    async reclaimTabLock() {
      const meta = META.get(this);
      if (meta.tabLock) meta.tabLock.reclaim();
      meta.tabLockedOut = false;
      await this._apiCall('sync', { localHour: new Date().getHours() });
    }
  }

  Object.freeze(SupabaseGameEngine.prototype);
  TSTD.GameEngine = Object.freeze(SupabaseGameEngine);
})(window);
