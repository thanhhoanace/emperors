/**
 * Spectator HUD — Emperors: Land of Chaos
 *
 * Grand strategy spectator HUD with:
 * - Top bar: time, speed, simulation state
 * - Event feed: scrolling timeline of recent events
 * - Inspector panel: detail of selected object
 * - Faction power bar: comparative strength
 * - Major event banner: dramatic announcements
 *
 * Source: DESIGN.md §10, Phase 2 addendum §8, visual_specs/ui/.
 * Uses design tokens from src/design-tokens.js.
 */

import {
  FACTION_COLORS,
  TYPOGRAPHY,
  SPACING,
  LAYOUT,
  HUD_COLORS,
  ACTION_VISUALS,
  STAT_DISPLAY,
  ANIMATION,
  BREAKPOINTS,
} from '../design-tokens.js';
import { EventSeverity } from './events.js';
import { getFaction } from './factions.js';

// ─── HUD Manager ─────────────────────────────────────────────────────────────

export class HUDManager {
  /**
   * @param {HTMLElement} container - parent element (usually document.body)
   * @param {import('./events.js').SimEventBus} eventBus
   */
  constructor(container, eventBus) {
    this.container = container;
    this.eventBus = eventBus;
    this._elements = {};
    this._visible = true;
    this._eventFeedItems = [];
    this._maxFeedItems = 30;

    this._createDOM();
    this._attachEventListeners();
  }

  // ─── DOM Creation ────────────────────────────────────────────────────────

  _createDOM() {
    // Root overlay
    const root = document.createElement('div');
    root.id = 'hud-root';
    root.style.cssText = `
      position: fixed; inset: 0; pointer-events: none; z-index: 50;
      font-family: ${TYPOGRAPHY.fontFamily.ui};
      color: ${HUD_COLORS.textPrimary};
      font-size: ${TYPOGRAPHY.size.base};
      line-height: ${TYPOGRAPHY.lineHeight.normal};
    `;
    this.container.appendChild(root);
    this._elements.root = root;

    this._createTopBar(root);
    this._createEventFeed(root);
    this._createInspector(root);
    this._createFactionBar(root);
    this._createMajorEventBanner(root);
  }

  _createTopBar(root) {
    const bar = document.createElement('div');
    bar.id = 'hud-topbar';
    bar.style.cssText = `
      position: absolute; top: ${SPACING.sm}; left: 50%; transform: translateX(-50%);
      display: flex; align-items: center; gap: ${SPACING.md};
      background: ${HUD_COLORS.panelBg};
      border: 1px solid ${HUD_COLORS.panelBorder};
      border-radius: ${LAYOUT.borderRadius.lg};
      padding: ${SPACING.xs} ${SPACING.lg};
      height: ${LAYOUT.topBarHeight};
      pointer-events: auto;
      backdrop-filter: blur(8px);
    `;

    bar.innerHTML = `
      <span id="hud-year" style="font-weight:${TYPOGRAPHY.weight.semibold};font-size:${TYPOGRAPHY.size.lg}">200 年</span>
      <span style="color:${HUD_COLORS.separator}">│</span>
      <span id="hud-month" style="color:${HUD_COLORS.textSecondary}">1 月</span>
      <span style="color:${HUD_COLORS.separator}">│</span>
      <span id="hud-state" style="color:${HUD_COLORS.textSuccess}">● Running</span>
      <span style="color:${HUD_COLORS.separator}">│</span>
      <span id="hud-speed" style="color:${HUD_COLORS.textSecondary}">×1</span>
      <button id="hud-pause-btn" style="
        background: transparent; border: 1px solid ${HUD_COLORS.panelBorder};
        color: ${HUD_COLORS.textSecondary}; border-radius: ${LAYOUT.borderRadius.sm};
        padding: 2px 8px; cursor: pointer; font-size: ${TYPOGRAPHY.size.sm};
        pointer-events: auto;
      ">⏸</button>
    `;

    root.appendChild(bar);
    this._elements.topBar = bar;
  }

