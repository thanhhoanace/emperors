/**
 * Three Kingdoms World Data — v3 (TW:3K-accurate)
 *
 * Geography is reconciled against IMRZ/twtk-interactive-map `regions.json`
 * (Total War: Three Kingdoms campaign map). All positions are normalized
 * fractions derived from TW settlement coordinates:
 *   qf: 0 = far West, 1 = far East   (matches TW x)
 *   rf: 0 = far North, 1 = far South (TW y is north-up, so rf = 1 - ny)
 * See tools/twtk_ref/anchors.json for the full extracted anchor table.
 *
 * Map grid aspect is set to match the TW landmass (~1.07 W/H).
 * PURE DATA + helpers. No rendering.
 */

// === 1. MAP CONFIG ===
// Aspect: worldW/worldH = 1.1547 * COLS/ROWS ≈ 1.078 (matches TW ~1.073).
export const TK_MAP = { COLS: 140, ROWS: 150, ORIGIN: 'NW' };
export const MAP_COLS = TK_MAP.COLS;
export const MAP_ROWS = TK_MAP.ROWS;

// Landmass is inset into the grid so the playable China shape has room for
// coastal sea on E/S and frontier land on W/N, matching the TW:3K framing.
const Q_OFF = 0.06, Q_SPAN = 0.88;
const R_OFF = 0.05, R_SPAN = 0.90;

/** Normalized land fraction (qf,rf in 0..1) -> hex (q,r), inset into grid. */
function geo(qf, rf) {
  return {
    q: Math.round((Q_OFF + qf * Q_SPAN) * (TK_MAP.COLS - 1)),
    r: Math.round((R_OFF + rf * R_SPAN) * (TK_MAP.ROWS - 1)),
  };
}

// === 2. PROVINCES - 13 chau (anchors = approx centroid in qf,rf) ===
export const PROVINCES = [
  { id: 'sili',  nameVi: 'Tu Le',     pinyin: 'Sili',      region: 'central', anchor: geo(0.50, 0.30) },
  { id: 'yu',    nameVi: 'Du Chau',   pinyin: 'Yuzhou',    region: 'central', anchor: geo(0.67, 0.40) },
  { id: 'ji',    nameVi: 'Ky Chau',   pinyin: 'Jizhou',    region: 'north',   anchor: geo(0.71, 0.16) },
  { id: 'yan',   nameVi: 'Duyen Chau',pinyin: 'Yanzhou',   region: 'central', anchor: geo(0.72, 0.28) },
  { id: 'qing',  nameVi: 'Thanh Chau',pinyin: 'Qingzhou',  region: 'north',   anchor: geo(0.84, 0.20) },
  { id: 'xu',    nameVi: 'Tu Chau',   pinyin: 'Xuzhou',    region: 'central', anchor: geo(0.83, 0.36) },
  { id: 'jing',  nameVi: 'Kinh Chau', pinyin: 'Jingzhou',  region: 'south',   anchor: geo(0.56, 0.52) },
  { id: 'yang',  nameVi: 'Duong Chau',pinyin: 'Yangzhou',  region: 'south',   anchor: geo(0.86, 0.49) },
  { id: 'yi',    nameVi: 'Ich Chau',  pinyin: 'Yizhou',    region: 'south',   anchor: geo(0.27, 0.51) },
  { id: 'liang', nameVi: 'Luong Chau',pinyin: 'Liangzhou', region: 'north',   anchor: geo(0.16, 0.20) },
  { id: 'bing',  nameVi: 'Tinh Chau', pinyin: 'Bingzhou',  region: 'north',   anchor: geo(0.55, 0.17) },
  { id: 'you',   nameVi: 'U Chau',    pinyin: 'Youzhou',   region: 'north',   anchor: geo(0.78, 0.08) },
  { id: 'jiao',  nameVi: 'Giao Chau', pinyin: 'Jiaozhi',   region: 'south',   anchor: geo(0.45, 0.84) },
];

