[← Back to portfolio](../README.md)

# lantern-and-ladle

A cozy night market food cart tycoon game. You run a noodle cart under paper
lanterns, serve customers, earn coins, and upgrade your cart and recipes.
Built with plain HTML5 Canvas and JavaScript, no engine or framework.

## What it does

- Customers walk up, order, and wait. Serve them before their patience runs out.
- Coins buy recipe upgrades, faster cooking, and cart decorations.
- Day/night market cycle with lantern lighting and simple weather.
- Pixel art drawn crisp at any screen size, with sprites sorted by depth so
  characters overlap naturally.

## Tech stack

| Area | Tools |
| --- | --- |
| Game | Vanilla JavaScript (ES modules), HTML5 Canvas 2D |
| Hosting | Cloudflare Workers with static assets |
| Tests | Node's built-in test runner |

## Architecture

```
index.html
 └── src/main.js           game state, update() and render()
      ├── game-loop.js      fixed 60 Hz updates, render once per frame
      └── sprite-renderer.js sprite sheets, animations, depth-sorted drawing
worker/index.js             serves static files with cache and security headers
```

The loop separates **update** (game rules, fixed timestep) from **render**
(drawing, once per display frame). That keeps gameplay speed the same on 60 Hz
and 144 Hz screens and makes the rules easy to test without a browser.

## Sample files

| File | What it shows |
| --- | --- |
| [`src/game-loop.js`](src/game-loop.js) | Fixed-timestep loop with a frame-time clamp |
| [`src/sprite-renderer.js`](src/sprite-renderer.js) | Sprite sheets, animations, flipping, and depth sorting |
| [`worker/index.js`](worker/index.js) | Excerpt: the Worker that serves the game |

`src/main.js` and `index.html` are a small runnable demo that ties the two
together. The sprite sheet is drawn in code, so no image files are needed.

## Run it

```bash
python3 -m http.server 8000
```

Then open `localhost:8000` in a browser. Run the loop test with:

```bash
node --test
```

To deploy from your own Cloudflare account: `npx wrangler deploy`.
