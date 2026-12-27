/**
 * Content & World Lore Data v2 for "Trường Sinh Tu Đạo"
 * - Refined poetic, family-friendly Xianxia tone suitable for all ages (mọi lứa tuổi).
 * - 64+ World Chronicle entries across 4 tiers (anti-repeat).
 * - 20 Tier-scoped Encounters (never shows Mortal street events when in Immortal/Chaos realms).
 * - 8 Chapters of Mặc Ngọc's Awakening Memories unlocked by realm milestones.
 * - 3 Meditation Stances (Quy Tức / Bình Tâm / Tụ Linh) & Focus Pomodoro Presets.
 * - Beginner Xianxia Glossary for newcomers of all ages.
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});

  // 6 Tư Thế Hấp Thụ & Tu Tâm — mở khóa dần theo cảnh giới
  const STANCES = [
    {
      id: 'stealth',
      name: 'Quy Tức Ẩn Mình',
      shortName: 'Quy Tức',
      minS: 0,
      qiMult: 0.85,
      essenceMult: 1.0,
      stealthMult: 2.2,
      exposurePerYear: 0,
      breakBonus: 0.05,
      mindRate: 1.4,
      requiresCalm: false,
      desc: 'Thu liễm hơi thở sâu như thần quy ngủ đông. Linh khí chậm nhẹ nhưng xóa Độ Bộc Lộ cực nhanh và tăng +5% độ vững khi tiến cảnh.'
    },
    {
      id: 'balanced',
      name: 'Bình Tâm Đả Tọa',
      shortName: 'Bình Tâm',
      minS: 0,
      qiMult: 1.0,
      essenceMult: 1.0,
      stealthMult: 1.0,
      exposurePerYear: 0,
      breakBonus: 0,
      mindRate: 1.2,
      requiresCalm: false,
      desc: 'Thuận theo tự nhiên, nhịp thở hài hòa cùng thiên địa. Cân bằng ổn định giữa hấp thu linh khí và giữ ẩn tức.'
    },
    {
      id: 'surge',
      name: 'Thôn Thiên Tụ Linh',
      shortName: 'Tụ Linh',
      minS: 0,
      qiMult: 1.6,
      essenceMult: 1.0,
      stealthMult: 0,
      exposurePerYear: 4.0,
      breakBonus: -0.04,
      mindRate: 0.2,
      requiresCalm: false,
      desc: 'Mở rộng kinh mạch hút linh khí mạnh mẽ (+60% tốc độ), nhưng khí tức tỏa sáng khiến Độ Bộc Lộ tăng +4%/năm.'
    },
    {
      id: 'stillwater',
      name: 'Tĩnh Thủy Tụ Nguyên',
      shortName: '🌊 Tĩnh Thủy',
      minS: 13,
      qiMult: 0.92,
      essenceMult: 1.45,
      stealthMult: 1.3,
      exposurePerYear: 0,
      breakBonus: 0.03,
      mindRate: 1.6,
      requiresCalm: false,
      desc: 'Mở từ Trúc Cơ: tâm lặng như mặt hồ thu nạp địa mạch, tăng ×1,45 tài nguyên linh địa, vẫn bồi đắp Tâm Cảnh và hạ Độ Bộc Lộ.'
    },
    {
      id: 'mind_nourish',
      name: 'Ngưng Thần Dưỡng Tâm',
      shortName: '🪷 Dưỡng Tâm',
      minS: 17,
      qiMult: 0.8,
      essenceMult: 1.0,
      stealthMult: 1.5,
      exposurePerYear: 0,
      breakBonus: 0.12,
      mindRate: 2.2,
      requiresCalm: false,
      desc: 'Mở từ Kết Đan: chuyên tu tâm nén vững Đạo Cơ (+12% tỉ lệ tiến cảnh, bồi đắp Tâm Cảnh cực nhanh và hạ Độ Bộc Lộ ×1,5).'
    },
    {
      id: 'unity',
      name: 'Thiên Nhân Hợp Nhất',
      shortName: '🌌 Hợp Nhất',
      minS: 29,
      qiMult: 1.35,
      essenceMult: 1.25,
      stealthMult: 1.1,
      exposurePerYear: 0,
      breakBonus: 0.06,
      mindRate: 2.0,
      requiresCalm: true,
      desc: 'Mở từ Linh Giới (Luyện Hư): ×1,35 Linh Khí, ×1,25 Tài nguyên, +6% tiến cảnh & tự hạ Độ Bộc Lộ khi giữ Tâm Như Chỉ Thủy (Lộ ≤ 20%).'
    }
  ];

  // 5 Bậc Tâm Cảnh (Tu Tâm song song Hấp Thụ Linh Khí)
  const MIND_STATES = [
    { level: 0, id: 'so_tam', name: 'Sơ Tâm', icon: '🌱', minExp: 0, qiBonus: 0, breakBonus: 0, desc: 'Mới bước vào đạo lộ, đang tập giữ nhịp thở đều đặn.' },
    { level: 1, id: 'chi_thuy', name: 'Chỉ Thủy', icon: '🌊', minExp: 60, qiBonus: 0.05, breakBonus: 0.02, desc: 'Tâm lặng như nước trong (+5% Linh Khí, +2% Tiến cảnh).' },
    { level: 2, id: 'minh_kinh', name: 'Minh Kính', icon: '🪞', minExp: 200, qiBonus: 0.1, breakBonus: 0.04, desc: 'Đạo tâm sáng như gương cổ (+10% Linh Khí, +4% Tiến cảnh).' },
    { level: 3, id: 'vo_tran', name: 'Vô Trần', icon: '✨', minExp: 520, qiBonus: 0.15, breakBonus: 0.06, desc: 'Không nhiễm bụi trần (+15% Linh Khí, +6% Tiến cảnh).' },
    { level: 4, id: 'thai_hu', name: 'Thái Hư', icon: '🌌', minExp: 1200, qiBonus: 0.2, breakBonus: 0.08, desc: 'Tâm hòa cùng hư không vĩnh hằng (+20% Linh Khí, +8% Tiến cảnh).' }
  ];

  // Chế độ Bế Quan Tập Trung (Pomodoro Tu Tiên cho học sinh, sinh viên, dân văn phòng)
  const FOCUS_PRESETS = [
    { id: 'focus_15', minutes: 15, label: '15 phút · Tiểu Định', qiPctReward: 0.25, essenceYears: 5 },
    { id: 'focus_25', minutes: 25, label: '25 phút · Tĩnh Tâm', qiPctReward: 0.45, essenceYears: 10 },
    { id: 'focus_45', minutes: 45, label: '45 phút · Đại Định', qiPctReward: 0.85, essenceYears: 20 }
  ];

  // Nơi Ẩn Cư (Linh Địa) — mỗi nơi có hiệu ứng môi trường Canvas & âm thanh riêng
  const SANCTUARIES = [
    {
      id: 'hut',
      name: 'Túp Lều Chân Núi',
      tier: 'mortal',
      minS: 0,
      cost: 0,
      qiMult: 1.0,
      stealthPerYear: 1.5,
      weather: 'fireflies',
      desc: 'Góc núi thanh vắng dưới tán tùng cổ, ít người qua lại, thích hợp để bắt đầu tập hít thở linh khí.'
    },
    {
      id: 'cave',
      name: 'Thâm Sơn Cổ Động',
      tier: 'mortal',
      minS: 6,
      cost: 120,
      qiMult: 1.45,
      stealthPerYear: 2.3,
      weather: 'mist',
      desc: 'Động đá khuất sau màn sương thác nước, đặt thêm phiến đá che cửa là tách biệt hẳn ồn ào thế tục.'
    },
    {
      id: 'valley',
      name: 'U Cốc Linh Tuyền',
      tier: 'mortal',
      minS: 13,
      cost: 480,
      qiMult: 2.1,
      stealthPerYear: 3.1,
      weather: 'water_motes',
      desc: 'Thung lũng ẩn mật có mạch suối linh khí êm đềm, rất hợp cho tu sĩ Trúc Cơ nén vững đạo cơ.'
    },
    {
      id: 'hidden_grove',
      name: 'Tĩnh Tâm Trúc Lâm',
      tier: 'mortal',
      minS: 21,
      cost: 1800,
      qiMult: 3.0,
      stealthPerYear: 4.1,
      weather: 'bamboo_leaves',
      desc: 'Rừng trúc mờ sương tự sinh mê trận thiên nhiên, gió thổi lá rơi êm ả, Nguyên Anh khó lòng dò xét.'
    },
    {
      id: 'spirit_peak',
      name: 'Vân Đỉnh Linh Sơn',
      tier: 'spirit',
      minS: 29,
      cost: 6500,
      qiMult: 4.4,
      stealthPerYear: 5.0,
      weather: 'cloud_snow',
      desc: 'Vách núi cheo leo trên tầng mây Linh Giới, linh khí cuộn xoáy trong trẻo nhưng hiếm ai đặt chân tới.'
    },
    {
      id: 'secret_grotto',
      name: 'Thất Tinh Ẩn Phủ',
      tier: 'spirit',
      minS: 37,
      cost: 24000,
      qiMult: 6.5,
      stealthPerYear: 6.2,
      weather: 'starlight',
      desc: 'Động thiên cổ xưa bị quên lãng giữa tầng mây, che giấu thiên cơ cực tốt trước khi độ đại kiếp.'
    },
    {
      id: 'immortal_isle',
      name: 'Phù Không Tiên Đảo',
      tier: 'immortal',
      minS: 45,
      cost: 90000,
      qiMult: 10.0,
      stealthPerYear: 7.5,
      weather: 'gold_dust',
      desc: 'Hòn đảo mây trôi dạt ngoài rìa Tiên Giới, tránh xa mọi tranh danh đoạt lợi nơi tiên triều.'
    },
    {
      id: 'void_pavilion',
      name: 'Thái Sơ Tĩnh Điện',
      tier: 'immortal',
      minS: 61,
      cost: 350000,
      qiMult: 16.0,
      stealthPerYear: 9.0,
      weather: 'gold_dust',
      desc: 'Cổ điện thanh tịnh giữa biển mây kim quang, trăm vạn năm không một bóng khách quấy rầy.'
    },
    {
      id: 'chaos_sea',
      name: 'Hồng Mông Tinh Hải',
      tier: 'chaos',
      minS: 81,
      cost: 1200000,
      qiMult: 28.0,
      stealthPerYear: 12.0,
      weather: 'nebula',
      desc: 'Giữa dòng tinh vân sơ khai vô biên, nhân quả khó chạm, mỗi nhịp thở hòa làm một với đại đạo.'
    }
  ];

  // Tâm Pháp Nhập Định
  const MIND_ARTS = [
    {
      id: 'quy_tuc',
      name: 'Quy Tức Tĩnh Tâm Quyết',
      minS: 0,
      cost: 0,
      qiMult: 1.0,
      breakBonus: 0.02,
      desc: 'Học theo thần quy điều hòa hơi thở dưỡng sinh, linh khí ôn hòa thuần khiết, rất khó bị phát giác.'
    },
    {
      id: 'kho_moc',
      name: 'Khô Mộc Trường Sinh Công',
      minS: 8,
      cost: 180,
      qiMult: 1.38,
      breakBonus: 0.05,
      desc: 'Ngoài như cành tùng tĩnh lặng, trong sinh cơ dồi dào, giữ vững đạo tâm qua hàng trăm năm.'
    },
    {
      id: 'an_thien',
      name: 'Ẩn Thiên Dưỡng Khí Lục',
      minS: 17,
      cost: 950,
      qiMult: 1.95,
      breakBonus: 0.08,
      desc: 'Thu liễm toàn bộ khí tức Kết Đan về như người thường, cao nhân lướt qua cũng mỉm cười bỏ qua.'
    },
    {
      id: 'thai_hu',
      name: 'Thái Hư Quy Nguyên Điển',
      minS: 29,
      cost: 5200,
      qiMult: 2.9,
      breakBonus: 0.1,
      desc: 'Tâm pháp Linh Giới lấy tĩnh chế động, tự động hóa giải tạp niệm khi bế quan dài hạn.'
    },
    {
      id: 'bat_dong',
      name: 'Bất Động Tiên Tâm Kinh',
      minS: 45,
      cost: 42000,
      qiMult: 4.6,
      breakBonus: 0.12,
      desc: 'Tiên triều đổi chủ mặc người, một thân tiên khí chỉ thu vào đan điền không phô trương.'
    },
    {
      id: 'hon_nguyen',
      name: 'Hỗn Nguyên Vô Lượng Thư',
      minS: 65,
      cost: 280000,
      qiMult: 7.5,
      breakBonus: 0.14,
      desc: 'Đạo vận tự xoay trong đan điền, nhìn vạn kiếp trôi qua nhẹ nhàng như mây khói.'
    },
    {
      id: 'hong_mong_kinh',
      name: 'Hồng Mông Vô Tướng Kinh',
      minS: 81,
      cost: 1500000,
      qiMult: 12.5,
      breakBonus: 0.16,
      desc: 'Vô tướng, vô niệm, vô biên — mỗi nhịp thở là một kỷ nguyên bình yên luân chuyển.'
    }
  ];

  // Đan Dược & Pháp Bảo Bảo Mệnh
  const PROVISIONS = [
    {
      id: 'stealth_talisman',
      name: 'Ẩn Tức Phù',
      baseCost: 42,
      desc: 'Hòa tan khí tức vào núi đá, giảm ngay 28% Độ Bộc Lộ để giữ tâm cảnh "Tâm Như Chỉ Thủy".'
    },
    {
      id: 'break_pill',
      name: 'Phá Cảnh Đan',
      baseCost: 80,
      desc: 'Dùng trước khi đột phá: cộng thẳng +18% tỉ lệ thành công cho lần đột phá kế tiếp.'
    },
    {
      id: 'lifespan_pill',
      name: 'Dưỡng Thọ Đan',
      immortalName: 'Định Kiếp Đan',
      baseCost: 105,
      desc: 'Bồi bổ sinh cơ: tăng +40 năm Thọ Nguyên.',
      immortalDesc: 'Trấn áp thiên cơ: giảm ngay 35% tiến độ Kỷ Nguyên Kiếp và cộng +12% tỉ lệ vượt kiếp kế tiếp.'
    },
    {
      id: 'substitute_puppet',
      name: 'Thế Thân Khôi Lỗi',
      baseCost: 210,
      desc: 'Bảo vật hộ thân tối thượng: tự động gánh thay 1 lần đột phá đại cảnh giới thất bại, tử kiếp Kỳ Ngộ hoặc Họa Tầm Cửa Động.'
    }
  ];

  // 8 Chương Ký Ức Mặc Ngọc (mở khóa dần theo cột mốc cảnh giới)
  const SPIRIT_MEMORIES = [
    {
      id: 'mem_1',
      minS: 0,
      chapter: 'Chương I · Gặp Gỡ Chân Núi',
      realmLabel: 'Luyện Khí Tầng 1',
      text: 'Miếng ngọc bội đen sẫm tưởng chừng vô tri bỗng tỏa ánh xanh dịu bên vai ngươi. Bên trong vang lên giọng nói điềm tĩnh: "Ta là Mặc Ngọc. Kẻ nóng vội thường chóng mệt; nếu ngươi chịu ngồi yên hít thở, ta sẽ đi cùng ngươi thật lâu."'
    },
    {
      id: 'mem_2',
      minS: 13,
      chapter: 'Chương II · Bài Học Trăm Năm Trước',
      realmLabel: 'Trúc Cơ Sơ Kỳ',
      text: 'Khi ngươi trúc thành đạo cơ, Mặc Ngọc khẽ thở dài: "Chủ nhân trước của ta thiên tư hơn người gấp mười, nhưng đi đâu cũng muốn tranh nhất nhì. Chưa đầy hai trăm năm đã gặp họa lớn. Từ đó ta hiểu: bình an mới là thần thông lớn nhất."'
    },
    {
      id: 'mem_3',
      minS: 21,
      chapter: 'Chương III · Đạo Tâm Như Nước',
      realmLabel: 'Nguyên Anh Sơ Kỳ',
      text: 'Ánh ngọc trên vai ngươi sáng trong như giọt sương mai: "Ngươi biết vì sao ta thích ở cạnh ngươi không? Vì khi thiên hạ ồn ào tranh bảo, ngươi vẫn đủ bình tĩnh pha trà ngắm mây. Tâm tĩnh được thế này, ngàn năm cũng không lạc lối."'
    },
    {
      id: 'mem_4',
      minS: 25,
      chapter: 'Chương IV · Khe Nứt Tinh Không',
      realmLabel: 'Hóa Thần Sơ Kỳ',
      text: 'Một vết rạn nhỏ trên mặt cổ ngọc tự liền lại. Mặc Ngọc thoáng trầm ngâm: "Linh khí Nhân Giới đã chạm trần rồi. Trong ký ức mờ ảo của ta, phía trên tầng mây xanh kia có một mảnh trời rộng gấp vạn lần — nơi ta từng rơi xuống."'
    },
    {
      id: 'mem_5',
      minS: 29,
      chapter: 'Chương V · Dấu Xưa Linh Giới',
      realmLabel: 'Luyện Hư Sơ Kỳ',
      text: 'Vừa đặt chân lên mây Linh Giới, cổ ngọc bỗng ngân lên một tiếng trong vắt. "À, ta nhớ ra mùi gió này rồi! Xưa kia ta từng theo một vị lão tiên sinh thích trồng trúc nơi vân đỉnh — ông ấy cũng ghét ồn ào y hệt ngươi vậy."'
    },
    {
      id: 'mem_6',
      minS: 37,
      chapter: 'Chương VI · Lời Hẹn Trước Thiên Kiếp',
      realmLabel: 'Đại Thừa Sơ Kỳ',
      text: 'Mặc Ngọc xoay chậm một vòng bên vai ngươi: "Sắp tới cổng Tiên Giới rồi đấy lão hữu. Ngày xưa ta từng chứng kiến bao kẻ kiêu ngạo gục trước lôi kiếp, chỉ mong ngươi vẫn nhớ: chuẩn bị đủ chín phần chín rồi hãy bước lên."'
    },
    {
      id: 'mem_7',
      minS: 45,
      chapter: 'Chương VII · Dữ Thiên Đồng Thọ',
      realmLabel: 'Chân Tiên Sơ Kỳ',
      text: 'Hào quang tiên khí thấm vào khối ngọc, để lộ hoa văn cổ ngữ tinh xảo: "Từ giờ năm tháng phàm trần không còn ràng buộc ngươi nữa, chỉ còn Kỷ Nguyên Kiếp thử thách đạo tâm. Đừng lo, có ta bấm quẻ canh chừng cùng ngươi."'
    },
    {
      id: 'mem_8',
      minS: 81,
      chapter: 'Chương VIII · Khởi Nguyên Của Mặc Ngọc',
      realmLabel: 'Hồng Mông Cảnh Thứ 1',
      text: 'Giữa Hồng Mông tinh hải vô biên, Mặc Ngọc khẽ cười nhẹ nhõm: "Ta vốn là một mảnh đá ấm rơi ra từ buổi sơ khai, lang thang qua vô số kỷ nguyên chỉ để tìm một người bạn đồng hành không bị danh lợi làm mờ mắt. Cảm ơn ngươi đã đi cùng ta đến tận nơi này."'
    }
  ];

  // 64+ Nhật Ký Thế Sự tao nhã, giàu hình ảnh thủy mặc (16 câu / giới diện)
  const WORLD_LOGS = {
    mortal: [
      'Ngoài sơn cốc, hai gia tộc tu tiên tranh đoạt một mỏ linh thạch nhỏ suốt ba năm rồi cùng kiệt sức rút lui. Ngươi vẫn đóng cửa động, thở đều đặn.',
      'Một vị thiên kiêu trẻ tuổi đi ngang chân núi, khí thế rực rỡ như mặt trời ban trưa. Vài chục năm sau nghe tin đã mệt mỏi quy ẩn nơi thâm sơn.',
      'Vương triều phàm trần dưới núi đổi thay thêm một triều đại nữa. Cành tùng già trước cửa động lặng lẽ vươn dài thêm một tấc.',
      'Sương thu giăng kín vách đá. Một đàn hạc trắng sải cánh ngang thung lũng rồi khuất dần vào biển mây.',
      'Đông Hoang đồn rằng vừa mở ra cổ động tiền bối, hàng trăm tán tu nô nức kéo đi tìm duyên. Ngươi chỉ lặng lẽ xếp thêm lớp đá che gió trước cửa.',
      'Mưa xuân rả rích suốt ba tháng liền. Linh khí trong không khí mát lành lạ thường, chảy vào đan điền êm như dòng suối nhỏ.',
      'Xa xa ngoài chân trời thoáng qua một đạo kiếm quang rực sáng, rồi lại trả về cho núi rừng sự tĩnh lặng nguyên sơ.',
      'Lão tiều phu hay nghỉ chân dưới chân núi năm nào giờ đã được con cháu đón về thành sống tuổi già. Thời gian trôi thật nhẹ mà thật sâu.',
      'Đêm rằm trăng sáng vằng vặc, bóng trúc nghiêng nghiêng trên vách đá. Từng sợi linh khí theo ánh trăng hòa vào nhịp thở của ngươi.',
      'Một thương đội đi qua đèo núi kể chuyện thành lớn phương Nam mới dựng tòa tháp cao chín tầng. Ngươi mỉm cười trong lòng, tiếp tục nhập định.',
      'Bầy linh tước đậu trên nhành tùng trước động hót ríu rít suốt buổi sáng rồi bay đi, chẳng hề sợ hơi thở tĩnh lặng của ngươi.',
      'Mùa đông năm ấy tuyết rơi dày ba thước, vạn vật ngủ yên. Giữa trời băng giá, đan điền ngươi lại ấm áp như bếp lửa nhỏ.',
      'Có hai vị tán tu tranh luận đạo lý suốt bảy ngày ngoài bìa rừng mà bất phân thắng bại, rồi đành chào nhau ra về. Sự thật đôi khi chỉ nằm ở chữ Tĩnh.',
      'Mấy gốc thảo dược mọc dại bên khe suối sau mười năm hấp thu sương sớm bỗng tỏa hương thanh mát dễ chịu.',
      'Sấm đầu hạ rền vang nơi phương Đông, nhưng quanh nơi ẩn cư của ngươi chỉ có làn gió mát thổi qua khe lá.',
      'Một cánh hoa dại theo gió bay vào trước gối ngồi thiền. Nhìn hoa nở rồi tàn, đạo tâm ngươi lại lắng sâu thêm một tầng.'
    ],
    spirit: [
      'Một đại tông môn Linh Giới giải tán sau mấy trăm năm tranh phong tốn kém. Đỉnh núi vô danh nơi ngươi ẩn cư vẫn ngập tràn mây trắng.',
      'Linh triều trăm năm mới có một lần tràn qua tầng mây, mang theo hơi thở thanh khiết thấm sâu vào từng kinh mạch.',
      'Cổ tộc phương Tây mở đại hội luận đạo giữa vạn tộc, chuông đồng ngân vang ngàn dặm. Ngươi ngồi yên bất động như bức tượng ngọc.',
      'Hư ảnh Pháp Tướng sau lưng khẽ cộng hưởng theo từng nhịp hít thở, khiến mây mù quanh vách núi tự kết thành vòng xoáy yên bình.',
      'Một luồng thần thức Đại Thừa lướt ngang trăm vạn dặm rồi dịu dàng rút về, hoàn toàn bỏ qua góc núi tĩnh lặng của ngươi.',
      'Những dải cực quang lam bạc trải dài trên bầu trời Linh Giới suốt nửa tháng, linh khí trong trời đất bỗng trở nên ôn hòa lạ kỳ.',
      'Đàn linh hạc ngàn năm bay ngang qua biển mây, để lại vài chiếc lông vũ phát sáng lơ lửng rồi tan thành tinh quang.',
      'Nghe đồn vùng Bắc Hải vừa xuất hiện hòn đảo di động, bao tu sĩ đổ xô đuổi theo. Ngươi chỉ lặng lẽ gia cố thêm tầng trận pháp ẩn tức.',
      'Sương mây trên vân đỉnh ngưng tụ thành từng giọt linh lộ, nhỏ tí tách xuống phiến đá cổ như nhịp đồng hồ của trời đất.',
      'Một vị tán tu danh tiếng lẫy lừng tuyên bố từ bỏ danh hiệu đệ nhất để tìm nơi thanh tịnh tĩnh tu — hóa ra đi xa rồi ai cũng quay về chữ An.',
      'Bầu trời Linh Giới có bảy ngôi sao thẳng hàng trong một đêm, ánh sao chiếu xuống làm ngọc bội bên vai ngươi khẽ rung vui vẻ.',
      'Gió tầng cao thổi rì rào qua vách đá dựng đứng, gột rửa hết những mảnh tạp niệm cuối cùng còn sót lại từ thời Nhân Giới.',
      'Xa xa có chiếc linh thuyền chở khách phương xa lướt qua tầng mây, đèn lồng nhỏ xíu như đom đóm giữa biển đêm.',
      'Mấy trăm năm thoáng chốc trôi qua như một cái chớp mắt. Từng đường vân trên phiến đá ngươi ngồi đã nhẵn bóng theo năm tháng.',
      'Một trận mưa linh tinh lấp lánh rơi xuống đỉnh núi, cây cổ thụ bên vách đá nở ra những đóa hoa trắng muốt tỏa hương xa chục dặm.',
      'Giữa mênh mông vân hải, chỉ còn nhịp thở thong dong của ngươi và tiếng thì thầm dí dỏm của Mặc Ngọc.'
    ],
    immortal: [
      'Tiên triều phương Nam tổ chức Bàn Đào thịnh hội, chư tiên tề tựu đàm đạo suốt trăm năm. Ngươi ở rìa vân hải lặng lẽ pha một ấm linh trà.',
      'Một vị Kim Tiên quá nóng vội phô diễn thần thông nên bị thiên quy nhắc nhở, phải quay về đóng cửa suy ngẫm ngàn năm.',
      'Biển mây vàng dưới chân dâng lên rồi hạ xuống suốt bao thế kỷ, vạn vật trong mắt đã hóa thành một nhịp thở nhẹ nhàng.',
      'Tiên cung xa xa thắp sáng đèn lưu ly suốt một kỷ nguyên rồi dịu xuống. Chỉ có ánh ngọc bích bên vai vẫn lặng lẽ bầu bạn.',
      'Một dải ngân hà nhỏ uốn lượn ngay bên rìa tiên đảo, mỗi khi hít vào đều nghe mùi thanh khiết của tinh quang.',
      'Chư tiên phương Đông mở đại hội luyện đan, hương thơm bay xa vạn dặm. Ngươi hít nhẹ một hơi rồi tiếp tục nén vững đạo cơ.',
      'Một con linh quy cổ đại bơi chậm chạp qua biển mây phía dưới, liếc nhìn ngươi một cái đầy vẻ đồng cảm của bậc thầy sống lâu.',
      'Đạo âm từ Cửu Thiên vọng xuống như tiếng cổ cầm vô hình, giúp từng sợi tiên khí trong đan điền sắp xếp gọn gàng hơn.',
      'Những tòa cổ điện trôi nổi ngoài chân trời đổi chủ hết lần này đến lần khác, chỉ có đảo nhỏ thanh vắng của ngươi vẫn vẹn nguyên.',
      'Một cơn mưa ánh sáng kim quang phủ kín vân hải, báo hiệu thiên địa sắp bước sang một chu kỳ vận chuyển mới.',
      'Ngươi chợt nhớ lại gốc tùng nhỏ nơi Nhân Giới thuở mới nhập đạo — dẫu đã thành tiên, sự bình dị năm ấy vẫn là gốc rễ quý nhất.',
      'Gió tiên thổi nhẹ qua tà áo trắng, không làm xao động lấy một hạt bụi, tâm cảnh an nhiên như mặt hồ không gợn sóng.',
      'Một vị cổ tiên ngang qua dừng lại từ xa chắp tay chào xã giao rồi lặng lẽ rời đi, tôn trọng sự tĩnh lặng của kẻ đồng đạo.',
      'Trăm ngàn năm trôi qua không còn in dấu trên dung mạo, chỉ khiến ánh mắt đạo tâm thêm phần bao dung và sâu lắng.',
      'Ánh bình minh Tiên Giới kéo dài suốt ba mươi năm mới dịu sang hoàng hôn, nhuộm vàng cả tầng mây quanh nơi tĩnh tọa.',
      'Mặc Ngọc khẽ ngân nga một điệu nhạc xưa cũ không rõ tên, khiến khoảng không mênh mông bỗng trở nên thật ấm áp.'
    ],
    chaos: [
      'Một phương tiểu thế giới vừa hình thành rồi nở hoa ở rìa tinh vân. Hơi thở của ngươi vừa kịp khép lại một chu thiên trọn vẹn.',
      'Dòng sông tinh quang uốn lượn chảy vào đạo ảnh vô tướng, không còn phân biệt nhanh chậm hay phương hướng.',
      'Hồng Mông tử khí tụ tán tự tại. Giữa hư không vĩnh hằng, chỉ còn đạo tâm an định và tiếng trò chuyện quen thuộc của Mặc Ngọc.',
      'Ngàn vạn kỷ nguyên lướt qua nhẹ như giọt sương sớm. Con đường trường sinh vốn không có đích đến, chỉ có niềm vui từng khoảnh khắc.',
      'Những chòm sao cổ xưa xoay quanh đạo ảnh thành hình bát quái tự nhiên, rồi nhẹ nhàng tản ra nhường chỗ cho tinh vân mới.',
      'Một tia sáng từ buổi bình minh của vũ trụ lướt qua, đánh thức cảm giác trong trẻo như ngày đầu tiên ngươi ngồi dưới tán tùng.',
      'Vạn đạo quy về một nhịp thở. Không cần tranh, không cần vội, cả tinh hà dường như đang cùng ngươi tĩnh tọa.',
      'Giữa biển tím và ánh kim, ngươi nhìn thấy bóng dáng của bao thế giới bình yên đang nảy mầm — lòng chợt dâng lên niềm an lạc sâu xa.',
      'Thời gian ở Hồng Mông cảnh không còn là mũi tên trôi đi, mà giống như mặt biển rộng lớn để đạo tâm thong dong ngắm nhìn.',
      'Khối ngọc bội bên vai phát ra nhịp sáng đồng điệu với từng tinh cầu xa xôi — vạn cổ trôi qua, tình tri kỷ vẫn nguyên vẹn.',
      'Một làn sóng Hồng Mông tử khí dâng lên rồi dịu xuống như bản giao hưởng không lời của trời đất.',
      'Không còn hình tướng cố định, không còn ranh giới xa gần — chỉ cần tâm giữ tĩnh, mọi nơi đều là động phủ bình yên.',
      'Từ trong sâu thẳm tinh hải vọng lại tiếng chuông cổ của đại đạo, ngân dài rồi tan vào sự yên ả tuyệt đối.',
      'Mặc Ngọc đùa rằng nếu có bảng xếp hạng "ngồi yên lâu nhất vũ trụ", ngươi chắc chắn đã đứng đầu từ mấy trăm kỷ nguyên trước.',
      'Ánh sao tụ lại quanh đan điền như muôn ngàn chiếc đèn trời, soi sáng hành trình vô tận phía trước.',
      'Một hơi thở hít vào bao hàm vạn tượng, một hơi thở buông ra trả lại thênh thang cho đất trời.'
    ]
  };

  // 20 Kỳ Ngộ phân tầng nghiêm ngặt theo Giới Diện (`tiers`), văn phong trong sáng cho mọi lứa tuổi
  const ENCOUNTERS = [
    // === NHÂN GIỚI (6 sự kiện) ===
    {
      id: 'mortal_ruin_rumor',
      tiers: ['mortal'],
      title: 'Tin Đồn Cổ Động Xuất Thế',
      desc: 'Cách nơi ẩn cư ba trăm dặm bỗng tỏa ra cột sáng xanh ngọc — nghi là động phủ tiền bối mở cửa. Nhiều tu sĩ quanh vùng đang nô nức kéo tới tìm cơ duyên.',
      choices: [
        {
          label: 'Đóng kín cửa động, an tâm tĩnh tọa (Ẩn Tu)',
          tag: 'An toàn',
          tone: 'safe',
          effect: { exposure: -12, qiPct: 0.1, essenceYears: 2.5 },
          result: 'Ngươi gia cố trận ẩn tức rồi tiếp tục điều tức. Ít lâu sau nghe tin cổ động chứa mê trận thử thách cực khó, nhiều người về tay trắng mà còn tốn sức.'
        },
        {
          label: 'Đợi nửa năm sau khi vắng người, lén tìm thảo dược bên ngoài',
          tag: 'Khéo léo',
          tone: 'balanced',
          effect: { exposure: 4, qiPct: 0.18, essenceYears: 6 },
          result: 'Khi đám đông đã rút hết, ngươi ung dung nhặt được vài nhánh linh thảo mọc sót bên ngoài mà không để lại chút dấu vết.'
        },
        {
          label: 'Lập tức tới tranh tiên bước vào cổ động (Mạo hiểm)',
          tag: 'Rủi ro cao',
          tone: 'risky',
          effect: { exposure: 24, qiPct: 0.36, essenceYears: 12, failChance: 0.32, failYears: 6 },
          result: 'Ngươi nhanh trí lấy được một bình linh dịch quý giá, nhưng khí tức nổi bật khiến nhiều người quanh vùng nhớ mặt!',
          failResult: 'Mê trận trong cổ động kích hoạt bất ngờ! Ngươi vội thoát ra ngoài, hao tổn một ít nguyên khí và bị lộ hành tung.'
        }
      ]
    },
    {
      id: 'mortal_injured_traveler',
      tiers: ['mortal'],
      title: 'Tu Sĩ Lỡ Bước Ngang Qua',
      desc: 'Một tán tu bị thương nhẹ vì lạc vào thú rừng đang ngồi nghỉ ngoài sườn núi, bên cạnh là chiếc túi linh thảo tỏa mùi hương thoang thoảng. Phía xa có tiếng người tìm kiếm.',
      choices: [
        {
          label: 'Thu liễm hơi thở giữ yên tĩnh, không dính vào sóng gió',
          tag: 'Bình an',
          tone: 'safe',
          effect: { exposure: -10, qiPct: 0.08, essenceYears: 2 },
          result: 'Đoàn người đi qua ngọn núi mà không hề phát hiện nơi ẩn cư của ngươi. Tâm cảnh càng thêm trong sáng.'
        },
        {
          label: 'Lén đặt một nhánh thảo dược lành bên lối đi rồi rút vào sương',
          tag: 'Thiện duyên',
          tone: 'balanced',
          effect: { exposure: 5, qiPct: 0.15, essenceYears: 7 },
          result: 'Không lộ diện, không lưu tên. Vị tán tu hồi phục kịp lúc, cảm kích để lại mấy viên linh thạch dưới gốc tùng rồi rời đi.'
        },
        {
          label: 'Ra mặt giúp đỡ và hỏi thăm tin tức thế sự (Lộ diện)',
          tag: 'Rủi ro',
          tone: 'risky',
          effect: { exposure: 22, qiPct: 0.3, essenceYears: 11, failChance: 0.28, failYears: 4 },
          result: 'Người kia tặng ngươi bí quyết tụ khí quý giá để cảm tạ, nhưng tung tích động phủ của ngươi từ nay cũng có người biết tới.',
          failResult: 'Đoàn người truy tìm kéo tới đúng lúc khiến đôi bên hiểu nhầm! Ngươi phải khéo léo rút lui, tốn thêm vài năm điều dưỡng.'
        }
      ]
    },
    {
      id: 'mortal_wandering_merchant',
      tiers: ['mortal'],
      title: 'Lão Đạo Sĩ Bán Cổ Hương',
      desc: 'Một lão đạo sĩ hiền hòa dừng chân ngoài bìa rừng, giới thiệu một nén "Tĩnh Tâm Cổ Hương" trông mộc mạc nhưng tỏa mùi đàn hương thanh khiết.',
      choices: [
        {
          label: 'Cẩn trọng không giao dịch nơi hoang vắng, lẳng lặng quay về',
          tag: 'Cẩn trọng',
          tone: 'safe',
          effect: { exposure: -8, qiPct: 0.09, essenceYears: 2 },
          result: 'Tránh được những nhân quả không rõ nguồn gốc, trở về động phủ an tâm điều tức.'
        },
        {
          label: 'Che mặt đổi giọng rồi trao đổi bằng ít linh thạch lẻ',
          tag: 'Tinh tế',
          tone: 'balanced',
          effect: { exposure: 2, qiPct: 0.24, essenceYears: 4.5 },
          result: 'Nén cổ hương quả thực là hàng quý! Thắp lên trong động phủ khiến linh khí quanh thân thuần khiết hẳn một đoạn.'
        }
      ]
    },
    {
      id: 'mortal_spirit_rain',
      tiers: ['mortal'],
      title: 'Đêm Linh Vũ Ngàn Năm',
      desc: 'Bầu trời đêm bỗng đổ xuống cơn mưa bụi phát sáng dịu nhẹ — thiên địa linh vũ hiếm gặp. Ra mỏm đá hứng trực tiếp hấp thu rất nhanh nhưng dễ tỏa sáng lộ khí tức.',
      choices: [
        {
          label: 'Ngồi yên trong động phủ, đón phần sương mát lọt qua cửa đá',
          tag: 'Ổn thỏa',
          tone: 'safe',
          effect: { exposure: -6, qiPct: 0.18, essenceYears: 4 },
          result: 'Tuy không hưởng trọn cơn mưa nhưng tuyệt đối kín đáo, linh khí thấm vào kinh mạch cực kỳ êm dịu.'
        },
        {
          label: 'Ngồi lên mỏm đá cao mở rộng kinh mạch đón trọn linh vũ',
          tag: 'Hấp thu mạnh',
          tone: 'risky',
          effect: { exposure: 18, qiPct: 0.42, essenceYears: 8, failChance: 0.2, failYears: 3 },
          result: 'Linh vũ rót vào đan điền như suối nguồn! Chỉ tiếc linh quang tỏa sáng rực rỡ khiến vùng lân cận chú ý.',
          failResult: 'Linh khí quá dồi dào làm kinh mạch hơi nghẽn, phải mất vài năm từ tốn điều hòa lại.'
        }
      ]
    },
    {
      id: 'mortal_white_crane',
      tiers: ['mortal'],
      title: 'Linh Hạc Ghé Thăm Gốc Tùng',
      desc: 'Một chú linh hạc trắng muốt đáp xuống phiến đá trước động, ngậm trong mỏ một trái linh quả đỏ tươi dường như bị gió thổi rơi từ đỉnh núi cao.',
      choices: [
        {
          label: 'Mỉm cười gật đầu, chỉ nhận một nửa để giữ thiện duyên',
          tag: 'Hài hòa',
          tone: 'safe',
          effect: { exposure: -5, qiPct: 0.16, essenceYears: 5 },
          result: 'Linh hạc vui vẻ kêu khẽ một tiếng rồi bay đi. Trái linh quả thanh ngọt giúp đan điền ngươi thêm ấm áp.'
        },
        {
          label: 'Theo chân linh hạc lên vách núi tìm cây linh quả gốc',
          tag: 'Thám hiểm',
          tone: 'risky',
          effect: { exposure: 16, qiPct: 0.34, essenceYears: 10, failChance: 0.25, failYears: 4 },
          result: 'Ngươi tìm thấy cả một bụi linh quả hoang dại trên vách đá cao, thu hoạch đầy túi rồi vội quay về!',
          failResult: 'Vách núi sương mù dày đặc làm ngươi lạc đường mấy tháng trời, vất vả mới tìm được lối về động phủ.'
        }
      ]
    },
    {
      id: 'mortal_sect_recruit',
      tiers: ['mortal'],
      title: 'Tiên Thuyền Chiêu Mộ Đệ Tử',
      desc: 'Một chiếc linh thuyền lớn của đại tông môn bay ngang bầu trời, phát loa chiêu mộ tán tu có căn cơ tốt gia nhập nội môn hưởng tài nguyên hậu hĩnh.',
      choices: [
        {
          label: 'Tự tu tự tại sướng hơn, giả làm tiều phu nhìn thuyền bay qua',
          tag: 'Độc hành',
          tone: 'safe',
          effect: { exposure: -14, qiPct: 0.12, essenceYears: 3 },
          result: 'Không bị ràng buộc tông quy, không phải tranh đấu xếp hạng. Mặc Ngọc gật gù khen ngươi rất có chí khí ẩn tu!'
        },
        {
          label: 'Gửi nhờ một bức thư ẩn danh trao đổi tâm đắc luyện khí',
          tag: 'Khéo léo',
          tone: 'balanced',
          effect: { exposure: 6, qiPct: 0.2, essenceYears: 6.5 },
          result: 'Một vị trưởng lão thích thú trước nét chữ bình thản của ngươi, gửi lại vài bình linh lộ kèm lời chúc an lành.'
        }
      ]
    },

    // === LINH GIỚI (5 sự kiện) ===
    {
      id: 'spirit_ancient_stele',
      tiers: ['spirit'],
      title: 'Tàn Bi Đạo Vận Trôi Ngang',
      desc: 'Một mảnh bia đá cổ khắc đạo văn mơ hồ trôi dạt qua biển mây gần linh sơn của ngươi. Nhìn kỹ có thể lĩnh ngộ huyền cơ, nhưng cũng có thể mang tàn niệm thượng cổ.',
      choices: [
        {
          label: 'Chỉ quan sát từ xa qua khe mây, không dùng thần thức chạm vào',
          tag: 'Kín đáo',
          tone: 'safe',
          effect: { exposure: -10, qiPct: 0.16, essenceYears: 5 },
          result: 'Ngươi lĩnh hội vài nét đạo vận thanh thoát rồi để mảnh bia trôi tiếp. An toàn tuyệt đối!'
        },
        {
          label: 'Thả một tia thần niệm thăm dò đạo văn bên trong',
          tag: 'Đánh cược ngộ tính',
          tone: 'risky',
          effect: { exposure: 20, qiPct: 0.42, essenceYears: 12, failChance: 0.28, failYears: 18 },
          result: 'Đạo văn bừng sáng truyền vào thức hải một đoạn tâm đắc vô giá!',
          failResult: 'Luồng kiếm ý cổ xưa bật ra làm thức hải rung chuyển, may mà ngươi cắt đứt thần niệm kịp lúc.'
        }
      ]
    },
    {
      id: 'spirit_cloud_market',
      tiers: ['spirit'],
      title: 'Chợ Mây Ngàn Năm Một Lần',
      desc: 'Trên tầng mây phía Đông tụ họp hàng trăm tán tu đeo mặt nạ trao đổi vật phẩm quý trong "Vân Thị" — chợ ẩn danh mở đúng một đêm rồi tan.',
      choices: [
        {
          label: 'Không tham gia chỗ đông người, ở lại sơn đỉnh dưỡng thần',
          tag: 'An tĩnh',
          tone: 'safe',
          effect: { exposure: -12, qiPct: 0.11, essenceYears: 3.5 },
          result: 'Tránh mọi ánh mắt dò xét. Một đêm yên ả trên vân đỉnh đáng giá hơn trăm món bảo vật ồn ào.'
        },
        {
          label: 'Đeo mặt nạ ẩn tức, dạo một vòng đổi ít linh tinh',
          tag: 'Tinh tường',
          tone: 'balanced',
          effect: { exposure: 5, qiPct: 0.2, essenceYears: 8 },
          result: 'Nhờ con mắt tinh tường của Mặc Ngọc, ngươi đổi được khối linh tinh thượng phẩm rồi rút lui gọn gàng trước bình minh.'
        },
        {
          label: 'Tham gia đấu giá viên cổ đan bí ẩn giữa chợ',
          tag: 'Nổi bật',
          tone: 'risky',
          effect: { exposure: 25, qiPct: 0.4, essenceYears: 14, failChance: 0.3, failYears: 15 },
          result: 'Ngươi thắng đấu giá viên linh đan cổ chứa chân nguyên dồi dào, nhưng cũng lọt vào tầm mắt vài vị cao nhân.',
          failResult: 'Cổ đan hóa ra đã mất nửa linh lực theo năm tháng, lại còn bị vài kẻ tò mò đi theo một đoạn dài.'
        }
      ]
    },
    {
      id: 'spirit_tide_surge',
      tiers: ['spirit'],
      title: 'Triều Cường Chân Nguyên',
      desc: 'Mạch linh sơn dưới tầng mây bỗng dâng trào một đợt linh triều lam bạc tinh khiết, cả đỉnh núi sáng rực như bạch ngọc.',
      choices: [
        {
          label: 'Dùng trận pháp che ánh sáng trước rồi mới từ tốn hấp thu',
          tag: 'Chu toàn',
          tone: 'safe',
          effect: { exposure: -8, qiPct: 0.22, essenceYears: 5 },
          result: 'Bên ngoài vẫn mờ sương tĩnh lặng, còn bên trong động phủ chân nguyên chảy vào êm ái và dồi dào.'
        },
        {
          label: 'Phóng thích Pháp Tướng hút trọn đợt linh triều trong chớp mắt',
          tag: 'Bùng nổ',
          tone: 'risky',
          effect: { exposure: 22, qiPct: 0.46, essenceYears: 10, failChance: 0.22, failYears: 12 },
          result: 'Pháp Tướng sáng rực hút trọn linh triều, tu vi tiến một bước dài! Dù vậy thiên địa quanh đây đã lưu lại khí tức của ngươi.',
          failResult: 'Chân nguyên cuộn trào quá mạnh khiến Pháp Tướng chao đảo, phải mất thời gian ổn định lại.'
        }
      ]
    },
    {
      id: 'spirit_celestial_tea',
      tiers: ['spirit'],
      title: 'Hương Trà Cổ Thụ Đỉnh Mây',
      desc: 'Bên vách đá hiểm trở mọc một cây cổ trà nghìn năm vừa trổ đúng ba búp lá ánh bạc, hương trà theo gió bay tới khiến tâm thần sảng khoái.',
      choices: [
        {
          label: 'Chỉ hái một búp lá, chừa lại hai búp cho núi rừng sinh sôi',
          tag: 'Tri túc',
          tone: 'safe',
          effect: { exposure: -7, qiPct: 0.18, essenceYears: 6 },
          result: 'Một ấm tiên trà thanh tao giúp tạp niệm tan biến, đạo tâm sáng trong như gương.'
        },
        {
          label: 'Cố trèo ra mỏm đá cheo leo hái trọn cả ba búp trà',
          tag: 'Mạo hiểm',
          tone: 'balanced',
          effect: { exposure: 8, qiPct: 0.28, essenceYears: 9 },
          result: 'Vượt qua cơn gió tầng cao, ngươi mang về đủ ba búp cổ trà quý hiếm, hương thơm lan tỏa cả động phủ.'
        }
      ]
    },
    {
      id: 'spirit_wandering_elder',
      tiers: ['spirit'],
      title: 'Khách Du Phương Đánh Cờ Dưới Mây',
      desc: 'Một vị lão giả râu bạc ngồi đánh cờ một mình trên phiến mây gần núi ngươi, khẽ gọi vọng lại: "Đạo hữu có hứng đi một nước cờ giải khuây không?"',
      choices: [
        {
          label: 'Chắp tay cáo lỗi từ xa, nói mình đang bế quan không tiện tiếp khách',
          tag: 'Giữ mình',
          tone: 'safe',
          effect: { exposure: -9, qiPct: 0.13, essenceYears: 4 },
          result: 'Lão giả bật cười sảng khoái khen ngươi biết giữ tĩnh, rồi thu bàn cờ cưỡi mây đi mất.'
        },
        {
          label: 'Dùng một sợi linh khí thả một quân cờ từ xa rồi thôi',
          tag: 'Nhã thú',
          tone: 'balanced',
          effect: { exposure: 4, qiPct: 0.24, essenceYears: 7.5 },
          result: 'Nước cờ hòa nhã khiến lão giả rất ưng ý, thuận tay để lại một viên linh tinh sáng rực làm lễ gặp mặt.'
        }
      ]
    },

    // === TIÊN GIỚI (5 sự kiện) ===
    {
      id: 'immortal_cosmic_echo',
      tiers: ['immortal'],
      title: 'Tiếng Vọng Từ Kỷ Nguyên Trước',
      desc: 'Giữa vùng vân hải tịch mịch bỗng vọng lại một tiếng chuông đạo âm từ vết nứt thời không, khiến đạo vận quanh thân ngươi cộng hưởng mạnh mẽ.',
      choices: [
        {
          label: 'Thu tâm giữ tĩnh, chỉ lắng nghe dư âm mà không lại gần vết nứt',
          tag: 'Tự tại',
          tone: 'safe',
          effect: { exposure: -14, qiPct: 0.22, essenceYears: 6 },
          result: 'Một tiếng chuông rửa sạch tạp niệm ngàn năm, đạo cơ càng thêm kiên cố bất hoại.'
        },
        {
          label: 'Đưa một sợi đạo niệm bước vào vết nứt tìm cổ bảo',
          tag: 'Mạo hiểm',
          tone: 'risky',
          effect: { exposure: 22, qiPct: 0.46, essenceYears: 14, failChance: 0.28, failEpoch: 12 },
          result: 'Từ trong vết nứt rơi ra một giọt Tiên Lộ quý hiếm, đạo hạnh tăng tiến vượt bậc!',
          failResult: 'Loạn lưu thời không làm đạo niệm rung động và khiến Kỷ Nguyên Kiếp cảm ứng đến gần hơn một chút!'
        }
      ]
    },
    {
      id: 'immortal_peach_invite',
      tiers: ['immortal'],
      title: 'Thiệp Mời Tiệc Trà Vân Hải',
      desc: 'Một con tiên hạc bằng giấy vàng bay tới trước tiên đảo, mang theo thiệp mời dự tiệc trà đàm đạo của chư tiên phương Nam.',
      choices: [
        {
          label: 'Gửi lại một nhành tùng làm lễ, cáo bận bế quan từ chối khéo',
          tag: 'Ẩn Tiên',
          tone: 'safe',
          effect: { exposure: -15, qiPct: 0.15, essenceYears: 5 },
          result: 'Giữ trọn nét thanh cao mà không đắc tội ai. Mặc Ngọc khen ngươi càng lên cao càng biết giữ chữ Nhàn.'
        },
        {
          label: 'Gửi một tia hóa thân ẩn danh tới nghe đạo một khắc rồi tan',
          tag: 'Khôn ngoan',
          tone: 'balanced',
          effect: { exposure: 6, qiPct: 0.28, essenceYears: 9 },
          result: 'Hóa thân nghe được vài câu diệu ngữ của cổ tiên rồi lặng lẽ hóa mây trở về, lợi ích trọn vẹn.'
        }
      ]
    },
    {
      id: 'immortal_star_river',
      tiers: ['immortal'],
      title: 'Ngân Hà Rẽ Lối Qua Đảo',
      desc: 'Một nhánh nhỏ của Ngân Hà Tiên Giới đổi dòng chảy ngang qua rìa đảo mây của ngươi, mang theo vô số mảnh tinh sa lấp lánh.',
      choices: [
        {
          label: 'Mở lưới trận pháp nhỏ vớt nhẹ phần tinh sa ngoài rìa',
          tag: 'Vừa đủ',
          tone: 'safe',
          effect: { exposure: -6, qiPct: 0.2, essenceYears: 7 },
          result: 'Thu được một nắm tinh sa tinh thuần mà không làm xao động dòng chảy của Ngân Hà.'
        },
        {
          label: 'Đưa cả tiên đảo nhập vào dòng Ngân Hà hấp thu toàn lực',
          tag: 'Táo bạo',
          tone: 'risky',
          effect: { exposure: 20, qiPct: 0.45, essenceYears: 14, failChance: 0.25, failEpoch: 10 },
          result: 'Tiên khí bùng nổ như biển lớn đổ vào đan điền! Đạo vận sáng rực cả một góc trời.',
          failResult: 'Dòng tinh hà cuốn quá xiết khiến trận pháp tiên đảo rung lắc mạnh, hao tổn một phần tiên khí.'
        }
      ]
    },
    {
      id: 'immortal_epoch_omen',
      tiers: ['immortal'],
      title: 'Mây Kiếp Chuyển Mình Phía Chân Trời',
      desc: 'Ngoài vạn dặm xuất hiện tầng mây tím nhạt báo hiệu khí vận Kỷ Nguyên đang xoay chuyển. Đây là cơ hội hiếm để cảm ngộ quy luật thiên địa.',
      choices: [
        {
          label: 'Ngồi yên ghi chép nhịp chuyển của mây, chuẩn bị tâm cảnh đón kiếp',
          tag: 'Định Kiếp',
          tone: 'safe',
          effect: { exposure: -10, qiPct: 0.16, essenceYears: 5, epochReduce: 15 },
          result: 'Ngươi thấu hiểu thêm một phần thiên cơ, Kỷ Nguyên Kiếp lập tức lùi xa thêm một đoạn!'
        },
        {
          label: 'Mượn khí thế mây kiếp để rèn luyện đạo cơ ngay lập tức',
          tag: 'Tôi luyện',
          tone: 'balanced',
          effect: { exposure: 10, qiPct: 0.32, essenceYears: 9 },
          result: 'Tiên khí trong người được rèn giũa càng thêm tinh luyện, sáng như vàng ròng.'
        }
      ]
    },
    {
      id: 'immortal_old_turtle',
      tiers: ['immortal'],
      title: 'Cổ Quy Vạn Tuổi Ngủ Quên',
      desc: 'Một vị Linh Quy cổ đại to bằng ngọn núi nhỏ trôi ngang dưới biển mây, trên mai mọc đầy tiên thảo nghìn năm mà nó chẳng mảy may để ý.',
      choices: [
        {
          label: 'Cúi chào bậc tiền bối trường thọ, chỉ hưởng chút hương khí bay lên',
          tag: 'Tôn trọng',
          tone: 'safe',
          effect: { exposure: -12, qiPct: 0.22, essenceYears: 6 },
          result: 'Cổ Quy khẽ mở mắt gật đầu hài lòng, thổi lên một làn tiên khí ôn hòa tặng ngươi rồi tiếp tục ngủ.'
        },
        {
          label: 'Nhẹ nhàng xin phép hái một nhánh tiên thảo chín rụng trên mai',
          tag: 'Lịch thiệp',
          tone: 'balanced',
          effect: { exposure: 3, qiPct: 0.3, essenceYears: 10 },
          result: 'Cổ Quy hào phóng gật đầu. Nhánh tiên thảo tỏa kim quang giúp đan điền ngươi thêm viên mãn.'
        }
      ]
    },

    // === HỒNG MÔNG CẢNH (4 sự kiện siêu thoát) ===
    {
      id: 'chaos_new_world',
      tiers: ['chaos'],
      title: 'Thế Giới Mới Khai Sinh',
      desc: 'Bên rìa tinh hải Hồng Mông, một hạt ánh sáng nhỏ đang nở ra thành một vũ trụ sơ khai với núi sông và tinh tú đầu tiên.',
      choices: [
        {
          label: 'Lặng lẽ chiêm ngưỡng phép màu sáng thế, không can thiệp nhân quả',
          tag: 'Vô Vi',
          tone: 'safe',
          effect: { exposure: -15, qiPct: 0.25, essenceYears: 8, epochReduce: 12 },
          result: 'Quan sát vạn vật sinh sôi giúp đạo ảnh của ngươi thêm một tầng thông tuệ, Kỷ Nguyên Kiếp cũng lắng dịu.'
        },
        {
          label: 'Gửi xuống một giọt thiện niệm chúc phúc cho thế giới non trẻ',
          tag: 'Công đức',
          tone: 'balanced',
          effect: { exposure: 5, qiPct: 0.38, essenceYears: 13 },
          result: 'Thế giới mới hồi đáp lại bằng một luồng Hồng Mông tử khí ấm áp tinh thuần.'
        }
      ]
    },
    {
      id: 'chaos_primordial_lotus',
      tiers: ['chaos'],
      title: 'Hồng Mông Thanh Liên Nở Rộ',
      desc: 'Giữa vùng tinh vân tĩnh lặng bỗng hiện ra một đóa thanh liên khổng lồ bằng ánh sáng, mỗi cánh hoa là một bức tranh thủy mặc tuyệt mỹ.',
      choices: [
        {
          label: 'Tĩnh tọa ngắm hoa nở rồi tàn, thu lấy hương đạo vận tự nhiên',
          tag: 'An Nhiên',
          tone: 'safe',
          effect: { exposure: -12, qiPct: 0.28, essenceYears: 9 },
          result: 'Không tranh giành mà vẫn thu trọn tinh hoa — đó chính là cảnh giới cao nhất của sự an nhiên.'
        },
        {
          label: 'Hòa đạo ảnh vào tâm hoa cảm ngộ bản nguyên Hồng Mông',
          tag: 'Thăng hoa',
          tone: 'risky',
          effect: { exposure: 20, qiPct: 0.52, essenceYears: 16, failChance: 0.24, failEpoch: 14 },
          result: 'Muôn ngàn đạo văn tinh vân tuôn trào vào tâm cảnh, tu vi nhảy vọt vượt bậc!',
          failResult: 'Sức mạnh bản nguyên quá mênh mông khiến đạo ảnh khẽ dao động, cần nghỉ ngơi điều hòa lại.'
        }
      ]
    },
    {
      id: 'chaos_time_ripple',
      tiers: ['chaos'],
      title: 'Gợn Sóng Thời Gian Nghìn Kỷ Nguyên',
      desc: 'Một gợn sóng lấp lánh mang theo hình ảnh quá khứ trôi ngang qua — ngươi thoáng thấy bóng dáng chính mình năm 18 tuổi đang ngồi dưới gốc tùng.',
      choices: [
        {
          label: 'Mỉm cười vẫy tay trong tâm tưởng, trân trọng sơ tâm ban đầu',
          tag: 'Sơ Tâm',
          tone: 'safe',
          effect: { exposure: -18, qiPct: 0.3, essenceYears: 10, epochReduce: 18 },
          result: 'Sơ tâm bất biến, vạn kiếp nan ma! Độ Bộc Lộ tan biến và Kỷ Nguyên Kiếp lùi xa rõ rệt.'
        },
        {
          label: 'Rút một sợi đạo vận từ gợn sóng để rèn luyện đan điền',
          tag: 'Ngưng luyện',
          tone: 'balanced',
          effect: { exposure: 4, qiPct: 0.4, essenceYears: 12 },
          result: 'Hồng Mông tử khí kết tụ dày đặc hơn bao giờ hết.'
        }
      ]
    },
    {
      id: 'chaos_jade_resonance',
      tiers: ['chaos'],
      title: 'Cộng Hưởng Của Mặc Ngọc',
      desc: 'Khối ngọc bội bên vai ngươi bỗng phát ra ánh sáng đồng điệu với một tinh vân cổ xưa, như thể gặp lại quê hương thuở khai thiên.',
      choices: [
        {
          label: 'Dừng nhịp tu luyện, ngồi cùng Mặc Ngọc ngắm tinh vân ấy thật lâu',
          tag: 'Tri Kỷ',
          tone: 'safe',
          effect: { exposure: -14, qiPct: 0.32, essenceYears: 11 },
          result: 'Mặc Ngọc im lặng rất lâu rồi khẽ nói: "Đi bao nhiêu kỷ nguyên, khoảnh khắc yên bình thế này vẫn đáng quý nhất."'
        },
        {
          label: 'Cùng Mặc Ngọc dẫn tinh quang của tinh vân chảy vào đan điền',
          tag: 'Đồng Tâm',
          tone: 'balanced',
          effect: { exposure: 6, qiPct: 0.44, essenceYears: 15 },
          result: 'Hai luồng khí tức hòa hợp tuyệt mỹ, Hồng Mông tử khí tăng mạnh!'
        }
      ]
    }
  ];

  // Cẩm nang nhập môn cho người chơi mới (mọi lứa tuổi)
  const GLOSSARY = [
    {
      term: 'Tĩnh Tọa & Hấp Thu Linh Khí',
      explain: 'Nhân vật của bạn tự động hít thở dẫn năng lượng trời đất vào cơ thể theo thời gian thực — kể cả khi bạn tắt điện thoại hay đóng máy.'
    },
    {
      term: 'Nén Đạo Cơ (>100% Linh Khí)',
      explain: 'Khi thanh linh khí đầy 100%, bạn không cần vội đột phá ngay! Cứ để linh khí tràn lên tới 200% để nén Đạo Cơ, cộng thêm tới +30% tỉ lệ thành công.'
    },
    {
      term: 'Độ Bộc Lộ & Tâm Như Chỉ Thủy',
      explain: 'Giữ Độ Bộc Lộ dưới 20% sẽ kích hoạt trạng thái "Tâm Như Chỉ Thủy" (+20% tốc độ hấp thu, +10% đột phá). Nếu để lên quá 70%, động phủ dễ bị người ngoài chú ý!'
    },
    {
      term: '3 Tư Thế Tu Luyện',
      explain: 'Chọn "Quy Tức" để ẩn mình an toàn, "Bình Tâm" để hài hòa, hoặc "Tụ Linh" để hút nhanh +60% nhưng tăng dần Độ Bộc Lộ.'
    },
    {
      term: 'Kỷ Nguyên Kiếp (Từ Chân Tiên)',
      explain: 'Lên Tiên Giới bạn đạt "Dữ Thiên Đồng Thọ" không còn lo tuổi già, thay vào đó sẽ định kỳ đón Kỷ Nguyên Kiếp để tôi luyện đạo tâm.'
    },
    {
      term: 'Bế Quan Tập Trung (Pomodoro)',
      explain: 'Hẹn giờ 15/25/45 phút để học bài hoặc làm việc cùng nhân vật. Hết giờ Mặc Ngọc sẽ gõ chuông nhắc nghỉ và thưởng lớn Linh Khí!'
    }
  ];

  // Tâm Ma Vấn Đạo — Câu hỏi triết lý trước Đại Cảnh Giới / Phi Thăng
  const HEART_TRIALS = {
    mortal: [
      {
        q: 'Trước cửa Trúc Cơ, thiên hạ ngoài kia tranh danh đoạt lợi từng ngày. Nếu có kẻ lớn tiếng thách đấu để chứng tỏ uy danh, đạo tâm của ngươi chọn điều gì?',
        quick: [
          'Cười nhạt đóng cửa động phủ, giữ tâm tĩnh lặng tu hành lâu dài.',
          'Thuận theo tự nhiên, nhường một bước để tránh nhân quả phiền phức.',
          'Lập tức xuất thủ tranh thắng thua cho thiên hạ biết tên mình.'
        ]
      },
      {
        q: 'Đứng trước ranh giới đại cảnh giới, lòng người dễ sinh nóng vội muốn đi tắt. Theo ngươi, điều gì giữ cho đạo cơ vững bền nhất?',
        quick: [
          'Chậm mà chắc, nén vững từng hơi thở, không vội vàng cầu nhanh.',
          'Giữ sơ tâm thanh tịnh, điều hòa sinh hoạt và kiên nhẫn chờ thời.',
          'Liều lĩnh đốt cháy nguyên khí để đột phá càng nhanh càng tốt.'
        ]
      }
    ],
    spirit: [
      {
        q: 'Bước vào Linh Giới vạn tộc tranh phong, quyền lực và bảo vật bày đầy trước mắt. Điều gì khiến ngươi không đánh mất chính mình?',
        quick: [
          'Khiêm nhường ẩn tức, nhớ lấy sơ tâm thanh bình từ thuở gốc tùng năm xưa.',
          'Không tham không sân, giữ lòng bình hòa trước mọi biến động.',
          'Dùng tu vi áp đảo vạn tộc để độc chiếm tài nguyên thiên hạ.'
        ]
      }
    ],
    immortal: [
      {
        q: 'Thọ nguyên đã Dữ Thiên Đồng Thọ, trăm vạn năm trôi qua như chớp mắt. Đạo lộ vô tận này với ngươi có ý nghĩa gì?',
        quick: [
          'Tâm tĩnh thì vạn cổ đều an nhiên, mỗi hơi thở đều là tự tại.',
          'Đi chậm để ngắm mây trời thay đổi cùng tri kỷ Mặc Ngọc.',
          'Thống trị chư thiên tiên triều, bắt vạn vật phải cúi đầu.'
        ]
      }
    ],
    chaos: [
      {
        q: 'Giữa Hồng Mông Tinh Hải nơi thế giới sinh rồi diệt, ngươi muốn gửi lại điều gì cho vũ trụ sơ khai?',
        quick: [
          'Một giọt thiện niệm thanh tịnh để vạn vật tự do sinh sôi an lành.',
          'Giữ sự tĩnh lặng vô vi, không can thiệp nhân quả của chúng sinh.',
          'Phá hủy những tinh vân yếu ớt để gom lực lượng cho riêng mình.'
        ]
      }
    ]
  };

  // Quẻ Thiên Cơ Hàng Ngày (1 lần/ngày thực — buff cân bằng, có biên an toàn)
  const DAILY_OMENS = [
    {
      id: 'que_an_tinh',
      name: 'Quẻ Tĩnh Thủy',
      desc: 'Tâm lặng nước trong: giảm ngay 10% Độ Bộc Lộ và +8% tốc độ hấp thu linh khí trong ngày hôm nay.',
      qiMult: 1.08,
      essenceMult: 1.0,
      breakBonus: 0
    },
    {
      id: 'que_dao_co',
      name: 'Quẻ Bàn Thạch',
      desc: 'Đạo cơ vững như núi: cộng thêm +5% tỉ lệ đột phá trong suốt ngày hôm nay.',
      qiMult: 1.0,
      essenceMult: 1.0,
      breakBonus: 0.05
    },
    {
      id: 'que_linh_mach',
      name: 'Quẻ Linh Mạch',
      desc: 'Địa mạch hanh thông: tăng +15% sản lượng tài nguyên linh địa trong ngày hôm nay.',
      qiMult: 1.0,
      essenceMult: 1.15,
      breakBonus: 0
    },
    {
      id: 'que_ky_duyen',
      name: 'Quẻ Kỳ Duyên',
      desc: 'Gió lành đưa duyên: nhận ngay +10% linh khí hiện tại và +5% tốc độ hấp thu hôm nay.',
      qiMult: 1.05,
      essenceMult: 1.0,
      breakBonus: 0
    }
  ];

  // 4 Hình Thái Tiến Hóa của Khí Linh Mặc Ngọc theo Giới Diện
  const SPIRIT_STAGES = {
    mortal: { name: 'Cổ Ngọc Mờ Sương', desc: 'Khối ngọc cổ còn phảng phất sương núi, luôn nhắc nhở giữ tâm an tĩnh.' },
    spirit: { name: 'Linh Văn Thức Tỉnh', desc: '4 điểm linh quang xoay quanh ngọc bội, mở khóa cảm ứng thiên cơ sâu sắc.' },
    immortal: { name: 'Bát Quái Tiên Ngọc', desc: 'Vòng trận Bát Quái kim quang bao bọc, trấn áp Kỷ Nguyên Kiếp.' },
    chaos: { name: 'Hồng Mông Đạo Linh', desc: 'Song hoàn tinh vân rực sáng, đủ đạo vận cùng bạn khai sinh & đặt tên Tiểu Thế Giới.' }
  };

  // Sắc Thái Cộng Hưởng Linh Khí (Mood Resonance)
  const MOOD_META = {
    calm: { label: 'Thanh Tĩnh', icon: '🍃' },
    focus: { label: 'Định Tâm', icon: '💎' },
    rain: { label: 'Mưa Bụi Dịu', icon: '🌧️' },
    warm: { label: 'Ấm Áp', icon: '🕯️' },
    celebrate: { label: 'Rạng Rỡ', icon: '✨' }
  };

  const freeze = TSTD.Security ? TSTD.Security.deepFreeze : Object.freeze;
  TSTD.Data = freeze({
    STANCES,
    MIND_STATES,
    FOCUS_PRESETS,
    SANCTUARIES,
    MIND_ARTS,
    PROVISIONS,
    SPIRIT_MEMORIES,
    WORLD_LOGS,
    ENCOUNTERS,
    GLOSSARY,
    HEART_TRIALS,
    DAILY_OMENS,
    SPIRIT_STAGES,
    MOOD_META
  });
})(window);
