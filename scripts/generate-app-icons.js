// One-time dev script: generates the app-icon family (top-level icon, Android
// adaptive icon layers) from the bird pixel-art asset, via nearest-neighbor
// scaling so the pixel-art stays crisp (no blur) at every size. Not part of
// the shipped app - re-run manually if the source art or sizes ever change.
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const SOURCE_PATH = path.join(__dirname, '..', 'assets', 'images', 'bird-habit-icon.png');
const IMAGES_DIR = path.join(__dirname, '..', 'assets', 'images');

const SKY = [0xbe, 0xe4, 0xf5];

function loadPng(filePath) {
  return PNG.sync.read(fs.readFileSync(filePath));
}

function opaqueBBox(png) {
  const { width, height, data } = png;
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(width * y + x) * 4 + 3];
      if (a > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Crops `src` to `bbox`, returning a raw {width, height, data} RGBA buffer. */
function crop(src, bbox) {
  const out = Buffer.alloc(bbox.width * bbox.height * 4);
  for (let y = 0; y < bbox.height; y++) {
    for (let x = 0; x < bbox.width; x++) {
      const srcIdx = (src.width * (bbox.minY + y) + (bbox.minX + x)) * 4;
      const dstIdx = (bbox.width * y + x) * 4;
      src.data.copy(out, dstIdx, srcIdx, srcIdx + 4);
    }
  }
  return { width: bbox.width, height: bbox.height, data: out };
}

/** Nearest-neighbor resize (no blur - every output pixel copies one source pixel exactly). */
function nearestResize(src, destWidth, destHeight) {
  const data = Buffer.alloc(destWidth * destHeight * 4);
  for (let y = 0; y < destHeight; y++) {
    const srcY = Math.min(src.height - 1, Math.floor((y * src.height) / destHeight));
    for (let x = 0; x < destWidth; x++) {
      const srcX = Math.min(src.width - 1, Math.floor((x * src.width) / destWidth));
      const srcIdx = (src.width * srcY + srcX) * 4;
      const dstIdx = (destWidth * y + x) * 4;
      src.data.copy(data, dstIdx, srcIdx, srcIdx + 4);
    }
  }
  return { width: destWidth, height: destHeight, data };
}

/** Composites `fg` onto a new canvas of `size`x`size`, centered, over an optional solid `bgColor` (or transparent if omitted). If `monochrome` is set, every opaque foreground pixel is forced to that RGB (alpha preserved) - for Android's themed-icon layer. */
function composite(fg, size, { bgColor, monochrome } = {}) {
  const canvas = new PNG({ width: size, height: size });
  for (let i = 0; i < canvas.data.length; i += 4) {
    if (bgColor) {
      canvas.data[i] = bgColor[0];
      canvas.data[i + 1] = bgColor[1];
      canvas.data[i + 2] = bgColor[2];
      canvas.data[i + 3] = 255;
    } else {
      canvas.data[i + 3] = 0;
    }
  }

  const offsetX = Math.floor((size - fg.width) / 2);
  const offsetY = Math.floor((size - fg.height) / 2);
  for (let y = 0; y < fg.height; y++) {
    for (let x = 0; x < fg.width; x++) {
      const srcIdx = (fg.width * y + x) * 4;
      const alpha = fg.data[srcIdx + 3];
      if (alpha === 0) continue;
      const destX = offsetX + x;
      const destY = offsetY + y;
      if (destX < 0 || destX >= size || destY < 0 || destY >= size) continue;
      const dstIdx = (size * destY + destX) * 4;
      if (monochrome) {
        canvas.data[dstIdx] = monochrome[0];
        canvas.data[dstIdx + 1] = monochrome[1];
        canvas.data[dstIdx + 2] = monochrome[2];
        canvas.data[dstIdx + 3] = alpha;
      } else {
        // Straight alpha-over-alpha blend (both source and any existing
        // canvas content are either fully opaque or fully transparent here).
        canvas.data[dstIdx] = fg.data[srcIdx];
        canvas.data[dstIdx + 1] = fg.data[srcIdx + 1];
        canvas.data[dstIdx + 2] = fg.data[srcIdx + 2];
        canvas.data[dstIdx + 3] = 255;
      }
    }
  }
  return canvas;
}

function write(png, name) {
  const outPath = path.join(IMAGES_DIR, name);
  fs.writeFileSync(outPath, PNG.sync.write(png));
  console.log(`Wrote ${path.relative(process.cwd(), outPath)}`);
}

const source = loadPng(SOURCE_PATH);
const bbox = opaqueBBox(source);
const bird = crop(source, bbox);

// Top-level icon (iOS + generic fallback): bird fills most of the frame,
// baked onto the brand sky-blue background - this isn't masked/cropped the
// way Android's adaptive icon is, so it can use the space generously.
const iconBird = nearestResize(bird, 860, Math.round((860 * bird.height) / bird.width));
write(composite(iconBird, 1024, { bgColor: SKY }), 'icon.png');

// Android adaptive icon: the launcher can mask the foreground layer into a
// circle, squircle, or other shape, cropping anything outside the inner
// ~66% "safe zone" - so the bird needs real breathing room here, unlike the
// plain icon above.
const fgBird = nearestResize(bird, 300, Math.round((300 * bird.height) / bird.width));
write(composite(fgBird, 512, {}), 'android-icon-foreground.png');
write(composite({ width: 0, height: 0, data: Buffer.alloc(0) }, 512, { bgColor: SKY }), 'android-icon-background.png');

const monoBird = nearestResize(bird, 250, Math.round((250 * bird.height) / bird.width));
write(composite(monoBird, 432, { monochrome: [0xff, 0xff, 0xff] }), 'android-icon-monochrome.png');
