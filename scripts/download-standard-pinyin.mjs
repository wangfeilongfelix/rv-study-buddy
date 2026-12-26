import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public', 'audio');
fs.mkdirSync(outDir, { recursive: true });

const RAW_BASE = 'https://raw.githubusercontent.com/cmguo/PinYinSound/master';

// Exact 1-to-1 mapping of all 63 Grade-1 standard Mandarin Pinyin symbols -> real human Putonghua recordings!
const INITIALS = ['b','p','m','f','d','t','n','l','g','k','h','j','q','x','zh','ch','sh','r','z','c','s','y','w'];
const FINALS = ['a','o','e','i','u','v','ai','ei','ui','ao','ou','iu','ie','ve','er','an','en','in','un','vn','ang','eng','ing','ong'];
const WHOLES = [
  ['zhi', 'zhi1'], ['chi', 'chi1'], ['shi', 'shi1'], ['ri', 'ri4'],
  ['zi', 'zi1'], ['ci', 'ci1'], ['si', 'si1'],
  ['yi', 'yi1'], ['wu', 'wu1'], ['yu', 'yu1'],
  ['ye', 'ye1'], ['yue', 'yue1'], ['yuan', 'yuan1'],
  ['yin', 'yin1'], ['yun', 'yun1'], ['ying', 'ying1'],
];

const downloads = [];

for (const s of INITIALS) {
  downloads.push({ id: `py_init_${s}`, remote: `${s}.mp3` });
}
for (const s of FINALS) {
  downloads.push({ id: `py_fin_${s}`, remote: `${s}.mp3` });
}
for (const [s, remoteBase] of WHOLES) {
  downloads.push({ id: `py_wh_${s}`, remote: `${remoteBase}.mp3` });
}

// All 87 toned blend syllables from src/data/pinyin.ts
const pinyinSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'pinyin.ts'), 'utf-8');
const re = /syllable:\s*'([^']+)'[\s\S]*?tones:\s*\[([\s\S]*?)\]/g;
let m;
while ((m = re.exec(pinyinSrc)) !== null) {
  const syl = m[1];
  const lines = m[2]
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('{') || l.startsWith('null'));
  lines.forEach((line, idx) => {
    if (line.startsWith('null')) return;
    downloads.push({
      id: `py_bl_${syl}_${idx + 1}`,
      remote: `${syl}${idx + 1}.mp3`,
    });
  });
}

console.log(`Downloading ${downloads.length} real-human standard Grade-1 Mandarin Pinyin MP3s...`);

let ok = 0;
let fail = 0;

// Parallel batch download using curl.exe (uses Windows proxy automatically!)
const concurrency = 8;
let cursor = 0;

async function worker() {
  const { execFile } = await import('child_process');
  const runCurl = (url, dest) =>
    new Promise((resolve, reject) => {
      execFile('curl.exe', ['-sSL', '--fail', '--retry', '2', url, '-o', dest], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

  while (cursor < downloads.length) {
    const item = downloads[cursor++];
    const dest = path.join(outDir, `${item.id}.mp3`);
    const url = `${RAW_BASE}/${item.remote}`;
    try {
      await runCurl(url, dest);
      const size = fs.statSync(dest).size;
      if (size < 800) throw new Error(`File too small (${size} bytes)`);
      ok++;
      if ((ok + fail) % 30 === 0) {
        console.log(`Progress: ${ok + fail}/${downloads.length} (ok=${ok}, fail=${fail})`);
      }
    } catch (e) {
      fail++;
      console.error(`FAILED ${item.id} (${url}): ${e.message}`);
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));
console.log(`DONE! Real-human Pinyin MP3s downloaded: ok=${ok}, fail=${fail}`);

// Refresh manifest.json cleanly
const files = fs
  .readdirSync(outDir)
  .filter((f) => f.endsWith('.mp3'))
  .sort()
  .map((f) => `/audio/${f}`);
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ count: files.length, files }, null, 2));
console.log(`Updated manifest.json (${files.length} files).`);
process.exit(fail > 0 ? 1 : 0);
