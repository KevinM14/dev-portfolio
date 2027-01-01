import { FallbackRouter } from "./fallback.js";
import { TokenBucket } from "./rate-limiter.js";
import { World } from "./world.js";

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// --- Map ------------------------------------------------------------------

const canvas = $("map");
const ctx = canvas.getContext("2d");
const narrow = matchMedia("(max-width: 700px)").matches;
const at = (cols) => (x, y) => y * cols + x;

function buildWorld() {
  if (narrow) {
    const c = at(12);
    return new World({
      cols: 12,
      rows: 13,
      walls: [c(3, 4), c(4, 4), c(5, 4), c(6, 4), c(7, 4), c(5, 8), c(6, 8), c(7, 8), c(8, 8), c(9, 8)],
      lanterns: [c(2, 2), c(9, 5), c(3, 10)],
      villagers: [c(6, 1), c(1, 7), c(10, 11)],
    });
  }
  const c = at(30);
  const column = (x, from, to) => Array.from({ length: to - from + 1 }, (_, i) => c(x, from + i));
  return new World({
    cols: 30,
    rows: 12,
    walls: [...column(8, 0, 6), ...column(15, 5, 11), ...column(22, 1, 7), c(23, 7), c(24, 7), c(25, 7)],
    lanterns: [c(3, 3), c(26, 4), c(12, 9), c(18, 2)],
    villagers: [c(1, 9), c(11, 1), c(19, 9), c(28, 10)],
  });
}

const world = buildWorld();
let cursor = null;
let painting = null; // true while adding walls, false while removing, else null
let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let tile = 1;

canvas.style.aspectRatio = `${world.cols} / ${world.rows}`;

function resize() {
  tile = Math.max(1, Math.round((canvas.clientWidth * devicePixelRatio) / world.cols));
  canvas.width = tile * world.cols;
  canvas.height = tile * world.rows;
  draw();
}

function draw(time = 0) {
  world.draw(ctx, tile, { cursor, time });
}

function report() {
  const { stuck } = world;
  $("map-status").textContent = stuck
    ? `${stuck} ${stuck === 1 ? "villager is" : "villagers are"} stuck. Remove a wall to free them.`
    : `Everyone has a route. The last change took ${world.checked} tile checks.`;
}

function setWall(cell, solid) {
  if (world.setWall(cell, solid)) report();
  draw();
}

function cellAt(event) {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - box.left) / box.width) * world.cols);
  const y = Math.floor(((event.clientY - box.top) / box.height) * world.rows);
  return x >= 0 && y >= 0 && x < world.cols && y < world.rows ? y * world.cols + x : null;
}

canvas.addEventListener("pointerdown", (event) => {
  const cell = cellAt(event);
  if (event.pointerType !== "mouse" || cell === null || event.button !== 0) return;
  cursor = null;
  painting = !world.walls.has(cell);
  setWall(cell, painting);
});
canvas.addEventListener("pointermove", (event) => {
  const cell = cellAt(event);
  if (painting !== null && cell !== null) setWall(cell, painting);
});
for (const type of ["pointerup", "pointercancel"]) {
  addEventListener(type, () => {
    painting = null;
  });
}

// On touch screens a drag scrolls the page, so walls change on tap instead.
canvas.addEventListener("click", (event) => {
  const cell = cellAt(event);
  if (event.pointerType !== "mouse" && cell !== null) setWall(cell, !world.walls.has(cell));
});

canvas.addEventListener("keydown", (event) => {
  const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const move = moves[event.key];
  if (move) {
    const from = cursor ?? 0;
    const x = Math.min(world.cols - 1, Math.max(0, (from % world.cols) + move[0]));
    const y = Math.min(world.rows - 1, Math.max(0, Math.floor(from / world.cols) + move[1]));
    cursor = y * world.cols + x;
    draw();
  } else if (event.key === " " || event.key === "Enter") {
    cursor ??= 0;
    setWall(cursor, !world.walls.has(cursor));
  } else {
    return;
  }
  event.preventDefault();
});
canvas.addEventListener("blur", () => {
  cursor = null;
  draw();
});

$("clear").addEventListener("click", () => {
  world.clearWalls();
  report();
  draw();
});

let last = null;
function frame(now) {
  if (!running) return;
  // Cap the step so a tab left in the background doesn't jump ahead.
  world.update(Math.min(0.1, (now - (last ?? now)) / 1000));
  last = now;
  draw(now / 1000);
  requestAnimationFrame(frame);
}

function setRunning(value) {
  running = value;
  last = null;
  $("pause").textContent = running ? "Pause" : "Play";
  if (running) requestAnimationFrame(frame);
}
$("pause").addEventListener("click", () => setRunning(!running));

new ResizeObserver(resize).observe(canvas);
report();
setRunning(running);

// --- Fallback -------------------------------------------------------------

const names = ["Gemini", "Groq", "Together AI"];
const online = (name) => $(`up-${names.indexOf(name)}`).checked;
const router = new FallbackRouter(
  names.map((name) => ({
    name,
    call: async () => {
      await wait(350);
      if (!online(name)) throw new Error("offline");
      return `${name} replied.`;
    },
  })),
);

$("ask").addEventListener("click", async () => {
  $("ask").disabled = true;
  const { reply, steps } = await router.send("hello");
  const words = { answered: "answered", failed: "failed, resting for 8 seconds", skipped: "skipped, still resting" };
  $("trace").replaceChildren(
    ...steps.map(({ name, result }) => {
      const item = document.createElement("li");
      item.className = result;
      item.textContent = `${name} ${words[result]}`;
      return item;
    }),
  );
  $("reply").textContent = reply ?? "No provider is available. Turn one back on and wait for its rest to end.";
  $("ask").disabled = false;
});

// --- Rate limiter ---------------------------------------------------------

const bucket = new TokenBucket({ capacity: 8, refillPerSecond: 2 });
const slots = Array.from({ length: bucket.capacity }, () => document.createElement("span"));
$("bucket").append(...slots);
let allowed = 0;
let blocked = 0;

function drawBucket() {
  const { tokens } = bucket;
  slots.forEach((slot, i) => slot.style.setProperty("--fill", Math.min(1, Math.max(0, tokens - i))));
  if (tokens < bucket.capacity) requestAnimationFrame(drawBucket);
}

$("request").addEventListener("click", () => {
  const wasFull = bucket.tokens >= bucket.capacity;
  if (bucket.tryTake()) allowed += 1;
  else blocked += 1;
  $("counts").textContent = `${allowed} allowed, ${blocked} blocked`;
  if (wasFull) drawBucket();
});
