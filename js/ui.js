/**
 * Hardened UI Controller v2 for "Trường Sinh Tu Đạo"
 * Works cleanly in BOTH:
 * 1. Static Hardened Mode (local HMAC-SHA256 sealed TSTD2 saves)
 * 2. Fullstack Netlify Server-Authoritative Mode (engine.isServerAuthoritative === true, uses Transfer Codes & Server AI Proxy)
 *
 * Security: captures TSTD modules on boot and immediately locks/scrubs window.TSTD.
 */
(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const TSTD = global.TSTD;
    if (!TSTD || !TSTD.GameEngine || !TSTD.Realms || !TSTD.Data || !TSTD.AICompanion || !TSTD.CultivatorCanvas) return;

    const { Realms, Data, AICompanion, GameEngine, CultivatorCanvas, ZenAudio } = TSTD;

    // Lock & scrub global namespace immediately so DevTools console has no handle to internal game modules
    try {
      Object.defineProperty(global, 'TSTD', { value: Object.freeze({}), writable: false, configurable: false });
    } catch (_) {
      try { delete global.TSTD; } catch (__) {}
    }

    const engine = new GameEngine();
    const isServerAuth = Boolean(engine.isServerAuthoritative);
    const audio = ZenAudio ? new ZenAudio() : null;

    const el = {
      hdrRealmName: document.getElementById('hdrRealmName'),
      hdrTierBadge: document.getElementById('hdrTierBadge'),
      hdrLifeIcon: document.getElementById('hdrLifeIcon'),
      hdrLifespan: document.getElementById('hdrLifespan'),
      hdrEssence: document.getElementById('hdrEssence'),
      btnAudioToggle: document.getElementById('btnAudioToggle'),
      iconAudioOff: document.getElementById('iconAudioOff'),
      iconAudioOn: document.getElementById('iconAudioOn'),
      btnFocusOpen: document.getElementById('btnFocusOpen'),
      btnGuideOpen: document.getElementById('btnGuideOpen'),
      btnSettingsQuick: document.getElementById('btnSettingsQuick'),
      btnZenToggle: document.getElementById('btnZenToggle'),
      btnZenExit: document.getElementById('btnZenExit'),

      panelWorld: document.getElementById('panelWorld'),
      panelStage: document.getElementById('panelStage'),
      panelRight: document.getElementById('panelRight'),
      subpaneChat: document.getElementById('subpaneChat'),
      subpaneSanctuary: document.getElementById('subpaneSanctuary'),
      subpaneDao: document.getElementById('subpaneDao'),

      worldSubLogs: document.getElementById('worldSubLogs'),
      worldSubMemories: document.getElementById('worldSubMemories'),
      worldSubHistory: document.getElementById('worldSubHistory'),
      worldSubLeaderboard: document.getElementById('worldSubLeaderboard'),
      leaderboardList: document.getElementById('leaderboardList'),
      btnRefreshLeaderboard: document.getElementById('btnRefreshLeaderboard'),
      stanceBar: document.getElementById('stanceBar'),
      mindStateChip: document.getElementById('mindStateChip'),
      mindStateChipText: document.getElementById('mindStateChipText'),
      encounterBox: document.getElementById('encounterBox'),
      worldAgeTag: document.getElementById('worldAgeTag'),
      worldLogList: document.getElementById('worldLogList'),
      memoryCountTag: document.getElementById('memoryCountTag'),
      memoryList: document.getElementById('memoryList'),
      historyLifeTag: document.getElementById('historyLifeTag'),
      daoHistoryList: document.getElementById('daoHistoryList'),
      mobileDaoFruitTag: document.getElementById('mobileDaoFruitTag'),
      mobileProfileMount: document.getElementById('mobileProfileMount'),
      desktopProfileMount: document.getElementById('desktopProfileMount'),

      stageViewport: document.getElementById('stageViewport'),
      cultivatorArt: document.getElementById('cultivatorArt'),
      qiCanvas: document.getElementById('qiCanvas'),
      exposureChip: document.getElementById('exposureChip'),
      exposureChipText: document.getElementById('exposureChipText'),
      focusTimerChip: document.getElementById('focusTimerChip'),
      focusTimerText: document.getElementById('focusTimerText'),
      sanctuaryChipText: document.getElementById('sanctuaryChipText'),
      spiritBubble: document.getElementById('spiritBubble'),
      spiritModeBadge: document.getElementById('spiritModeBadge'),
      spiritBubbleText: document.getElementById('spiritBubbleText'),

      stageEncounterAlert: document.getElementById('stageEncounterAlert'),
      stageEncounterTitle: document.getElementById('stageEncounterTitle'),
      epochAlertBar: document.getElementById('epochAlertBar'),
      epochLabelText: document.getElementById('epochLabelText'),
      btnEpochNow: document.getElementById('btnEpochNow'),
      epochFill: document.getElementById('epochFill'),

      qiCurText: document.getElementById('qiCurText'),
      qiReqText: document.getElementById('qiReqText'),
      qiNameText: document.getElementById('qiNameText'),
      qiRateText: document.getElementById('qiRateText'),
      qiBarFill: document.getElementById('qiBarFill'),
      qiBarCore: document.getElementById('qiBarCore'),
      breakChanceMini: document.getElementById('breakChanceMini'),
      btnBreakthrough: document.getElementById('btnBreakthrough'),
      btnBreakLabel: document.getElementById('btnBreakLabel'),
      btnQuickAskSpirit: document.getElementById('btnQuickAskSpirit'),
      miniLogText: document.getElementById('miniLogText'),

      chatAiStatus: document.getElementById('chatAiStatus'),
      spiritStageTag: document.getElementById('spiritStageTag'),
      spiritMoodTag: document.getElementById('spiritMoodTag'),
      btnDivination: document.getElementById('btnDivination'),
      btnLinhThucOpen: document.getElementById('btnLinhThucOpen'),
      btnTeaOpen: document.getElementById('btnTeaOpen'),
      modalLinhThuc: document.getElementById('modalLinhThuc'),
      ltStreakBadge: document.getElementById('ltStreakBadge'),
      ltReminderText: document.getElementById('ltReminderText'),
      ltDaoNiemQuote: document.getElementById('ltDaoNiemQuote'),
      ltTranTamCount: document.getElementById('ltTranTamCount'),
      ltTranTamStage: document.getElementById('ltTranTamStage'),
      ltTranTamOrb: document.getElementById('ltTranTamOrb'),
      ltTranTamPhase: document.getElementById('ltTranTamPhase'),
      ltTranTamSec: document.getElementById('ltTranTamSec'),
      ltTranTamHint: document.getElementById('ltTranTamHint'),
      btnLtTranTam: document.getElementById('btnLtTranTam'),
      ltCheckInStatus: document.getElementById('ltCheckInStatus'),
      btnLtCheckSteady: document.getElementById('btnLtCheckSteady'),
      btnLtCheckRecover: document.getElementById('btnLtCheckRecover'),
      ltVeinsList: document.getElementById('ltVeinsList'),
      ltPhaChapInput: document.getElementById('ltPhaChapInput'),
      ltLapTamInput: document.getElementById('ltLapTamInput'),
      ltDaoNiemInput: document.getElementById('ltDaoNiemInput'),
      btnLtSave: document.getElementById('btnLtSave'),
      btnCloseLinhThuc: document.getElementById('btnCloseLinhThuc'),
      btnSoundscapeOpen: document.getElementById('btnSoundscapeOpen'),
      btnLanternOpen: document.getElementById('btnLanternOpen'),
      btnBreatheOpen: document.getElementById('btnBreatheOpen'),
      btnSleepQuick: document.getElementById('btnSleepQuick'),
      btnOpenAiConfig: document.getElementById('btnOpenAiConfig'),
      modalTea: document.getElementById('modalTea'),
      teaWisdomBox: document.getElementById('teaWisdomBox'),
      btnDrinkTea: document.getElementById('btnDrinkTea'),
      btnCloseTea: document.getElementById('btnCloseTea'),
      modalSoundscape: document.getElementById('modalSoundscape'),
      soundscapeList: document.getElementById('soundscapeList'),
      btnCloseSoundscape: document.getElementById('btnCloseSoundscape'),
      tabOnboardCreate: document.getElementById('tabOnboardCreate'),
      tabOnboardLogin: document.getElementById('tabOnboardLogin'),
      onboardPaneCreate: document.getElementById('onboardPaneCreate'),
      onboardPaneLogin: document.getElementById('onboardPaneLogin'),
      onboardRegUser: document.getElementById('onboardRegUser'),
      onboardRegPass: document.getElementById('onboardRegPass'),
      onboardRegEmail: document.getElementById('onboardRegEmail'),
      onboardLoginUser: document.getElementById('onboardLoginUser'),
      onboardLoginPass: document.getElementById('onboardLoginPass'),
      btnOnboardLogin: document.getElementById('btnOnboardLogin'),
      modalLantern: document.getElementById('modalLantern'),
      lanternCatchBox: document.getElementById('lanternCatchBox'),
      btnLanternBless: document.getElementById('btnLanternBless'),
      btnLanternNext: document.getElementById('btnLanternNext'),
      lanternInput: document.getElementById('lanternInput'),
      btnLanternSend: document.getElementById('btnLanternSend'),
      lanternMyStatus: document.getElementById('lanternMyStatus'),
      btnCloseLantern: document.getElementById('btnCloseLantern'),
      modalBreathe: document.getElementById('modalBreathe'),
      breathOrb: document.getElementById('breathOrb'),
      breathPhaseText: document.getElementById('breathPhaseText'),
      breathCountText: document.getElementById('breathCountText'),
      breathCycleHint: document.getElementById('breathCycleHint'),
      btnStartBreathe: document.getElementById('btnStartBreathe'),
      btnCloseBreathe: document.getElementById('btnCloseBreathe'),
      chatMessages: document.getElementById('chatMessages'),
      quickPromptsBar: document.getElementById('quickPromptsBar'),
      chatForm: document.getElementById('chatForm'),
      chatInput: document.getElementById('chatInput'),
      btnChatSend: document.getElementById('btnChatSend'),

      sanctuaryCurrencyTag: document.getElementById('sanctuaryCurrencyTag'),
      provisionsList: document.getElementById('provisionsList'),
      sanctuaryList: document.getElementById('sanctuaryList'),
      mindArtList: document.getElementById('mindArtList'),

      navBadgeChat: document.getElementById('navBadgeChat'),
      navBadgeWorld: document.getElementById('navBadgeWorld'),

      modalOnboarding: document.getElementById('modalOnboarding'),
      inputDaoName: document.getElementById('inputDaoName'),
      btnStartDao: document.getElementById('btnStartDao'),
      btnToggleOnboardImport: document.getElementById('btnToggleOnboardImport'),
      onboardImportBox: document.getElementById('onboardImportBox'),
      onboardImportText: document.getElementById('onboardImportText'),
      btnOnboardImportCode: document.getElementById('btnOnboardImportCode'),
      btnOnboardImportFile: document.getElementById('btnOnboardImportFile'),
      onboardFileInput: document.getElementById('onboardFileInput'),

      modalOffline: document.getElementById('modalOffline'),
      offlineTimeSub: document.getElementById('offlineTimeSub'),
      offlineQiVal: document.getElementById('offlineQiVal'),
      offlineEssenceVal: document.getElementById('offlineEssenceVal'),
      offlineSpiritMsg: document.getElementById('offlineSpiritMsg'),
      btnCloseOffline: document.getElementById('btnCloseOffline'),

      modalReincarnate: document.getElementById('modalReincarnate'),
      reincDesc: document.getElementById('reincDesc'),
      btnCancelReincarnate: document.getElementById('btnCancelReincarnate'),
      btnConfirmReincarnate: document.getElementById('btnConfirmReincarnate'),

      modalFocus: document.getElementById('modalFocus'),
      focusModalBody: document.getElementById('focusModalBody'),
      btnCloseFocus: document.getElementById('btnCloseFocus'),

      modalGuide: document.getElementById('modalGuide'),
      guideList: document.getElementById('guideList'),
      btnCloseGuide: document.getElementById('btnCloseGuide'),

      modalHeartTrial: document.getElementById('modalHeartTrial'),
      heartTrialQuestion: document.getElementById('heartTrialQuestion'),
      heartTrialQuickList: document.getElementById('heartTrialQuickList'),
      heartTrialInput: document.getElementById('heartTrialInput'),
      btnHeartTrialSkip: document.getElementById('btnHeartTrialSkip'),
      btnHeartTrialSubmit: document.getElementById('btnHeartTrialSubmit'),

      modalTabLock: document.getElementById('modalTabLock'),
      btnReclaimTab: document.getElementById('btnReclaimTab'),

      toast: document.getElementById('toast')
    };

    let currentMobileTab = 'stage';
    let selectedOnboardingGender = 'male';
    let currentArtSrc = '';
    let toastTimer = null;
    let chatLoading = false;
    let pendingReincIsNatural = false;
    let lastQuickPromptKey = '';

    function escapeHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/`/g, '&#96;');
    }

    function showToast(msg, duration = 2900) {
      if (!el.toast) return;
      el.toast.textContent = String(msg || '');
      el.toast.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.toast.classList.remove('show'), duration);
    }

    function spawnWhisper(x, y, text) {
      if (!el.stageViewport) return;
      const node = document.createElement('div');
      node.className = 'floating-whisper mono';
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.textContent = text;
      el.stageViewport.appendChild(node);
      setTimeout(() => node.remove(), 1550);
    }

    function applyUIPrefs(prefs) {
      const p = prefs || { theme: 'dark', fontScale: 'normal' };
      document.documentElement.dataset.theme = p.theme === 'light' ? 'light' : 'dark';
      document.documentElement.dataset.font = p.fontScale === 'large' ? 'large' : 'normal';
    }

    function updateAudioIcons() {
      if (!audio || !el.iconAudioOff || !el.iconAudioOn) return;
      el.iconAudioOff.style.display = audio.enabled ? 'none' : 'block';
      el.iconAudioOn.style.display = audio.enabled ? 'block' : 'none';
    }

    const canvasScene = new CultivatorCanvas(el.qiCanvas, el.stageViewport, el.cultivatorArt, {
      onSpiritTap: () => {
        if (audio) audio.playJadeChime();
        openChatPanel();
      },
      onMeditateTap: async (x, y) => {
        if (audio) audio.unlockIfEnabled();
        const res = await Promise.resolve(engine.meditateBreath());
        if (res && res.ok) {
          canvasScene.triggerBreathRipple();
          canvasScene.startBreathCooldown(4000);
          if (audio) audio.playBreath();
          spawnWhisper(x, y, `+${res.gain.format()} ${engine.getRealm().tier.qiName}`);
        } else if (res && res.remainingMs) {
          spawnWhisper(x, y, `Điều tức... (${(res.remainingMs / 1000).toFixed(1)}s)`);
        }
      },
      onThunderStrike: () => { if (audio) audio.playThunder(); }
    });

    function setMobileTab(tab) {
      currentMobileTab = tab;
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.mtab === tab));
      el.panelStage.classList.toggle('mobile-active', tab === 'stage');
      el.panelWorld.classList.toggle('mobile-active', tab === 'world');
      el.panelRight.classList.toggle('mobile-active', tab === 'chat' || tab === 'sanctuary');
      if (tab === 'chat') { setDesktopRightTab('chat'); el.navBadgeChat.style.display = 'none'; }
      else if (tab === 'sanctuary') setDesktopRightTab('sanctuary');
      else if (tab === 'world') el.navBadgeWorld.style.display = 'none';
      if (tab === 'stage') setTimeout(() => canvasScene.resize(), 40);
    }

    function setDesktopRightTab(rtab) {
      document.querySelectorAll('.dtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.rtab === rtab));
      el.subpaneChat.classList.toggle('active', rtab === 'chat');
      el.subpaneSanctuary.classList.toggle('active', rtab === 'sanctuary');
      el.subpaneDao.classList.toggle('active', rtab === 'dao');
      if (rtab === 'chat') scrollChatBottom();
    }

    function setWorldSubtab(wtab) {
      document.querySelectorAll('.wtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.wtab === wtab));
      el.worldSubLogs.classList.toggle('active', wtab === 'logs');
      el.worldSubMemories.classList.toggle('active', wtab === 'memories');
      el.worldSubHistory.classList.toggle('active', wtab === 'history');
      el.worldSubLeaderboard?.classList.toggle('active', wtab === 'leaderboard');
      if (wtab === 'leaderboard') renderLeaderboard();
    }

    function openChatPanel() {
      if (window.innerWidth < 1024) setMobileTab('chat');
      else setDesktopRightTab('chat');
      el.chatInput.focus();
    }

    function openDaoSettingsPanel() {
      if (window.innerWidth < 1024) {
        setMobileTab('world');
        setTimeout(() => el.mobileProfileMount.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
      } else setDesktopRightTab('dao');
    }

    document.querySelectorAll('.nav-btn').forEach((btn) => btn.addEventListener('click', () => setMobileTab(btn.dataset.mtab)));
    document.querySelectorAll('.dtab-btn').forEach((btn) => btn.addEventListener('click', () => setDesktopRightTab(btn.dataset.rtab)));
    document.querySelectorAll('.wtab-btn').forEach((btn) => btn.addEventListener('click', () => setWorldSubtab(btn.dataset.wtab)));

    let lastUnlockedStanceKey = '';
    function syncStanceBar() {
      if (!el.stanceBar || !engine.getUnlockedStances) return;
      const unlocked = engine.getUnlockedStances();
      const key = unlocked.map((s) => s.id).join(',');
      if (key !== lastUnlockedStanceKey) {
        lastUnlockedStanceKey = key;
        el.stanceBar.innerHTML = unlocked.map((s) =>
          `<button class="stance-btn" data-stance="${escapeHtml(s.id)}" title="${escapeHtml(s.desc)}">${escapeHtml(s.shortName)}</button>`
        ).join('');
        el.stanceBar.querySelectorAll('.stance-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const res = await Promise.resolve(engine.setStance(btn.dataset.stance));
            if (res && res.ok === false) { showToast(res.msg || 'Chưa mở khóa tư thế này.'); return; }
            const stObj = Data.STANCES.find((s) => s.id === btn.dataset.stance);
            if (stObj) showToast(`Tư thế: ${stObj.name}`);
            renderTick();
          });
        });
      }
      el.stanceBar.querySelectorAll('.stance-btn').forEach((b) => b.classList.toggle('active', b.dataset.stance === engine.state.stance));
    }

    el.btnRefreshLeaderboard?.addEventListener('click', () => renderLeaderboard());

    el.btnAudioToggle?.addEventListener('click', () => {
      if (!audio) return;
      const on = audio.toggle();
      audio.setSanctuary(engine.state.sanctuaryId);
      updateAudioIcons();
      showToast(on ? 'Đã bật âm thanh thiền định.' : 'Đã tắt âm thanh.');
    });

    el.btnZenToggle?.addEventListener('click', () => { document.body.classList.add('zen-mode'); setTimeout(() => canvasScene.resize(), 50); });
    el.btnZenExit?.addEventListener('click', () => { document.body.classList.remove('zen-mode'); setTimeout(() => canvasScene.resize(), 50); });
    el.btnSettingsQuick?.addEventListener('click', openDaoSettingsPanel);
    el.spiritBubble?.addEventListener('click', openChatPanel);
    el.btnQuickAskSpirit?.addEventListener('click', openChatPanel);
    el.btnOpenAiConfig?.addEventListener('click', openDaoSettingsPanel);
    el.stageEncounterAlert?.addEventListener('click', () => {
      if (window.innerWidth < 1024) setMobileTab('world');
      setWorldSubtab('logs');
    });

    el.btnDivination?.addEventListener('click', async () => {
      if (!engine.castDailyDivination) return;
      const res = await Promise.resolve(engine.castDailyDivination());
      if (!res || !res.ok) {
        showToast((res && res.msg) || 'Hôm nay đã gieo Quẻ Thiên Cơ rồi!', 3500);
        return;
      }
      if (audio) audio.playJadeChime();
      canvasScene.pulseSpiritOrb();
      showToast(`☯ ${res.omen.name}: ${res.omen.desc}`, 4600);
      renderAll();
    });

    // --- Khí Linh AI v3: Đèn Trời Truyền Âm (Supabase) ---
    let currentCaughtLantern = null;
    async function loadSkyLantern() {
      if (!engine.catchSkyLantern) return;
      el.lanternCatchBox.innerHTML = `<div class="card-desc">Đang vớt đèn trời từ biển mây...</div>`;
      const res = await engine.catchSkyLantern();
      if (!res || !res.ok || !res.lantern) {
        el.lanternCatchBox.innerHTML = `<div class="card-desc">Biển mây đang lặng gió, thử vớt lại sau ít phút nhé.</div>`;
        return;
      }
      currentCaughtLantern = res.lantern;
      const l = res.lantern;
      el.lanternCatchBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px">
          <span class="tag gold">${escapeHtml(l.senderRealm || 'Đạo Hữu Ẩn Danh')}</span>
          <span class="tag accent">✨ ${Number(l.blessingsCount || 0)} chúc phúc</span>
        </div>
        <div style="font-size:13.5px; line-height:1.55; color:var(--text); font-style:italic">“${escapeHtml(l.message)}”</div>`;
      if (el.btnLanternBless) {
        el.btnLanternBless.disabled = Boolean(l.alreadyBlessed);
        el.btnLanternBless.textContent = l.alreadyBlessed ? '✓ Đã Gửi Chúc Phúc' : '✨ Gửi Chúc Phúc (-3% Lộ)';
      }
      if (el.btnLanternSend) {
        el.btnLanternSend.disabled = Boolean(res.sentToday);
        el.btnLanternSend.textContent = res.sentToday ? '✓ Hôm Nay Đã Thả Đèn Trời' : 'Thả Đèn Lên Biển Mây';
      }
      if (el.lanternMyStatus) {
        el.lanternMyStatus.textContent = res.myLastLantern
          ? `Đèn gần nhất của bạn đã nhận ${Number(res.myLastLantern.blessingsCount || 0)} lời chúc phúc từ các đạo hữu.`
          : 'Mỗi ngày bạn có thể thả 1 chiếc Đèn Trời ẩn danh gửi lời chúc bình an.';
      }
    }

    el.btnLanternOpen?.addEventListener('click', () => {
      el.modalLantern?.classList.add('open');
      loadSkyLantern();
    });
    el.btnCloseLantern?.addEventListener('click', () => el.modalLantern?.classList.remove('open'));
    el.btnLanternNext?.addEventListener('click', () => loadSkyLantern());
    el.btnLanternBless?.addEventListener('click', async () => {
      if (!currentCaughtLantern || !engine.blessSkyLantern) return;
      const res = await engine.blessSkyLantern(currentCaughtLantern.id);
      if (!res || !res.ok) showToast((res && res.msg) || 'Không thể gửi chúc phúc.');
      else {
        if (audio) audio.playJadeChime();
        canvasScene.pulseSpiritOrb();
        showToast('✨ Đã gửi chúc phúc qua biển mây (-3% Độ Bộc Lộ)!', 3200);
        currentCaughtLantern.alreadyBlessed = true;
        currentCaughtLantern.blessingsCount = (currentCaughtLantern.blessingsCount || 0) + 1;
        el.btnLanternBless.disabled = true;
        el.btnLanternBless.textContent = '✓ Đã Gửi Chúc Phúc';
        renderAll();
      }
    });
    el.btnLanternSend?.addEventListener('click', async () => {
      if (!engine.sendSkyLantern) return;
      const msg = el.lanternInput ? el.lanternInput.value.trim() : '';
      const res = await engine.sendSkyLantern(msg);
      if (!res || !res.ok) showToast((res && res.msg) || 'Không thể thả Đèn Trời.', 3400);
      else {
        if (el.lanternInput) el.lanternInput.value = '';
        if (audio) audio.playTempleBell(true);
        canvasScene.pulseSpiritOrb();
        showToast('🏮 Đèn Trời của bạn đã bay lên biển mây Supabase!', 3800);
        loadSkyLantern();
        renderAll();
      }
    });

    // --- Khí Linh AI v3: Nhịp Thở Thiền 1 Phút (4s Hít · 4s Giữ · 6s Thở × 4 = 56s) ---
    let breatheTimer = null;
    function stopBreatheUI() {
      if (breatheTimer) { clearInterval(breatheTimer); breatheTimer = null; }
      if (el.breathOrb) el.breathOrb.className = 'breath-orb';
      if (el.breathPhaseText) el.breathPhaseText.textContent = 'Sẵn Sàng';
      if (el.breathCountText) el.breathCountText.textContent = '56s';
      if (el.breathCycleHint) el.breathCycleHint.textContent = 'Chu kỳ 0 / 4 · Nhịp chuẩn 4-4-6';
      if (el.btnStartBreathe) { el.btnStartBreathe.disabled = false; el.btnStartBreathe.textContent = 'Bắt Đầu Hít Thở'; }
    }
    el.btnBreatheOpen?.addEventListener('click', () => {
      stopBreatheUI();
      el.modalBreathe?.classList.add('open');
    });
    el.btnCloseBreathe?.addEventListener('click', () => {
      stopBreatheUI();
      el.modalBreathe?.classList.remove('open');
    });
    el.btnStartBreathe?.addEventListener('click', async () => {
      if (!engine.startBreatheMeditation) return;
      const startRes = await engine.startBreatheMeditation();
      if (!startRes || !startRes.ok) {
        showToast((startRes && startRes.msg) || 'Chưa thể bắt đầu phiên thở lúc này.', 3600);
        return;
      }
      el.btnStartBreathe.disabled = true;
      el.btnStartBreathe.textContent = 'Đang Điều Tức...';
      const totalSec = 56;
      const startedAt = Date.now();
      let lastPhase = '';

      const updateStep = async () => {
        const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
        const remain = Math.max(0, totalSec - elapsedSec);
        if (elapsedSec >= totalSec) {
          clearInterval(breatheTimer);
          breatheTimer = null;
          el.breathPhaseText.textContent = 'Hoàn Thành';
          el.breathCountText.textContent = '✓';
          el.breathOrb.className = 'breath-orb';
          const doneRes = await engine.completeBreatheMeditation();
          if (doneRes && doneRes.ok) {
            if (audio) audio.playTempleBell(true);
            canvasScene.pulseSpiritOrb();
            showToast(doneRes.msg || '🫧 Hoàn thành 1 phút Nhịp Thở Thiền!', 4400);
            el.modalBreathe?.classList.remove('open');
            renderAll();
          } else {
            showToast((doneRes && doneRes.msg) || 'Hoàn tất phiên thở.');
          }
          stopBreatheUI();
          return;
        }
        const cycleIdx = Math.min(4, Math.floor(elapsedSec / 14) + 1);
        const inCycle = elapsedSec % 14;
        let phase = 'inhale';
        let label = 'Hít Vào';
        let phaseLeft = 4 - inCycle;
        if (inCycle >= 4 && inCycle < 8) { phase = 'hold'; label = 'Giữ Hơi'; phaseLeft = 8 - inCycle; }
        else if (inCycle >= 8) { phase = 'exhale'; label = 'Thở Ra'; phaseLeft = 14 - inCycle; }

        if (phase !== lastPhase) {
          lastPhase = phase;
          el.breathOrb.className = `breath-orb ${phase}`;
          if (audio) audio.playJadeChime();
        }
        el.breathPhaseText.textContent = label;
        el.breathCountText.textContent = `${phaseLeft}s`;
        el.breathCycleHint.textContent = `Chu kỳ ${cycleIdx} / 4 · Còn ${remain} giây`;
      };
      updateStep();
      breatheTimer = setInterval(updateStep, 250);
    });

    el.btnSleepQuick?.addEventListener('click', () => {
      renderFocusModal();
      el.modalFocus?.classList.add('open');
    });

    // --- 🍵 Hòa Trà Ngộ Đạo (1 lần/ngày) ---
    // --- 🌱 Linh Thức (Tĩnh · Định · Dưỡng · Minh · Thiện · Trấn Tâm 15s · Tự Soi Hồi Tâm) ---
    const LINH_THUC_VEINS = [
      { key: 'tinh', icon: '🌊', name: 'Tĩnh', src: 'Thở & Trấn Tâm', whisper: 'Nếu lòng hơi xao động, dừng lại hít sâu 3 nhịp Trấn Tâm cho nhẹ vai nhé.' },
      { key: 'dinh', icon: '🎯', name: 'Định', src: 'Bế Quan Tập Trung', whisper: 'Khi cần tập trung học hay làm việc, mở 1 phiên Bế Quan ngắn để mạch Định thêm vững.' },
      { key: 'duong', icon: '🌙', name: 'Dưỡng', src: 'An Giấc Dưỡng Thần', whisper: 'Mạch Dưỡng đang hơi mỏng — tối nay thử tắt máy sớm hơn một chút nhé.' },
      { key: 'minh', icon: '🪞', name: 'Minh', src: 'Tự Soi Hồi Tâm', whisper: 'Mỗi ngày dành 5 giây Tự Soi 1 chạm để mạch Minh sáng dần nhé.' },
      { key: 'thien', icon: '🏮', name: 'Thiện', src: 'Hòa Trà & Đèn Trời', whisper: 'Rảnh tay nhấp chén Linh Trà hoặc thả một chiếc Đèn Trời ấm áp cho nhẹ lòng nhé.' }
    ];

    let tranTamTimer = null;
    function stopTranTamUI() {
      if (tranTamTimer) { clearInterval(tranTamTimer); tranTamTimer = null; }
      if (el.ltTranTamStage) el.ltTranTamStage.style.display = 'none';
      if (el.ltTranTamOrb) el.ltTranTamOrb.className = 'lt-trantam-orb';
      if (el.btnLtTranTam) {
        el.btnLtTranTam.disabled = false;
        el.btnLtTranTam.textContent = '🌊 Dừng 15 Giây · Kéo Bình Tĩnh Lại';
      }
    }

    function getVeinTierCap(val) {
      if (val < 50) return 50;
      if (val < 150) return 150;
      if (val < 400) return 400;
      if (val < 1000) return 1000;
      return Math.ceil(val / 500) * 500 + 500;
    }

    function renderLinhThucModal(syncInputs = false) {
      const st = engine.state;
      const lt = st.linhThuc || {
        phaChap: '', lapTam: '', daoNiem: '',
        veins: { tinh: 0, dinh: 0, duong: 0, minh: 0, thien: 0 },
        streak: 0, bestStreak: 0, lastCheckInDate: null, lastCheckInMode: null, tranTamCount: 0
      };
      const veins = lt.veins || { tinh: 0, dinh: 0, duong: 0, minh: 0, thien: 0 };
      const today = new Date().toISOString().slice(0, 10);
      const checkedToday = lt.lastCheckInDate === today;

      if (el.ltStreakBadge) {
        const bestNote = lt.bestStreak > lt.streak ? ` (đỉnh ${lt.bestStreak})` : '';
        el.ltStreakBadge.textContent = `🕊️ ${lt.streak || 0} ngày${bestNote}`;
      }
      if (el.ltTranTamCount) {
        el.ltTranTamCount.textContent = `${lt.tranTamCount || 0} lần`;
      }

      // Gentle non-surveillance whisper based purely on lowest vein
      let lowest = LINH_THUC_VEINS[0];
      for (const v of LINH_THUC_VEINS) {
        if ((Number(veins[v.key]) || 0) < (Number(veins[lowest.key]) || 0)) lowest = v;
      }
      if (el.ltReminderText) el.ltReminderText.textContent = lowest.whisper;

      if (el.ltDaoNiemQuote) {
        const quoteParts = [];
        if (lt.daoNiem) quoteParts.push(`“${lt.daoNiem}”`);
        if (lt.lapTam) quoteParts.push(`Rèn: ${lt.lapTam}`);
        if (lt.phaChap) quoteParts.push(`Bớt: ${lt.phaChap}`);
        if (quoteParts.length) {
          el.ltDaoNiemQuote.textContent = quoteParts.join(' · ');
          el.ltDaoNiemQuote.style.display = 'block';
        } else {
          el.ltDaoNiemQuote.style.display = 'none';
        }
      }

      if (el.ltCheckInStatus) {
        el.ltCheckInStatus.textContent = checkedToday
          ? (lt.lastCheckInMode === 'recover' ? '✓ Đã Hồi Tâm hôm nay' : '✓ Đã Tự Soi hôm nay')
          : 'Sẵn sàng';
        el.ltCheckInStatus.className = checkedToday ? 'tag accent' : 'tag';
      }
      if (el.btnLtCheckSteady) el.btnLtCheckSteady.disabled = checkedToday;
      if (el.btnLtCheckRecover) el.btnLtCheckRecover.disabled = checkedToday;

      if (el.ltVeinsList) {
        el.ltVeinsList.innerHTML = LINH_THUC_VEINS.map((v) => {
          const val = Number(veins[v.key]) || 0;
          const cap = getVeinTierCap(val);
          const pct = Math.min(100, Math.round((val / cap) * 100));
          return `
            <div class="lt-vein-row">
              <div class="lt-vein-head">
                <span class="lt-vein-name">${v.icon} ${v.name}<span class="lt-vein-src">(${v.src})</span></span>
                <span class="mono" style="color:var(--gold); font-size:11.5px">${val} / ${cap}</span>
              </div>
              <div class="lt-vein-track"><div class="lt-vein-fill" style="width:${pct}%"></div></div>
            </div>`;
        }).join('');
      }

      if (syncInputs) {
        if (el.ltPhaChapInput) el.ltPhaChapInput.value = lt.phaChap || '';
        if (el.ltLapTamInput) el.ltLapTamInput.value = lt.lapTam || '';
        if (el.ltDaoNiemInput) el.ltDaoNiemInput.value = lt.daoNiem || '';
      }
    }

    function openLinhThucModal() {
      stopTranTamUI();
      renderLinhThucModal(true);
      el.modalLinhThuc?.classList.add('open');
    }

    el.btnLinhThucOpen?.addEventListener('click', openLinhThucModal);
    el.mindStateChip?.addEventListener('click', openLinhThucModal);
    el.mindStateChip?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLinhThucModal(); }
    });
    el.btnCloseLinhThuc?.addEventListener('click', () => {
      stopTranTamUI();
      el.modalLinhThuc?.classList.remove('open');
    });

    document.querySelectorAll('.lt-chip-row').forEach((row) => {
      const targetId = row.getAttribute('data-lt-target');
      row.querySelectorAll('.lt-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const inp = targetId ? document.getElementById(targetId) : null;
          if (inp) inp.value = chip.textContent.trim();
        });
      });
    });

    el.btnLtSave?.addEventListener('click', async () => {
      if (!engine.saveLinhThuc) return;
      const res = await engine.saveLinhThuc({
        phaChap: el.ltPhaChapInput ? el.ltPhaChapInput.value.trim() : '',
        lapTam: el.ltLapTamInput ? el.ltLapTamInput.value.trim() : '',
        daoNiem: el.ltDaoNiemInput ? el.ltDaoNiemInput.value.trim() : ''
      });
      if (!res || !res.ok) showToast((res && res.msg) || 'Chưa lưu được Linh Thức.', 3400);
      else {
        showToast('🌱 Đã lưu Linh Thức của riêng bạn!', 3200);
        renderLinhThucModal(false);
        renderAll();
      }
    });

    async function handleLinhThucCheckIn(mode) {
      if (!engine.checkInLinhThuc) return;
      const res = await engine.checkInLinhThuc(mode);
      if (!res || !res.ok) {
        showToast((res && res.msg) || 'Hôm nay đã Tự Soi rồi.', 3400);
        return;
      }
      if (audio) audio.playJadeChime();
      canvasScene.pulseSpiritOrb();
      showToast(res.msg || '🪞 Tự Soi Linh Thức thành công!', 4400);
      renderLinhThucModal(false);
      renderAll();
    }
    el.btnLtCheckSteady?.addEventListener('click', () => handleLinhThucCheckIn('steady'));
    el.btnLtCheckRecover?.addEventListener('click', () => handleLinhThucCheckIn('recover'));

    el.btnLtTranTam?.addEventListener('click', () => {
      if (tranTamTimer) return;
      if (el.ltTranTamStage) el.ltTranTamStage.style.display = 'flex';
      if (el.btnLtTranTam) {
        el.btnLtTranTam.disabled = true;
        el.btnLtTranTam.textContent = 'Đang Trấn Tâm (15s)...';
      }
      const lt = engine.state.linhThuc || {};
      if (el.ltTranTamHint) {
        el.ltTranTamHint.textContent = lt.daoNiem
          ? `“${lt.daoNiem}”`
          : 'Thả lỏng vai, để cơn nóng vội lùi lại một bước...';
      }
      const totalSec = 15;
      const startedAt = Date.now();
      let lastPhase = '';

      const step = async () => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        if (elapsed >= totalSec) {
          clearInterval(tranTamTimer);
          tranTamTimer = null;
          if (el.ltTranTamPhase) el.ltTranTamPhase.textContent = 'An Tĩnh';
          if (el.ltTranTamSec) el.ltTranTamSec.textContent = '✓';
          if (el.ltTranTamOrb) el.ltTranTamOrb.className = 'lt-trantam-orb';
          const res = engine.completeTranTam ? await engine.completeTranTam() : { ok: true };
          if (res && res.ok) {
            if (audio) audio.playTempleBell(true);
            canvasScene.pulseSpiritOrb();
            showToast(res.msg || '🌊 Trấn Tâm hoàn tất (+8 mạch Tĩnh)!', 4600);
            renderLinhThucModal(false);
            renderAll();
          } else {
            showToast((res && res.msg) || 'Đã hoàn tất nhịp thở Trấn Tâm.', 3400);
          }
          setTimeout(() => stopTranTamUI(), 900);
          return;
        }
        let phase = 'inhale';
        let label = 'Hít Sâu';
        let left = 5 - elapsed;
        if (elapsed >= 5 && elapsed < 10) { phase = 'hold'; label = 'Giữ Nhẹ'; left = 10 - elapsed; }
        else if (elapsed >= 10) { phase = 'exhale'; label = 'Thở Chậm'; left = 15 - elapsed; }
        if (phase !== lastPhase) {
          lastPhase = phase;
          if (el.ltTranTamOrb) el.ltTranTamOrb.className = `lt-trantam-orb ${phase}`;
          if (audio) audio.playJadeChime();
        }
        if (el.ltTranTamPhase) el.ltTranTamPhase.textContent = label;
        if (el.ltTranTamSec) el.ltTranTamSec.textContent = `${left}s`;
      };
      step();
      tranTamTimer = setInterval(step, 250);
    });

    function renderTeaModal() {
      const st = engine.state;
      const today = new Date().toISOString().slice(0, 10);
      const drankToday = st.lastTeaDate === today;
      const buffActive = st.teaBuffUntilMs && Date.now() < st.teaBuffUntilMs;
      const minsLeft = buffActive ? Math.max(1, Math.ceil((st.teaBuffUntilMs - Date.now()) / 60000)) : 0;
      if (st.lastTeaWisdom) {
        el.teaWisdomBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px">
            <span class="tag gold">🍵 ${escapeHtml(st.lastTeaWisdom.name)}</span>
            ${buffActive ? `<span class="tag accent">Thanh Tâm · còn ${minsLeft}p</span>` : '<span class="tag">Ngộ Đạo</span>'}
          </div>
          <div style="font-size:13.5px; line-height:1.58; color:var(--text); font-style:italic">“${escapeHtml(st.lastTeaWisdom.quote)}”</div>`;
      } else {
        el.teaWisdomBox.innerHTML = `<div class="card-desc">Nước suối đã sôi, hương trà thoang thoảng. Chạm nút bên dưới để cùng Mặc Ngọc nhấp chén Linh Trà hôm nay.</div>`;
      }
      if (el.btnDrinkTea) {
        el.btnDrinkTea.disabled = drankToday;
        el.btnDrinkTea.textContent = drankToday ? '✓ Hôm Nay Đã Nhấp Linh Trà' : '🍵 Nhấp Chén Linh Trà';
      }
    }
    el.btnTeaOpen?.addEventListener('click', () => { renderTeaModal(); el.modalTea?.classList.add('open'); });
    el.btnCloseTea?.addEventListener('click', () => el.modalTea?.classList.remove('open'));
    el.btnDrinkTea?.addEventListener('click', async () => {
      if (!engine.drinkSpiritTea) return;
      const res = await engine.drinkSpiritTea();
      if (!res || !res.ok) showToast((res && res.msg) || 'Hôm nay đã nhấp trà rồi!', 3500);
      else {
        if (audio && audio.playTeaPour) audio.playTeaPour();
        canvasScene.pulseSpiritOrb();
        showToast(`🍵 ${res.tea.name} — Thanh Tâm +10% Linh Khí (30 phút) & +12 Tâm Cảnh!`, 4600);
        renderTeaModal();
        renderAll();
      }
    });

    // --- 🎶 Bản Giao Hưởng Linh Khí (Soundscape Chooser) ---
    const SOUNDSCAPE_ITEMS = [
      { id: 'auto', icon: '✨', name: 'Tự Động Theo Linh Địa', desc: 'Tự biến đổi theo động phủ & cảnh giới hiện tại.' },
      { id: 'rain_bamboo', icon: '🌧️', name: 'Mưa Rừng Trúc', desc: 'Tiếng mưa bụi rơi dịu trên tán trúc thanh tịnh.' },
      { id: 'night_stream', icon: '💧', name: 'Suối Chảy Đêm', desc: 'Tiếng suối nguồn róc rách bên vách đá đêm thanh vắng.' },
      { id: 'mountain_wind', icon: '🍃', name: 'Gió Đỉnh Núi', desc: 'Làn gió cao nguyên lồng lộng cuốn tan ưu phiền.' },
      { id: 'temple_bell', icon: '🔔', name: 'Chuông Chùa Xa', desc: 'Tiếng chuông khánh trầm ấm ngân vang từng nhịp dài.' },
      { id: 'silence', icon: '🤫', name: 'Tĩnh Lặng Tuyệt Đối', desc: 'Tắt hoàn toàn âm nền để tập trung sâu.' }
    ];
    function applySoundscapeUI(mode, autoEnable = false) {
      if (audio && audio.setSoundscape) {
        audio.setSoundscape(mode, autoEnable);
        updateAudioIcons();
      }
      if (mode === 'rain_bamboo') canvasScene.setMood('rain');
      else if (mode === 'night_stream') canvasScene.setWeather('water_motes');
      else if (mode === 'mountain_wind') canvasScene.setWeather('clouds');
      else if (mode === 'temple_bell') canvasScene.setMood('warm');
    }
    function renderSoundscapeModal() {
      const cur = engine.state.soundscape || 'auto';
      el.soundscapeList.innerHTML = SOUNDSCAPE_ITEMS.map((item) => `
        <button type="button" class="choice-btn ${cur === item.id ? 'tone-safe' : ''}" data-sc-id="${item.id}" style="width:100%; text-align:left">
          <div>
            <div style="font-weight:600; font-size:13px">${item.icon} ${escapeHtml(item.name)}</div>
            <div style="font-size:11.5px; color:var(--text-dim)">${escapeHtml(item.desc)}</div>
          </div>
          <span class="tag ${cur === item.id ? 'gold' : 'accent'}">${cur === item.id ? 'Đang bật' : 'Chọn'}</span>
        </button>`).join('');
      el.soundscapeList.querySelectorAll('[data-sc-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const sc = btn.dataset.scId;
          applySoundscapeUI(sc, sc !== 'silence');
          await engine.setSoundscape(sc);
          const meta = SOUNDSCAPE_ITEMS.find((x) => x.id === sc);
          showToast(`🎶 Đã chuyển âm cảnh: ${meta ? meta.name : sc}`);
          renderSoundscapeModal();
        });
      });
    }
    el.btnSoundscapeOpen?.addEventListener('click', () => { renderSoundscapeModal(); el.modalSoundscape?.classList.add('open'); });
    el.btnCloseSoundscape?.addEventListener('click', () => el.modalSoundscape?.classList.remove('open'));

    function renderFocusModal() {
      const sess = engine.state.focusSession;
      if (sess) {
        const remainSec = Math.max(0, Math.ceil(sess.durationSec - (sess.elapsedSec || 0)));
        const mm = String(Math.floor(remainSec / 60)).padStart(2, '0');
        const ss = String(remainSec % 60).padStart(2, '0');
        el.focusModalBody.innerHTML = `
          <div class="card highlight" style="text-align:center">
            <div class="serif" style="color:var(--gold); font-size:1.05em">${escapeHtml(sess.label)}</div>
            ${sess.goal ? `<div style="font-size:12.5px; color:var(--text); margin-top:4px">Mục tiêu: <strong>${escapeHtml(sess.goal)}</strong></div>` : ''}
            <div class="mono" style="font-size:2em; color:var(--accent); margin:10px 0">${mm}:${ss}</div>
            <div class="card-desc">Đang định tâm (+15% tốc độ hấp thu). Chống chỉnh đồng hồ.</div>
            <button id="btnCancelFocusNow" class="action-btn danger" style="margin-top:12px; width:100%">Hủy Phiên Này</button>
          </div>`;
        document.getElementById('btnCancelFocusNow')?.addEventListener('click', async () => {
          await Promise.resolve(engine.cancelFocusSession());
          renderFocusModal();
          showToast('Đã hủy phiên Bế Quan Tập Trung.');
        });
      } else {
        const sp = engine.state.sleepPact;
        const sleepCardHtml = sp
          ? `<div class="card highlight" style="margin-bottom:4px">
               <div class="card-title"><span>🌙 An Giấc Dưỡng Thần</span><span class="tag gold">Đang Kích Hoạt</span></div>
               <div class="card-desc" style="margin-bottom:8px">Chúc ngủ ngon! Hãy tắt màn hình nghỉ ngơi — sau đủ ≥ 6 tiếng (theo đồng hồ Supabase), sáng mai nhận <strong>+15% Linh Khí ngoại tuyến</strong> &amp; -15% Độ Bộc Lộ.</div>
               <button id="btnCancelSleepPact" class="action-btn danger" style="width:100%">Hủy Hẹn Giấc Ngủ</button>
             </div>`
          : `<div class="card" style="margin-bottom:4px">
               <div class="card-title"><span>🌙 An Giấc Dưỡng Thần</span><button id="btnStartSleepPact" class="action-btn">Đi Ngủ Sớm</button></div>
               <div class="card-desc">Bấm trước khi đi ngủ — ngủ đủ ≥ 6 tiếng sáng hôm sau nhận thưởng <strong>+15% Linh Khí ngoại tuyến</strong> &amp; -15% Độ Bộc Lộ.</div>
             </div>`;
        const htmlWithSleep = sleepCardHtml + `
          <div class="card" style="margin-bottom:4px">
            <label class="field-label" for="focusGoalInput" style="margin-top:0">Mục tiêu đời thực của phiên này (tùy chọn)</label>
            <input id="focusGoalInput" class="field-input" type="text" maxlength="60" placeholder="VD: Đọc xong chương 3, hoàn thành báo cáo..." />
          </div>`;
        el.focusModalBody.innerHTML = htmlWithSleep + Data.FOCUS_PRESETS.map((p) => `
          <div class="card">
            <div class="card-title">
              <span>${escapeHtml(p.label)}</span>
              <button class="action-btn" data-focus-id="${escapeHtml(p.id)}">Bắt Đầu</button>
            </div>
            <div class="card-desc">Hoàn thành nhận +${Math.round(p.qiPctReward * 100)}% linh khí, +${p.essenceYears} năm tài nguyên và -12% Độ Bộc Lộ.</div>
          </div>`).join('');
        el.focusModalBody.querySelectorAll('[data-focus-id]').forEach((b) => {
          b.addEventListener('click', async () => {
            const goalEl = document.getElementById('focusGoalInput');
            const goalVal = goalEl ? goalEl.value.trim() : '';
            const res = await Promise.resolve(engine.startFocusSession(b.dataset.focusId, goalVal));
            if (res && res.ok) {
              if (audio) audio.playJadeChime();
              el.modalFocus.classList.remove('open');
              showToast(goalVal ? `Bế quan vì mục tiêu "${goalVal}"!` : 'Bắt đầu Bế Quan Tập Trung!');
            }
          });
        });
        document.getElementById('btnStartSleepPact')?.addEventListener('click', async () => {
          const res = await engine.startSleepPact();
          if (!res || !res.ok) showToast((res && res.msg) || 'Không thể bật An Giấc Dưỡng Thần.');
          else { if (audio) audio.playJadeChime(); showToast('🌙 Đã bật An Giấc Dưỡng Thần — chúc đạo hữu ngủ ngon!', 4200); renderFocusModal(); renderAll(); }
        });
        document.getElementById('btnCancelSleepPact')?.addEventListener('click', async () => {
          await engine.cancelSleepPact();
          showToast('Đã hủy hẹn An Giấc Dưỡng Thần.');
          renderFocusModal();
          renderAll();
        });
      }
    }

    el.btnFocusOpen?.addEventListener('click', () => { renderFocusModal(); el.modalFocus.classList.add('open'); });
    el.focusTimerChip?.addEventListener('click', () => { renderFocusModal(); el.modalFocus.classList.add('open'); });
    el.btnCloseFocus?.addEventListener('click', () => el.modalFocus.classList.remove('open'));

    el.btnGuideOpen?.addEventListener('click', () => {
      el.guideList.innerHTML = Data.GLOSSARY.map((g) => `
        <div class="card">
          <div class="card-title" style="color:var(--gold)">${escapeHtml(g.term)}</div>
          <div class="card-desc">${escapeHtml(g.explain)}</div>
        </div>`).join('');
      el.modalGuide.classList.add('open');
    });
    el.btnCloseGuide?.addEventListener('click', () => el.modalGuide.classList.remove('open'));

    el.btnReclaimTab?.addEventListener('click', () => {
      el.modalTabLock?.classList.remove('open');
      if (engine.reclaimTabLock) engine.reclaimTabLock();
      showToast('Đã đồng bộ lại dữ liệu mới nhất tại thẻ này.');
    });

    function executeBreakthroughResult(res) {
      if (engine.setBreakthroughPending) engine.setBreakthroughPending(false);
      el.btnBreakthrough.disabled = false;
      if (!res || !res.ok) {
        if (res && res.msg) showToast(res.msg);
        return;
      }
      if (res.success) {
        canvasScene.triggerBreakthroughVFX(res.ascended);
        if (audio) audio.playTempleBell(res.ascended);
        const realmTitle = res.nextRealm ? res.nextRealm.fullName : (res.nextRealmName || engine.getRealm().fullName);
        const tierTitle = res.nextRealm ? res.nextRealm.tierName : (res.nextTierName || engine.getRealm().tierName);
        showToast(res.ascended ? `Phi thăng ${tierTitle} · ${realmTitle}!` : `Đột phá thành công: ${realmTitle}!`);
      } else {
        if (audio) audio.playWarning();
        showToast(res.savedByPuppet ? 'Thế Thân Khôi Lỗi đã đỡ kiếp nạn thay ngươi!' : 'Đột phá chưa thành! Hãy nén thêm Đạo Cơ.');
      }
    }

    async function runBreakthroughFlow(check) {
      if (check.needsTribulationSequence) {
        if (engine.setBreakthroughPending) engine.setBreakthroughPending(true);
        el.btnBreakthrough.disabled = true;
        el.btnBreakLabel.textContent = check.realm.isAscension ? 'Đang Độ Lôi Kiếp Phi Thăng...' : 'Đang Vượt Đại Kiếp...';
        canvasScene.triggerTribulationSequence(check.realm.isAscension, async () => {
          executeBreakthroughResult(await Promise.resolve(engine.attemptBreakthrough()));
        });
      } else {
        el.btnBreakthrough.disabled = true;
        executeBreakthroughResult(await Promise.resolve(engine.attemptBreakthrough()));
      }
    }

    function openHeartTrialModal(check) {
      const pool = (Data.HEART_TRIALS && Data.HEART_TRIALS[check.realm.tierId]) || Data.HEART_TRIALS.mortal;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      el.heartTrialQuestion.textContent = picked.q;
      el.heartTrialInput.value = '';
      el.heartTrialQuickList.innerHTML = picked.quick.map((qText) => `
        <button type="button" class="choice-btn" data-ht-quick="${escapeHtml(qText)}">
          <span>${escapeHtml(qText)}</span>
        </button>`).join('');
      el.heartTrialQuickList.querySelectorAll('[data-ht-quick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          el.heartTrialInput.value = btn.dataset.htQuick;
          el.heartTrialInput.focus();
        });
      });
      el.modalHeartTrial.classList.add('open');
    }

    el.btnHeartTrialSkip?.addEventListener('click', () => {
      el.modalHeartTrial.classList.remove('open');
      const check = engine.canAttemptBreakthrough();
      if (check.ok) runBreakthroughFlow(check);
    });

    el.btnHeartTrialSubmit?.addEventListener('click', async () => {
      const ans = (el.heartTrialInput.value || '').trim();
      if (!ans) {
        showToast('Hãy chọn 1 đạo tâm hoặc tự nhập câu trả lời!');
        return;
      }
      const trialRes = await Promise.resolve(engine.submitHeartTrial(ans));
      el.modalHeartTrial.classList.remove('open');
      if (trialRes && trialRes.ok) showToast(`${trialRes.reply}`, 3800);
      const check = engine.canAttemptBreakthrough();
      if (check.ok) runBreakthroughFlow(check);
    });

    el.btnBreakthrough?.addEventListener('click', async () => {
      if (audio) audio.unlockIfEnabled();
      const check = engine.canAttemptBreakthrough();
      if (!check.ok) {
        if (check.reason === 'not_enough_qi') showToast('Linh khí trong đan điền chưa đủ để đột phá.');
        return;
      }
      if (check.needsTribulationSequence && engine.needsHeartTrial && engine.needsHeartTrial() && el.modalHeartTrial) {
        openHeartTrialModal(check);
        return;
      }
      runBreakthroughFlow(check);
    });

    el.btnEpochNow?.addEventListener('click', async () => {
      const res = await Promise.resolve(engine.attemptEpochTribulation());
      if (res && res.ok) {
        if (res.success) { canvasScene.triggerBreakthroughVFX(true); if (audio) audio.playTempleBell(true); showToast('Vượt qua Kỷ Nguyên Kiếp thành công!'); }
        else { if (audio) audio.playWarning(); showToast(res.savedByPuppet ? 'Thế Thân Khôi Lỗi đã hóa giải Kỷ Nguyên Kiếp!' : 'Kỷ Nguyên Kiếp làm tiên khí dao động!'); }
      }
    });

    document.querySelectorAll('.gender-card').forEach((card) => {
      card.addEventListener('click', () => {
        selectedOnboardingGender = card.dataset.gender;
        document.querySelectorAll('.gender-card').forEach((c) => c.classList.toggle('selected', c === card));
      });
    });

    function setOnboardMode(mode) {
      const isLogin = mode === 'login';
      el.tabOnboardCreate?.classList.toggle('active', !isLogin);
      el.tabOnboardLogin?.classList.toggle('active', isLogin);
      if (el.onboardPaneCreate) el.onboardPaneCreate.style.display = isLogin ? 'none' : 'block';
      if (el.onboardPaneLogin) el.onboardPaneLogin.style.display = isLogin ? 'block' : 'none';
    }
    el.tabOnboardCreate?.addEventListener('click', () => setOnboardMode('create'));
    el.tabOnboardLogin?.addEventListener('click', () => setOnboardMode('login'));

    el.btnStartDao?.addEventListener('click', async () => {
      const regUser = el.onboardRegUser ? el.onboardRegUser.value.trim() : '';
      const regPass = el.onboardRegPass ? el.onboardRegPass.value : '';
      const regEmail = el.onboardRegEmail ? el.onboardRegEmail.value.trim() : '';
      if (regUser || regPass) {
        const res = await engine.registerAccount({
          username: regUser,
          password: regPass,
          email: regEmail,
          daoName: el.inputDaoName ? el.inputDaoName.value : regUser,
          gender: selectedOnboardingGender
        });
        if (!res || !res.ok) { showToast((res && res.msg) || 'Chưa tạo được tài khoản.', 3800); return; }
        el.modalOnboarding.classList.remove('open');
        showToast(res.msg || 'Đã tạo tài khoản & khởi đạo thành công!', 4200);
        renderAll();
        return;
      }
      await Promise.resolve(engine.setupCultivator(el.inputDaoName.value, selectedOnboardingGender));
      el.modalOnboarding.classList.remove('open');
      renderAll();
    });

    el.btnOnboardLogin?.addEventListener('click', async () => {
      const username = el.onboardLoginUser ? el.onboardLoginUser.value.trim() : '';
      const password = el.onboardLoginPass ? el.onboardLoginPass.value : '';
      const res = await engine.loginAccount({ username, password });
      if (!res || !res.ok) { showToast((res && res.msg) || 'Đăng nhập thất bại.', 3800); return; }
      if (el.onboardLoginPass) el.onboardLoginPass.value = '';
      el.modalOnboarding.classList.remove('open');
      showToast(res.msg || 'Đăng nhập thành công!', 4200);
      renderAll();
    });

    el.btnToggleOnboardImport?.addEventListener('click', () => {
      if (el.onboardImportBox) el.onboardImportBox.style.display = el.onboardImportBox.style.display === 'none' ? 'block' : 'none';
    });

    el.btnOnboardImportCode?.addEventListener('click', async () => {
      const val = el.onboardImportText ? el.onboardImportText.value : '';
      const res = isServerAuth
        ? await engine.claimTransferCode(val)
        : engine.importSaveCode(val);
      if (!res || !res.ok) showToast((res && res.msg) || 'Không thể nhập mã.', 3800);
      else {
        el.modalOnboarding.classList.remove('open');
        showToast(res.msg || 'Đã khôi phục hành trình thành công!');
        renderAll();
      }
    });

    el.btnOnboardImportFile?.addEventListener('click', () => el.onboardFileInput?.click());
    el.onboardFileInput?.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 512 * 1024) { showToast('File vượt quá 512 KB.'); e.target.value = ''; return; }
      const reader = new FileReader();
      reader.onload = () => {
        const res = engine.importSaveCode(String(reader.result || ''));
        if (!res.ok) showToast(res.msg, 3800);
        else { el.modalOnboarding.classList.remove('open'); showToast('Đã khôi phục dữ liệu từ file Save niêm phong!'); renderAll(); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    el.btnCloseOffline?.addEventListener('click', () => { el.modalOffline.classList.remove('open'); engine.clearOfflineSummary(); });
    el.btnCancelReincarnate?.addEventListener('click', () => {
      if (pendingReincIsNatural) { showToast('Thọ nguyên đã tận, cần chuyển thế để tiếp tục.'); return; }
      el.modalReincarnate.classList.remove('open');
    });
    el.btnConfirmReincarnate?.addEventListener('click', async () => {
      const res = await Promise.resolve(engine.reincarnate(pendingReincIsNatural));
      if (!res || !res.ok) { showToast((res && res.msg) || 'Chưa đủ điều kiện luân hồi.', 3400); return; }
      pendingReincIsNatural = false;
      el.modalReincarnate.classList.remove('open');
      renderAll();
      showToast('Chuyển thế thành công!');
    });

    el.chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (chatLoading) return;
      const val = el.chatInput.value.trim().slice(0, 500);
      if (!val) return;
      el.chatInput.value = '';
      engine.sendUserChat(val);
    });

    function scrollChatBottom() {
      requestAnimationFrame(() => { if (el.chatMessages) el.chatMessages.scrollTop = el.chatMessages.scrollHeight; });
    }

    function renderQuickPrompts() {
      const prompts = AICompanion.getDynamicQuickPrompts(engine.getSnapshot());
      const key = prompts.map((p) => p.id).join(',');
      if (key === lastQuickPromptKey) return;
      lastQuickPromptKey = key;
      el.quickPromptsBar.innerHTML = '';
      prompts.forEach((qp) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quick-chip';
        btn.textContent = qp.label;
        btn.addEventListener('click', () => { if (!chatLoading) engine.sendUserChat(qp.text); });
        el.quickPromptsBar.appendChild(btn);
      });
    }

    function renderTick() {
      const st = engine.state;
      const realm = engine.getRealm();
      const maxLife = engine.getMaxLifespan();
      const qiRate = engine.getQiPerSec();
      const qiRatio = st.qi.ratio(realm.requiredQi);
      const daoBonus = engine.getDaoCoreBonus();
      const breakChance = engine.getBreakthroughChance();
      const sanct = engine.getSanctuary();

      if (document.documentElement.dataset.tier !== realm.tierId) {
        document.documentElement.dataset.tier = realm.tierId;
        canvasScene.setTier(realm.tierId);
      }
      const desiredArt = Realms.getArtPath(st.gender, realm.tierId);
      if (currentArtSrc !== desiredArt) {
        currentArtSrc = desiredArt;
        el.cultivatorArt.src = desiredArt;
        canvasScene.setArtwork(desiredArt);
      }
      canvasScene.setWeather(sanct.weather);
      canvasScene.setSimState({ stanceId: st.stance, exposure: st.exposure, daoCoreRatio: qiRatio > 1 ? Math.min(1, qiRatio - 1) : 0, realmStep: st.s, mood: st.spiritMood || 'calm' });

      if (el.spiritStageTag && Data.SPIRIT_STAGES && Data.SPIRIT_STAGES[realm.tierId]) {
        el.spiritStageTag.textContent = Data.SPIRIT_STAGES[realm.tierId].name;
      }
      if (el.spiritMoodTag && Data.MOOD_META) {
        const mInfo = Data.MOOD_META[st.spiritMood || 'calm'] || Data.MOOD_META.calm;
        el.spiritMoodTag.textContent = `${mInfo.icon} ${mInfo.label}`;
      }
      if (el.btnTeaOpen) {
        const teaBuffOn = st.teaBuffUntilMs && Date.now() < st.teaBuffUntilMs;
        el.btnTeaOpen.classList.toggle('active', Boolean(teaBuffOn));
        el.btnTeaOpen.textContent = teaBuffOn ? '🍵 Thanh Tâm +10%' : '🍵 Hòa Trà';
      }
      if (el.btnSleepQuick) {
        el.btnSleepQuick.classList.toggle('active', Boolean(st.sleepPact));
        el.btnSleepQuick.textContent = st.sleepPact ? '🌙 Đang Dưỡng Thần' : '🌙 Dưỡng Thần';
      }
      if (el.btnDivination) {
        const today = new Date().toISOString().slice(0, 10);
        const hasToday = st.dailyOmen && st.dailyOmen.date === today;
        el.btnDivination.textContent = hasToday ? `☯ ${st.dailyOmen.name}` : '☯ Gieo Quẻ';
        el.btnDivination.title = hasToday ? st.dailyOmen.desc : 'Gieo Quẻ Thiên Cơ (1 lần/ngày)';
      }

      el.hdrRealmName.textContent = realm.fullName;
      el.hdrTierBadge.textContent = realm.tierName;
      el.hdrLifeIcon.textContent = realm.isImmortalLifespan ? '☯' : '⏳';
      el.hdrLifespan.textContent = realm.isImmortalLifespan
        ? `${Math.floor(st.age).toLocaleString('vi-VN')} tuổi · Bất tử`
        : `${Math.floor(st.age)} / ${maxLife.toLocaleString('vi-VN')} năm`;
      el.hdrEssence.textContent = Math.floor(st.essence).toLocaleString('vi-VN');
      el.worldAgeTag.textContent = `Năm ${Math.floor(st.age).toLocaleString('vi-VN')}`;

      const exp = Math.round(st.exposure);
      el.exposureChip.className = 'stage-chip' + (exp >= 70 ? ' danger' : exp >= 40 ? ' warn' : '');
      el.exposureChipText.textContent = exp <= 20 ? `Tâm Như Chỉ Thủy · Lộ ${exp}%` : `Độ Bộc Lộ · ${exp}%`;
      el.sanctuaryChipText.textContent = `${realm.tierName} · ${sanct.name}`;
      if (el.mindStateChipText && engine.getMindState) {
        const ms = engine.getMindState();
        el.mindStateChipText.textContent = `${ms.icon} ${ms.name}`;
        if (el.mindStateChip) el.mindStateChip.title = `Tâm Cảnh: ${ms.name} (+${Math.round(ms.qiBonus * 100)}% Linh Khí, +${Math.round(ms.breakBonus * 100)}% Tiến cảnh)`;
      }

      if (st.focusSession) {
        const remainSec = Math.max(0, Math.ceil(st.focusSession.durationSec - (st.focusSession.elapsedSec || 0)));
        el.focusTimerChip.style.display = 'flex';
        el.focusTimerText.textContent = `${String(Math.floor(remainSec / 60)).padStart(2, '0')}:${String(remainSec % 60).padStart(2, '0')}`;
        if (el.modalFocus.classList.contains('open')) renderFocusModal();
      } else {
        el.focusTimerChip.style.display = 'none';
      }

      if (realm.isImmortalLifespan) {
        const pct = Math.min(100, Math.round(st.epochProgress || 0));
        el.epochAlertBar.style.display = 'flex';
        el.epochLabelText.textContent = `Kỷ Nguyên Kiếp: ${pct}% (Vượt: ${Math.round(engine.getEpochChance() * 100)}%)`;
        el.epochFill.style.width = `${pct}%`;
        el.btnEpochNow.style.display = pct >= 80 ? 'inline-block' : 'none';
      } else {
        el.epochAlertBar.style.display = 'none';
      }

      syncStanceBar();

      el.qiCurText.textContent = st.qi.format();
      el.qiReqText.textContent = realm.requiredQi.format();
      el.qiNameText.textContent = realm.tier.qiName;
      el.qiRateText.textContent = `+${qiRate.format()}/s`;

      const fillPct = Math.min(100, qiRatio * 100);
      const corePct = qiRatio > 1 ? Math.min(100, (qiRatio - 1) * 100) : 0;
      el.qiBarFill.style.width = `${fillPct.toFixed(2)}%`;
      el.qiBarCore.style.width = `${corePct.toFixed(2)}%`;

      const chancePct = Math.round(breakChance * 100);
      el.breakChanceMini.textContent = daoBonus > 0 ? `Đạo Cơ +${Math.round(daoBonus * 100)}% · Tỉ lệ: ${chancePct}%` : `Tỉ lệ phá cảnh: ${chancePct}%`;

      if (!el.btnBreakthrough.disabled) {
        const canBreak = qiRatio >= 1;
        el.btnBreakthrough.classList.toggle('ready', canBreak);
        el.btnBreakLabel.textContent = canBreak
          ? (realm.isAscension ? `Độ Kiếp Phi Thăng ${realm.ascensionTarget} (${chancePct}%)` : realm.isMajorBreakthrough ? `Đột Phá Đại Cảnh Giới (${chancePct}%)` : `Đột Phá (${chancePct}%)`)
          : `Đang Hấp Thu (${Math.floor(fillPct)}%)`;
      }

      el.spiritBubbleText.textContent = st.lastBubbleText;
      if (isServerAuth) {
        el.spiritModeBadge.textContent = 'Supabase AI';
        el.chatAiStatus.textContent = 'Máy Chủ Supabase · Bảo Mật 100%';
      } else {
        const aiPub = engine.getPublicAIConfig();
        const toneLabel = aiPub.tone === 'classic' ? 'Cẩu Đạo Nguyên Bản' : 'An Nhiên Dí Dỏm';
        const aiActive = aiPub.provider === 'proxy' || (aiPub.provider !== 'local' && aiPub.hasApiKey);
        el.spiritModeBadge.textContent = aiActive ? `AI · ${aiPub.provider.toUpperCase()}` : 'Bản địa';
        el.chatAiStatus.textContent = aiActive ? `${toneLabel} · ${aiPub.provider.toUpperCase()}` : `${toneLabel} · Bản địa`;
      }

      const enc = engine.getPendingEncounter();
      if (enc) {
        el.stageEncounterAlert.style.display = 'flex';
        el.stageEncounterTitle.textContent = `⚡ Kỳ Ngộ: ${enc.title}`;
      } else {
        el.stageEncounterAlert.style.display = 'none';
      }
      if (st.logs.length > 0) el.miniLogText.textContent = `Năm ${st.logs[0].year}: ${st.logs[0].text}`;
      renderQuickPrompts();
    }

    function renderEncounter() {
      const enc = engine.getPendingEncounter();
      if (!enc) { el.encounterBox.innerHTML = ''; return; }
      const choicesHtml = enc.choices.map((c, idx) => `
        <button class="choice-btn tone-${escapeHtml(c.tone || 'balanced')}" data-enc-choice="${idx}">
          <span>${escapeHtml(c.label)}</span>
          <span class="tag ${c.tone === 'safe' ? 'accent' : c.tone === 'risky' ? 'danger' : 'gold'}">${escapeHtml(c.tag)}</span>
        </button>`).join('');
      el.encounterBox.innerHTML = `
        <div class="card highlight">
          <div class="card-title"><span class="serif" style="color:var(--gold)">⚡ ${escapeHtml(enc.title)}</span><span class="tag gold">Kỳ Ngộ</span></div>
          <p class="card-desc" style="margin-bottom:10px">${escapeHtml(enc.desc)}</p>
          <div class="item-list">${choicesHtml}</div>
          <div style="margin-top:8px; text-align:right">
            <button id="btnAskEncSpirit" class="btn-subtle" style="padding:5px 10px; font-size:11.5px">Hỏi Mặc Ngọc soi bẫy →</button>
          </div>
        </div>`;
      el.encounterBox.querySelectorAll('[data-enc-choice]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await Promise.resolve(engine.resolveEncounter(parseInt(btn.dataset.encChoice, 10)));
          if (res) {
            if (res.failed && audio) audio.playWarning();
            showToast(res.failed ? 'Gặp thử thách! Xem Nhật Ký Thế Sự.' : 'Đã xử lý Kỳ Ngộ êm đẹp.');
          }
          renderAll();
        });
      });
      document.getElementById('btnAskEncSpirit')?.addEventListener('click', () => {
        openChatPanel();
        engine.sendUserChat(`Mặc Ngọc, soi giúp ta Kỳ Ngộ "${enc.title}" nên chọn phương án nào?`);
      });
    }

    function renderWorldLogs() {
      const logs = engine.state.logs;
      if (!logs.length) { el.worldLogList.innerHTML = `<div class="card-desc">Chưa có biến cố thế sự nào.</div>`; return; }
      el.worldLogList.innerHTML = logs.slice(0, 35).map((l) => `
        <div class="log-entry ${escapeHtml(l.type || 'world')}">
          <div class="log-year">Năm ${l.year.toLocaleString('vi-VN')}</div>
          <div>${escapeHtml(l.text)}</div>
        </div>`).join('');
    }

    function renderMemories() {
      const unlocked = engine.state.unlockedMemories || ['mem_1'];
      el.memoryCountTag.textContent = `${unlocked.length} / ${Data.SPIRIT_MEMORIES.length}`;
      el.memoryList.innerHTML = Data.SPIRIT_MEMORIES.map((m) => {
        const isOpen = unlocked.includes(m.id);
        return `
          <div class="card ${isOpen ? 'highlight' : 'locked'}">
            <div class="card-title">
              <span class="serif" style="color:${isOpen ? 'var(--gold)' : 'var(--text-muted)'}">${escapeHtml(m.chapter)}</span>
              <span class="tag ${isOpen ? 'accent' : ''}">${isOpen ? 'Đã mở' : `Cần ${escapeHtml(Realms.getRealmInfo(m.minS).fullName)}`}</span>
            </div>
            <div class="card-desc">${isOpen ? escapeHtml(m.content) : 'Đột phá cảnh giới cao hơn để đánh thức mảnh ký ức của Mặc Ngọc...'}</div>
          </div>`;
      }).join('');
    }

    function renderDaoHistory() {
      const st = engine.state;
      const realm = engine.getRealm();
      el.historyLifeTag.textContent = `Kiếp ${st.reincarnations + 1}`;
      let html = '';

      if (engine.getMindState) {
        const ms = engine.getMindState();
        const pct = ms.nextMinExp ? Math.min(100, Math.round(((ms.exp - ms.minExp) / Math.max(1, ms.nextMinExp - ms.minExp)) * 100)) : 100;
        const nextStance = engine.getNextLockedStance ? engine.getNextLockedStance() : null;
        html += `
          <div class="card highlight" style="margin-bottom:6px">
            <div class="card-title">
              <span class="serif" style="color:var(--gold)">${ms.icon} Tâm Cảnh · ${escapeHtml(ms.name)}</span>
              <span class="tag accent">+${Math.round(ms.qiBonus * 100)}% Khí · +${Math.round(ms.breakBonus * 100)}% Tiến cảnh</span>
            </div>
            <div class="card-desc">${escapeHtml(ms.desc)}</div>
            <div class="mind-progress-track"><div class="mind-progress-fill" style="width:${pct}%"></div></div>
            <div style="display:flex; justify-content:space-between; font-size:11px; color:var(--text-dim); margin-top:4px">
              <span class="mono">${ms.nextMinExp ? `${ms.exp} / ${ms.nextMinExp} → ${escapeHtml(ms.nextName)}` : `${ms.exp} · Viên Mãn Thái Hư`}</span>
              ${nextStance ? `<span>Mở ${escapeHtml(nextStance.shortName)} ở ${escapeHtml(Realms.getRealmInfo(nextStance.minS).majorName)}</span>` : '<span>Đã mở toàn bộ tư thế</span>'}
            </div>
          </div>`;
      }

      if (engine.getPersonalityTraits) {
        const traits = engine.getPersonalityTraits();
        html += `
          <div class="card" style="margin-bottom:6px">
            <div class="card-title"><span class="serif" style="color:var(--accent)">🧠 Dấu Ấn Đạo Tâm (Mặc Ngọc Ghi Nhớ)</span></div>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px">
              ${traits.map((t) => `<span class="tag accent">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>`;
      }

      if (engine.getSignatureArtSlots) {
        const maxSlots = engine.getSignatureArtSlots();
        const arts = st.signatureArts || [];
        const canCraft = maxSlots > arts.length;
        html += `
          <div class="card ${canCraft ? 'highlight' : ''}" style="margin-bottom:6px">
            <div class="card-title">
              <span class="serif" style="color:var(--gold)">🌿 Công Pháp Độc Bản</span>
              <span class="tag gold mono">${arts.length} / ${maxSlots} (+${arts.length * 3}% Linh Khí)</span>
            </div>
            ${arts.map((a) => `
              <div class="log-entry milestone" style="margin-top:6px">
                <div class="log-year">${escapeHtml(a.name)} · ${escapeHtml(a.realmName)}</div>
                <div style="white-space:pre-line; font-style:italic">${escapeHtml(a.mantra)}</div>
              </div>`).join('')}
            ${canCraft ? `
              <div class="card-desc" style="margin-top:8px; margin-bottom:6px">Nhập 1 ý niệm yêu thích để cùng Mặc Ngọc khai sáng bí kíp mang tên ${escapeHtml(st.name)} (+3% linh khí vĩnh viễn):</div>
              <div style="display:flex; gap:8px">
                <input id="sigArtInput" class="field-input" maxlength="40" placeholder="VD: mưa rơi rừng trúc, kiếm ý tĩnh lặng..." />
                <button id="btnCreateSigArt" class="action-btn">Khai Sáng</button>
              </div>` : `<div class="card-desc" style="margin-top:6px">${maxSlots === 0 ? 'Đạt Luyện Khí Tầng 5 để mở khóa Công Pháp Độc Bản đầu tiên.' : 'Đột phá cảnh giới cao hơn để mở thêm ô Công Pháp Độc Bản (tối đa 5).'}</div>`}
          </div>`;
      }

      if (realm.tierId === 'chaos') {
        html += `
          <div class="card highlight" style="margin-bottom:6px">
            <div class="card-title"><span class="serif" style="color:var(--gold)">🌌 Khai Sinh Tiểu Thế Giới</span><span class="tag accent">Hồng Mông</span></div>
            <div class="card-desc" style="margin-bottom:8px">Cùng Mặc Ngọc đặt tên cho một phương thế giới sơ khai vừa nở rộ trong Tinh Hải:</div>
            <div style="display:flex; gap:8px">
              <input id="chaosWorldInput" class="field-input" maxlength="32" placeholder="Tên thế giới mới (VD: Thanh Lam Giới)..." />
              <button id="btnNameChaosWorld" class="action-btn">Khai Sinh</button>
            </div>
          </div>`;
      }

      if (st.lifeChronicles && st.lifeChronicles.length > 0) {
        html += `<div class="card" style="margin-bottom:6px"><div class="card-title" style="color:var(--gold); margin-bottom:6px">📜 Tàng Kinh Các · Thơ Kiếp Trước</div>` +
          st.lifeChronicles.slice(0, 10).map((c) => `
            <div class="log-entry ascension" style="margin-bottom:6px">
              <div class="log-year">Kiếp ${c.life} · Đỉnh cao ${escapeHtml(c.peakRealm)} (${c.age} tuổi)</div>
              <div style="white-space:pre-line; font-style:italic; margin-top:3px">${escapeHtml(c.poem)}</div>
            </div>`).join('') + `</div>`;
      }

      if (!st.daoHistory.length) {
        html += `<div class="card-desc">Đạo sử đang chờ ghi dấu mốc đầu tiên.</div>`;
      } else {
        html += st.daoHistory.slice(0, 30).map((h) => `
          <div class="log-entry milestone">
            <div class="log-year">Kiếp ${h.life} · Năm ${h.year.toLocaleString('vi-VN')} — ${escapeHtml(h.title)}</div>
            <div>${escapeHtml(h.detail)}</div>
          </div>`).join('');
      }
      el.daoHistoryList.innerHTML = html;

      document.getElementById('btnCreateSigArt')?.addEventListener('click', async () => {
        const inp = document.getElementById('sigArtInput');
        const res = await engine.createSignatureArt(inp ? inp.value : '');
        if (!res || !res.ok) showToast((res && res.msg) || 'Chưa thể khai sáng công pháp.', 3500);
        else {
          if (inp) inp.value = '';
          if (audio) audio.playTempleBell(true);
          canvasScene.pulseSpiritOrb();
          showToast(`🌿 Đã khai sáng "${res.art.name}" (+3% linh khí vĩnh viễn)!`, 4400);
          renderAll();
        }
      });

      document.getElementById('btnNameChaosWorld')?.addEventListener('click', async () => {
        const inp = document.getElementById('chaosWorldInput');
        const res = await Promise.resolve(engine.nameChaosWorld(inp ? inp.value : ''));
        if (!res || !res.ok) showToast((res && res.msg) || 'Tên thế giới không hợp lệ.');
        else {
          if (inp) inp.value = '';
          if (audio) audio.playTempleBell(true);
          showToast(`Đã khai sinh "${res.worldName}" giữa Hồng Mông Tinh Hải!`, 4000);
          renderAll();
        }
      });
    }

    function renderChat() {
      let html = engine.state.chatHistory.map((m) => `
        <div class="msg-row ${m.role === 'user' ? 'user' : 'assistant'}">
          <div class="msg-bubble">${escapeHtml(m.text)}</div>
          <div class="msg-meta">${m.role === 'assistant' ? 'Mặc Ngọc' : escapeHtml(engine.state.name)} · Năm ${m.year}</div>
        </div>`).join('');
      if (chatLoading) html += `<div class="msg-row assistant"><div class="msg-bubble" style="color:var(--text-dim); font-style:italic">Mặc Ngọc đang bấm quẻ...</div></div>`;
      el.chatMessages.innerHTML = html;
      scrollChatBottom();
    }

    function renderSanctuaryPanel() {
      const st = engine.state;
      const realm = engine.getRealm();
      const currency = realm.tier.currency;
      el.sanctuaryCurrencyTag.textContent = `${Math.floor(st.essence).toLocaleString('vi-VN')} ${currency}`;

      el.provisionsList.innerHTML = Data.PROVISIONS.map((p) => {
        const cost = engine.getProvisionCost(p.id);
        let statusTag = '';
        if (p.id === 'break_pill' && st.hasBreakPill) statusTag = '<span class="tag accent">Sẵn sàng</span>';
        if (p.id === 'substitute_puppet') statusTag = `<span class="tag gold">Đang giữ: ${st.puppets}</span>`;
        if (p.id === 'lifespan_pill' && realm.isImmortalLifespan) statusTag = `<span class="tag accent">Định Kiếp: ${st.epochPills}/3</span>`;
        const label = p.id === 'lifespan_pill' && realm.isImmortalLifespan ? 'Định Kiếp Đan' : p.name;
        const canAfford = st.essence >= cost && !(p.id === 'break_pill' && st.hasBreakPill);
        return `
          <div class="card">
            <div class="card-title">
              <span>${escapeHtml(label)} ${statusTag}</span>
              <button class="action-btn" data-prov="${escapeHtml(p.id)}" ${canAfford ? '' : 'disabled'}>${cost.toLocaleString('vi-VN')} ${escapeHtml(currency)}</button>
            </div>
            <div class="card-desc">${escapeHtml(p.desc)}</div>
          </div>`;
      }).join('');
      el.provisionsList.querySelectorAll('[data-prov]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await Promise.resolve(engine.useProvision(btn.dataset.prov));
          if (!res || !res.ok) showToast((res && res.msg) || 'Không thể dùng vật phẩm.');
          else { showToast('Đã chuẩn bị vật phẩm thành công.'); renderAll(); }
        });
      });

      el.sanctuaryList.innerHTML = Data.SANCTUARIES.map((s) => {
        const owned = st.ownedSanctuaries.includes(s.id);
        const active = st.sanctuaryId === s.id;
        const unlocked = st.s >= s.minS;
        const btnHtml = active
          ? `<button class="action-btn active" disabled>Đang ẩn cư</button>`
          : owned ? `<button class="action-btn" data-sanc="${escapeHtml(s.id)}">Dời tới</button>`
          : !unlocked ? `<button class="action-btn" disabled>Cần ${escapeHtml(Realms.getRealmInfo(s.minS).fullName)}</button>`
          : `<button class="action-btn" data-sanc="${escapeHtml(s.id)}" ${st.essence >= s.cost ? '' : 'disabled'}>${s.cost.toLocaleString('vi-VN')} ${escapeHtml(currency)}</button>`;
        return `
          <div class="card ${active ? 'highlight' : ''}">
            <div class="card-title"><span>${escapeHtml(s.name)}</span>${btnHtml}</div>
            <div class="card-desc">${escapeHtml(s.desc)}
              <div style="margin-top:5px; display:flex; gap:6px; flex-wrap:wrap">
                <span class="tag accent">×${s.qiMult} Linh khí</span>
                <span class="tag">Ẩn tức -${s.stealthPerYear}%/năm</span>
              </div>
            </div>
          </div>`;
      }).join('');
      el.sanctuaryList.querySelectorAll('[data-sanc]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await Promise.resolve(engine.selectSanctuary(btn.dataset.sanc));
          if (!res || !res.ok) showToast((res && res.msg) || 'Không thể dời động phủ.');
          else { if (audio) audio.setSanctuary(btn.dataset.sanc); showToast('Đã an tọa tại linh địa mới.'); renderAll(); }
        });
      });

      el.mindArtList.innerHTML = Data.MIND_ARTS.map((m) => {
        const owned = st.ownedMindArts.includes(m.id);
        const active = st.mindArtId === m.id;
        const unlocked = st.s >= m.minS;
        const btnHtml = active
          ? `<button class="action-btn active" disabled>Đang vận hành</button>`
          : owned ? `<button class="action-btn" data-mind="${escapeHtml(m.id)}">Tu luyện</button>`
          : !unlocked ? `<button class="action-btn" disabled>Cần ${escapeHtml(Realms.getRealmInfo(m.minS).fullName)}</button>`
          : `<button class="action-btn" data-mind="${escapeHtml(m.id)}" ${st.essence >= m.cost ? '' : 'disabled'}>${m.cost.toLocaleString('vi-VN')} ${escapeHtml(currency)}</button>`;
        return `
          <div class="card ${active ? 'highlight' : ''}">
            <div class="card-title"><span>${escapeHtml(m.name)}</span>${btnHtml}</div>
            <div class="card-desc">${escapeHtml(m.desc)}
              <div style="margin-top:5px; display:flex; gap:6px; flex-wrap:wrap">
                <span class="tag accent">×${m.qiMult} Linh khí</span>
                <span class="tag gold">+${Math.round(m.breakBonus * 100)}% Đột phá</span>
              </div>
            </div>
          </div>`;
      }).join('');
      el.mindArtList.querySelectorAll('[data-mind]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await Promise.resolve(engine.selectMindArt(btn.dataset.mind));
          if (!res || !res.ok) showToast((res && res.msg) || 'Không thể lĩnh ngộ.');
          else { showToast('Đã chuyển sang tâm pháp mới.'); renderAll(); }
        });
      });
    }

    function buildProfileHtml() {
      const st = engine.state;
      const highestInfo = Realms.getRealmInfo(st.highestS);
      const earnedNow = Realms.getReincarnationFruits(st.s);
      const fruitMultPct = Math.round((engine.getDaoFruitMult() - 1) * 100);

      let aiSectionHtml = '';
      let syncSectionHtml = '';

      if (isServerAuth) {
        const tone = st.tone === 'classic' ? 'classic' : 'friendly';
        aiSectionHtml = `
          <div class="card">
            <div class="section-heading" style="margin-bottom:6px">
              <span>Khí Linh AI (Supabase Cloud)</span>
              <span class="tag accent">Ẩn Key 100%</span>
            </div>
            <div class="card-desc" style="margin-bottom:8px">
              Khí Linh AI chạy trực tiếp qua máy chủ <strong>Supabase Edge Function</strong>. Mọi chỉ số &amp; API Key được bảo vệ hoàn toàn trên server, không truyền xuống trình duyệt.
            </div>
            <label class="field-label">Phong Cách Mặc Ngọc</label>
            <div style="display:flex; gap:8px">
              <button class="action-btn js-tone-btn ${tone === 'friendly' ? 'active' : ''}" data-tone="friendly" style="flex:1">An Nhiên Dí Dỏm</button>
              <button class="action-btn js-tone-btn ${tone === 'classic' ? 'active' : ''}" data-tone="classic" style="flex:1">Cẩu Đạo Nguyên Bản</button>
            </div>
          </div>`;
        const acc = engine.account;
        const accountCardHtml = acc
          ? `
          <div class="card highlight">
            <div class="section-heading" style="margin-bottom:6px">
              <span>🔐 Tài Khoản Máy Chủ</span>
              <span class="tag gold">@${escapeHtml(acc.username)}</span>
            </div>
            <div class="card-desc" style="margin-bottom:8px">
              Nhân vật <strong>${escapeHtml(st.name)}</strong> đã được bảo vệ bằng mật khẩu trên Supabase${acc.email ? ` (${escapeHtml(acc.email)})` : ''}. Bạn có thể đăng nhập bằng <strong>@${escapeHtml(acc.username)}</strong> trên bất kỳ điện thoại hay máy tính nào!
            </div>
            <div style="display:flex; gap:8px; margin-bottom:8px">
              <button type="button" class="action-btn js-toggle-chgpass" style="flex:1">Đổi Mật Khẩu</button>
              <button type="button" class="action-btn danger js-logout-device" style="flex:1">Đăng Xuất Máy Này</button>
            </div>
            <div class="js-chgpass-box" style="display:none; padding-top:8px; border-top:1px solid var(--border-soft)">
              <input class="field-input js-old-pass" type="password" maxlength="72" placeholder="Mật khẩu hiện tại..." style="margin-bottom:6px" />
              <input class="field-input js-new-pass" type="password" maxlength="72" placeholder="Mật khẩu mới (≥ 6 ký tự)..." style="margin-bottom:6px" />
              <button type="button" class="action-btn js-save-chgpass" style="width:100%">Cập Nhật Mật Khẩu</button>
            </div>
          </div>`
          : `
          <div class="card highlight">
            <div class="section-heading" style="margin-bottom:6px">
              <span>🔐 Tạo Tài Khoản Nhanh (Đăng Nhập Máy Khác)</span>
              <span class="tag accent">Chưa gắn</span>
            </div>
            <div class="card-desc" style="margin-bottom:8px">
              Đặt <strong>Tên đăng nhập + Mật khẩu</strong> để gắn trực tiếp vào nhân vật <strong>${escapeHtml(st.name)}</strong> (giữ nguyên 100% cảnh giới &amp; đặc quyền). Sau đó bạn đăng nhập lại trên iPhone/PC bất cứ lúc nào!
            </div>
            <input class="field-input js-acc-reg-user" type="text" maxlength="24" autocomplete="username" placeholder="Tên đăng nhập (3-24 ký tự không dấu, VD: dan99)" style="margin-bottom:6px" />
            <input class="field-input js-acc-reg-pass" type="password" maxlength="72" autocomplete="new-password" placeholder="Mật khẩu (tối thiểu 6 ký tự)" style="margin-bottom:6px" />
            <input class="field-input js-acc-reg-email" type="email" maxlength="120" autocomplete="email" placeholder="Email (không bắt buộc)" style="margin-bottom:8px" />
            <div style="display:flex; gap:8px">
              <button type="button" class="action-btn js-acc-register-btn" style="flex:2">Tạo &amp; Gắn Tài Khoản</button>
              <button type="button" class="action-btn js-toggle-switch-login" style="flex:1">Đăng Nhập</button>
            </div>
            <div class="js-switch-login-box" style="display:none; margin-top:10px; padding-top:10px; border-top:1px solid var(--border-soft)">
              <div style="font-size:11.5px; color:var(--gold); margin-bottom:6px">Đăng nhập tài khoản đã có sẵn trên Supabase:</div>
              <input class="field-input js-acc-login-user" type="text" maxlength="24" placeholder="Tên đăng nhập..." style="margin-bottom:6px" />
              <input class="field-input js-acc-login-pass" type="password" maxlength="72" placeholder="Mật khẩu..." style="margin-bottom:6px" />
              <button type="button" class="action-btn js-acc-login-btn" style="width:100%">Đăng Nhập Ngay</button>
            </div>
          </div>`;

        syncSectionHtml = accountCardHtml + `
          <div class="card">
            <div class="section-heading" style="margin-bottom:6px">
              <span>Đồng Bộ Supabase (Chống Hack 100%)</span>
              <span class="tag accent">PostgreSQL RLS</span>
            </div>
            <div class="card-desc" style="margin-bottom:8px">
              Mọi chỉ số, đồng hồ &amp; xác suất đột phá đều tính trên máy chủ <strong>Supabase PostgreSQL</strong>. Ngoài đăng nhập tài khoản, bạn vẫn có thể tạo <strong>Mã Chuyển Thiết Bị 1 lần</strong> (10 phút).
            </div>
            <button class="action-btn js-create-transfer" style="width:100%; margin-bottom:8px">Tạo Mã Chuyển Thiết Bị (10 phút)</button>
            <input class="field-input js-transfer-input mono" maxlength="24" placeholder="Nhập mã TSTD-XXXX-XXXX-XXXX từ máy cũ..." />
            <button class="action-btn js-claim-transfer" style="width:100%; margin-top:8px">Liên Kết Tài Khoản Từ Mã</button>
            <div style="display:flex; gap:8px; margin-top:8px">
              <button class="action-btn js-reinc-manual" style="flex:1">Luân Hồi (${earnedNow > 0 ? `+${earnedNow} Đạo Quả` : 'Cần Trúc Cơ'})</button>
              <button class="action-btn danger js-reset-all" style="flex:1">Khởi Lại Từ Đầu</button>
            </div>
          </div>`;
      } else {
        const cfg = engine.getPublicAIConfig();
        aiSectionHtml = `
          <div class="card">
            <div class="section-heading" style="margin-bottom:6px">
              <span>Khí Linh AI (Mặc Ngọc)</span>
              <span class="tag accent">Bảo mật Key</span>
            </div>
            <div class="card-desc" style="margin-bottom:8px">
              Mặc định chạy <strong>Chế độ Bản địa</strong>. API Key được niêm phong mã hóa, không hiển thị ngược trong DOM và truyền qua header an toàn.
            </div>
            <label class="field-label">Phong Cách Mặc Ngọc</label>
            <select class="field-select js-ai-tone">
              <option value="friendly" ${cfg.tone === 'friendly' ? 'selected' : ''}>An Nhiên Dí Dỏm (Mọi lứa tuổi)</option>
              <option value="classic" ${cfg.tone === 'classic' ? 'selected' : ''}>Cẩu Đạo Nguyên Bản</option>
            </select>
            <label class="field-label">Nguồn Trí Tuệ</label>
            <select class="field-select js-ai-provider">
              <option value="local" ${cfg.provider === 'local' ? 'selected' : ''}>Bản địa (Offline, miễn phí)</option>
              <option value="proxy" ${cfg.provider === 'proxy' ? 'selected' : ''}>Server Proxy (/api/spirit-chat)</option>
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI-Compatible API (HTTPS)</option>
            </select>
            <div class="js-key-wrap" style="display:${cfg.provider === 'gemini' || cfg.provider === 'openai' ? 'block' : 'none'}">
              <label class="field-label">API Key ${cfg.hasApiKey ? '(Đã niêm phong ✓)' : '(Chưa nhập)'}</label>
              <div style="display:flex; gap:6px">
                <input class="field-input js-ai-key" type="password" value="" autocomplete="off" placeholder="${cfg.hasApiKey ? 'Đã lưu — nhập mới để đổi Key...' : 'Dán API Key...'}" />
                ${cfg.hasApiKey ? '<button type="button" class="action-btn danger js-ai-clear-key">Xóa</button>' : ''}
              </div>
              <label class="field-label">Model</label>
              <input class="field-input js-ai-model" type="text" value="${escapeHtml(cfg.model)}" maxlength="80" placeholder="gemini-2.5-flash" />
            </div>
            <div class="js-openai-url-wrap" style="display:${cfg.provider === 'openai' ? 'block' : 'none'}">
              <label class="field-label">Base URL (HTTPS công khai)</label>
              <input class="field-input js-ai-baseurl" type="text" value="${escapeHtml(cfg.baseUrl)}" placeholder="https://api.openai.com/v1" />
            </div>
            <label style="display:flex; align-items:center; gap:8px; margin-top:10px; font-size:12px; color:var(--text-dim); cursor:pointer">
              <input type="checkbox" class="js-ai-auto" ${cfg.autoComment ? 'checked' : ''} />
              Cho phép Mặc Ngọc tự bình luận khi có biến cố
            </label>
            <div style="display:flex; gap:8px; margin-top:10px">
              <button class="action-btn js-ai-save" style="flex:2">Lưu Cấu Hình AI</button>
              <button class="action-btn js-ai-test" style="flex:1">Thử Kết Nối</button>
            </div>
          </div>`;
        syncSectionHtml = `
          <div class="card">
            <div class="section-heading" style="margin-bottom:6px">
              <span>Đồng Bộ Niêm Phong (Chống Chỉnh Sửa)</span>
              <span class="tag accent">HMAC-SHA256</span>
            </div>
            <div class="card-desc" style="margin-bottom:8px">
              Dữ liệu được mã hóa &amp; ký niêm phong <strong>TSTD2</strong>. Mọi chỉnh sửa thủ công vào file Save hoặc bộ nhớ trình duyệt sẽ bị từ chối.
            </div>
            <div style="display:flex; gap:8px; margin-bottom:8px">
              <button class="action-btn js-export-save" style="flex:1">Chép Mã Niêm Phong</button>
              <button class="action-btn js-download-save" style="flex:1">Tải File (.tstd)</button>
            </div>
            <textarea class="field-textarea js-import-text" rows="2" placeholder="Dán mã Save niêm phong TSTD2:... vào đây"></textarea>
            <div style="display:flex; gap:8px; margin-top:8px">
              <button class="action-btn js-import-save" style="flex:1">Nhập Mã TSTD2</button>
              <button class="action-btn js-upload-save" style="flex:1">Chọn File .tstd</button>
              <input type="file" class="js-upload-input" accept=".tstd,.txt" style="display:none" />
            </div>
            <div style="display:flex; gap:8px; margin-top:8px">
              <button class="action-btn js-reinc-manual" style="flex:1">Luân Hồi (${earnedNow > 0 ? `+${earnedNow} Đạo Quả` : 'Cần Trúc Cơ'})</button>
              <button class="action-btn danger js-reset-all" style="flex:1">Khởi Lại Từ Đầu</button>
            </div>
          </div>`;
      }

      return `
        <div class="card">
          <div class="section-heading" style="margin-bottom:8px">
            <span>Hồ Sơ Đạo Thân</span>
            <span class="tag gold js-founder-badge" style="cursor:pointer; user-select:none">Kiếp thứ ${st.reincarnations + 1}${st.isFounder ? ' · 👑 Tiên Phong' : ''}</span>
          </div>
          ${!st.isFounder ? `
          <div class="js-founder-unlock-box" style="display:none; margin-bottom:10px; padding:8px; border-radius:10px; background:rgba(var(--gold-rgb),0.08); border:1px dashed rgba(var(--gold-rgb),0.4)">
            <label class="field-label" style="margin-top:0">Ấn Ký Tiên Phong (Chỉ dành cho Người Chơi Đầu)</label>
            <div style="display:flex; gap:6px">
              <input class="field-input js-founder-input mono" type="password" maxlength="40" autocomplete="off" placeholder="Nhập mã bí mật..." />
              <button type="button" class="action-btn js-founder-submit">Mở Khóa</button>
            </div>
          </div>` : ''}
          <div class="stat-grid-2" style="margin-bottom:10px">
            <div class="mini-stat-box">
              <div class="lbl">Đạo Quả Luân Hồi</div>
              <div class="val mono">${st.daoFruits} (+${fruitMultPct}%)</div>
            </div>
            <div class="mini-stat-box">
              <div class="lbl">Đỉnh Cao Từng Đạt</div>
              <div class="val">${escapeHtml(highestInfo.shortName)}</div>
            </div>
          </div>
          <label class="field-label">Đạo Hiệu</label>
          <div style="display:flex; gap:8px">
            <input class="field-input js-name-input" value="${escapeHtml(st.name)}" maxlength="24" />
            <button class="action-btn js-name-save">Lưu</button>
          </div>
          <label class="field-label">Hình Thái Nhân Vật</label>
          <div style="display:flex; gap:8px">
            <button class="action-btn js-gender-btn ${st.gender === 'male' ? 'active' : ''}" data-g="male" style="flex:1">Nam Tu</button>
            <button class="action-btn js-gender-btn ${st.gender === 'female' ? 'active' : ''}" data-g="female" style="flex:1">Nữ Tu</button>
          </div>
          <label class="field-label">Giao Diện &amp; Cỡ Chữ</label>
          <div style="display:flex; gap:8px; margin-bottom:6px">
            <button class="action-btn js-theme-btn ${st.uiPrefs.theme === 'dark' ? 'active' : ''}" data-theme="dark" style="flex:1">Mặc Tối</button>
            <button class="action-btn js-theme-btn ${st.uiPrefs.theme === 'light' ? 'active' : ''}" data-theme="light" style="flex:1">Giấy Tuyên</button>
            <button class="action-btn js-font-btn ${st.uiPrefs.fontScale === 'large' ? 'active' : ''}" style="flex:1">${st.uiPrefs.fontScale === 'large' ? 'Chữ Lớn ✓' : 'Chữ Lớn'}</button>
          </div>
          ${st.isFounder ? `
          <label style="display:flex; align-items:center; gap:8px; margin-top:8px; font-size:12px; color:var(--gold); cursor:pointer; font-weight:600">
            <input type="checkbox" class="js-autobreak-chk" ${st.autoBreakMinor ? 'checked' : ''} />
            ⚡ Ấn Ký Tiên Phong: Auto Đột Phá Toàn Phần (mọi cảnh giới)
          </label>` : ''}
        </div>
        ${aiSectionHtml}
        ${syncSectionHtml}`;
    }

    function bindProfileHandlers(container) {
      const nameInput = container.querySelector('.js-name-input');
      container.querySelector('.js-name-save')?.addEventListener('click', async () => {
        await Promise.resolve(engine.setName(nameInput.value));
        showToast('Đã cập nhật Đạo Hiệu.');
      });
      container.querySelectorAll('.js-gender-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await Promise.resolve(engine.setGender(btn.dataset.g));
          showToast(btn.dataset.g === 'female' ? 'Đã chuyển sang Nữ Tu.' : 'Đã chuyển sang Nam Tu.');
          renderAll();
        });
      });
      container.querySelectorAll('.js-theme-btn').forEach((btn) => {
        btn.addEventListener('click', async () => { await Promise.resolve(engine.setUIPref({ theme: btn.dataset.theme })); renderAll(); });
      });
      container.querySelector('.js-font-btn')?.addEventListener('click', async () => {
        await Promise.resolve(engine.setUIPref({ fontScale: engine.state.uiPrefs.fontScale === 'large' ? 'normal' : 'large' }));
        renderAll();
      });
      let founderTapCount = 0;
      let founderTapTimer = null;
      const founderBadge = container.querySelector('.js-founder-badge');
      const founderBox = container.querySelector('.js-founder-unlock-box');
      founderBadge?.addEventListener('click', () => {
        if (!founderBox) return;
        founderTapCount += 1;
        if (founderTapTimer) clearTimeout(founderTapTimer);
        founderTapTimer = setTimeout(() => { founderTapCount = 0; }, 2500);
        if (founderTapCount >= 5) {
          founderTapCount = 0;
          founderBox.style.display = 'block';
          founderBox.querySelector('.js-founder-input')?.focus();
        }
      });

      container.querySelector('.js-founder-submit')?.addEventListener('click', async () => {
        const inp = container.querySelector('.js-founder-input');
        const res = await Promise.resolve(engine.unlockFounderPrivilege(inp ? inp.value : ''));
        if (!res || !res.ok) showToast((res && res.msg) || 'Mã không hợp lệ.', 3200);
        else {
          if (audio) audio.playTempleBell(true);
          showToast('👑 Đã kích hoạt Ấn Ký Tiên Phong — Auto Đột Phá Toàn Phần!', 4200);
          renderAll();
        }
      });

      container.querySelector('.js-autobreak-chk')?.addEventListener('change', async (e) => {
        const res = await Promise.resolve(engine.setAutoBreakMinor(e.target.checked));
        if (res && res.ok === false) {
          e.target.checked = false;
          showToast(res.msg || 'Chỉ dành cho Người Chơi Đầu.');
          return;
        }
        showToast(e.target.checked ? '⚡ Đã bật Auto Đột Phá Toàn Phần (Tiên Phong).' : 'Đã tạm tắt Auto Đột Phá.');
      });

      if (isServerAuth) {
        container.querySelector('.js-acc-register-btn')?.addEventListener('click', async () => {
          const u = container.querySelector('.js-acc-reg-user')?.value.trim() || '';
          const p = container.querySelector('.js-acc-reg-pass')?.value || '';
          const em = container.querySelector('.js-acc-reg-email')?.value.trim() || '';
          const res = await engine.registerAccount({ username: u, password: p, email: em });
          if (!res || !res.ok) showToast((res && res.msg) || 'Chưa tạo được tài khoản.', 3800);
          else { showToast(res.msg || 'Đã liên kết tài khoản thành công!', 4500); renderAll(); }
        });
        container.querySelector('.js-toggle-switch-login')?.addEventListener('click', () => {
          const box = container.querySelector('.js-switch-login-box');
          if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
        });
        container.querySelector('.js-acc-login-btn')?.addEventListener('click', async () => {
          const u = container.querySelector('.js-acc-login-user')?.value.trim() || '';
          const p = container.querySelector('.js-acc-login-pass')?.value || '';
          const res = await engine.loginAccount({ username: u, password: p });
          if (!res || !res.ok) showToast((res && res.msg) || 'Đăng nhập thất bại.', 3800);
          else { showToast(res.msg || 'Đăng nhập thành công!', 4200); renderAll(); }
        });
        container.querySelector('.js-toggle-chgpass')?.addEventListener('click', () => {
          const box = container.querySelector('.js-chgpass-box');
          if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
        });
        container.querySelector('.js-save-chgpass')?.addEventListener('click', async () => {
          const oldP = container.querySelector('.js-old-pass')?.value || '';
          const newP = container.querySelector('.js-new-pass')?.value || '';
          const res = await engine.changePassword({ currentPassword: oldP, newPassword: newP });
          if (!res || !res.ok) showToast((res && res.msg) || 'Đổi mật khẩu thất bại.', 3600);
          else { showToast(res.msg || 'Đã đổi mật khẩu!'); renderAll(); }
        });
        container.querySelector('.js-logout-device')?.addEventListener('click', async () => {
          if (confirm('Đăng xuất khỏi thiết bị này? (Dữ liệu vẫn an toàn trên máy chủ Supabase để đăng nhập lại bất cứ lúc nào.)')) {
            await engine.logoutLocalDevice();
            setOnboardMode('login');
            el.modalOnboarding.classList.add('open');
            showToast('Đã đăng xuất khỏi thiết bị này.');
          }
        });
        container.querySelectorAll('.js-tone-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await engine.setTone(btn.dataset.tone);
            showToast('Đã đổi phong cách Mặc Ngọc.');
            renderAll();
          });
        });
        container.querySelector('.js-create-transfer')?.addEventListener('click', async () => {
          const res = await engine.createTransferCode();
          if (!res.ok) { showToast(res.msg || 'Không tạo được mã.'); return; }
          const inp = container.querySelector('.js-transfer-input');
          if (inp) { inp.value = res.transferCode; inp.focus(); inp.select(); }
          try { if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(res.transferCode); } catch (_) {}
          showToast(`Mã chuyển thiết bị: ${res.transferCode} (hiệu lực ${res.expiresMinutes} phút)!`, 6000);
        });
        container.querySelector('.js-claim-transfer')?.addEventListener('click', async () => {
          const inp = container.querySelector('.js-transfer-input');
          const res = await engine.claimTransferCode(inp ? inp.value : '');
          if (!res.ok) showToast(res.msg || 'Mã không hợp lệ.', 3800);
          else { if (inp) inp.value = ''; showToast(res.msg || 'Đã liên kết tài khoản!'); renderAll(); }
        });
      } else {
        const toneSel = container.querySelector('.js-ai-tone');
        const provSel = container.querySelector('.js-ai-provider');
        const keyWrap = container.querySelector('.js-key-wrap');
        const keyInp = container.querySelector('.js-ai-key');
        const modInp = container.querySelector('.js-ai-model');
        const baseInp = container.querySelector('.js-ai-baseurl');
        const urlWrap = container.querySelector('.js-openai-url-wrap');
        const autoChk = container.querySelector('.js-ai-auto');

        provSel?.addEventListener('change', () => {
          const v = provSel.value;
          if (keyWrap) keyWrap.style.display = v === 'gemini' || v === 'openai' ? 'block' : 'none';
          if (urlWrap) urlWrap.style.display = v === 'openai' ? 'block' : 'none';
          if (v === 'gemini' && (!modInp.value || modInp.value.startsWith('gpt'))) modInp.value = 'gemini-2.5-flash';
          else if (v === 'openai' && modInp.value.startsWith('gemini')) modInp.value = 'gpt-4o-mini';
        });
        container.querySelector('.js-ai-clear-key')?.addEventListener('click', () => {
          engine.updateAIConfig({ clearApiKey: true });
          showToast('Đã xóa API Key khỏi thiết bị.');
          renderAll();
        });
        container.querySelector('.js-ai-save')?.addEventListener('click', () => {
          const res = engine.updateAIConfig({
            tone: toneSel.value,
            provider: provSel.value,
            apiKey: keyInp ? keyInp.value.trim() : '',
            model: modInp ? modInp.value.trim() : 'gemini-2.5-flash',
            baseUrl: baseInp ? baseInp.value.trim() : 'https://api.openai.com/v1',
            autoComment: autoChk.checked
          });
          if (!res.ok) { showToast(res.msg, 3600); return; }
          if (keyInp) keyInp.value = '';
          showToast('Đã niêm phong cấu hình Khí Linh AI!');
          renderAll();
        });
        container.querySelector('.js-ai-test')?.addEventListener('click', async () => {
          showToast('Đang kiểm tra kết nối...');
          const res = await engine.testAIConnection();
          showToast(res.msg, 3800);
        });
        container.querySelector('.js-export-save')?.addEventListener('click', async () => {
          const code = engine.exportSaveCode();
          const ta = container.querySelector('.js-import-text');
          if (ta) { ta.value = code; ta.focus(); ta.select(); }
          try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(code); showToast('Đã sao chép Mã Save niêm phong TSTD2!'); return; } } catch (_) {}
          try { document.execCommand('copy'); showToast('Đã sao chép Mã Save niêm phong TSTD2!'); } catch (_) { showToast('Đã xuất mã vào ô bên dưới.'); }
        });
        container.querySelector('.js-download-save')?.addEventListener('click', () => {
          const blob = new Blob([engine.exportSaveFile()], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'truong-sinh-tu-dao.tstd';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          showToast('Đã tải file Save niêm phong truong-sinh-tu-dao.tstd!');
        });
        container.querySelector('.js-import-save')?.addEventListener('click', () => {
          const ta = container.querySelector('.js-import-text');
          const res = engine.importSaveCode(ta ? ta.value : '');
          if (!res.ok) showToast(res.msg, 3800);
          else { if (ta) ta.value = ''; el.modalOnboarding.classList.remove('open'); showToast('Xác thực niêm phong thành công!'); renderAll(); }
        });
        const uploadInp = container.querySelector('.js-upload-input');
        container.querySelector('.js-upload-save')?.addEventListener('click', () => uploadInp?.click());
        uploadInp?.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          if (file.size > 512 * 1024) { showToast('File vượt quá 512 KB.'); e.target.value = ''; return; }
          const reader = new FileReader();
          reader.onload = () => {
            const res = engine.importSaveCode(String(reader.result || ''));
            if (!res.ok) showToast(res.msg, 3800);
            else { el.modalOnboarding.classList.remove('open'); showToast('Xác thực niêm phong thành công từ file .tstd!'); renderAll(); }
          };
          reader.readAsText(file);
          e.target.value = '';
        });
      }

      container.querySelector('.js-reinc-manual')?.addEventListener('click', () => {
        const earned = Realms.getReincarnationFruits(engine.state.s);
        if (earned <= 0) { showToast('Cần đạt tối thiểu Trúc Cơ Sơ Kỳ mới ngưng tụ được Đạo Quả!', 3400); return; }
        pendingReincIsNatural = false;
        el.reincDesc.textContent = `Chuyển thế ngay sẽ ngưng tụ +${earned} Đạo Quả vĩnh viễn và bắt đầu kiếp mới từ Luyện Khí tầng 1.`;
        el.modalReincarnate.classList.add('open');
      });

      container.querySelector('.js-reset-all')?.addEventListener('click', async () => {
        if (confirm('Xóa toàn bộ hành trình hiện tại để bắt đầu lại từ đầu?')) {
          await Promise.resolve(engine.resetAll());
          el.modalOnboarding.classList.add('open');
          renderAll();
        }
      });
    }

    function renderProfileMounts() {
      el.mobileDaoFruitTag.textContent = `${engine.state.daoFruits} Đạo Quả`;
      const activeEl = document.activeElement;
      if (activeEl && (el.desktopProfileMount.contains(activeEl) || el.mobileProfileMount.contains(activeEl)) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT')) {
        return;
      }
      const html = buildProfileHtml();
      el.desktopProfileMount.innerHTML = html;
      el.mobileProfileMount.innerHTML = html;
      bindProfileHandlers(el.desktopProfileMount);
      bindProfileHandlers(el.mobileProfileMount);
    }

    function showOfflineModal(summary) {
      const mins = Math.floor(summary.realSeconds / 60);
      const hrs = Math.floor(mins / 60);
      const timeLabel = hrs > 0 ? `${hrs} giờ ${mins % 60} phút` : `${mins} phút`;
      const capNote = summary.wasCapped ? ' (đã áp trần an toàn 7 ngày)' : '';
      const sleepNote = summary.sleepPactCompleted ? ' 🌙 Đã thưởng +15% An Giấc Dưỡng Thần!' : '';
      el.offlineTimeSub.textContent = `Bế quan ngoại tuyến ${timeLabel}${capNote} (~${Math.floor(summary.years).toLocaleString('vi-VN')} năm tu tiên).${sleepNote}`;
      el.offlineQiVal.textContent = `+${summary.qiGain.format()} ${engine.getRealm().tier.qiName}`;
      el.offlineEssenceVal.textContent = `+${summary.essenceGain.toLocaleString('vi-VN')} ${engine.getRealm().tier.currency}`;
      el.offlineSpiritMsg.textContent = AICompanion.generateLocalReply('', Object.assign(engine.getSnapshot(), { offlineYears: summary.years }), 'offline', engine.state.tone || 'friendly');
      el.modalOffline.classList.add('open');
    }

    async function renderLeaderboard() {
      if (!el.leaderboardList || !engine.getLeaderboard) return;
      el.leaderboardList.innerHTML = `<div class="card-desc">Đang thỉnh Vân Đỉnh Đạo Bảng từ biển mây Supabase...</div>`;
      const res = await engine.getLeaderboard();
      if (!res || !res.ok || !Array.isArray(res.leaderboard)) {
        el.leaderboardList.innerHTML = `<div class="card-desc">Chưa tải được Đạo Bảng. Thử bấm Làm Mới nhé.</div>`;
        return;
      }
      if (!res.leaderboard.length) {
        el.leaderboardList.innerHTML = `<div class="card-desc">Biển mây đang tĩnh lặng, chưa có đạo hữu ghi danh.</div>`;
        return;
      }
      el.leaderboardList.innerHTML = res.leaderboard.map((row) => `
        <div class="lb-row ${row.isMe ? 'is-me' : ''}">
          <div style="display:flex; align-items:center; gap:9px; min-width:0">
            <span class="lb-rank ${row.rank === 1 ? 'top1' : ''} mono">${row.rank}</span>
            <div style="min-width:0">
              <div style="font-weight:600; font-size:13px; color:${row.isMe ? 'var(--gold)' : 'var(--text)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">
                ${escapeHtml(row.name)}${row.isFounder ? ' 👑' : ''}${row.isMe ? ' (Bạn)' : ''}
              </div>
              <div style="font-size:11px; color:var(--text-dim)">${escapeHtml(row.mindStateIcon)} ${escapeHtml(row.mindStateName)} · Kiếp ${row.reincarnations + 1}</div>
            </div>
          </div>
          <span class="tag ${row.rank === 1 ? 'gold' : 'accent'}" style="flex-shrink:0">${escapeHtml(row.realmName)}</span>
        </div>`).join('');
    }

    function renderAll() {
      renderTick();
      renderEncounter();
      renderWorldLogs();
      renderMemories();
      renderDaoHistory();
      renderChat();
      renderSanctuaryPanel();
      renderProfileMounts();
    }

    engine.on((evt, payload) => {
      if (evt === 'tick') renderTick();
      else if (evt === 'state') {
        applyUIPrefs(engine.state.uiPrefs);
        if (!engine.state.initialized) el.modalOnboarding.classList.add('open');
        else el.modalOnboarding.classList.remove('open');
        renderAll();
      } else if (evt === 'ui_prefs') applyUIPrefs(payload);
      else if (evt === 'log') renderWorldLogs();
      else if (evt === 'encounter') {
        renderEncounter();
        if (window.innerWidth < 1024 && currentMobileTab !== 'world') el.navBadgeWorld.style.display = 'block';
      } else if (evt === 'exposure_incident') { canvasScene.triggerDangerScan(); if (audio) audio.playWarning(); }
      else if (evt === 'focus_complete') { if (audio) audio.playTempleBell(true); showToast('Hoàn thành Bế Quan Tập Trung!', 3600); }
      else if (evt === 'chat') {
        renderChat();
        if (payload && payload.role === 'assistant') {
          canvasScene.pulseSpiritOrb();
          if (window.innerWidth < 1024 && currentMobileTab !== 'chat') el.navBadgeChat.style.display = 'block';
        }
      } else if (evt === 'chat_loading') { chatLoading = !!payload; el.btnChatSend.disabled = chatLoading; renderChat(); }
      else if (evt === 'offline_return' && payload) showOfflineModal(payload);
      else if (evt === 'lifespan_ended') {
        pendingReincIsNatural = true;
        const earned = Realms.getReincarnationFruits(engine.state.s);
        el.reincDesc.textContent = earned > 0
          ? `Thọ nguyên ${engine.getMaxLifespan()} năm đã hết. Mặc Ngọc sẽ giữ +${earned} Đạo Quả dẫn ngươi sang kiếp mới!`
          : `Thọ nguyên ${engine.getMaxLifespan()} năm đã hết. Mặc Ngọc sẽ chuẩn bị Phá Cảnh Đan & 110 Linh Thạch cho kiếp mới!`;
        el.modalReincarnate.classList.add('open');
      } else if (evt === 'mood_change' && payload) {
        canvasScene.setMood(payload);
        if (audio) audio.setMood(payload);
      } else if (evt === 'soundscape_change' && payload) {
        applySoundscapeUI(payload, payload !== 'silence');
      } else if (evt === 'tamper_detected' && payload) {
        if (audio) audio.playWarning();
        showToast(payload.msg || 'Phát hiện can thiệp dữ liệu trái phép!', 4500);
      } else if (evt === 'tab_locked') {
        el.modalTabLock?.classList.add('open');
      }
    });

    Promise.resolve(engine.start()).then(() => {
      applyUIPrefs(engine.state.uiPrefs);
      updateAudioIcons();
      canvasScene.setTier(engine.getRealm().tierId);
      canvasScene.setArtwork(Realms.getArtPath(engine.state.gender, engine.getRealm().tierId));
      if (audio) {
        audio.setSanctuary(engine.state.sanctuaryId);
        if (engine.state.soundscape && engine.state.soundscape !== 'auto') audio.setSoundscape(engine.state.soundscape, false);
      }
      if (!engine.state.initialized) el.modalOnboarding.classList.add('open');
      else if (engine.offlineSummary) showOfflineModal(engine.offlineSummary);
      renderAll();
    });

    // ── PWA Install (Android Chrome 1-tap + iPhone Safari guide) & Offline SW ──
    let deferredPwaPrompt = null;
    const btnPwaInstall = document.getElementById('btnPwaInstall');
    const isStandaloneApp = () =>
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    if (btnPwaInstall && isStandaloneApp()) btnPwaInstall.style.display = 'none';
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      if (btnPwaInstall) {
        btnPwaInstall.style.display = '';
        btnPwaInstall.title = '📲 Cài App Trường Sinh Tu Đạo 2 ngay!';
      }
    });
    window.addEventListener('appinstalled', () => {
      deferredPwaPrompt = null;
      if (btnPwaInstall) btnPwaInstall.style.display = 'none';
      showToast('📲 Đã cài Trường Sinh Tu Đạo 2 ra Màn hình chính — hỗ trợ chơi offline!', 4000);
    });
    if (btnPwaInstall) {
      btnPwaInstall.addEventListener('click', async () => {
        if (isStandaloneApp()) {
          showToast('✓ Bạn đang chơi ở chế độ App toàn màn hình rồi!', 3000);
          return;
        }
        if (deferredPwaPrompt) {
          try {
            deferredPwaPrompt.prompt();
            const res = await deferredPwaPrompt.userChoice;
            if (res && res.outcome === 'accepted') {
              showToast('📲 Đang cài Trường Sinh Tu Đạo 2 ra Màn hình chính…', 3500);
            }
            deferredPwaPrompt = null;
            return;
          } catch (_) {}
        }
        const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent || '');
        showToast(
          isIOS
            ? '📱 Trên iPhone/iPad (Safari): bấm nút Chia sẻ (⬆) ở thanh dưới → chọn "Thêm vào Màn hình chính" để cài App chơi offline!'
            : '📲 Trên Chrome/Android: bấm menu (⋮) góc trên phải → chọn "Cài đặt ứng dụng / Thêm vào Màn hình chính" để chơi như App!',
          5500
        );
      });
    }

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
})(window);
