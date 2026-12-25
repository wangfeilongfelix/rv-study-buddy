import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'public', 'audio');
fs.mkdirSync(outDir, { recursive: true });

// Usage:
//   $env:PRO_TTS_KEY="sk-..." ; node scripts/generate-meowth-pro.mjs --provider openai [--voice coral] [--bilingual]
//   $env:PRO_TTS_KEY="AIza..." ; node scripts/generate-meowth-pro.mjs --provider gemini [--voice Puck] [--bilingual]
//   $env:PRO_TTS_KEY="..." ; node scripts/generate-meowth-pro.mjs --provider fish --ref <reference_id>
//   $env:PRO_TTS_KEY="..." ; $env:MINIMAX_GROUP_ID="..." ; node scripts/generate-meowth-pro.mjs --provider minimax [--voice cute_boy]

const args = process.argv.slice(2);
function getArg(name, fallback = '') {
  const idx = args.indexOf(`--${name}`);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}
const provider = getArg('provider', 'openai').toLowerCase();
const voice = getArg('voice', provider === 'gemini' ? 'Puck' : provider === 'minimax' ? 'cute_boy' : 'coral');
const fishRefId = getArg('ref', process.env.FISH_REF_ID || '');
const apiKey = process.env.PRO_TTS_KEY || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || '';
const baseUrl = (getArg('base-url', process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1')).replace(/\/+$/, '');
const onlyTest = args.includes('--test');

if (!apiKey) {
  console.error('Missing API key. Set PRO_TTS_KEY environment variable first.');
  process.exit(1);
}

const MEOWTH_ACTING_INSTRUCTIONS =
  'Act as an adorable, super cheeky, lively, energetic animated talking cat buddy from a beloved kids Pokémon anime (inspired by the playful Taiwan-dub Meowth vibe). ' +
  'Speak with rich cartoon expressiveness, cheerful bounce, smiling energy, and playful rising pitch on every "喵" or "meow" at the end of sentences. ' +
  'Never sound flat, robotic, or like a news anchor. Pronounce any English words and sentences brightly, clearly, and cheerfully for a 6-year-old child!';

function pcm24kToWav(pcmBuffer) {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function synthOpenAI(text) {
  const resp = await fetch(`${baseUrl}/audio/speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini-tts',
      voice,
      input: text,
      instructions: MEOWTH_ACTING_INSTRUCTIONS,
      response_format: 'mp3',
    }),
  });
  if (!resp.ok) throw new Error(`OpenAI TTS ${resp.status}: ${await resp.text()}`);
  return Buffer.from(await resp.arrayBuffer());
}

async function synthGemini(text) {
  const model = getArg('model', 'gemini-2.5-flash-preview-tts');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = `Perform this line in a super cute, cheeky, bouncy, joyful cartoon talking cat anime voice (playfully lift the tone on every "喵" and "meow", speak English brightly and clearly for a 6-year-old girl, zero robotic tone):\n\n${text}`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(`Gemini TTS ${resp.status}: ${JSON.stringify(data?.error || data)}`);
  const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) throw new Error('Gemini TTS returned no audio data');
  const raw = Buffer.from(inline.data, 'base64');
  // Gemini returns raw PCM L16 24kHz -> wrap in RIFF WAV (Web Audio decodeAudioData decodes WAV natively even when served as .mp3 or .wav!)
  return inline.mimeType?.includes('wav') || inline.mimeType?.includes('mpeg')
    ? raw
    : pcm24kToWav(raw);
}

async function synthFish(text) {
  const body = { text, format: 'mp3', mp3_bitrate: 128 };
  if (fishRefId) body.reference_id = fishRefId;
  const resp = await fetch('https://api.fish.audio/v1/tts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`Fish Audio TTS ${resp.status}: ${await resp.text()}`);
  return Buffer.from(await resp.arrayBuffer());
}

async function synthMiniMax(text) {
  const groupId = process.env.MINIMAX_GROUP_ID || getArg('group-id', '');
  const endpoint = groupId
    ? `https://api.minimax.chat/v1/t2a_v2?GroupId=${encodeURIComponent(groupId)}`
    : 'https://api.minimax.chat/v1/t2a_v2';
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'speech-02-turbo',
      text,
      stream: false,
      voice_setting: {
        voice_id: voice,
        speed: 1.06,
        vol: 1.0,
        pitch: 1,
        emotion: 'happy',
      },
      audio_setting: {
        sample_rate: 32000,
        bitrate: 128000,
        format: 'mp3',
      },
    }),
  });
  const data = await resp.json();
  if (!resp.ok || !data?.data?.audio) {
    throw new Error(`MiniMax TTS ${resp.status}: ${JSON.stringify(data?.base_resp || data)}`);
  }
  return Buffer.from(data.data.audio, 'hex');
}

async function synth(text) {
  if (provider === 'openai') return synthOpenAI(text);
  if (provider === 'gemini') return synthGemini(text);
  if (provider === 'fish') return synthFish(text);
  if (provider === 'minimax') return synthMiniMax(text);
  throw new Error(`Unsupported provider: ${provider}`);
}

const meowthSrc = fs.readFileSync(path.join(rootDir, 'src', 'data', 'meowthBuddy.ts'), 'utf-8');
const clipRegex = /id:\s*'(mw_[^']+)'[\s\S]*?textCn:\s*'([^']+)'/g;
const clips = [];
let m;
while ((m = clipRegex.exec(meowthSrc)) !== null) {
  clips.push({ id: m[1], text: m[2] });
}

const targets = onlyTest
  ? [
      {
        id: 'mw_pro_test',
        text: "Hey little trainer! Let's go to the beach, meow! 哇塞，海边堆沙堡超好玩的啦喵！快跟本喵一起大声说英语吧喵！",
      },
    ]
  : clips;

console.log(`Pro Meowth TTS [${provider} / voice=${voice}]: synthesizing ${targets.length} clips...`);

let ok = 0;
let fail = 0;
for (const clip of targets) {
  try {
    const buf = await synth(clip.text);
    const outPath = path.join(outDir, `${clip.id}.mp3`);
    fs.writeFileSync(outPath, buf);
    ok++;
    console.log(`  ✓ ${clip.id} (${buf.length} bytes)`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${clip.id}: ${err.message}`);
  }
}

console.log(`DONE! ok=${ok}, failed=${fail}`);
if (!onlyTest && ok > 0) {
  const files = fs
    .readdirSync(outDir)
    .filter((f) => f.endsWith('.mp3'))
    .sort()
    .map((f) => `/audio/${f}`);
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({ count: files.length, files }, null, 2));
  console.log(`Updated manifest.json (${files.length} files).`);
}