  _createEventFeed(root) {
    const feed = document.createElement('div');
    feed.id = 'hud-event-feed';
    feed.style.cssText = `
      position: absolute; top: 56px; right: ${SPACING.lg};
      width: ${LAYOUT.eventFeedWidth};
      max-height: calc(100vh - 120px);
      overflow-y: auto; overflow-x: hidden;
      pointer-events: auto;
      scrollbar-width: thin;
      scrollbar-color: ${HUD_COLORS.panelBorder} transparent;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      background: ${HUD_COLORS.panelBg};
      border: 1px solid ${HUD_COLORS.panelBorder};
      border-radius: ${LAYOUT.borderRadius.md} ${LAYOUT.borderRadius.md} 0 0;
      padding: ${SPACING.sm} ${SPACING.md};
      font-weight: ${TYPOGRAPHY.weight.semibold};
      font-size: ${TYPOGRAPHY.size.sm};
      color: ${HUD_COLORS.textSecondary};
      text-transform: uppercase;
      letter-spacing: 0.5px;
      backdrop-filter: blur(8px);
    `;
    header.textContent = 'Diễn biến';
    feed.appendChild(header);

    // Feed list
    const list = document.createElement('div');
    list.id = 'hud-feed-list';
    list.style.cssText = `
      background: ${HUD_COLORS.panelBg};
      border: 1px solid ${HUD_COLORS.panelBorder};
      border-top: none;
      border-radius: 0 0 ${LAYOUT.borderRadius.md} ${LAYOUT.borderRadius.md};
      padding: ${SPACING.xs};
      backdrop-filter: blur(8px);
    `;
    feed.appendChild(list);

    root.appendChild(feed);
    this._elements.eventFeed = feed;
    this._elements.feedList = list;
  }

  _createInspector(root) {
    const panel = document.createElement('div');
    panel.id = 'hud-inspector';
    panel.style.cssText = `
      position: absolute; bottom: 60px; left: ${SPACING.lg};
      width: ${LAYOUT.panelWidth};
      background: ${HUD_COLORS.panelBg};
      border: 1px solid ${HUD_COLORS.panelBorder};
      border-radius: ${LAYOUT.borderRadius.lg};
      padding: ${SPACING.md};
      pointer-events: auto;
      backdrop-filter: blur(8px);
      display: none;
    `;
    panel.innerHTML = `
      <div id="inspector-header" style="font-weight:${TYPOGRAPHY.weight.semibold};margin-bottom:${SPACING.sm}"></div>
      <div id="inspector-body" style="font-size:${TYPOGRAPHY.size.sm};color:${HUD_COLORS.textSecondary}"></div>
    `;

    root.appendChild(panel);
    this._elements.inspector = panel;
  }

  _createFactionBar(root) {
    const bar = document.createElement('div');
    bar.id = 'hud-faction-bar';
    bar.style.cssText = `
      position: absolute; bottom: ${SPACING.sm}; left: 50%; transform: translateX(-50%);
      display: flex; align-items: stretch; gap: 1px;
      height: ${LAYOUT.bottomBarHeight};
      background: ${HUD_COLORS.panelBg};
      border: 1px solid ${HUD_COLORS.panelBorder};
      border-radius: ${LAYOUT.borderRadius.lg};
      overflow: hidden;
      pointer-events: auto;
      backdrop-filter: blur(8px);
      min-width: 400px;
      max-width: 700px;
    `;

    root.appendChild(bar);
    this._elements.factionBar = bar;
  }

  _createMajorEventBanner(root) {
    const banner = document.createElement('div');
    banner.id = 'hud-major-banner';
    banner.style.cssText = `
      position: absolute; top: 30%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(0, 0, 0, 0.85);
      border: 2px solid ${HUD_COLORS.accent};
      border-radius: ${LAYOUT.borderRadius.lg};
      padding: ${SPACING.xl} ${SPACING.xxl};
      text-align: center;
      pointer-events: none;
      opacity: 0;
      transition: opacity ${ANIMATION.durationNormal}ms;
      max-width: 500px;
      backdrop-filter: blur(12px);
    `;
    banner.innerHTML = `
      <div id="banner-title" style="
        font-family: ${TYPOGRAPHY.fontFamily.display};
        font-size: ${TYPOGRAPHY.size.xxl};
        font-weight: ${TYPOGRAPHY.weight.bold};
        margin-bottom: ${SPACING.sm};
      "></div>
      <div id="banner-subtitle" style="
        font-size: ${TYPOGRAPHY.size.md};
        color: ${HUD_COLORS.textSecondary};
      "></div>
    `;

    root.appendChild(banner);
    this._elements.banner = banner;
    this._bannerTimeout = null;
  }

  // ─── Event Listeners ─────────────────────────────────────────────────────

  _attachEventListeners() {
    // Listen to all events for the feed
    this.eventBus.on('*', (event) => this._onSimEvent(event));

    // Responsive collapse
    window.addEventListener('resize', () => this._handleResize());
    this._handleResize();
  }

