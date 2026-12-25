import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public', 'audio');
fs.mkdirSync(outDir, { recursive: true });

// Extract data cleanly by reading our TS files or listing exact deterministic entries
const PINYIN_ITEMS = [
  // 23 initials (标准呼读音)
  ['py_init_b', '玻'], ['py_init_p', '坡'], ['py_init_m', '摸'], ['py_init_f', '佛'],
  ['py_init_d', '德'], ['py_init_t', '特'], ['py_init_n', '讷'], ['py_init_l', '勒'],
  ['py_init_g', '哥'], ['py_init_k', '科'], ['py_init_h', '喝'],
  ['py_init_j', '基'], ['py_init_q', '欺'], ['py_init_x', '希'],
  ['py_init_zh', '知'], ['py_init_ch', '吃'], ['py_init_sh', '诗'], ['py_init_r', '日'],
  ['py_init_z', '资'], ['py_init_c', '雌'], ['py_init_s', '思'],
  ['py_init_y', '衣'], ['py_init_w', '乌'],
  // 24 finals
  ['py_fin_a', '啊'], ['py_fin_o', '喔'], ['py_fin_e', '鹅'],
  ['py_fin_i', '衣'], ['py_fin_u', '乌'], ['py_fin_v', '迂'],
  ['py_fin_ai', '哀'], ['py_fin_ei', '诶'], ['py_fin_ui', '威'],
  ['py_fin_ao', '熬'], ['py_fin_ou', '欧'], ['py_fin_iu', '优'],
  ['py_fin_ie', '耶'], ['py_fin_ve', '约'], ['py_fin_er', '儿'],
  ['py_fin_an', '安'], ['py_fin_en', '恩'], ['py_fin_in', '因'],
  ['py_fin_un', '温'], ['py_fin_vn', '晕'],
  ['py_fin_ang', '昂'], ['py_fin_eng', '鞥'], ['py_fin_ing', '英'], ['py_fin_ong', '翁'],
  // 16 whole syllables
  ['py_wh_zhi', '知'], ['py_wh_chi', '吃'], ['py_wh_shi', '诗'], ['py_wh_ri', '日'],
  ['py_wh_zi', '资'], ['py_wh_ci', '雌'], ['py_wh_si', '思'],
  ['py_wh_yi', '衣'], ['py_wh_wu', '乌'], ['py_wh_yu', '迂'],
  ['py_wh_ye', '耶'], ['py_wh_yue', '约'], ['py_wh_yuan', '冤'],
  ['py_wh_yin', '因'], ['py_wh_yun', '晕'], ['py_wh_ying', '英'],
  // Tone chants (warm lively kindergarten teacher cadence!)
  ['py_tone_1', '一声平，房车平平开呀！八，妈妈，房车！'],
  ['py_tone_2', '二声扬，汽车爬山坡呀！拔，小鱼，房子！'],
  ['py_tone_3', '三声拐弯，下坡再上坡呀！小马，喝水，小朋友！'],
  ['py_tone_4', '四声降，汽车滑滑梯下去呀！爸爸，大树，小兔子！'],
];

const UI_PROMPTS = [
  ['ui_great', '太棒啦！你答对咯！'],
  ['ui_awesome', '哇，你真聪明，奖励一颗小星星！'],
  ['ui_try_again', '没关系，再仔细听一次哦！'],
  ['ui_dict_start', '拿好小铅笔，准备好本子，我们开始听写啦！'],
  ['ui_dict_done', '听写全部完成啦，你真是太厉害了！'],
  ['ui_letter_prompt', '请仔细听声音，找出正确的英文字母吧！'],
  ['ui_pinyin_prompt', '听一听声音，选出正确的汉语拼音吧！'],
  ['ui_poke_appear', '快看！草丛里有一只可爱的野生宝可梦跳出来啦！'],
  ['ui_poke_catch', '叮！收服成功啦，快去图鉴看看你的新伙伴吧！'],
  ['ui_poke_ball', '太棒啦！奖励你一颗闪亮的精灵球，快去草丛抓宝可梦吧！'],
  ['ui_poke_skill', '哇，英语说得太棒啦！发射必杀技能！'],
  ['ui_poke_weaken', '对手没力气啦！快大声喊出 Go Poké ball，扔精灵球收服它吧！'],
];

const LETTERS_LIST = [
  ['a', 'apple'], ['b', 'bear'], ['c', 'cat'], ['d', 'dog'], ['e', 'egg'],
  ['f', 'fish'], ['g', 'goat'], ['h', 'hat'], ['i', 'ice'], ['j', 'jam'],
  ['k', 'kite'], ['l', 'lion'], ['m', 'moon'], ['n', 'nest'], ['o', 'orange'],
  ['p', 'pig'], ['q', 'queen'], ['r', 'rabbit'], ['s', 'sun'], ['t', 'tiger'],
  ['u', 'umbrella'], ['v', 'van'], ['w', 'water'], ['x', 'fox'], ['y', 'yellow'], ['z', 'zebra'],
];

