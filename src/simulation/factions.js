/**
 * Seven-faction typed data model — Emperors: Land of Chaos
 *
 * Four time-traveling emperors + three native Three Kingdoms warlords.
 * Each faction has: identity, five stats, starting territory, personality traits,
 * and action-category affinities.
 *
 * Source: DESIGN.md, README.md confirmed roster, SIMULATION_SOT.md §4.
 */

import { FACTION_COLORS, ACTION_VISUALS, STAT_DISPLAY } from '../design-tokens.js';

// ─── Stat Definitions ────────────────────────────────────────────────────────
/**
 * @typedef {Object} FactionStats
 * @property {number} binhLuc    - Military strength (troops count, 0-100k range)
 * @property {number} luongThao  - Supply/provisions (0-100k range)
 * @property {number} lanhTho    - Territory (commandery count, 0-42)
 * @property {number} danTam     - Popular support (0-100 percentage)
 * @property {number} uyTin      - Prestige/reputation (0-100)
 */

/**
 * @typedef {'tan_cong'|'ngoai_giao'|'noi_chinh'|'muu_ke'|'cung_co'} ActionCategory
 */

/**
 * @typedef {Object} ActionAffinity
 * @property {ActionCategory} category
 * @property {number} weight - 0.0 to 1.0 preference weight
 */

/**
 * @typedef {Object} PersonalityTraits
 * @property {number} aggression    - 0-10
 * @property {number} diplomacy     - 0-10
 * @property {number} cunning       - 0-10
 * @property {number} administration - 0-10
 * @property {number} charisma      - 0-10
 * @property {string} historicalStyle - brief descriptor
 */

/**
 * @typedef {Object} Faction
 * @property {string} id
 * @property {string} name
 * @property {string} leader
 * @property {string} era - original historical era
 * @property {boolean} isTimeTravel - true for the 4 emperors
 * @property {string} description
 * @property {FactionStats} stats
 * @property {string[]} startingTerritory - commandery IDs
 * @property {string} capital - commandery ID
 * @property {PersonalityTraits} personality
 * @property {ActionAffinity[]} actionAffinities
 * @property {Object} colors - from design tokens
 */

// ─── Faction Registry ────────────────────────────────────────────────────────