  _handleResize() {
    const w = window.innerWidth;
    const feed = this._elements.eventFeed;
    const inspector = this._elements.inspector;

    if (w < BREAKPOINTS.narrow) {
      if (feed) feed.style.display = 'none';
      if (inspector) inspector.style.width = LAYOUT.panelWidthNarrow;
    } else {
      if (feed) feed.style.display = '';
    }
  }

  // ─── Update Methods ──────────────────────────────────────────────────────

  /**
   * Update top bar with simulation state.
   * @param {Object} state - {year, month, running, speed}
   */
  updateTopBar(state) {
    const yearEl = document.getElementById('hud-year');
    const monthEl = document.getElementById('hud-month');
    const stateEl = document.getElementById('hud-state');
    const speedEl = document.getElementById('hud-speed');

    if (yearEl) yearEl.textContent = `${state.year} 年`;
    if (monthEl) monthEl.textContent = `${state.month} 月`;
    if (stateEl) {
      stateEl.textContent = state.running ? '● Running' : '⏸ Paused';
      stateEl.style.color = state.running ? HUD_COLORS.textSuccess : HUD_COLORS.textWarning;
    }
    if (speedEl) speedEl.textContent = `×${state.speed}`;
  }

  /**
   * Update faction power bar with current stats.
   * @param {import('./events.js').FactionState[]} factions
   */
  updateFactionBar(factions) {
    const bar = this._elements.factionBar;
    if (!bar) return;

    // Calculate total territory for proportional widths
    const totalTerritory = factions.reduce((sum, f) => sum + (f.territory?.length || 0), 0) || 1;

    bar.innerHTML = factions
      .filter(f => f.alive)
      .map(f => {
        const faction = getFaction(f.id);
        const color = FACTION_COLORS[f.id]?.primary || '#666';
        const pct = Math.max(5, ((f.territory?.length || 0) / totalTerritory) * 100);
        return `
          <div style="
            flex: ${pct};
            display: flex; flex-direction: column;
            align-items: center; justify-content: center;
            padding: ${SPACING.xs} ${SPACING.sm};
            background: linear-gradient(180deg, ${color}22 0%, ${color}44 100%);
            border-bottom: 3px solid ${color};
            cursor: pointer;
            transition: background ${ANIMATION.durationFast}ms;
          " data-faction="${f.id}" title="${faction?.leader || f.id}">
            <span style="font-size:${TYPOGRAPHY.size.sm};font-weight:${TYPOGRAPHY.weight.semibold};color:${color}">${faction?.name || f.id}</span>
            <span style="font-size:${TYPOGRAPHY.size.xs};color:${HUD_COLORS.textMuted}">${f.territory?.length || 0} quận</span>
          </div>
        `;
      })
      .join('');
  }

  /**
   * Show inspector panel for a selected object.
   * @param {Object|null} data - null to hide
   */
  showInspector(data) {
    const panel = this._elements.inspector;
    if (!panel) return;

    if (!data) {
      panel.style.display = 'none';
      return;
    }

    panel.style.display = '';
    const header = document.getElementById('inspector-header');
    const body = document.getElementById('inspector-body');

    if (data.type === 'army') {
      const faction = getFaction(data.factionId);
      const color = FACTION_COLORS[data.factionId]?.primary || '#fff';
      if (header) header.innerHTML = `<span style="color:${color}">⚔</span> ${data.name}`;
      if (body) body.innerHTML = `
        <div>Phe: <span style="color:${color}">${faction?.name || data.factionId}</span></div>
        <div>Binh lực: ${data.strength?.toLocaleString()}</div>
        <div>Sĩ khí: ${data.morale}%</div>
        <div>Lương thảo: ${data.supply}%</div>
        <div>Trạng thái: ${data.status}</div>
      `;
    } else if (data.type === 'city') {
      const faction = getFaction(data.factionId);
      const color = FACTION_COLORS[data.factionId]?.primary || '#fff';
      if (header) header.innerHTML = `<span style="color:${color}">🏰</span> ${data.name}`;
      if (body) body.innerHTML = `
        <div>Sở hữu: <span style="color:${color}">${faction?.name || data.factionId || 'Trung lập'}</span></div>
        <div>Dân số: ${data.population?.toLocaleString() || '?'}</div>
        <div>Phòng thủ: ${data.fortification || '?'}</div>
      `;
    } else if (data.type === 'faction') {
      const faction = getFaction(data.id);
      const color = FACTION_COLORS[data.id]?.primary || '#fff';
      if (header) header.innerHTML = `<span style="color:${color}">👑</span> ${faction?.leader || data.id}`;
      if (body) body.innerHTML = `
        <div style="margin-bottom:${SPACING.sm}"><em>${faction?.description || ''}</em></div>
        ${Object.entries(STAT_DISPLAY).map(([key, def]) => `
          <div>${def.icon} ${def.label}: ${data.stats?.[key]?.toLocaleString() || '?'}${def.unit}</div>
        `).join('')}
      `;
    }
  }

