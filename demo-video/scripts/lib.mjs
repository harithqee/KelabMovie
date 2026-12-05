// Re-record with `npm run record` (or `npm run record -- swipe`) while the app runs on port 1573 in demo mode:
// from the repo root, `npm run dev -- --mode demo --port 1573`. Uses the installed Google Chrome.
// Records real app sessions as crisp MP4s: Chrome screencast frames (JPEG) -> constant 30fps H.264 via Remotion's ffmpeg.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BASE = 'http://localhost:1573';
const VIDEO_DIR = 'C:/Users/harit/Desktop/YTL Hackathon/kelab-movie/demo-video';
const OUT = path.join(VIDEO_DIR, 'public/clips');
fs.mkdirSync(OUT, { recursive: true });

// A finger-style dot that follows the pointer while pressed, plus a ripple on press, so taps and drags read as input.
const touchOverlay = () => {
  const install = () => {
    if (document.getElementById('__touch')) return;
    const style = document.createElement('style');
    style.textContent = `
      #__touch{position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
        background:rgba(255,255,255,.55);border:3px solid rgba(122,98,232,.95);box-shadow:0 0 0 6px rgba(122,98,232,.25);
        pointer-events:none;z-index:2147483647;opacity:0;transform:scale(.6);transition:opacity .12s,transform .12s}
      #__touch.on{opacity:1;transform:scale(1)}
      .__ripple{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid rgba(122,98,232,.9);
        pointer-events:none;z-index:2147483646;animation:__r .45s ease-out forwards}
      @keyframes __r{to{transform:scale(2.4);opacity:0}}`;
    document.head.appendChild(style);
    const dot = document.createElement('div');
    dot.id = '__touch';
    document.body.appendChild(dot);
    const move = (e) => { dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px'; };
    addEventListener('pointerdown', (e) => {
      move(e); dot.classList.add('on');
      const r = document.createElement('div'); r.className = '__ripple';
      r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
      document.body.appendChild(r); setTimeout(() => r.remove(), 500);
    }, true);
    addEventListener('pointermove', move, true);
    addEventListener('pointerup', () => dot.classList.remove('on'), true);
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', install); else install();
};

export async function open({ width, height, scale }) {
  const browser = await chromium.launch({ channel: 'chrome', args: [`--force-device-scale-factor=${scale}`] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  await ctx.addInitScript(touchOverlay);
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const cdp = await ctx.newCDPSession(page);
  let frames = null;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    if (frames) frames.push({ data, t: metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });

  const rec = {
    browser, page,
    async start() {
      frames = [];
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: width * scale, maxHeight: height * scale, everyNthFrame: 1 });
      this.t0 = Date.now() / 1000;
    },
    async stop(name, { tail = 0.6 } = {}) {
      await page.waitForTimeout(tail * 1000);
      // Screencast only sends frames when something changes: nudge one last frame out so the hold at the end is captured.
      await page.evaluate(() => { document.body.style.outline = '0 solid transparent'; });
      await page.waitForTimeout(150);
      const end = Date.now() / 1000;
      await cdp.send('Page.stopScreencast');
      const list = frames; frames = null;
      // The first few frames can carry the timestamp of an earlier, unchanged paint: none starts before the recording.
      for (const f of list) f.t = Math.max(f.t, this.t0);
      const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'frames', name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      let concat = '';
      list.forEach((f, i) => {
        const file = path.join(dir, `${String(i).padStart(5, '0')}.jpg`);
        fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
        const next = i + 1 < list.length ? list[i + 1].t : end;
        concat += `file '${file.replace(/\\/g, '/')}'\nduration ${Math.max(next - f.t, 0.001).toFixed(4)}\n`;
      });
      concat += `file '${path.join(dir, `${String(list.length - 1).padStart(5, '0')}.jpg`).replace(/\\/g, '/')}'\n`;
      fs.writeFileSync(path.join(dir, 'list.txt'), concat);
      const out = path.join(OUT, `${name}.mp4`);
      execFileSync('npx', ['remotion', 'ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.relative(VIDEO_DIR, path.join(dir, 'list.txt')).split(path.sep).join('/'),
        '-r', '30', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `public/clips/${name}.mp4`],
        { cwd: VIDEO_DIR, stdio: 'inherit', shell: true });
      console.log(`${name}: ${list.length} frames, ${(end - this.t0).toFixed(1)}s -> ${out}`);
    },
  };
  return rec;
}

const sleep = (page, ms) => page.waitForTimeout(ms);

// Glide the pointer to a point, like a finger moving in.
async function glide(page, x, y, steps = 14) {
  await page.mouse.move(x, y, { steps });
}

export async function tap(page, locator, { hold = 110, after = 500 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await glide(page, x, y);
  await page.mouse.down();
  await sleep(page, hold);
  await page.mouse.up();
  await sleep(page, after);
}

export async function drag(page, locator, dx, { duration = 650, after = 700 } = {}) {
  const b = await locator.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height * 0.45;
  await glide(page, x, y);
  await page.mouse.down();
  const steps = Math.round(duration / 16);
  for (let i = 1; i <= steps; i++) {
    const p = i / steps;
    const e = 1 - Math.pow(1 - p, 2);
    await page.mouse.move(x + dx * e, y + Math.sin(p * Math.PI) * -18);
    await sleep(page, 16);
  }
  await page.mouse.up();
  await sleep(page, after);
}

export async function typeInto(page, locator, text, { delay = 75, after = 400 } = {}) {
  await tap(page, locator, { after: 250 });
  await page.keyboard.type(text, { delay });
  await sleep(page, after);
}

// Smooth scroll so the motion reads in the recording.
export async function scrollBy(page, dy, ms = 700) {
  await page.evaluate(([dy]) => window.scrollBy({ top: dy, behavior: 'smooth' }), [dy]);
  await sleep(page, ms);
}

export async function switchUser(page, name) {
  await page.selectOption('#switch-user', { label: name });
  await sleep(page, 300);
}

export async function ready(page, url) {
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
}