// === 3. COMMANDERIES - 42 quan (qf,rf from TW anchors) ===
export const COMMANDERIES = [
  // Luong Chau (Gansu / NW)
  { id: 'wuwei',     nameHV: 'Vu Uy',      nameEN: 'Wuwei',     provinceId: 'liang', hex: geo(0.112, 0.146), tier: 'major' },
  { id: 'jincheng',  nameHV: 'Kim Thanh',  nameEN: 'Jincheng',  provinceId: 'liang', hex: geo(0.155, 0.231), tier: 'minor' },
  { id: 'tianshui',  nameHV: 'Thien Thuy', nameEN: 'Tianshui',  provinceId: 'liang', hex: geo(0.250, 0.270), tier: 'major' },
  // Sili (Guanzhong + Luoyang)
  { id: 'changan',   nameHV: 'Truong An',  nameEN: "Chang'an",  provinceId: 'sili',  hex: geo(0.405, 0.305), tier: 'capital' },
  { id: 'luoyang',   nameHV: 'Lac Duong',  nameEN: 'Luoyang',   provinceId: 'sili',  hex: geo(0.608, 0.294), tier: 'capital' },
  // Tinh Chau (Shanxi)
  { id: 'taiyuan',   nameHV: 'Thai Nguyen',nameEN: 'Taiyuan',   provinceId: 'bing',  hex: geo(0.554, 0.164), tier: 'major' },
  { id: 'shangdang', nameHV: 'Thuong Dang',nameEN: 'Shangdang', provinceId: 'bing',  hex: geo(0.561, 0.249), tier: 'minor' },
  { id: 'yanmen',    nameHV: 'Nhan Mon',   nameEN: 'Yanmen',    provinceId: 'bing',  hex: geo(0.546, 0.103), tier: 'minor' },
  // Ky Chau (Hebei)
  { id: 'ye',        nameHV: 'Nghiep Thanh',nameEN: 'Ye',       provinceId: 'ji',    hex: geo(0.696, 0.200), tier: 'capital' },
  { id: 'nanpi',     nameHV: 'Nam Bi',     nameEN: 'Nanpi',     provinceId: 'ji',    hex: geo(0.746, 0.134), tier: 'minor' },
  { id: 'zhongshan', nameHV: 'Trung Son',  nameEN: 'Zhongshan', provinceId: 'ji',    hex: geo(0.684, 0.126), tier: 'minor' },
  // U Chau
  { id: 'youzhou',   nameHV: 'U Chau',     nameEN: 'Youzhou',   provinceId: 'you',   hex: geo(0.756, 0.067), tier: 'major' },
  { id: 'beiping',   nameHV: 'Bac Binh',   nameEN: 'Beiping',   provinceId: 'you',   hex: geo(0.810, 0.078), tier: 'minor' },
  // Du Chau / Sili Dong (Henan SE)
  { id: 'xuchang',   nameHV: 'Hua Xuong',  nameEN: 'Xuchang',   provinceId: 'yu',    hex: geo(0.659, 0.321), tier: 'major' },
  { id: 'chenliu',   nameHV: 'Tran Luu',   nameEN: 'Chenliu',   provinceId: 'yan',   hex: geo(0.705, 0.290), tier: 'minor' },
  { id: 'yingchuan', nameHV: 'Dinh Xuyen', nameEN: 'Yingchuan', provinceId: 'yu',    hex: geo(0.645, 0.385), tier: 'major' },
  { id: 'runan',     nameHV: 'Nhu Nam',    nameEN: 'Runan',     provinceId: 'yu',    hex: geo(0.686, 0.449), tier: 'minor' },
  // Thanh Chau (Shandong)
  { id: 'linzi',     nameHV: 'Lam Tu',     nameEN: 'Linzi',     provinceId: 'qing',  hex: geo(0.805, 0.213), tier: 'major' },
  { id: 'beihai',    nameHV: 'Bac Hai',    nameEN: 'Beihai',    provinceId: 'qing',  hex: geo(0.857, 0.207), tier: 'minor' },
  { id: 'pingyuan',  nameHV: 'Binh Nguyen',nameEN: 'Pingyuan',  provinceId: 'qing',  hex: geo(0.773, 0.177), tier: 'minor' },
  { id: 'donglai',   nameHV: 'Dong Lai',   nameEN: 'Donglai',   provinceId: 'qing',  hex: geo(0.921, 0.170), tier: 'minor' },
  // Tu Chau (Jiangsu N)
  { id: 'xiapi',     nameHV: 'Ha Bi',      nameEN: 'Xiapi',     provinceId: 'xu',    hex: geo(0.820, 0.345), tier: 'major' },
  { id: 'pengcheng', nameHV: 'Banh Thanh', nameEN: 'Pengcheng', provinceId: 'xu',    hex: geo(0.775, 0.352), tier: 'major' },
  { id: 'guangling', nameHV: 'Quang Lang', nameEN: 'Guangling', provinceId: 'xu',    hex: geo(0.893, 0.383), tier: 'minor' },
  // Kinh Chau Bac (Hubei)
  { id: 'xiangyang', nameHV: 'Tuong Duong',nameEN: 'Xiangyang', provinceId: 'jing',  hex: geo(0.551, 0.412), tier: 'major' },
  { id: 'jiangling', nameHV: 'Giang Lang', nameEN: 'Jiangling', provinceId: 'jing',  hex: geo(0.538, 0.518), tier: 'major' },
  { id: 'jiangxia',  nameHV: 'Giang Ha',   nameEN: 'Jiangxia',  provinceId: 'jing',  hex: geo(0.637, 0.515), tier: 'minor' },
  { id: 'nanyang',   nameHV: 'Nam Duong',  nameEN: 'Nanyang',   provinceId: 'jing',  hex: geo(0.573, 0.359), tier: 'major' },
  // Kinh Chau Nam (Hunan)
  { id: 'changsha',  nameHV: 'Truong Sa',  nameEN: 'Changsha',  provinceId: 'jing',  hex: geo(0.592, 0.610), tier: 'major' },
  { id: 'lingling',  nameHV: 'Linh Lang',  nameEN: 'Lingling',  provinceId: 'jing',  hex: geo(0.533, 0.704), tier: 'minor' },
  { id: 'guiyang',   nameHV: 'Que Duong',  nameEN: 'Guiyang',   provinceId: 'jing',  hex: geo(0.630, 0.740), tier: 'minor' },
  // Ich Chau (Sichuan)
  { id: 'chengdu',   nameHV: 'Thanh Do',   nameEN: 'Chengdu',   provinceId: 'yi',    hex: geo(0.178, 0.486), tier: 'capital' },
  { id: 'hanzhong',  nameHV: 'Han Trung',  nameEN: 'Hanzhong',  provinceId: 'yi',    hex: geo(0.324, 0.354), tier: 'major' },
  { id: 'jiangzhou', nameHV: 'Giang Chau', nameEN: 'Jiangzhou', provinceId: 'yi',    hex: geo(0.306, 0.540), tier: 'minor' },
  { id: 'yizhou',    nameHV: 'Ich Chau',   nameEN: 'Yizhou',    provinceId: 'yi',    hex: geo(0.247, 0.574), tier: 'minor' },
  // Duong Chau (SE / lower Yangtze)
  { id: 'jianye',    nameHV: 'Kien Nghiep',nameEN: 'Jianye',    provinceId: 'yang',  hex: geo(0.882, 0.446), tier: 'capital' },
  { id: 'wujun',     nameHV: 'Ngo Quan',   nameEN: 'Wu Jun',    provinceId: 'yang',  hex: geo(0.900, 0.500), tier: 'major' },
  { id: 'kuaiji',    nameHV: 'Coi Ke',     nameEN: 'Kuaiji',    provinceId: 'yang',  hex: geo(0.973, 0.540), tier: 'major' },
  { id: 'lujiang',   nameHV: 'Lo Giang',   nameEN: 'Lujiang',   provinceId: 'yang',  hex: geo(0.763, 0.480), tier: 'minor' },
  // Giao Chau (Lingnan + N Vietnam)
  { id: 'nanhai',    nameHV: 'Nam Hai',    nameEN: 'Nanhai',    provinceId: 'jiao',  hex: geo(0.654, 0.848), tier: 'major' },
  { id: 'jiaozhi_c', nameHV: 'Giao Chi',   nameEN: 'Jiaozhi',   provinceId: 'jiao',  hex: geo(0.304, 0.874), tier: 'minor' },
  { id: 'cangwu',    nameHV: 'Thuong Ngo', nameEN: 'Cangwu',    provinceId: 'jiao',  hex: geo(0.540, 0.814), tier: 'minor' },
  // === Expansion v2 (2026-06-21): 24 TW:3K capital anchors, node-validated
  // (all isLand, !lake, !mountain, >=4 hex from every existing settlement). ===
  { id: 'shoufang',  nameHV: 'Sang Phuong', nameEN: 'Shuofang',  provinceId: 'bing',  hex: geo(0.408, 0.05),  tier: 'minor' },
  { id: 'daijun',    nameHV: 'Dai Quan',    nameEN: 'Daijun',    provinceId: 'ji',    hex: geo(0.681, 0.076), tier: 'minor' },
  { id: 'xihe',      nameHV: 'Tay Ha',      nameEN: 'Xihe',      provinceId: 'bing',  hex: geo(0.486, 0.155), tier: 'minor' },
  { id: 'anding',    nameHV: 'An Dinh',     nameEN: 'Anding',    provinceId: 'sili',  hex: geo(0.348, 0.229), tier: 'major' },
  { id: 'dongjun',   nameHV: 'Dong Quan',   nameEN: 'Dongjun',   provinceId: 'yan',   hex: geo(0.75,  0.235), tier: 'major' },
  { id: 'henei',     nameHV: 'Ha Noi',      nameEN: 'Henei',     provinceId: 'yan',   hex: geo(0.683, 0.26),  tier: 'minor' },
  { id: 'hedong',    nameHV: 'Ha Dong',     nameEN: 'Hedong',    provinceId: 'sili',  hex: geo(0.492, 0.262), tier: 'minor' },
  { id: 'donghai',   nameHV: 'Dong Hai',    nameEN: 'Donghai',   provinceId: 'xu',    hex: geo(0.854, 0.321), tier: 'minor' },
  { id: 'wudu',      nameHV: 'Vu Do',       nameEN: 'Wudu',      provinceId: 'liang', hex: geo(0.267, 0.318), tier: 'minor' },
  { id: 'chenjun',   nameHV: 'Tran Quan',   nameEN: 'Chenjun',   provinceId: 'yu',    hex: geo(0.719, 0.35),  tier: 'minor' },
  { id: 'shangyong', nameHV: 'Thuong Dung', nameEN: 'Shangyong', provinceId: 'sili',  hex: geo(0.455, 0.394), tier: 'minor' },
  { id: 'baxi',      nameHV: 'Ba Tay',      nameEN: 'Baxi',      provinceId: 'yi',    hex: geo(0.291, 0.431), tier: 'major' },
  { id: 'yangzhou_q',nameHV: 'Duong Chau',  nameEN: 'Yangzhou',  provinceId: 'xu',    hex: geo(0.8,   0.435), tier: 'major' },
  { id: 'xindu',     nameHV: 'Tan Do',      nameEN: 'Xindu',     provinceId: 'yang',  hex: geo(0.879, 0.538), tier: 'minor' },
  { id: 'fuling',    nameHV: 'Phu Lang',    nameEN: 'Fuling',    provinceId: 'yi',    hex: geo(0.381, 0.554), tier: 'minor' },
  { id: 'wuling',    nameHV: 'Vu Lang',     nameEN: 'Wuling',    provinceId: 'jing',  hex: geo(0.424, 0.601), tier: 'minor' },
  { id: 'jianan',    nameHV: 'Kien An',     nameEN: "Jian'an",   provinceId: 'yang',  hex: geo(0.876, 0.655), tier: 'minor' },
  { id: 'yuzhang',   nameHV: 'Du Chuong',   nameEN: 'Yuzhang',   provinceId: 'yang',  hex: geo(0.731, 0.65),  tier: 'major' },
  { id: 'yunnan',    nameHV: 'Van Nam',     nameEN: 'Yunnan',    provinceId: 'yi',    hex: geo(0.045, 0.684), tier: 'major' },
  { id: 'zangke',    nameHV: 'Tang Kha',    nameEN: 'Zangke',    provinceId: 'jiao',  hex: geo(0.348, 0.681), tier: 'minor' },
  { id: 'luling',    nameHV: 'Lo Lang',     nameEN: 'Luling',    provinceId: 'jing',  hex: geo(0.696, 0.72),  tier: 'minor' },
  { id: 'yulin',     nameHV: 'Uat Lam',     nameEN: 'Yulin',     provinceId: 'jiao',  hex: geo(0.472, 0.848), tier: 'minor' },
  { id: 'gaoliang',  nameHV: 'Cao Luong',   nameEN: 'Gaoliang',  provinceId: 'jiao',  hex: geo(0.595, 0.867), tier: 'minor' },
  { id: 'hepu',      nameHV: 'Hop Pho',     nameEN: 'Hepu',      provinceId: 'jiao',  hex: geo(0.417, 0.886), tier: 'minor' },
];