  /**
   * Show a major event banner (dramatic overlay for critical events).
   * Auto-hides after duration.
   * @param {string} title
   * @param {string} subtitle
   * @param {number} [duration=4000] ms
   */
  showMajorBanner(title, subtitle, duration = 4000) {
    const banner = this._elements.banner;
    if (!banner) return;

    const titleEl = document.getElementById('banner-title');
    const subtitleEl = document.getElementById('banner-subtitle');

    if (titleEl) titleEl.textContent = title;
    if (subtitleEl) subtitleEl.textContent = subtitle;

    banner.style.opacity = '1';

    if (this._bannerTimeout) clearTimeout(this._bannerTimeout);
    this._bannerTimeout = setTimeout(() => {
      banner.style.opacity = '0';
    }, duration);
  }

  // ─── Event Feed ──────────────────────────────────────────────────────────

  _onSimEvent(event) {
    // Skip low-noise events from feed
    if (event.type === 'simulation_tick') return;

    this._eventFeedItems.unshift(event);
    if (this._eventFeedItems.length > this._maxFeedItems) {
      this._eventFeedItems.pop();
    }

    this._renderFeedItem(event);

    // Major event triggers banner
    if (event.severity === EventSeverity.CRITICAL) {
      const faction = getFaction(event.factionId);
      this.showMajorBanner(
        event.headline,
        faction ? `${faction.name} — ${faction.leader}` : ''
      );
    }
  }

  _renderFeedItem(event) {
    const list = this._elements.feedList;
    if (!list) return;

    const faction = getFaction(event.factionId);
    const color = FACTION_COLORS[event.factionId]?.primary || HUD_COLORS.textSecondary;

    let severityIcon = '';
    switch (event.severity) {
      case EventSeverity.CRITICAL: severityIcon = '🔥'; break;
      case EventSeverity.HIGH: severityIcon = '⚠'; break;
      case EventSeverity.MEDIUM: severityIcon = '●'; break;
      default: severityIcon = '·';
    }

    const item = document.createElement('div');
    item.style.cssText = `
      padding: ${SPACING.xs} ${SPACING.sm};
      border-bottom: 1px solid ${HUD_COLORS.separator};
      font-size: ${TYPOGRAPHY.size.sm};
      opacity: 0;
      animation: feedFadeIn ${ANIMATION.durationNormal}ms forwards;
    `;
    item.innerHTML = `
      <span style="color:${color}">${severityIcon}</span>
      <span style="color:${HUD_COLORS.textMuted};font-size:${TYPOGRAPHY.size.xs}">${event.time || ''}</span>
      <span style="color:${color};font-weight:${TYPOGRAPHY.weight.medium}">${faction?.name || ''}</span>
      ${event.headline || event.type}
    `;

    // Prepend (newest on top)
    list.insertBefore(item, list.firstChild);

    // Limit visible items
    while (list.children.length > this._maxFeedItems) {
      list.removeChild(list.lastChild);
    }
  }

  // ─── Visibility ──────────────────────────────────────────────────────────

  toggle() {
    this._visible = !this._visible;
    this._elements.root.style.display = this._visible ? '' : 'none';
  }

  show() {
    this._visible = true;
    this._elements.root.style.display = '';
  }

  hide() {
    this._visible = false;
    this._elements.root.style.display = 'none';
  }

  // ─── Cleanup ─────────────────────────────────────────────────────────────

  dispose() {
    if (this._elements.root?.parentElement) {
      this._elements.root.parentElement.removeChild(this._elements.root);
    }
    if (this._bannerTimeout) clearTimeout(this._bannerTimeout);
  }
}

// ─── CSS Animation (injected once) ──────────────────────────────────────────

const styleId = 'hud-animations';
if (!document.getElementById(styleId)) {
  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    @keyframes feedFadeIn {
      from { opacity: 0; transform: translateX(10px); }
      to { opacity: 1; transform: translateX(0); }
    }
    #hud-event-feed::-webkit-scrollbar { width: 4px; }
    #hud-event-feed::-webkit-scrollbar-thumb {
      background: ${HUD_COLORS.panelBorder};
      border-radius: 2px;
    }
    #hud-faction-bar > div:hover {
      filter: brightness(1.3);
    }
  `;
  document.head.appendChild(style);
}
