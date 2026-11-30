/**
 * Generates dummy 5-second square (960x960) mp4 clips with ffmpeg so the walkthrough pipeline can be tested
 * before the real clips exist. Clip ids come from a cv.json `scenes` array.
 *
 *   node scripts/walkthrough/make-dummy-clips.mjs <cv.json> <out-dir>
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [cvPath, outArg] = process.argv.slice(2);
if (!cvPath || !outArg) {
  console.error('Usage: make-dummy-clips.mjs <cv.json> <out-dir>');
  process.exit(1);
}
const cv = JSON.parse(readFileSync(resolve(cvPath), 'utf8'));
const out = resolve(outArg);
mkdirSync(out, { recursive: true });

const W = 960;
const H = 960;
const D = 5;
const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const ids = cv.chapters.map((c) => c.id);
const palette = ['0x3b2a24', '0x24313b', '0x3b2430', '0x2a3b2f', '0x33302a'];
const clips = cv.scenes.filter((s) => s.clip).map((s) => s.clip);

/** Four storefront boxes at the hotspot positions, the target one highlighted. */
function shops(activeId, alpha = '1') {
  return cv.chapters
    .map((c) => {
      const h = c.hotspot;
      const on = c.id === activeId;
      return `drawbox=x=${Math.round((h.x / 100) * W)}:y=${Math.round((h.y / 100) * H)}:w=${Math.round((h.w / 100) * W)}:h=${Math.round((h.h / 100) * H)}:color=${on ? '0xd9b98a' : '0x8a7a6a'}@${alpha}:t=fill`;
    })
    .join(',');
}

clips.forEach((id, i) => {
  const num = id.slice(0, 2);
  const store = ids.find((s) => id.includes(s));
  const base = palette[i % palette.length];
  const filters = [`drawgrid=w=160:h=90:t=1:c=white@0.07`];
  if (/atrium-to-hub/.test(id)) {
    filters.push(shops(null, '0.85'));
  } else if (store) {
    const c = cv.chapters.find((x) => x.id === store).hotspot;
    const cx = Math.round(((c.x + c.w / 2) / 100) * W);
    const cy = Math.round(((c.y + c.h / 2) / 100) * H);
    filters.push(shops(null, '0.35'));
    // The target shop grows to fill the frame: "walking up to the door".
    filters.push(
      `drawbox=x='${cx}-(${(c.w / 100) * W}+(${W * 0.9}-${(c.w / 100) * W})*t/${D})/2':y='${cy}-(${(c.h / 100) * H}+(${H * 0.9}-${(c.h / 100) * H})*t/${D})/2':w='${(c.w / 100) * W}+(${W * 0.9}-${(c.w / 100) * W})*t/${D}':h='${(c.h / 100) * H}+(${H * 0.9}-${(c.h / 100) * H})*t/${D}':color=0xd9b98a@0.9:t=fill`,
    );
  } else {
    filters.push(shops(null, '0.5'));
  }
  filters.push(
    `drawbox=x='t/${D}*${W}':y=0:w=6:h=${H}:color=white@0.6:t=fill`,
    `drawtext=fontfile=${FONT}:text='${num}':fontsize=300:fontcolor=white@0.9:x=(w-text_w)/2:y=(h-text_h)/2-40`,
    `drawtext=fontfile=${FONT}:text='${id}':fontsize=34:fontcolor=white:x=(w-text_w)/2:y=h-140`,
    `drawtext=fontfile=${FONT}:text='%{pts\\:hms}  DUMMY CLIP':fontsize=26:fontcolor=white@0.8:x=40:y=40`,
  );
  execFileSync(
    'ffmpeg',
    [
      ...['-hide_banner', '-loglevel', 'error', '-y'],
      ...['-f', 'lavfi', '-i', `color=c=${base}:s=${W}x${H}:r=24:d=${D}`],
      ...['-vf', filters.join(',')],
      ...['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', `${out}/${id}.mp4`],
    ],
    { stdio: 'inherit' },
  );
  console.log(`${id}.mp4`);
});