// Legacy alias
export const CITIES = COMMANDERIES;

// === 4. PASSES - 7 ai quan (qf,rf from TW gate_pass anchors) ===
export const PASSES = [
  { id: 'hulao',   nameVi: 'Ho Lao Quan',   hex: geo(0.674, 0.290), connects: 'Lac Duong <-> phia Dong' },
  { id: 'hangu',   nameVi: 'Ham Coc Quan',  hex: geo(0.533, 0.301), connects: 'Lac Duong <-> Quan Trung' },
  { id: 'tong',    nameVi: 'Dong Quan',     hex: geo(0.464, 0.301), connects: 'Truong An <-> phia Dong' },
  { id: 'wu',      nameVi: 'Vu Quan',       hex: geo(0.450, 0.319), connects: 'Quan Trung <-> Kinh Chau' },
  { id: 'san',     nameVi: 'Tan Quan',      hex: geo(0.331, 0.296), connects: 'Quan Trung <-> Han Trung' },
  { id: 'jiameng', nameVi: 'Gia Manh Quan', hex: geo(0.277, 0.368), connects: 'Han Trung <-> Thanh Do' },
  { id: 'kui',     nameVi: 'Quy Quan',      hex: geo(0.471, 0.448), connects: 'Ich Chau <-> Kinh Chau (Tam Hiep)' },
];

