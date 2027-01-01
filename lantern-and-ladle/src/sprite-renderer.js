// Sprite sheet renderer for a pixel-art canvas game.
//
// A sheet is one image split into equal cells. Animations are lists of cell
// indexes played at a set frame rate. Drawing is pixel-snapped with smoothing
// off so the art stays crisp at any scale.

export class SpriteSheet {
  /**
   * @param {CanvasImageSource} image
   * @param {number} cellW  width of one cell in pixels
   * @param {number} cellH  height of one cell in pixels
   * @param {Record<string, {frames: number[], fps: number, loop?: boolean}>} animations
   */
  constructor(image, cellW, cellH, animations) {
    this.image = image;
    this.cellW = cellW;
    this.cellH = cellH;
    this.columns = Math.floor(image.width / cellW);
    this.animations = animations;
  }

  cellRect(index) {
    return {
      sx: (index % this.columns) * this.cellW,
      sy: Math.floor(index / this.columns) * this.cellH,
    };
  }
}

/** Plays one animation from a sheet. Keep one per on-screen character. */
export class AnimatedSprite {
  constructor(sheet, animation) {
    this.sheet = sheet;
    this.time = 0;
    this.flipX = false;
    this.play(animation);
  }

  play(name) {
    if (this.current === name) return;
    if (!this.sheet.animations[name]) throw new Error(`unknown animation: ${name}`);
    this.current = name;
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  frameIndex() {
    const anim = this.sheet.animations[this.current];
    const n = Math.floor(this.time * anim.fps);
    const i = anim.loop === false ? Math.min(n, anim.frames.length - 1) : n % anim.frames.length;
    return anim.frames[i];
  }
}

export class SpriteRenderer {
  /** @param {CanvasRenderingContext2D} ctx */
  constructor(ctx, scale = 3) {
    this.ctx = ctx;
    this.scale = scale;
    ctx.imageSmoothingEnabled = false;
  }

  clear(color) {
    const { canvas } = this.ctx;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  /** Draw an animated sprite with its feet at world position (x, y). */
  draw(sprite, x, y) {
    const { sheet } = sprite;
    const { sx, sy } = sheet.cellRect(sprite.frameIndex());
    const w = sheet.cellW * this.scale;
    const h = sheet.cellH * this.scale;
    const dx = Math.round(x * this.scale - w / 2);
    const dy = Math.round(y * this.scale - h);

    const { ctx } = this;
    if (sprite.flipX) {
      ctx.save();
      ctx.translate(dx + w, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet.image, sx, sy, sheet.cellW, sheet.cellH, 0, 0, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(sheet.image, sx, sy, sheet.cellW, sheet.cellH, dx, dy, w, h);
    }
  }

  /** Draw many sprites back to front, so lower ones overlap higher ones. */
  drawSorted(entities) {
    for (const e of [...entities].sort((a, b) => a.y - b.y)) this.draw(e.sprite, e.x, e.y);
  }
}

/**
 * Builds a placeholder sprite sheet in code so the demo needs no image files.
 * Each cell is a tiny lantern with a flame that flickers across 4 frames.
 */
export function makeLanternSheet(cell = 16) {
  const canvas = document.createElement("canvas");
  canvas.width = cell * 4;
  canvas.height = cell;
  const g = canvas.getContext("2d");
  const flames = ["#ffd166", "#ffb347", "#ffe08a", "#ffc061"];
  for (let i = 0; i < 4; i++) {
    const ox = i * cell;
    g.fillStyle = "#3b2a20";
    g.fillRect(ox + 7, 0, 2, 3); // hook
    g.fillStyle = "#c0392b";
    g.fillRect(ox + 3, 3, 10, 11); // paper body
    g.fillStyle = flames[i];
    g.fillRect(ox + 6, 6 + (i % 2), 4, 5 - (i % 2)); // glow
    g.fillStyle = "#3b2a20";
    g.fillRect(ox + 5, 14, 6, 2); // base
  }
  return new SpriteSheet(canvas, cell, cell, {
    glow: { frames: [0, 1, 2, 3], fps: 6 },
  });
}
