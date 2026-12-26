/**
 * Infinite Realm System v2 for "Trường Sinh Tu Đạo"
 *
 * - Nhân giới: Luyện Khí (13 tầng) → Trúc Cơ → Kết Đan → Nguyên Anh → Hóa Thần
 * - Linh giới: Luyện Hư → Hợp Thể → Đại Thừa → Độ Kiếp
 * - Tiên giới: Chân Tiên → Huyền Tiên → Kim Tiên → Thái Ất Ngọc Tiên → Đại La → Chuẩn Thánh → Thánh Nhân → Hỗn Nguyên → Đạo Tổ
 * - Sau Đạo Tổ: "Hồng Mông cảnh thứ 1, 2, 3…", vô hạn
 *
 * Index s (0-based):
 * - s < 13: Luyện Khí tầng s + 1
 * - s >= 13: m = floor((s - 13) / 4) + 1, k = (s - 13) % 4
 * Required Qi for step s: 30 * 1.55^s
 *
 * v2 Balanced Pacing:
 * - Natural base Qi intake counter-balances the expected Sanctuary × MindArt progression curve,
 *   ensuring upgrading Sanctuaries & Mind Arts always feels genuinely rewarding (~1.3x-1.8x boost)
 *   while keeping meditation serene across infinite realms (35-90s in Luyện Khí, 1.5-4 min at higher realms)
 *   and NEVER degenerating into a <1s clicker spam loop.
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});
  const { BigNum } = TSTD;

  const STAGES = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Viên mãn'];

  // 1-indexed major realms starting at Trúc Cơ (m = 1)
  const MAJOR_REALMS = [
    null, // m = 0 reserved for Luyện Khí
    // Nhân giới (m = 1..4)
    { name: 'Trúc Cơ', tier: 'mortal', lifespan: 300 },
    { name: 'Kết Đan', tier: 'mortal', lifespan: 600 },
    { name: 'Nguyên Anh', tier: 'mortal', lifespan: 1200 },
    { name: 'Hóa Thần', tier: 'mortal', lifespan: 3000 },
    // Linh giới (m = 5..8)
    { name: 'Luyện Hư', tier: 'spirit', lifespan: 10000 },
    { name: 'Hợp Thể', tier: 'spirit', lifespan: 30000 },
    { name: 'Đại Thừa', tier: 'spirit', lifespan: 80000 },
    { name: 'Độ Kiếp', tier: 'spirit', lifespan: 200000 },
    // Tiên giới (m = 9..17) — Dữ Thiên Đồng Thọ (chu kỳ Kỷ Nguyên Kiếp)
    { name: 'Chân Tiên', tier: 'immortal', lifespan: null },
    { name: 'Huyền Tiên', tier: 'immortal', lifespan: null },
    { name: 'Kim Tiên', tier: 'immortal', lifespan: null },
    { name: 'Thái Ất Ngọc Tiên', tier: 'immortal', lifespan: null },
    { name: 'Đại La', tier: 'immortal', lifespan: null },
    { name: 'Chuẩn Thánh', tier: 'immortal', lifespan: null },
    { name: 'Thánh Nhân', tier: 'immortal', lifespan: null },
    { name: 'Hỗn Nguyên', tier: 'immortal', lifespan: null },
    { name: 'Đạo Tổ', tier: 'immortal', lifespan: null }
  ];

  const TIER_INFO = {
    mortal: {
      id: 'mortal',
      rank: 0,
      name: 'Nhân Giới',
      qiName: 'Linh Khí',
      currency: 'Linh Thạch',
      accent: '#5fd0aa',
      secondary: '#d8c28a',
      spiritColor: '#6ef0c4',
      desc: 'Phàm trần vạn dặm, linh khí mỏng manh, ẩn mình tu tâm.'
    },
    spirit: {
      id: 'spirit',
      rank: 1,
      name: 'Linh Giới',
      qiName: 'Chân Nguyên',
      currency: 'Linh Tinh',
      accent: '#6cc2f5',
      secondary: '#c8dff5',
      spiritColor: '#8ce2ff',
      desc: 'Linh sơn ngàn trượng, vạn tộc tranh phong, thiên địa rộng lớn.'
    },
    immortal: {
      id: 'immortal',
      rank: 2,
      name: 'Tiên Giới',
      qiName: 'Tiên Khí',
      currency: 'Tiên Ngọc',
      accent: '#f0c869',
      secondary: '#fff0c4',
      spiritColor: '#ffe38f',
      desc: 'Cửu thiên vân hải, dữ thiên đồng thọ, trấn áp Kỷ Nguyên Kiếp.'
    },
    chaos: {
      id: 'chaos',
      rank: 3,
      name: 'Hồng Mông',
      qiName: 'Hồng Mông Tử Khí',
      currency: 'Hồng Mông Khí',
      accent: '#c792ff',
      secondary: '#f5d284',
      spiritColor: '#e2b8ff',
      desc: 'Siêu thoát đại đạo, vô tướng vô cùng, hít thở nuốt tinh hà.'
    }
  };

  /**
   * Expected sanctuary × mindArt baseline multiplier curve by step s.
   * Stays slightly below max unlocked gear (~0.78x) so upgrading always feels impactful,
   * while preventing exponential multiplier collapse in late realms.
   */
  const POWER_ANCHORS = [
    [0, 1.0],
    [6, 1.15],
    [8, 1.6],
    [13, 2.3],
    [17, 3.2],
    [21, 4.6],
    [29, 9.5],
    [37, 14.5],
    [45, 34.0],
    [61, 56.0],
    [65, 92.0],
    [81, 260.0],
    [95, 310.0]
  ];

  function getExpectedPower(s) {
    const step = Math.max(0, Math.floor(Number(s) || 0));
    if (step <= POWER_ANCHORS[0][0]) return POWER_ANCHORS[0][1];
    const last = POWER_ANCHORS[POWER_ANCHORS.length - 1];
    if (step >= last[0]) return last[1];
    for (let i = 0; i < POWER_ANCHORS.length - 1; i++) {
      const [s0, p0] = POWER_ANCHORS[i];
      const [s1, p1] = POWER_ANCHORS[i + 1];
      if (step >= s0 && step <= s1) {
        const t = (step - s0) / (s1 - s0);
        // Log interpolation for smooth exponential curve
        return p0 * Math.pow(p1 / p0, t);
      }
    }
    return 1.0;
  }

  /**
   * Target calm meditation seconds per stage (with tier-appropriate setup, before Dao Fruits/stance):
   * - Luyện Khí (s=0..12): 36s -> 90s
   * - Trúc Cơ..Hóa Thần (s=13..28): 95s -> 185s (~1.6 - 3.1 min)
   * - Linh Giới (s=29..44): 190s -> 245s (~3.2 - 4.1 min)
   * - Tiên Giới & Hồng Mông (s>=45): 250s -> ~340s (asymptotic calm curve)
   */
  function getTargetStageSeconds(s) {
    const step = Math.max(0, Math.floor(Number(s) || 0));
    if (step < 13) {
      return 36 + step * 4.5;
    }
    if (step < 29) {
      return 95 + (step - 13) * 5.6;
    }
    if (step < 45) {
      return 190 + (step - 29) * 3.5;
    }
    return 250 + Math.log1p(step - 45) * 32;
  }

  /**
   * Decode step index s into full realm metadata.
   */
  function getRealmInfo(s) {
    const step = Math.max(0, Math.floor(Number(s) || 0));
    const requiredQi = BigNum.pow(1.55, step).mul(30);

    if (step < 13) {
      const floor = step + 1;
      const tier = TIER_INFO.mortal;
      return {
        s: step,
        m: 0,
        k: step,
        tierId: 'mortal',
        tierName: tier.name,
        tier,
        majorName: 'Luyện Khí',
        stageName: `Tầng ${floor}`,
        fullName: `Luyện Khí Tầng ${floor}`,
        shortName: `Luyện Khí ${floor}`,
        lifespan: 100 + Math.floor((floor / 13) * 50), // 103 -> 150 năm
        isImmortalLifespan: false,
        requiredQi,
        isMajorBreakthrough: step === 12,
        isAscension: false,
        ascensionTarget: null,
        baseBreakChance: step === 12 ? 0.68 : 0.92
      };
    }

    const m = Math.floor((step - 13) / 4) + 1;
    const k = (step - 13) % 4;
    const stageName = STAGES[k];

    let majorName;
    let tierId;
    let lifespan;

    if (m < MAJOR_REALMS.length) {
      const entry = MAJOR_REALMS[m];
      majorName = entry.name;
      tierId = entry.tier;
      lifespan = entry.lifespan;
    } else {
      const hongMongIndex = m - 17;
      majorName = `Hồng Mông cảnh thứ ${hongMongIndex}`;
      tierId = 'chaos';
      lifespan = null;
    }

    const tier = TIER_INFO[tierId];
    const isMajorBreakthrough = k === 3;
    let isAscension = false;
    let ascensionTarget = null;

    if (isMajorBreakthrough) {
      if (m === 4) {
        isAscension = true;
        ascensionTarget = 'Linh Giới';
      } else if (m === 8) {
        isAscension = true;
        ascensionTarget = 'Tiên Giới';
      } else if (m === 17) {
        isAscension = true;
        ascensionTarget = 'Hồng Mông Cảnh';
      }
    }

    let baseBreakChance = 0.88;
    if (isAscension) baseBreakChance = 0.56;
    else if (isMajorBreakthrough) baseBreakChance = 0.66;

    return {
      s: step,
      m,
      k,
      tierId,
      tierName: tier.name,
      tier,
      majorName,
      stageName,
      fullName: `${majorName} · ${stageName}`,
      shortName: `${majorName} (${stageName})`,
      lifespan,
      isImmortalLifespan: lifespan === null,
      requiredQi,
      isMajorBreakthrough,
      isAscension,
      ascensionTarget,
      baseBreakChance
    };
  }

  /**
   * Natural meridian Qi intake per second for step s (before Sanctuary/MindArt/Stance/DaoFruit multipliers).
   */
  function getNaturalBaseQiPerSec(s) {
    const step = Math.max(0, Math.floor(Number(s) || 0));
    const req = BigNum.pow(1.55, step).mul(30);
    const targetSec = getTargetStageSeconds(step);
    const expectedPow = getExpectedPower(step);
    return req.div(targetSec * expectedPow);
  }

  /**
   * Unified economy scale factor for Essence income & Provision costs at step s.
   */
  function getEconomyScale(s) {
    const step = Math.max(0, Math.floor(Number(s) || 0));
    return Math.pow(1.072, Math.min(step, 85)) * (1 + Math.max(0, step - 85) * 0.05);
  }

  /**
   * Calculate Dao Fruits earned upon reincarnation from step s.
   * Requires at least Trúc Cơ Sơ Kỳ (s >= 13) to prevent early-game exploit farming.
   */
  function getReincarnationFruits(s) {
    const step = Math.max(0, Math.floor(Number(s) || 0));
    if (step < 13) return 0;
    return Math.max(1, Math.floor((step - 9) / 4));
  }

  function getArtPath(gender, tierId) {
    if (tierId === 'chaos') {
      return 'assets/art/chaos_formless.jpg';
    }
    const g = gender === 'female' ? 'female' : 'male';
    return `assets/art/${g}_${tierId}.jpg`;
  }

  const freeze = TSTD.Security ? TSTD.Security.deepFreeze : Object.freeze;
  freeze(STAGES);
  freeze(MAJOR_REALMS);
  freeze(TIER_INFO);
  freeze(POWER_ANCHORS);

  TSTD.Realms = freeze({
    STAGES,
    TIER_INFO,
    getRealmInfo,
    getNaturalBaseQiPerSec,
    getExpectedPower,
    getTargetStageSeconds,
    getEconomyScale,
    getReincarnationFruits,
    getArtPath
  });
})(window);