// === 5. RIVERS - polyline (qf,rf) ===
// Hoang Ha (Yellow River) — proper 几-loop pinned to TW:3K anchors:
// Gansu source -> Ordos NW -> north apex -> east bar -> SOUTH gorge down the
// Shanxi/Shaanxi border (Lishi/Mengmen/Pingyang) -> great EAST bend at
// Anyi/Puzhou/Hongnong -> past Luoyang/Hulao -> Bohai mouth N of Shandong.
export const YELLOW_RIVER = [
  geo(0.085, 0.225), geo(0.15, 0.165), geo(0.235, 0.115), geo(0.325, 0.085), geo(0.405, 0.065), // source -> Ordos north apex
  geo(0.475, 0.07), geo(0.50, 0.105),                                                            // Ordos east bar (top of 几)
  geo(0.488, 0.16), geo(0.462, 0.20), geo(0.475, 0.245),                                         // SOUTH gorge (Lishi/Mengmen/Pingyang)
  geo(0.49, 0.27), geo(0.515, 0.295), geo(0.56, 0.30),                                           // great EAST bend (Anyi/Puzhou/Hongnong)
  geo(0.61, 0.295), geo(0.66, 0.285), geo(0.72, 0.26),                                           // past Luoyang / Hulao
  geo(0.78, 0.225), geo(0.83, 0.195), geo(0.875, 0.165),                                         // Puyang -> Bohai mouth
];

// Truong Giang (Yangtze) — Sichuan -> Three Gorges (Kui) -> Jingzhou -> SOUTH
// bend at Chibi/Xunyang -> Wuhu -> Jianye -> sea. Pinned to TW anchors.
export const YANGTZE_RIVER = [
  geo(0.15, 0.55), geo(0.215, 0.555), geo(0.285, 0.545), geo(0.355, 0.53),  // upper (Yizhou/Bajun)
  geo(0.42, 0.50), geo(0.46, 0.475), geo(0.50, 0.49),                       // Three Gorges (Kui) -> exit
  geo(0.538, 0.515), geo(0.585, 0.515), geo(0.637, 0.52),                   // Jiangling -> Xiling
  geo(0.66, 0.545), geo(0.697, 0.575), geo(0.74, 0.555),                    // SOUTH bend (Chibi/Xunyang)
  geo(0.79, 0.535), geo(0.812, 0.518), geo(0.85, 0.485),                    // Wuhu
  geo(0.882, 0.448), geo(0.925, 0.45), geo(0.965, 0.46),                    // Jianye -> mouth (Jiangdu/Wu)
];

// Tributaries (TW:3K shows these as clear branches).
// Han River: rises SOUTH of the Qinling (Hanzhong region) -> Xiangyang ->
// confluence with the Yangtze at Jiangxia/Hankou (NOT Jiangling).
export const HAN_RIVER = [
  geo(0.36, 0.385), geo(0.42, 0.395), geo(0.455, 0.394), geo(0.51, 0.40), geo(0.551, 0.412), // Hanzhong -> Shangyong -> Xiangyang
  geo(0.575, 0.455), geo(0.60, 0.49), geo(0.637, 0.515),                                      // Xiangyang -> Jiangxia/Hankou confluence
];
// Wei River: Guanzhong spine, flows E past Chang'an to the Yellow R great bend.
export const WEI_RIVER = [
  geo(0.30, 0.295), geo(0.345, 0.30), geo(0.405, 0.305), geo(0.45, 0.30), geo(0.475, 0.295),  // Meixian -> Chang'an -> Tong/Puzhou confluence
];

// === 5a. LAKES - closed polygons (qf,rf), rendered as in-map water ===
// Dongting (Jingzhou south) and Poyang (Yangzhou) — both prominent in TW:3K.
export const LAKES = [
  { id: 'dongting', nameVi: 'Ho Dong Dinh', poly: [
    [0.545, 0.535], [0.595, 0.530], [0.612, 0.560], [0.602, 0.595], [0.560, 0.600], [0.532, 0.572] ] },
  { id: 'poyang', nameVi: 'Ho Ba Duong', poly: [
    [0.705, 0.585], [0.755, 0.585], [0.780, 0.615], [0.765, 0.650], [0.720, 0.648], [0.700, 0.615] ] },
];