/** @type {Faction[]} */
export const FACTIONS = [
  // ═══ TIME-TRAVELING EMPERORS ═══
  {
    id: 'qin',
    name: 'Tần',
    leader: 'Tần Thủy Hoàng (Doanh Chính)',
    era: 'Tần (221-210 TCN)',
    isTimeTravel: true,
    description: 'Vị hoàng đế thống nhất đầu tiên. Tàn nhẫn, hiệu quả, tin tuyệt đối vào pháp trị và sức mạnh quân sự. Mục tiêu: thống nhất bằng bất kỳ giá nào.',
    stats: {
      binhLuc: 45000,
      luongThao: 35000,
      lanhTho: 5,
      danTam: 40,
      uyTin: 75,
    },
    startingTerritory: ['hedong', 'hongnong', 'jingzhaoyin', 'hanzhong', 'longxi'],
    capital: 'jingzhaoyin',
    personality: {
      aggression: 9,
      diplomacy: 3,
      cunning: 7,
      administration: 9,
      charisma: 6,
      historicalStyle: 'Legalist conqueror — prefers overwhelming force, centralized control, and infrastructure before expansion.',
    },
    actionAffinities: [
      { category: 'tan_cong', weight: 0.35 },
      { category: 'cung_co', weight: 0.30 },
      { category: 'noi_chinh', weight: 0.20 },
      { category: 'muu_ke', weight: 0.10 },
      { category: 'ngoai_giao', weight: 0.05 },
    ],
    colors: FACTION_COLORS.qin,
  },

  {
    id: 'tang',
    name: 'Đường',
    leader: 'Lý Thế Dân (Đường Thái Tông)',
    era: 'Đường (626-649)',
    isTimeTravel: true,
    description: 'Minh quân lý tưởng. Giỏi quân sự lẫn chính trị, biết dùng người và nghe gián. Mục tiêu: xây dựng triều đại vĩ đại qua cả cứng lẫn mềm.',
    stats: {
      binhLuc: 38000,
      luongThao: 40000,
      lanhTho: 4,
      danTam: 70,
      uyTin: 80,
    },
    startingTerritory: ['taiyuan', 'shangdang', 'yanmen', 'xihe'],
    capital: 'taiyuan',
    personality: {
      aggression: 7,
      diplomacy: 8,
      cunning: 7,
      administration: 9,
      charisma: 10,
      historicalStyle: 'Balanced ruler — wins loyalty through merit, fights decisively when needed, builds lasting institutions.',
    },
    actionAffinities: [
      { category: 'ngoai_giao', weight: 0.25 },
      { category: 'tan_cong', weight: 0.25 },
      { category: 'noi_chinh', weight: 0.25 },
      { category: 'cung_co', weight: 0.15 },
      { category: 'muu_ke', weight: 0.10 },
    ],
    colors: FACTION_COLORS.tang,
  },

  {
    id: 'ming',
    name: 'Minh',
    leader: 'Chu Nguyên Chương (Minh Thái Tổ)',
    era: 'Minh (1368-1398)',
    isTimeTravel: true,
    description: 'Từ nông dân khởi nghĩa tới hoàng đế. Đa nghi, tàn bạo với nội bộ, nhưng hiểu dân và giỏi chiến tranh du kích. Mục tiêu: diệt hết đối thủ rồi xây dựng.',
    stats: {
      binhLuc: 35000,
      luongThao: 30000,
      lanhTho: 4,
      danTam: 65,
      uyTin: 55,
    },
    startingTerritory: ['lujiang', 'jiujiang', 'danyang', 'yuzhang'],
    capital: 'danyang',
    personality: {
      aggression: 8,
      diplomacy: 4,
      cunning: 9,
      administration: 7,
      charisma: 7,
      historicalStyle: 'Peasant emperor — cunning, paranoid, purges allies, excels at guerrilla warfare and espionage.',
    },
    actionAffinities: [
      { category: 'muu_ke', weight: 0.30 },
      { category: 'tan_cong', weight: 0.25 },
      { category: 'noi_chinh', weight: 0.20 },
      { category: 'cung_co', weight: 0.15 },
      { category: 'ngoai_giao', weight: 0.10 },
    ],
    colors: FACTION_COLORS.ming,
  },

  {
    id: 'han',
    name: 'Hán',
    leader: 'Lưu Triệt (Hán Vũ Đế)',
    era: 'Hán (141-87 TCN)',
    isTimeTravel: true,
    description: 'Hoàng đế bành trướng vĩ đại nhất nhà Hán. Tham vọng vô hạn, sẵn sàng vắt kiệt dân cho vinh quang. Mục tiêu: thiên hạ phải biết tên, không ai dám kháng.',
    stats: {
      binhLuc: 42000,
      luongThao: 38000,
      lanhTho: 5,
      danTam: 50,
      uyTin: 70,
    },
    startingTerritory: ['yingchuan', 'runan', 'chenliu', 'henei', 'henan'],
    capital: 'yingchuan',
    personality: {
      aggression: 8,
      diplomacy: 6,
      cunning: 6,
      administration: 8,
      charisma: 8,
      historicalStyle: 'Expansionist — combines grand campaigns with bureaucratic machinery, drains resources for glory.',
    },
    actionAffinities: [
      { category: 'tan_cong', weight: 0.30 },
      { category: 'noi_chinh', weight: 0.25 },
      { category: 'ngoai_giao', weight: 0.20 },
      { category: 'cung_co', weight: 0.15 },
      { category: 'muu_ke', weight: 0.10 },
    ],
    colors: FACTION_COLORS.han,
  },

  // ═══ NATIVE THREE KINGDOMS WARLORDS ═══
  {
    id: 'wei',
    name: 'Ngụy',
    leader: 'Tào Tháo',
    era: 'Tam Quốc bản địa',
    isTimeTravel: false,
    description: 'Gian hùng — thiên tài quân sự và chính trị, không tin ai, dùng người bất kể xuất thân. Thực dụng tuyệt đối.',
    stats: {
      binhLuc: 55000,
      luongThao: 50000,
      lanhTho: 8,
      danTam: 55,
      uyTin: 85,
    },
    startingTerritory: ['dongjun', 'puyang', 'jiyin', 'shanyang', 'dongping', 'taishan', 'langya', 'beihai'],
    capital: 'dongjun',
    personality: {
      aggression: 8,
      diplomacy: 6,
      cunning: 10,
      administration: 9,
      charisma: 8,
      historicalStyle: 'Pragmatic genius — uses every tool available, meritocracy, accepts short-term dishonor for long-term gain.',
    },
    actionAffinities: [
      { category: 'tan_cong', weight: 0.25 },
      { category: 'muu_ke', weight: 0.25 },
      { category: 'noi_chinh', weight: 0.20 },
      { category: 'ngoai_giao', weight: 0.15 },
      { category: 'cung_co', weight: 0.15 },
    ],
    colors: FACTION_COLORS.wei,
  },

  {
    id: 'shu',
    name: 'Thục',
    leader: 'Lưu Bị',
    era: 'Tam Quốc bản địa',
    isTimeTravel: false,
    description: 'Nhân đức — chậm nhưng bền, thu phục lòng người bằng nghĩa. Yếu giai đoạn đầu nhưng trung thành cao.',
    stats: {
      binhLuc: 25000,
      luongThao: 20000,
      lanhTho: 2,
      danTam: 80,
      uyTin: 65,
    },
    startingTerritory: ['xinye', 'xiangyang'],
    capital: 'xinye',
    personality: {
      aggression: 4,
      diplomacy: 9,
      cunning: 5,
      administration: 6,
      charisma: 10,
      historicalStyle: 'Benevolent wanderer — builds loyalty slowly, relies on exceptional officers, never abandons followers.',
    },
    actionAffinities: [
      { category: 'ngoai_giao', weight: 0.30 },
      { category: 'cung_co', weight: 0.25 },
      { category: 'noi_chinh', weight: 0.20 },
      { category: 'tan_cong', weight: 0.15 },
      { category: 'muu_ke', weight: 0.10 },
    ],
    colors: FACTION_COLORS.shu,
  },

  {
    id: 'wu',
    name: 'Ngô',
    leader: 'Tôn Quyền',
    era: 'Tam Quốc bản địa',
    isTimeTravel: false,
    description: 'Giữ Giang Đông — phòng thủ mạnh, thủy quân vượt trội, ngoại giao linh hoạt. Không chủ động bành trướng nhưng khó đánh.',
    stats: {
      binhLuc: 35000,
      luongThao: 45000,
      lanhTho: 6,
      danTam: 70,
      uyTin: 60,
    },
    startingTerritory: ['wujun', 'kuaiji', 'huiji', 'poyang', 'changsha', 'guiyang'],
    capital: 'wujun',
    personality: {
      aggression: 5,
      diplomacy: 8,
      cunning: 7,
      administration: 7,
      charisma: 7,
      historicalStyle: 'Defensive opportunist — holds river line, builds navy, strikes only when advantage is clear.',
    },
    actionAffinities: [
      { category: 'cung_co', weight: 0.30 },
      { category: 'ngoai_giao', weight: 0.25 },
      { category: 'noi_chinh', weight: 0.20 },
      { category: 'tan_cong', weight: 0.15 },
      { category: 'muu_ke', weight: 0.10 },
    ],
    colors: FACTION_COLORS.wu,
  },
];