// Parse kid words, blends, and speaking turns directly from src/data files
function extractMatches(filePath, regex) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const results = [];
  let m;
  while ((m = regex.exec(content)) !== null) {
    results.push(m);
  }
  return results;
}

const tasks = [];

// 1. Pinyin symbols & tone chants (warm expressive kindergarten-teacher Xiaoyi voice, ZERO sluggish robotic tone!)
for (const [id, text] of PINYIN_ITEMS) {
  const isChant = id.startsWith('py_tone_');
  tasks.push({ id, text, voice: 'zh-CN-XiaoyiNeural', rate: isChant ? '+0%' : '-2%' });
}

// 2. UI prompts
for (const [id, text] of UI_PROMPTS) {
  tasks.push({ id, text, voice: 'zh-CN-XiaoyiNeural', rate: '+0%' });
}

// 3. Pinyin blends from src/data/pinyin.ts
const pinyinSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'pinyin.ts'), 'utf-8');
const blendBlockRegex = /syllable:\s*'([^']+)'[\s\S]*?tones:\s*\[([\s\S]*?)\]/g;
let bm;
while ((bm = blendBlockRegex.exec(pinyinSrc)) !== null) {
  const syl = bm[1];
  const tonesBody = bm[2];
  const lines = tonesBody.split('\n').map(l => l.trim()).filter(l => l.startsWith('{') || l.startsWith('null'));
  lines.forEach((line, idx) => {
    if (line.startsWith('null')) return;
    const cm = /char:\s*'([^']+)'/.exec(line);
    const wm = /word:\s*'([^']+)'/.exec(line);
    if (cm && wm) {
      tasks.push({
        id: `py_bl_${syl}_${idx + 1}`,
        text: `${cm[1]}，${wm[1]}`,
        voice: 'zh-CN-XiaoyiNeural',
        rate: '+0%',
      });
    }
  });
}

// 4. 26 English Letters (name + example)
for (const [lower, exWord] of LETTERS_LIST) {
  const upper = lower.toUpperCase();
  tasks.push({ id: `let_name_${lower}`, text: `${upper}.`, voice: 'en-US-JennyNeural', rate: '-15%' });
  tasks.push({ id: `let_ex_${lower}`, text: `${upper}, ${exWord}!`, voice: 'en-US-AnaNeural', rate: '-8%' });
}

// 5. All Kid English Words from src/data/kidWords.ts
const kidWordMatches = extractMatches(
  path.join(rootDir, 'src', 'data', 'kidWords.ts'),
  /word:\s*'([a-zA-Z]+)'/g
);
const uniqueKidWords = new Set();
for (const m of kidWordMatches) {
  uniqueKidWords.add(m[1].toLowerCase());
}
for (const w of uniqueKidWords) {
  tasks.push({ id: `word_${w}`, text: w, voice: 'en-US-JennyNeural', rate: '-12%' });
}