// === 5b. ROADS - 6 strategic capital-to-capital routes (via passes, lowland) ===
const _cmdHex = Object.fromEntries(COMMANDERIES.map((c) => [c.id, c.hex]));
const _passHex = Object.fromEntries(PASSES.map((p) => [p.id, p.hex]));
function _route(...ids) {
  return ids.map((id) => _cmdHex[id] || _passHex[id]).filter(Boolean);
}
export const ROADS = [
  { id: 'guanzhong',     nameVi: 'Truong An - Lac Duong', waypoints: _route('changan', 'tong', 'hangu', 'luoyang') },
  { id: 'central_plain', nameVi: 'Lac Duong - Nghiep Thanh', waypoints: _route('luoyang', 'xuchang', 'ye') },
  { id: 'jing_corridor', nameVi: 'Lac Duong - Giang Lang', waypoints: _route('luoyang', 'xiangyang', 'jiangling') },
  { id: 'shu_road',      nameVi: 'Han Trung - Thanh Do', waypoints: _route('hanzhong', 'jiameng', 'chengdu') },
  { id: 'jing_south',    nameVi: 'Giang Lang - Truong Sa', waypoints: _route('jiangling', 'changsha') },
  { id: 'jiangdong',     nameVi: 'Kien Nghiep - Coi Ke', waypoints: _route('jianye', 'kuaiji') },
  // Shu road north spur (Chang'an -> Han Trung via San pass); the Han Trung ->
  // Chengdu leg is already shu_road, so this only adds the missing northern half.
  { id: 'shu_north',     nameVi: 'Truong An - Han Trung', waypoints: _route('changan', 'san', 'hanzhong') },
  // Eastern Central Plains trunk (Henan -> Xuzhou).
  { id: 'east_plain',    nameVi: 'Hua Xuong - Banh Thanh - Ha Bi', waypoints: _route('xuchang', 'pengcheng', 'xiapi') },
];
// === 5c. ROAD NETWORK — Minimum Spanning Tree over every commandery + pass, so
// EVERY settlement is reachable (the 8 hand routes above only linked a few).
// Edges are straight 2-point links; roads.js drapes them over terrain and the
// bridge layer handles river crossings. Passes are nodes too, so trunk roads
// thread through the gate passes naturally. ===
function _buildRoadNetwork() {
  const nodes = [
    ...COMMANDERIES.map((c) => ({ q: c.hex.q, r: c.hex.r })),
    ...PASSES.map((p) => ({ q: p.hex.q, r: p.hex.r })),
  ];
  const n = nodes.length;
  if (n < 2) return [];
  const inTree = new Array(n).fill(false);
  const dist = new Array(n).fill(Infinity);
  const parent = new Array(n).fill(-1);
  dist[0] = 0;
  for (let it = 0; it < n; it++) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n; i++) if (!inTree[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0) break;
    inTree[u] = true;
    for (let v = 0; v < n; v++) {
      if (inTree[v]) continue;
      const dq = nodes[u].q - nodes[v].q, dr = nodes[u].r - nodes[v].r;
      const d = dq * dq + dr * dr;
      if (d < dist[v]) { dist[v] = d; parent[v] = u; }
    }
  }
  const edges = [];
  for (let v = 0; v < n; v++) {
    if (parent[v] < 0) continue;
    edges.push({ id: `net_${parent[v]}_${v}`, waypoints: [nodes[parent[v]], nodes[v]] });
  }
  return edges;
}
export const ROAD_NETWORK = _buildRoadNetwork();
// Roads = the connectivity network (MST). Hand-authored ROADS are kept above
// for reference but the network guarantees every settlement has a road.
export function getRoads() { return ROAD_NETWORK; }

// === 5d. GREAT WALL (Vạn Lý Trường Thành) — one continuous wall along the
// northern frontier, far longer than any city wall. Polyline W -> E pinned just
// inside the northern land edge; settlements.js repeats the wall segment along it. ===
export const GREAT_WALL = [
  geo(0.165, 0.150), geo(0.245, 0.130), geo(0.330, 0.118), geo(0.415, 0.110),
  geo(0.500, 0.112), geo(0.585, 0.106), geo(0.665, 0.114), geo(0.740, 0.128),
  geo(0.810, 0.146), geo(0.860, 0.168),
];

// === 5e. SETTLEMENT CLEARINGS — world-space pads used to (a) flatten terrain
// under a settlement so hills don't poke through the walled city, and (b)
// suppress trees/props inside the town. radius is in WORLD units. ===
function _clearRadius(c) {
  if (c.id === 'luoyang' || c.id === 'changan') return 9.0;   // imperial walled city (cityFP 13)
  if (c.tier === 'capital') return 7.5;                       // capital walled city (cityFP 11)
  if (c.tier === 'major') return 4.5;                         // single palace town
  return 4.0;                                                 // village house grid grid block
}
export function settlementClearings() {
  return COMMANDERIES.map((c) => ({ q: c.hex.q, r: c.hex.r, radius: _clearRadius(c) }));
}

// === 6. MOUNTAINS - polyline strips (qf,rf) + half-width in hexes ===
export const MOUNTAINS = [
  { id: 'qinling', nameVi: 'Tan Linh', note: 'E-W, separates Guanzhong/Bac from Hanzhong/Nam',
    spine: [geo(0.20,0.34), geo(0.28,0.345), geo(0.36,0.345), geo(0.44,0.35), geo(0.49,0.36)], width: 2 },
  { id: 'taihang', nameVi: 'Thai Hang', note: 'N-S, Shanxi highland vs Hebei plain',
    spine: [geo(0.51,0.10), geo(0.53,0.18), geo(0.54,0.26), geo(0.55,0.33)], width: 2 },
  { id: 'west_liang', nameVi: 'Nui Tay Luong', note: 'Gansu corridor mountains/desert fringe',
    spine: [geo(0.06,0.16), geo(0.10,0.22), geo(0.15,0.28), geo(0.20,0.33)], width: 2 },
  { id: 'yi_ring', nameVi: 'Nui Ich Chau', note: 'West + south rim of Chengdu basin',
    spine: [geo(0.08,0.40), geo(0.09,0.48), geo(0.11,0.56), geo(0.16,0.63), geo(0.23,0.66), geo(0.30,0.64)], width: 2 },
  { id: 'gorges', nameVi: 'Tam Hiep', note: 'Three Gorges mountains, Yangtze cuts through',
    spine: [geo(0.38,0.45), geo(0.43,0.46), geo(0.48,0.48)], width: 1.5 },
  { id: 'nanling', nameVi: 'Nam Lanh / Vu Lang', note: 'E-W, separates Jing-south from Lingnan',
    spine: [geo(0.44,0.76), geo(0.52,0.78), geo(0.60,0.79), geo(0.67,0.80)], width: 1.5 },
  { id: 'southeast', nameVi: 'Nui Dong Nam', note: 'Yang/Fujian coastal range',
    spine: [geo(0.80,0.58), geo(0.84,0.64), geo(0.86,0.70), geo(0.84,0.76)], width: 1.5 },
  { id: 'yunnan', nameVi: 'Cao nguyen Tay Nam', note: 'Yunnan/SW plateau',
    spine: [geo(0.12,0.66), geo(0.20,0.70), geo(0.28,0.70), geo(0.34,0.68)], width: 2 },
];

