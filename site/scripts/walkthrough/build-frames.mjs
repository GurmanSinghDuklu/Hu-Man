/**
 * Walkthrough CV: turns a folder of ordered mp4 clips into WebP frame sequences and a manifest.
 *
 *   node scripts/walkthrough/build-frames.mjs <clips-dir> <frames-dir> [options]
 *
 * <clips-dir>   mp4 files such as 01-atrium-to-hub.mp4 (the file name without .mp4 is the clip id)
 * <frames-dir>  where to write, e.g. public/cv/sofia-marchetti/frames
 *
 * Frames are never upscaled: a clip narrower than --desktop-width keeps its own width. The manifest
 * also records the source `width`/`height` (the engine cover-fits any aspect ratio).
 *
 * Options: --fps 12  --desktop-width 1280  --mobile-width 720  --quality 72  --only <clip-id>
 *   --stills <dir>   --still-width 2560  swap each clip's first and last frame for the full-size still
 *                    <dir>/<id>.first.png / <id>.last.png (when present), so the places where the camera
 *                    stops are as sharp as the original artwork instead of the video's own resolution.
 *
 * Output: <frames-dir>/<id>/d/0001.webp ... (desktop), <frames-dir>/<id>/m/0001.webp ... (mobile)
 * and <frames-dir>/manifest.json: {clips:[{id, frames, fps, desktop, mobile}]}. The manifest paths
 * are relative to the page that sits next to the frames folder ("frames/<id>/d/").
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const positional = [];
const opts = {
  fps: 12,
  'desktop-width': 1280,
  'mobile-width': 720,
  quality: 72,
  only: '',
  stills: '',
  'still-width': 2560,
};
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) {
    const key = args[i].slice(2);
    if (!(key in opts)) fail(`Unknown option --${key}`);
    opts[key] = typeof opts[key] === 'number' ? Number(args[++i]) : args[++i];
  } else positional.push(args[i]);
}
if (positional.length !== 2) fail('Usage: build-frames.mjs <clips-dir> <frames-dir> [options]');

const clipsDir = resolve(positional[0]);
const framesDir = resolve(positional[1]);
const rel = basename(framesDir);
if (!existsSync(clipsDir)) fail(`No such folder: ${clipsDir}`);

const files = readdirSync(clipsDir)
  .filter((f) => f.toLowerCase().endsWith('.mp4'))
  .sort();
if (!files.length) fail(`No .mp4 files in ${clipsDir}`);

const manifestPath = join(framesDir, 'manifest.json');
// With --only, keep the other clips' entries from the existing manifest.
let previous = [];
if (opts.only && existsSync(manifestPath))
  previous = JSON.parse(readFileSync(manifestPath, 'utf8')).clips ?? [];

const clips = [];
for (const file of files) {
  const id = file.replace(/\.mp4$/i, '');
  if (opts.only && id !== opts.only) {
    const keep = previous.find((c) => c.id === id);
    if (keep) clips.push(keep);
    continue;
  }
  const src = join(clipsDir, file);
  const [srcW, srcH] = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height',
      '-of',
      'csv=p=0',
      src,
    ],
    { encoding: 'utf8' },
  )
    .trim()
    .split(',')
    .map(Number);
  let frames = 0;
  for (const [sub, width] of [
    ['d', opts['desktop-width']],
    ['m', opts['mobile-width']],
  ]) {
    const out = join(framesDir, id, sub);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    execFileSync(
      'ffmpeg',
      [
        ...['-hide_banner', '-loglevel', 'error', '-y', '-i', src],
        ...['-vf', `fps=${opts.fps},scale='min(${width},iw)':-2:flags=lanczos`],
        ...['-c:v', 'libwebp', '-quality', String(opts.quality), '-compression_level', '5'],
        ...['-start_number', '1', join(out, '%04d.webp')],
      ],
      { stdio: 'inherit' },
    );
    frames = readdirSync(out).filter((f) => f.endsWith('.webp')).length;
    if (opts.stills) {
      const stillWidth =
        sub === 'd' ? opts['still-width'] : Math.min(opts['still-width'], width * 2);
      for (const [tag, n] of [
        ['first', 1],
        ['last', frames],
      ]) {
        const still = join(resolve(opts.stills), `${id}.${tag}.png`);
        if (!existsSync(still)) continue;
        execFileSync(
          'ffmpeg',
          [
            ...['-hide_banner', '-loglevel', 'error', '-y', '-i', still],
            ...['-vf', `scale='min(${stillWidth},iw)':-2:flags=lanczos`],
            ...['-c:v', 'libwebp', '-quality', '82', '-compression_level', '5'],
            ...['-frames:v', '1', '-update', '1', join(out, `${String(n).padStart(4, '0')}.webp`)],
          ],
          { stdio: 'inherit' },
        );
      }
    }
  }
  console.log(`${id}: ${frames} frames`);
  clips.push({
    id,
    frames,
    fps: opts.fps,
    width: srcW,
    height: srcH,
    desktop: `${rel}/${id}/d/`,
    mobile: `${rel}/${id}/m/`,
  });
}

mkdirSync(framesDir, { recursive: true });
writeFileSync(manifestPath, JSON.stringify({ clips }, null, 2) + '\n');
const total = clips.reduce((n, c) => n + c.frames, 0);
console.log(`Wrote ${manifestPath}: ${clips.length} clips, ${total} frames per size.`);
if (total > 700)
  console.warn(
    `Warning: ${total} frames is over the 700-frame budget; shorten clips or lower --fps.`,
  );

function fail(msg) {
  console.error(msg);
  process.exit(1);
}
