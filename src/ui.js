/**
 * Minimal UI — tooltip + minimap + regenerate button.
 */

export class UIManager {
  constructor(terrainGen) {
    this.terrainGen = terrainGen;
    this.tooltip = document.getElementById('tooltip');
    this.loading = document.getElementById('loading');
  }

  hideLoading() {
    if (this.loading) this.loading.classList.add('hidden');
  }

  showTooltip(tile) {
    if (!tile || !this.tooltip) {
      if (this.tooltip) this.tooltip.classList.remove('visible');
      return;
    }
    const info = this.terrainGen.getTileInfo(tile.q, tile.r);
    if (!info) {
      this.tooltip.classList.remove('visible');
      return;
    }

    let html = `<strong>${info.title}</strong>`;
    html += `<br>Elevation: ${info.elevation}`;
    if (info.hasForest) html += '<br>• Forest';
    if (info.hasRiver) html += '<br>• River';
    if (info.hasMountain) html += '<br>• Mountain';

    this.tooltip.innerHTML = html;
    this.tooltip.classList.add('visible');
  }

  renderMinimap(tiles) {
    const canvas = document.getElementById('minimap');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 160, H = 120;
    canvas.width = W; canvas.height = H;

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const t of tiles.values()) {
      if (t.isVoid) continue;
      if (t.x < minX) minX = t.x;
      if (t.x > maxX) maxX = t.x;
      if (t.z < minZ) minZ = t.z;
      if (t.z > maxZ) maxZ = t.z;
    }

    const rX = maxX - minX || 1, rZ = maxZ - minZ || 1;
    const scale = Math.min((W - 4) / rX, (H - 4) / rZ);

    ctx.fillStyle = '#0b1a2f';
    ctx.fillRect(0, 0, W, H);

    for (const t of tiles.values()) {
      if (t.isVoid) continue;
      const px = (t.x - minX) * scale + 2;
      const pz = (t.z - minZ) * scale + 2;
      const [r, g, b] = t.color;
      ctx.fillStyle = `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`;
      ctx.fillRect(px, pz, Math.max(1.2, scale * 0.5), Math.max(1.2, scale * 0.5));
    }
  }
}