// === 7. CHINA OUTLINE - closed organic landmass polygon (qf,rf), clockwise ===
// Surrounded by sea on all sides so there are NO straight grid-edge corners.
// Traces: north steppe edge -> Liaodong -> Bohai indent -> Shandong bulge ->
// Jiangsu -> Yangtze mouth / Kuaiji headland -> Fujian -> Lingnan/Jiaozhi ->
// south tip -> west edge (Yunnan, Sichuan, Gansu) back to north.
export const CHINA_OUTLINE = [
  // North steppe edge, W -> E (wavy, gentle)
  [0.06,0.135],[0.12,0.090],[0.20,0.065],[0.29,0.052],[0.38,0.060],[0.46,0.050],
  [0.55,0.058],[0.63,0.046],[0.71,0.042],[0.785,0.052],[0.85,0.040],[0.905,0.030],
  // NE -> Liaodong peninsula tip (anchor: liaodong_capital qf0.992/rf0.041)
  [0.948,0.038],[0.992,0.058],[0.965,0.092],[0.905,0.082],
  // Bohai bay: coast recedes WEST into a real gulf
  [0.835,0.092],[0.775,0.118],[0.760,0.150],[0.792,0.158],
  // Shandong peninsula bulge EAST (must contain donglai qf0.921/rf0.170)
  [0.86,0.150],[0.945,0.172],[0.962,0.210],[0.918,0.250],[0.840,0.262],
  // Jiangsu coast, gently receding SE
  [0.852,0.305],[0.882,0.360],[0.895,0.410],[0.888,0.452],
  // Yangtze mouth + Kuaiji headland (anchors: guangling 0.946/0.44, kuaiji 0.973/0.54)
  [0.940,0.492],[0.978,0.540],[0.958,0.598],[0.918,0.652],
  // SE Fujian coast (recede inward)
  [0.876,0.712],[0.832,0.772],
  // South coast -> Lingnan / Jiaozhi (Guangdong arc, anchor nanhai 0.654/0.848)
  [0.770,0.818],[0.690,0.852],[0.610,0.868],[0.512,0.880],[0.418,0.892],[0.330,0.906],
  [0.288,0.926],[0.268,0.944],
  // South tip (Jiuzhen, anchor 0.272/0.928) then SW back up
  [0.205,0.910],[0.135,0.852],[0.072,0.772],
  // West edge (Yunnan -> Sichuan -> Gansu), S -> N (mountainous, slightly wavy)
  [0.052,0.700],[0.078,0.620],[0.050,0.548],[0.072,0.470],[0.046,0.390],
  [0.062,0.310],[0.046,0.232],[0.056,0.168],
];

// === 7b. OFFSHORE ISLANDS (qf,rf), each a closed polygon ===
// Taiwan (Yizhou) is reference-derived: TW anchors `yizhou_island` sit at
// qf 0.95-1.0 / rf 0.78-0.88. Hainan has NO TW:3K anchor — it is an explicit
// designer addition for geographic completeness (placed off the south coast).
export const ISLANDS = [
  { id: 'taiwan', nameVi: 'Di Chau (Dai Loan)', reference: true, poly: [
    [0.952, 0.785], [0.985, 0.795], [0.998, 0.825], [0.992, 0.855],
    [0.972, 0.882], [0.950, 0.870], [0.944, 0.835], [0.948, 0.805],
  ] },
  { id: 'hainan', nameVi: 'Chau Nhai (Hai Nam)', reference: false, poly: [
    [0.492, 0.948], [0.535, 0.945], [0.560, 0.968], [0.545, 0.992],
    [0.508, 0.996], [0.482, 0.975],
  ] },
];

function _hash(x, y) {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  h = h ^ (h >> 16);
  return h;
}
function _noise2d(x, y) { return ((_hash(x, y) & 0xffff) / 32768.0) - 1.0; }
function _fbmCoast(q, r) {
  return _noise2d(q * 3, r * 3) * 1.2 + _noise2d(q * 7 + 100, r * 7 + 100) * 0.6 + _noise2d(q * 13 + 200, r * 13 + 200) * 0.3;
}

