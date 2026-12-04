// =====================================================================
//  DATA: map, vũ khí, giáp, món ăn, talent, quái thường (theo GDD mục 1, 5, 13)
// =====================================================================
const DMG_TYPES = ['Chém', 'Đập', 'Đạn'];
const EL_NAMES = { fire: 'Hỏa', ice: 'Băng', thunder: 'Lôi', water: 'Thủy', poison: 'Độc' };
const EL_IDX = { fire: 0, ice: 1, thunder: 2, water: 3 };
const EL_COL = { fire: '#ff7a2e', ice: '#8fd8ff', thunder: '#ffe24a', water: '#3fa9ff', poison: '#b86bff' };

const MAPS = [
  { name: 'Rừng Rậm Khai Nguyên', en: 'Primordial Jungle', stdHP: 100, dps: 25, ground: '#34502c', ground2: '#2a4324', deco: '#4d7a3a', wall: '#1c2e18',
    mobs: [{ name: 'Bọ Rêu', type: 'melee', col: '#7fae55' }, { name: 'Hoa Phun Độc', type: 'ranged', col: '#c06bd0', status: 'poison', projCol: '#b86bff' }],
    common: 'Vảy Rêu Rừng', mini: 'ape', apex: 'sylvaroth', meal: 'Súp Rêu Rừng' },
  { name: 'Sa Mạc Hoang Sơ', en: 'Barren Wastes', stdHP: 130, dps: 32, ground: '#b89a5e', ground2: '#a4874f', deco: '#8d6f3c', wall: '#5e4527',
    mobs: [{ name: 'Bọ Cạp Cát', type: 'melee', col: '#c9a25b' }, { name: 'Kền Kền Đá', type: 'ranged', col: '#8b6b4a', projCol: '#d9b27a' }],
    common: 'Mai Cát Vàng', mini: 'centipede', apex: 'karkadonn', meal: 'Thịt Nướng Sa Mạc' },
  { name: 'Núi Băng 0 Độ', en: 'Sub-Zero Peaks', stdHP: 160, dps: 40, ground: '#cfdce6', ground2: '#b9cad8', deco: '#9fb6c8', wall: '#6e8597',
    mobs: [{ name: 'Sói Tuyết', type: 'melee', col: '#e8eef5' }, { name: 'Tinh Linh Băng', type: 'ranged', col: '#7fc7f0', status: 'frost', projCol: '#bfe8ff' }],
    common: 'Lông Tuyết', mini: 'wolf', apex: 'glaciavern', meal: 'Trà Tuyết Sơn' },
  { name: 'Núi Lửa Hoang Tàn', en: 'Scorched Caldera', stdHP: 195, dps: 50, ground: '#3a2a26', ground2: '#2c201d', deco: '#4b3530', wall: '#1a1110',
    mobs: [{ name: 'Thằn Lằn Nham', type: 'melee', col: '#c4512b' }, { name: 'Ốc Lửa', type: 'ranged', col: '#e08a3a', status: 'burn', projCol: '#ff8a2e' }],
    common: 'Đá Bazan Vụn', mini: 'turtle', apex: 'ignis', meal: 'Hầm Lưu Huỳnh' },
  { name: 'Đại Dương Đêm Đen', en: 'Abyssal Ocean', stdHP: 235, dps: 60, ground: '#0f2433', ground2: '#0b1c29', deco: '#163648', wall: '#040b11',
    mobs: [{ name: 'Cá Răng Kiếm', type: 'melee', col: '#3e8fa8' }, { name: 'Sứa Điện', type: 'ranged', col: '#9a7bff', status: 'para', projCol: '#c9b6ff' }],
    common: 'Vảy Biển Đêm', mini: 'eel', apex: 'thalassor', meal: 'Gỏi Hải Quang' },
];
MAPS.forEach((m, i) => { m.idx = i; m.stdDEF = 15 * i; });

