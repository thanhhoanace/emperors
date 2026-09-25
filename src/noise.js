/**
 * Multi-octave noise generator using simplex-noise library.
 */
import { createNoise2D } from 'simplex-noise';

export class NoiseGenerator {
  /**
   * @param {number} seed
   */
  constructor(seed = 42) {
    // Create seeded PRNG (mulberry32)
    this.rng = this._mulberry32(seed);
    this.noise2D = createNoise2D(this.rng);
  }

  _mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Multi-octave fractal noise.
   * @param {number} x
   * @param {number} y
   * @param {{ octaves: number, persistence: number, lacunarity: number, scale: number }} config
   * @returns {number} value in [-1, 1]
   */
  fbm(x, y, config) {
    let value = 0;
    let amplitude = 1;
    let frequency = config.scale;
    let maxAmplitude = 0;

    for (let i = 0; i < config.octaves; i++) {
      value += this.noise2D(x * frequency, y * frequency) * amplitude;
      maxAmplitude += amplitude;
      amplitude *= config.persistence;
      frequency *= config.lacunarity;
    }

    return value / maxAmplitude;
  }

  /**
   * Get noise value normalized to [0, 1].
   */
  fbm01(x, y, config) {
    return (this.fbm(x, y, config) + 1) * 0.5;
  }
}