/** Ray-cast point-in-polygon over an arbitrary [qf,rf] ring. */
function _inPolygon(poly, qf, rf) {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = (yi > rf) !== (yj > rf) &&
      qf < ((xj - xi) * (rf - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function _landSpace(q, r, jitter = 0) {
  return {
    qf: (q / (TK_MAP.COLS - 1) - Q_OFF) / Q_SPAN + jitter,
    rf: (r / (TK_MAP.ROWS - 1) - R_OFF) / R_SPAN + jitter * 0.7,
  };
}

/** Land test: organic mainland outline OR an offshore island, jittered coast. */
export function isLand(q, r) {
  if (q < 0 || q >= TK_MAP.COLS || r < 0 || r >= TK_MAP.ROWS) return false;
  const base = _landSpace(q, r, 0);
  // Mainland: full coast jitter for a jagged shoreline.
  const j = _fbmCoast(q, r) * 0.012;
  if (_inPolygon(CHINA_OUTLINE, base.qf + j, base.rf + j * 0.7)) return true;
  // Islands: reduced jitter so the small shapes don't fragment below ~6 tiles.
  const ij = _fbmCoast(q, r) * 0.012 * 0.3;
  for (const isl of ISLANDS) {
    if (_inPolygon(isl.poly, base.qf + ij, base.rf + ij * 0.7)) return true;
  }
  return false;
}

/**
 * Northern/western off-map frontier: visible continuous ground that fades out
 * organically before the grid edge. It is not playable China and not sea.
 */
export function isFrontier(q, r) {
  if (q < 0 || q >= TK_MAP.COLS || r < 0 || r >= TK_MAP.ROWS) return false;
  if (isLand(q, r)) return false;
  const { qf, rf } = _landSpace(q, r, 0);
  const n = _fbmCoast(q + 41, r + 73) * 0.018;
  const northStart = 0.035 + Math.sin(qf * 11.0) * 0.020 - n * 0.5;
  const westStart = 0.035 + Math.sin(rf * 13.0) * 0.020 + n * 0.5;
  const northEdge = 0.125 + Math.sin(qf * 18.0) * 0.024 + n;
  const westEdge = 0.120 + Math.sin(rf * 17.0) * 0.024 - n;
  const northBand = rf > northStart && rf < northEdge && qf > 0.025 + n && qf < 1.00;
  const westBand = qf > westStart && qf < westEdge && rf > 0.025 - n && rf < 0.94;
  const northwestFill = qf > westStart && rf > northStart && qf < 0.20 + n && rf < 0.28 - n;
  return northBand || westBand || northwestFill;
}

/**
 * Off-map VOID — the parchment rim BEYOND the N/W frontier (toward the grid
 * corner). Defined explicitly and independently of sea so that sea can be the
 * clean residual. The landmass framing is: land (center) -> frontier (N/W
 * band) -> void (N/W rim); everything seaward (E/S) is sea.
 */
export function isVoid(q, r) {
  if (q < 0 || q >= TK_MAP.COLS || r < 0 || r >= TK_MAP.ROWS) return true;
  if (isLand(q, r) || isFrontier(q, r)) return false;
  const { qf, rf } = _landSpace(q, r, 0);
  const n = _fbmCoast(q + 41, r + 73) * 0.018;
  const northStart = 0.035 + Math.sin(qf * 11.0) * 0.020 - n * 0.5;
  const westStart = 0.035 + Math.sin(rf * 13.0) * 0.020 + n * 0.5;
  // Rim above the north frontier or left of the west frontier = off-map.
  return rf < northStart || qf < westStart;
}

/**
 * Sea is the RESIDUAL: any in-grid tile that is not land, not frontier, and
 * not the off-map void. This makes the organic outline the single coastline
 * source and guarantees offshore islands are fully sea-surrounded.
 */
export function isSea(q, r) {
  if (q < 0 || q >= TK_MAP.COLS || r < 0 || r >= TK_MAP.ROWS) return false;
  return !isLand(q, r) && !isFrontier(q, r) && !isVoid(q, r);
}

// === 8. HELPERS ===
export function getProvince(id) { return PROVINCES.find(p => p.id === id) || null; }
export function getCityAt(q, r) { return COMMANDERIES.find(c => c.hex.q === q && c.hex.r === r) || null; }
export function getCommanderyAt(q, r) { return getCityAt(q, r); }
export function getPassAt(q, r) { return PASSES.find(p => p.hex.q === q && p.hex.r === r) || null; }

function _hexDistToSegment(pq, pr, aq, ar, bq, br) {
  const dx = bq - aq, dy = br - ar;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.max(Math.abs(pq - aq), Math.abs(pr - ar));
  let t = ((pq - aq) * dx + (pr - ar) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projQ = aq + t * dx, projR = ar + t * dy;
  const dq = Math.abs(pq - projQ), dr = Math.abs(pr - projR);
  const ds = Math.abs((-pq - pr) - (-projQ - projR));
  return Math.max(dq, dr, ds);
}

function _isOnRiverPolyline(q, r, polyline, threshold) {
  for (let i = 0; i < polyline.length - 1; i++) {
    const a = polyline[i], b = polyline[i + 1];
    if (_hexDistToSegment(q, r, a.q, a.r, b.q, b.r) <= threshold) return true;
  }
  return false;
}

const RIVER_HALF_WIDTH = 1.6;
const TRIB_HALF_WIDTH = 1.1; // tributaries (Han, Wei) run narrower
export function isRiverHex(q, r) {
  return _isOnRiverPolyline(q, r, YELLOW_RIVER, RIVER_HALF_WIDTH) ||
         _isOnRiverPolyline(q, r, YANGTZE_RIVER, RIVER_HALF_WIDTH) ||
         _isOnRiverPolyline(q, r, HAN_RIVER, TRIB_HALF_WIDTH) ||
         _isOnRiverPolyline(q, r, WEI_RIVER, TRIB_HALF_WIDTH);
}
export function getRiver(q, r) {
  if (_isOnRiverPolyline(q, r, YELLOW_RIVER, RIVER_HALF_WIDTH)) return 'yellow_river';
  if (_isOnRiverPolyline(q, r, YANGTZE_RIVER, RIVER_HALF_WIDTH)) return 'yangtze';
  if (_isOnRiverPolyline(q, r, HAN_RIVER, TRIB_HALF_WIDTH)) return 'tributary';
  if (_isOnRiverPolyline(q, r, WEI_RIVER, TRIB_HALF_WIDTH)) return 'tributary';
  return null;
}

/** Lake test: inside any LAKES polygon (qf,rf). Rendered as in-map water. */
export function isLakeHex(q, r) {
  if (q < 0 || q >= TK_MAP.COLS || r < 0 || r >= TK_MAP.ROWS) return false;
  const { qf, rf } = _landSpace(q, r, 0);
  for (const lake of LAKES) {
    if (_inPolygon(lake.poly, qf, rf)) return true;
  }
  return false;
}

// Basin centers exempt from mountain check (kept flat for cities).
const _chengdu = COMMANDERIES.find(c => c.id === 'chengdu').hex;
const _hanzhong = COMMANDERIES.find(c => c.id === 'hanzhong').hex;
const BASIN_CENTERS = [
  { q: _chengdu.q, r: _chengdu.r, radius: 6 },
  { q: _hanzhong.q, r: _hanzhong.r, radius: 4 },
];

export function isMountainZone(q, r) {
  for (const b of BASIN_CENTERS) {
    const dq = Math.abs(q - b.q), dr = Math.abs(r - b.r);
    const ds = Math.abs((-q - r) - (-b.q - b.r));
    if (Math.max(dq, dr, ds) <= b.radius) return false;
  }
  for (const m of MOUNTAINS) {
    const rangeWidth = Math.max(0.65, m.width * 0.22);
    for (let i = 0; i < m.spine.length - 1; i++) {
      const a = m.spine[i], b = m.spine[i + 1];
      if (_hexDistToSegment(q, r, a.q, a.r, b.q, b.r) <= rangeWidth) return true;
    }
  }
  return false;
}

export function getMountainZone(q, r) {
  for (const b of BASIN_CENTERS) {
    const dq = Math.abs(q - b.q), dr = Math.abs(r - b.r);
    const ds = Math.abs((-q - r) - (-b.q - b.r));
    if (Math.max(dq, dr, ds) <= b.radius) return null;
  }
  for (const m of MOUNTAINS) {
    const rangeWidth = Math.max(0.65, m.width * 0.22);
    for (let i = 0; i < m.spine.length - 1; i++) {
      const a = m.spine[i], b = m.spine[i + 1];
      if (_hexDistToSegment(q, r, a.q, a.r, b.q, b.r) <= rangeWidth) return m;
    }
  }
  return null;
}

// === 9. DEBUG + GEOGRAPHY ASSERTIONS ===
function _islandTiles(isl) {
  const tiles = [];
  for (let r = 0; r < TK_MAP.ROWS; r++) {
    for (let q = 0; q < TK_MAP.COLS; q++) {
      if (!isLand(q, r)) continue;
      const base = _landSpace(q, r, 0);
      const ij = _fbmCoast(q, r) * 0.012 * 0.3;
      if (_inPolygon(isl.poly, base.qf + ij, base.rf + ij * 0.7)) tiles.push({ q, r });
    }
  }
  return tiles;
}

export function debugPrintWorld() {
  let land = 0, sea = 0, frontier = 0, voidT = 0, mtn = 0, conflicts = 0;
  for (let r = 0; r < TK_MAP.ROWS; r++) {
    for (let q = 0; q < TK_MAP.COLS; q++) {
      const L = isLand(q, r), S = isSea(q, r), F = isFrontier(q, r), V = isVoid(q, r);
      if (L) { land++; if (isMountainZone(q, r)) mtn++; }
      else if (F) frontier++;
      else if (S) sea++;
      else if (V) voidT++;
      if ((L && S) || (L && V) || (S && V)) conflicts++; // A2: must be 0
    }
  }
  const total = TK_MAP.COLS * TK_MAP.ROWS;
  console.log('=== TK World Data v4 (multi-polygon land + residual sea) ===');
  console.log(`Map ${TK_MAP.COLS}x${TK_MAP.ROWS}=${total}  Land ${land} (${(land / total * 100).toFixed(1)}%)  Sea ${sea}  Frontier ${frontier}  Void ${voidT}  Mtn ${mtn}`);
  console.log(`[A2] land/sea/void exclusivity conflicts: ${conflicts} ${conflicts === 0 ? 'OK' : 'FAIL'}`);

  // A1: islands present, ≥6 tiles, sea-surrounded, distinct from mainland.
  const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  for (const isl of ISLANDS) {
    const tiles = _islandTiles(isl);
    let bad = 0;
    for (const { q, r } of tiles) {
      for (const [dq, dr] of DIRS) {
        const nq = q + dq, nr = r + dr;
        if (!isLand(nq, nr)) continue;          // sea/frontier/void neighbor is fine
        if (!tiles.some((t) => t.q === nq && t.r === nr)) bad++; // touches other land = not distinct
      }
    }
    const ok = tiles.length >= 6 && bad === 0;
    console.log(`[A1] island ${isl.id}: ${tiles.length} tiles, ${bad} mainland-touch ${ok ? 'OK' : 'FAIL'}`);
  }

  // A3: every settlement anchor must be land.
  const anchors = [
    ...PROVINCES.map((p) => ({ id: p.id, hex: p.anchor })),
    ...COMMANDERIES.map((c) => ({ id: c.id, hex: c.hex })),
    ...PASSES.map((p) => ({ id: p.id, hex: p.hex })),
  ];
  const offLand = anchors.filter((a) => !isLand(a.hex.q, a.hex.r));
  console.log(`[A3] anchors off-land: ${offLand.length} ${offLand.length === 0 ? 'OK' : 'FAIL'} ${offLand.map((a) => a.id).join(',')}`);

  // A5: coastal fidelity anchors must be land AND coast-adjacent (touch a sea tile).
  const COASTAL = ['guangling', 'nanhai', 'donglai', 'beihai', 'kuaiji'];
  for (const id of COASTAL) {
    const c = COMMANDERIES.find((x) => x.id === id);
    if (!c) continue;
    const onLand = isLand(c.hex.q, c.hex.r);
    const nearSea = DIRS.some(([dq, dr]) => isSea(c.hex.q + dq, c.hex.r + dr));
    console.log(`[A5] coastal ${id}: land=${onLand} coastAdj=${nearSea} ${onLand && nearSea ? 'OK' : 'WARN'}`);
  }

  console.log(`Provinces ${PROVINCES.length}  Commanderies ${COMMANDERIES.length}  Passes ${PASSES.length}  Islands ${ISLANDS.length}`);
}
