// The map at the top of the page: villagers walk between lanterns and find a
// new route whenever a wall changes. Search is in pathfinding.js.

import { findPath } from "./pathfinding.js";

const STEP_SECONDS = 0.24;
const COATS = ["#eef3f0", "#7fa8ff", "#ff9d8a", "#c9f27b"];

const mix = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s); // repeatable 0..1 value, so tiles don't flicker
};

export class World {
  constructor({ cols, rows, walls = [], lanterns, villagers }) {
    this.cols = cols;
    this.rows = rows;
    this.walls = new Set(walls);
    this.lanterns = lanterns;
    this.checked = 0;
    this.villagers = villagers.map((cell, i) => ({
      cell,
      next: cell,
      progress: 0,
      target: i % lanterns.length,
      path: null,
      coat: COATS[i % COATS.length],
    }));
    this.reroute();
  }

  get stuck() {
    return this.villagers.filter((v) => !v.path).length;
  }

  /** Cells that can't become walls: lanterns, and wherever a villager stands. */
  isReserved(cell) {
    return this.lanterns.includes(cell) || this.villagers.some((v) => v.cell === cell || v.next === cell);
  }

  setWall(cell, solid) {
    if (solid === this.walls.has(cell) || (solid && this.isReserved(cell))) return false;
    if (solid) this.walls.add(cell);
    else this.walls.delete(cell);
    this.reroute();
    return true;
  }

  clearWalls() {
    this.walls.clear();
    this.reroute();
  }

  reroute() {
    this.checked = 0;
    for (const v of this.villagers) this.#route(v);
  }

  #route(v) {
    // A villager mid-step finishes that step, so plan from the cell ahead.
    const { path, checked } = findPath(this, v.next, this.lanterns[v.target]);
    v.path = path;
    this.checked += checked;
  }

  update(seconds) {
    for (const v of this.villagers) {
      if (v.cell === v.next && !v.path) continue;
      v.progress += seconds / STEP_SECONDS;
      while (v.progress >= 1) {
        v.progress -= 1;
        v.cell = v.next;
        if (v.cell === this.lanterns[v.target]) {
          v.target = (v.target + 1) % this.lanterns.length;
          this.#route(v);
        }
        if (!v.path) {
          v.progress = 0;
          break;
        }
        v.next = v.path[v.path.indexOf(v.cell) + 1] ?? v.cell;
      }
    }
  }

  draw(ctx, size, { cursor = null, time = 0 } = {}) {
    const at = (cell) => [(cell % this.cols) * size, Math.floor(cell / this.cols) * size];
    const px = size / 8; // sprites are drawn on an 8 by 8 grid

    for (let cell = 0; cell < this.cols * this.rows; cell += 1) {
      const [x, y] = at(cell);
      ctx.fillStyle = `hsl(${158 + mix(cell) * 8} 46% ${18 + mix(cell + 900) * 4}%)`;
      ctx.fillRect(x, y, size, size);
      if (mix(cell + 300) > 0.72) {
        ctx.fillStyle = "#3f8a63";
        const gx = x + Math.floor(1 + mix(cell + 40) * 5) * px;
        const gy = y + Math.floor(2 + mix(cell + 70) * 4) * px;
        ctx.fillRect(gx, gy, px, px * 2);
        ctx.fillRect(gx + px * 1, gy + px, px, px);
      }
    }

    for (const cell of this.lanterns) {
      const [x, y] = at(cell);
      const cx = x + size / 2;
      const cy = y + size / 2;
      const radius = size * (2.7 + Math.sin(time * 2 + cell) * 0.12);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      glow.addColorStop(0, "rgba(255,194,71,.55)");
      glow.addColorStop(1, "rgba(255,194,71,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    ctx.fillStyle = "#ffc247";
    for (const v of this.villagers) {
      for (const cell of v.path?.slice(v.path.indexOf(v.next) + 1, -1) ?? []) {
        const [x, y] = at(cell);
        ctx.fillRect(x + px * 3.5, y + px * 3.5, px, px);
      }
    }

    for (const cell of this.walls) {
      const [x, y] = at(cell);
      ctx.fillStyle = "#8fa39b";
      ctx.fillRect(x, y, size, size);
      ctx.fillStyle = "#c3d0ca";
      ctx.fillRect(x, y, size, px);
      ctx.fillStyle = "#5f746b";
      ctx.fillRect(x, y + px * 4, size, px * 0.7);
      ctx.fillRect(x + px * 3, y + px, px * 0.7, px * 3);
      ctx.fillRect(x + px * 6, y + px * 4, px * 0.7, px * 3);
      ctx.fillRect(x, y + px * 7, size, px);
    }

    for (const cell of this.lanterns) {
      const [x, y] = at(cell);
      ctx.fillStyle = "#4a3320";
      ctx.fillRect(x + px * 2, y + px, px * 4, px * 6);
      ctx.fillStyle = "#ffc247";
      ctx.fillRect(x + px * 2.6, y + px * 2, px * 2.8, px * 4);
      ctx.fillStyle = "#fff3cf";
      ctx.fillRect(x + px * 3.4, y + px * 3, px * 1.2, px * 2);
    }

    for (const v of this.villagers) {
      const [ax, ay] = at(v.cell);
      const [bx, by] = at(v.next);
      const x = ax + (bx - ax) * v.progress;
      const y = ay + (by - ay) * v.progress;
      ctx.fillStyle = v.coat;
      ctx.fillRect(x + px * 2, y + px * 3, px * 4, px * 3.5);
      ctx.fillStyle = "#d9a077";
      ctx.fillRect(x + px * 2.5, y + px * 0.5, px * 3, px * 2.5);
      ctx.fillStyle = "#0f1f1c";
      ctx.fillRect(x + px * 2.5, y + px * 0.5, px * 3, px * 0.8);
      ctx.fillRect(x + px * 2.5, y + px * 6.5, px, px);
      ctx.fillRect(x + px * 4.5, y + px * 6.5, px, px);
      if (!v.path) {
        ctx.fillStyle = "#ff7d6b";
        ctx.fillRect(x + px * 6.3, y - px * 1.5, px, px * 2.5);
        ctx.fillRect(x + px * 6.3, y + px * 1.5, px, px);
      }
    }

    if (cursor !== null) {
      const [x, y] = at(cursor);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(2, px * 0.6);
      ctx.strokeRect(x + 1, y + 1, size - 2, size - 2);
    }
  }
}