// ---------- vũ khí ----------
const WEAPONS = {
  gs: { name: 'Đại Kiếm', type: 0, atk: [22, 30, 40, 50, 62, 75], desc: 'Chém 1,0 · giữ chuột để nạp 3 cấp (1,8 / 2,8 / 4,2)' },
  db: { name: 'Song Đao', type: 0, atk: [20, 27, 36, 45, 56, 68], desc: 'Combo 4 nhịp × 0,4, chém liên hoàn cực nhanh' },
  hm: { name: 'Búa Chiến', type: 1, atk: [22, 30, 40, 50, 62, 75], desc: 'Đập 1,1 · nạp 3 cấp (1,7 / 2,6 / 3,8), cấp 3 đập tròn · gây KO đầu' },
  bw: { name: 'Nỏ Nặng', type: 2, atk: [18, 24, 32, 40, 50, 60], desc: 'Giữ chuột bắn 6 phát/giây × 0,46, đạn mang nguyên tố của vũ khí' },
};
const TIER_ELEM = [null, 'poison', null, 'ice', 'fire', 'thunder'];
const TIER_NAMES = ['Sơ Khai', 'Thảo Mộc', 'Huyền Thiết', 'Vĩnh Hàn', 'Viêm Ngục', 'Thâm Hải'];
const ARMORS = [
  { name: 'Áo Vải', def: 0, skill: 'Không có' },
  { name: 'Giáp Rêu', def: 15, skill: 'Miễn Độc và Đảo phím', immune: ['poison', 'reverse'] },
  { name: 'Giáp Đá Đen', def: 30, skill: 'Không bị đẩy lùi bởi đòn T1', noKnockT1: true },
  { name: 'Giáp Pha Lê', def: 45, skill: 'Miễn Tê cóng', immune: ['frost'] },
  { name: 'Giáp Nham', def: 60, skill: 'Miễn Bỏng', immune: ['burn'] },
  { name: 'Giáp Thâm Hải', def: 75, skill: 'Tầm nhìn trong tối +3 m', vision: 3 },
];
const MEALS = [
  { name: 'Súp Rêu Rừng', map: 0, desc: 'HP tối đa +15%', apply: (s) => { s.maxHp *= 1.15; } },
  { name: 'Thịt Nướng Sa Mạc', map: 1, desc: 'ATK +8%', apply: (s) => { s.atkMul *= 1.08; } },
  { name: 'Trà Tuyết Sơn', map: 2, desc: 'Hồi thể lực +25%', apply: (s) => { s.stamRegen *= 1.25; } },
  { name: 'Hầm Lưu Huỳnh', map: 3, desc: 'Nhận sát thương −10%', apply: (s) => { s.dmgTaken *= 0.9; } },
  { name: 'Gỏi Hải Quang', map: 4, desc: 'Thêm 1 bình thuốc', apply: (s) => { s.potions += 1; } },
];
const TALENTS = [
  { id: 'sharp', name: 'Lưỡi Sắc', desc: 'ATK +12%', apply: (s) => { s.atkMul *= 1.12; } },
  { id: 'crit', name: 'Mắt Ưng', desc: 'Chí mạng +10%', apply: (s) => { s.crit += 0.1; } },
  { id: 'wind', name: 'Bước Gió', desc: 'Lướt tốn 19 thể lực thay vì 25', apply: (s) => { s.dashCost = Math.min(s.dashCost, 19); } },
  { id: 'heart', name: 'Tim Thép', desc: 'HP tối đa +20%', apply: (s) => { s.maxHp *= 1.2; } },
  { id: 'break', name: 'Phá Giáp', desc: 'Sát thương vào Part HP +30%', apply: (s) => { s.partMul *= 1.3; } },
  { id: 'charge', name: 'Nạp Nhanh', desc: 'Nạp đòn nhanh hơn 25%', apply: (s) => { s.chargeMul *= 1.25; } },
  { id: 'perfect', name: 'Né Hoàn Hảo', desc: 'Lướt xuyên đòn → đòn kế tiếp +50%', apply: (s) => { s.perfect = true; } },
  { id: 'potion', name: 'Bình Thuốc', desc: '+1 bình thuốc', apply: (s) => { s.potions += 1; } },
  { id: 'stone', name: 'Da Đá', desc: 'Nhận sát thương −10%', apply: (s) => { s.dmgTaken *= 0.9; } },
  { id: 'leech', name: 'Huyết Thực', desc: 'Cứ 6 đòn trúng hồi 1% HP', apply: (s) => { s.leech = true; } },
  { id: 'tough', name: 'Dẻo Dai', desc: 'Hồi thể lực +25%', apply: (s) => { s.stamRegen *= 1.25; } },
  { id: 'quake', name: 'Chấn Động', desc: 'Tích Flinch và KO +30%', apply: (s) => { s.flinchMul *= 1.3; } },
];
const TALENT_STAGES = new Set([3, 6, 9, 10, 13, 16, 19]);

// ---------- nguyên liệu ----------
const MINI_MATS = ['Rêu Lưng Hầu', 'Càng Hàm Sa Trùng', 'Tinh Thể Lang Vương', 'Đá Miệng Núi Quy', 'Cơ Quan Lôi Điện'];
const BOSS_COMMON = ['Vảy Rêu Cổ', 'Da Bụng Cát Nung', 'Vảy Pha Lê Trong', 'Vảy Bazan Nóng', 'Vảy Đen Tuyền'];
const GEMS = ['Ngọc Lục Lân', 'Ngọc Huyền Sa', 'Ngọc Vĩnh Băng', 'Ngọc Hỏa Tâm', 'Ngọc Thâm Uyên'];
// nguyên liệu chính & phụ cho công thức bậc N (GDD 13)
const RECIPE_MATS = [
  ['Sừng Hoa Lân Tinh', 'Màng Lá Cổ Thụ'],
  ['Sừng Khoan Huyền Thiết', 'Giáp Đá Đen Nứt'],
  ['Mào Băng Vĩnh Cửu', 'Màng Cánh Pha Lê'],
  ['Hàm Nham Thạch', 'Vây Tản Nhiệt Rực Cam'],
  ['Đèn Dụ Thâm Uyên', 'Xúc Tu Vực Thẳm'],
];
function recipeFor(tier) {
  const k = tier - 1;
  return [[RECIPE_MATS[k][0], 2], [RECIPE_MATS[k][1], 1], [MINI_MATS[k], 1], [MAPS[k].common, 6]];
}