// ─── Helper Functions ────────────────────────────────────────────────────────

/** @type {Map<string, Faction>} */
const _factionMap = new Map(FACTIONS.map(f => [f.id, f]));

/**
 * Get a faction by ID.
 * @param {string} id
 * @returns {Faction|undefined}
 */
export function getFaction(id) {
  return _factionMap.get(id);
}

/**
 * Get all faction IDs.
 * @returns {string[]}
 */
export function getAllFactionIds() {
  return FACTIONS.map(f => f.id);
}

/**
 * Get only the time-traveling emperor factions.
 * @returns {Faction[]}
 */
export function getEmperors() {
  return FACTIONS.filter(f => f.isTimeTravel);
}

/**
 * Get the native Three Kingdoms warlord factions.
 * @returns {Faction[]}
 */
export function getNativeWarlords() {
  return FACTIONS.filter(f => !f.isTimeTravel);
}

/**
 * Get the dominant action category for a faction (highest weight).
 * @param {string} factionId
 * @returns {ActionCategory|null}
 */
export function getDominantAction(factionId) {
  const faction = getFaction(factionId);
  if (!faction) return null;
  return faction.actionAffinities.reduce((best, cur) =>
    cur.weight > best.weight ? cur : best
  ).category;
}

/**
 * Validate that a faction's action affinities sum to 1.0 (±0.01).
 * @param {Faction} faction
 * @returns {boolean}
 */
export function validateAffinities(faction) {
  const sum = faction.actionAffinities.reduce((s, a) => s + a.weight, 0);
  return Math.abs(sum - 1.0) < 0.01;
}
