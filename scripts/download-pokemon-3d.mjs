import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public', 'pokemon-3d');
fs.mkdirSync(outDir, { recursive: true });

// 20 iconic Pokémon HOME 3D transparent renders (512x512)
const MONS = [
  ['pikachu', 25],
  ['eevee', 133],
  ['jigglypuff', 39],
  ['charmander', 4],
  ['squirtle', 7],
  ['bulbasaur', 1],
  ['togepi', 175],
  ['psyduck', 54],
  ['piplup', 393],
  ['clefairy', 35],
  ['vulpix', 37],
  ['snorlax', 143],
  ['sylveon', 700],
  ['lapras', 131],
  ['dragonite', 149],
  ['mew', 151],
  // 4 awesome bonus 3D fan favorites / evolutions!
  ['charizard', 6],
  ['raichu', 26],
  ['gengar', 94],
  ['lucario', 448],
];

async function downloadOne([id, dexNum]) {
  const target = path.join(outDir, `${id}.png`);
  if (fs.existsSync(target) && fs.statSync(target).size > 5000) {
    return 'skipped';
  }
  const urls = [
    `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/home/${dexNum}.png`,
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${dexNum}.png`,
  ];
  for (const url of urls) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) continue;
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length > 5000) {
        fs.writeFileSync(target, buf);
        return 'downloaded';
      }
    } catch {}
  }
  throw new Error(`Failed to download ${id} (#${dexNum})`);
}

async function main() {
  const results = await Promise.all(MONS.map(downloadOne));
  const files = fs.readdirSync(outDir).filter(f => f.endsWith('.png')).sort().map(f => `/pokemon-3d/${f}`);
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ count: files.length, files }, null, 2));
  const totalBytes = fs.readdirSync(outDir).filter(f => f.endsWith('.png')).reduce((s, f) => s + fs.statSync(path.join(outDir, f)).size, 0);
  console.log(`3D Pokémon ready: ${files.length}/20 (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`, results.filter(r => r === 'downloaded').length, 'new');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
