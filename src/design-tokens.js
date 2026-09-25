/**
 * Design tokens — single source for faction colors, typography, spacing, and
 * component patterns used across HUD, map overlays, and simulation UI.
 *
 * These tokens implement DESIGN.md §Design System and the Phase 2 addendum §3.
 * Do not hardcode raw color values elsewhere; import from here.
 */

// ─── Faction Color Tokens ────────────────────────────────────────────────────
// Each faction has: primary, secondary, text (for contrast), and map (border/unit tint).
export const FACTION_COLORS = {
  qin: {
    id: 'qin',
    name: 'Tần',
    leader: 'Tần Thủy Hoàng',
    primary: '#C5A83B',    // Gold
    secondary: '#1A1A1A',  // Black
    text: '#FFFFFF',
    map: '#C5A83B',
    mapBorder: '#9E8530',
  },
  tang: {
    id: 'tang',
    name: 'Đường',
    leader: 'Lý Thế Dân',
    primary: '#2E7DBF',    // Blue
    secondary: '#1B4F7A',
    text: '#FFFFFF',
    map: '#2E7DBF',
    mapBorder: '#1E5A8A',
  },
  ming: {
    id: 'ming',
    name: 'Minh',
    leader: 'Chu Nguyên Chương',
    primary: '#8B1A1A',    // Deep Red
    secondary: '#4A0E0E',
    text: '#FFFFFF',
    map: '#8B1A1A',
    mapBorder: '#6B1414',
  },
  han: {
    id: 'han',
    name: 'Hán',
    leader: 'Lưu Triệt',
    primary: '#6B3FA0',    // Purple
    secondary: '#3D2466',
    text: '#FFFFFF',
    map: '#6B3FA0',
    mapBorder: '#4F2E7A',
  },
  wei: {
    id: 'wei',
    name: 'Ngụy',
    leader: 'Tào Tháo',
    primary: '#4A6B3A',    // Olive Green
    secondary: '#2E4225',
    text: '#FFFFFF',
    map: '#4A6B3A',
    mapBorder: '#3A5530',
  },
  shu: {
    id: 'shu',
    name: 'Thục',
    leader: 'Lưu Bị',
    primary: '#2E8B57',    // Sea Green
    secondary: '#1A5435',
    text: '#FFFFFF',
    map: '#2E8B57',
    mapBorder: '#226B44',
  },
  wu: {
    id: 'wu',
    name: 'Ngô',
    leader: 'Tôn Quyền',
    primary: '#D4742C',    // Orange
    secondary: '#8B4C1B',
    text: '#FFFFFF',
    map: '#D4742C',
    mapBorder: '#A85A22',
  },
};

// ─── Typography Tokens ───────────────────────────────────────────────────────
export const TYPOGRAPHY = {
  fontFamily: {
    ui: 'system-ui, -apple-system, sans-serif',
    mono: 'ui-monospace, "SF Mono", monospace',
    display: '"Noto Serif SC", "Source Han Serif CN", serif',
  },
  size: {
    xs: '10px',
    sm: '11px',
    base: '13px',
    md: '14px',
    lg: '16px',
    xl: '20px',
    xxl: '24px',
  },
  weight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
  },
};

// ─── Spacing & Layout Tokens ─────────────────────────────────────────────────
export const SPACING = {
  xxs: '2px',
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  xxl: '32px',
};

export const LAYOUT = {
  hudPadding: '12px',
  panelWidth: '280px',
  panelWidthNarrow: '220px',
  topBarHeight: '36px',
  bottomBarHeight: '48px',
  eventFeedWidth: '260px',
  borderRadius: {
    sm: '4px',
    md: '6px',
    lg: '8px',
    pill: '100px',
  },
};

// ─── HUD Surface Tokens ──────────────────────────────────────────────────────
export const HUD_COLORS = {
  panelBg: 'rgba(10, 20, 35, 0.88)',
  panelBorder: 'rgba(100, 160, 200, 0.25)',
  panelBorderHover: 'rgba(100, 160, 200, 0.45)',
  textPrimary: '#cde4f0',
  textSecondary: '#8ab4c8',
  textMuted: 'rgba(140, 180, 200, 0.6)',
  textDanger: '#e85454',
  textSuccess: '#4caf50',
  textWarning: '#f5a623',
  accent: '#5b9bd5',
  separator: 'rgba(100, 160, 200, 0.15)',
};

// ─── Map Visual Layer Tokens ─────────────────────────────────────────────────
export const MAP_LAYERS = {
  // Z-order from bottom to top (lower = rendered first)
  terrain: 0,
  water: 1,
  borders: 2,
  settlements: 3,
  roads: 4,
  armies: 5,
  paths: 6,
  eventMarkers: 7,
  labels: 8,
};

// ─── Interaction & Animation Tokens ──────────────────────────────────────────
export const ANIMATION = {
  durationFast: 150,    // ms
  durationNormal: 300,
  durationSlow: 600,
  durationFocus: 1200,  // camera focus transition
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  pulseSpeed: 1.5,      // seconds per cycle for map markers
  marchSpeed: 0.8,      // chevron animation speed
};

// ─── Accessibility Tokens ────────────────────────────────────────────────────
export const ACCESSIBILITY = {
  // Minimum contrast ratio (WCAG AA)
  minContrast: 4.5,
  // Non-color status indicators
  statusIndicators: {
    positive: { symbol: '▲', label: 'tăng' },
    negative: { symbol: '▼', label: 'giảm' },
    neutral: { symbol: '●', label: 'ổn định' },
  },
  // Reduced motion: check window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotionQuery: '(prefers-reduced-motion: reduce)',
};

// ─── Responsive Breakpoints ──────────────────────────────────────────────────
export const BREAKPOINTS = {
  narrow: 768,     // below: collapse side panels
  medium: 1024,    // below: reduce panel width
  wide: 1440,      // above: full layout
};

// ─── Action Category Visual Tokens ───────────────────────────────────────────
export const ACTION_VISUALS = {
  tanCong: {
    id: 'tan_cong',
    label: 'Tấn Công',
    icon: '⚔',
    hudColor: '#e85454',
    mapCue: 'path_arrow_battle',
  },
  ngoaiGiao: {
    id: 'ngoai_giao',
    label: 'Ngoại Giao',
    icon: '🤝',
    hudColor: '#5b9bd5',
    mapCue: 'curved_line_glint',
  },
  noiChinh: {
    id: 'noi_chinh',
    label: 'Nội Chính',
    icon: '📜',
    hudColor: '#f5a623',
    mapCue: 'seal_marker',
  },
  muuKe: {
    id: 'muu_ke',
    label: 'Mưu Kế',
    icon: '🗡',
    hudColor: '#9b59b6',
    mapCue: 'dark_badge_flicker',
  },
  cungCo: {
    id: 'cung_co',
    label: 'Củng Cố',
    icon: '🛡',
    hudColor: '#4caf50',
    mapCue: 'defense_ring',
  },
};

// ─── Stat Display Tokens ─────────────────────────────────────────────────────
export const STAT_DISPLAY = {
  binhLuc: { id: 'binh_luc', label: 'Binh lực', icon: '⚔', unit: '' },
  luongThao: { id: 'luong_thao', label: 'Lương thảo', icon: '🌾', unit: '' },
  lanhTho: { id: 'lanh_tho', label: 'Lãnh thổ', icon: '🏰', unit: ' quận' },
  danTam: { id: 'dan_tam', label: 'Dân tâm', icon: '❤', unit: '%' },
  uyTin: { id: 'uy_tin', label: 'Uy tín', icon: '👑', unit: '' },
};