// 6. All Speaking Turns from src/data/speaking.ts
const speakingMatches = extractMatches(
  path.join(rootDir, 'src', 'data', 'speaking.ts'),
  /en:\s*'([^']+)'[\s\S]*?audioId:\s*'([^']+)'/g
);
for (const m of speakingMatches) {
  const enText = m[1];
  const audioId = m[2];
  const isKid = audioId.startsWith('spk_kid_');
  tasks.push({
    id: audioId,
    text: enText,
    voice: isKid ? 'en-US-AnaNeural' : 'en-US-AriaNeural',
    rate: isKid ? '-12%' : '-4%',
  });
}

// 7. English Anime Trainer Battle Callouts (Upbeat Pokémon Anime Dub!)
const ANIME_EN_LINES = [
  ['anime_start_1', 'Whoa! A wild Pokémon appeared! Partner, I choose you!', 'en-US-AnaNeural', '+4%'],
  ['anime_start_2', 'Awesome! A wild challenger! Let us battle together!', 'en-US-AnaNeural', '+4%'],
  ['anime_start_3', 'Look out! It is battle time! Show your English power!', 'en-US-AnaNeural', '+4%'],
  ['anime_atk_pika', 'Yeah! Pikachu, use Thunderbolt!', 'en-US-AnaNeural', '+6%'],
  ['anime_atk_fire', 'Way to go! Use Flamethrower! Full power!', 'en-US-AnaNeural', '+6%'],
  ['anime_atk_water', 'Awesome! Use Water Gun! Splash!', 'en-US-AnaNeural', '+6%'],
  ['anime_atk_grass', 'Great job! Use Razor Leaf!', 'en-US-AnaNeural', '+6%'],
  ['anime_atk_fairy', 'Sparkle time! Use Magic Star!', 'en-US-AnaNeural', '+6%'],
  ['anime_atk_dragon', 'Whoa, super cool! Use Dragon Pulse!', 'en-US-AnaNeural', '+6%'],
  ['anime_atk_generic', 'You did it! Super effective attack!', 'en-US-AnaNeural', '+6%'],
  ['anime_weaken_1', 'Awesome! It is dizzy now! Shout: Go, Poké Ball!', 'en-US-AnaNeural', '+2%'],
  ['anime_throw', 'Go, Poké Ball!', 'en-US-AnaNeural', '+6%'],
  ['anime_gotcha', 'Gotcha! You caught a brand new Pokémon! High five, Trainer!', 'en-US-AnaNeural', '+4%'],
  ['anime_retry', 'Nice try! Listen closely and say it loud. You have got this!', 'en-US-AnaNeural', '-4%'],
];
for (const [id, text, voice, rate] of ANIME_EN_LINES) {
  tasks.push({ id, text, voice, rate });
}

// 8. Rotom Pokédex English Anime Entries for all 41 Pokémon!
const pokeSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'pokemon.ts'), 'utf-8');
const pokeEntryRegex = /id:\s*'([a-z]+)'[\s\S]*?nameEn:\s*'([^']+)'[\s\S]*?englishBio:\s*'([^']+)'/g;
let pm;
while ((pm = pokeEntryRegex.exec(pokeSrc)) !== null) {
  const [, pid, nameEn, bio] = pm;
  tasks.push({
    id: `dex_en_${pid}`,
    text: `Bzzzt! ${nameEn}! ${bio}`,
    voice: 'en-US-GuyNeural',
    rate: '-4%',
  });
}

// 9. Cute Natural Meowth Study Buddy Clips (Default English AnaNeural + Chinese Yunxia + Taiwan HsiaoChen!)
const meowthSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'meowthBuddy.ts'), 'utf-8');
const meowthRegex = /id:\s*'(mw_[^']+)'[\s\S]*?textEn:\s*'([^']+)'[\s\S]*?ttsCn:\s*'([^']+)'[\s\S]*?ttsTw:\s*'([^']+)'/g;
let mm;
while ((mm = meowthRegex.exec(meowthSrc)) !== null) {
  const [, id, textEn, ttsCn, ttsTw] = mm;
  tasks.push({
    id: `${id}_en`,
    text: textEn,
    voice: 'en-US-AnaNeural',
    rate: '+2%',
  });
  tasks.push({
    id,
    text: ttsCn,
    voice: 'zh-CN-YunxiaNeural',
    rate: '+5%',
    pitch: '+2Hz',
  });
  tasks.push({
    id: `${id}_tw`,
    text: ttsTw,
    voice: 'zh-TW-HsiaoChenNeural',
    rate: '+5%',
    pitch: '+4Hz',
  });
}

console.log(`Total audio clips queued: ${tasks.length}`);

async function synthOne(task, attempt = 1) {
  const filePath = path.join(outDir, `${task.id}.mp3`);
  if (fs.existsSync(filePath) && fs.statSync(filePath).size > 500) {
    return 'skipped';
  }
  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(task.voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const opts = task.pitch ? { rate: task.rate, pitch: task.pitch } : { rate: task.rate };
    const { audioStream } = tts.toStream(task.text, opts);
    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }
    const buf = Buffer.concat(chunks);
    if (buf.length < 200) throw new Error('Empty audio buffer');
    fs.writeFileSync(filePath, buf);
    return 'created';
  } catch (err) {
    if (attempt < 3) {
      await new Promise(r => setTimeout(r, 400 * attempt));
      return synthOne(task, attempt + 1);
    }
    console.error(`Failed ${task.id}: ${err.message}`);
    return 'failed';
  }
}

async function runPool(items, concurrency = 8) {
  let index = 0;
  let created = 0;
  let skipped = 0;
  let failed = 0;

  async function worker() {
    while (index < items.length) {
      const i = index++;
      const res = await synthOne(items[i]);
      if (res === 'created') created++;
      else if (res === 'skipped') skipped++;
      else failed++;
      if ((created + skipped + failed) % 40 === 0) {
        console.log(`Progress: ${created + skipped + failed}/${items.length} (created=${created}, skipped=${skipped}, failed=${failed})`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  console.log(`DONE! Total=${items.length}, created=${created}, skipped=${skipped}, failed=${failed}`);

  // Write manifest of generated MP3s for Service Worker & offline downloader
  const files = fs.readdirSync(outDir)
    .filter(f => f.endsWith('.mp3'))
    .sort()
    .map(f => `/audio/${f}`);
  fs.writeFileSync(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({ count: files.length, files }, null, 2)
  );
  console.log(`Manifest written with ${files.length} audio files.`);
}

runPool(tasks, 4).then(() => process.exit(0));
