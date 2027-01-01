// Demo glue: a row of glowing lanterns over a market stall, and a customer
// counter that ticks up, driven by the fixed-step loop and sprite renderer.

import { GameLoop } from "./game-loop.js";
import { AnimatedSprite, SpriteRenderer, makeLanternSheet } from "./sprite-renderer.js";

const canvas = document.getElementById("game");
const renderer = new SpriteRenderer(canvas.getContext("2d"), 3);
const sheet = makeLanternSheet();

const lanterns = Array.from({ length: 6 }, (_, i) => {
  const sprite = new AnimatedSprite(sheet, "glow");
  sprite.time = i * 0.17; // offset so they don't flicker in sync
  return { sprite, x: 38 + i * 27, y: 50 + (i % 2) * 4 };
});

const state = { coins: 0, customerTimer: 0 };

function update(dt) {
  for (const l of lanterns) l.sprite.update(dt);
  state.customerTimer += dt;
  if (state.customerTimer >= 1.5) {
    state.customerTimer -= 1.5;
    state.coins += 3; // a bowl of noodles sold
  }
}

function render() {
  renderer.clear("#1b1d3a");
  const ctx = renderer.ctx;
  ctx.fillStyle = "#6b3e26";
  ctx.fillRect(60, 210, 520, 90); // cart counter
  ctx.fillStyle = "#8e5a3b";
  ctx.fillRect(60, 200, 520, 14);
  renderer.drawSorted(lanterns);
  ctx.fillStyle = "#ffe08a";
  ctx.font = "20px monospace";
  ctx.fillText(`coins: ${state.coins}`, 16, 340);
}

new GameLoop({ update, render }).start();
