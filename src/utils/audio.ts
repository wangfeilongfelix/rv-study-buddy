// Hybrid Offline-First Audio Engine for iPad Safari, Desktop & GitHub Pages Subpaths

/** Resolve root-relative asset paths cleanly on both `/` (localhost/Vercel) and `/rv-study-buddy/` (GitHub Pages) */
export function assetUrl(pathFromRoot: string): string {
  const clean = pathFromRoot.replace(/^\/+/, '');
  if (typeof document !== 'undefined' && document.baseURI) {
    return new URL(clean, document.baseURI).href;
  }
  return `./${clean}`;
}

let currentAudio: HTMLAudioElement | null = null;
let currentBufferSource: AudioBufferSourceNode | null = null;
let audioCtx: AudioContext | null = null;
let playGeneration = 0;
const decodedAudioCache = new Map<string, AudioBuffer>();

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function stopActivePlaybackOnly() {
  if (currentBufferSource) {
    try {
      currentBufferSource.onended = null;
      currentBufferSource.stop();
      currentBufferSource.disconnect();
    } catch {}
    currentBufferSource = null;
  }
  if (currentAudio) {
    try {
      currentAudio.onended = null;
      currentAudio.onerror = null;
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export function unlockAudioEngine() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export async function playAudioArrayBuffer(arrayBuf: ArrayBuffer): Promise<void> {
  const token = ++playGeneration;
  stopActivePlaybackOnly();
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended') await ctx.resume();
      if (token !== playGeneration) return;
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      if (token !== playGeneration) return;
      stopActivePlaybackOnly();
      return await new Promise<void>((resolve) => {
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        currentBufferSource = source;
        let settled = false;
        const done = () => {
          if (!settled) {
            settled = true;
            if (currentBufferSource === source) currentBufferSource = null;
            resolve();
          }
        };
        source.onended = done;
        source.start(0);
      });
    } catch {
      if (token !== playGeneration) return;
    }
  }
  if (token !== playGeneration) return;
  return new Promise<void>((resolve) => {
    stopActivePlaybackOnly();
    const blob = new Blob([arrayBuf]);
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;
    const finish = () => {
      URL.revokeObjectURL(url);
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onended = finish;
    audio.onerror = finish;
    audio.play().catch(finish);
  });
}

export function stopAllAudio() {
  playGeneration++;
  stopActivePlaybackOnly();
}

export function playSfx(type: 'click' | 'success' | 'oops' | 'fanfare' | 'attack') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playNote = (freq: number, start: number, dur: number, vol = 0.14, wave: OscillatorType = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  };

  if (type === 'click') {
    playNote(660, now, 0.07, 0.09, 'sine');
  } else if (type === 'success') {
    playNote(523.25, now, 0.12, 0.14, 'triangle');
    playNote(659.25, now + 0.09, 0.12, 0.14, 'triangle');
    playNote(783.99, now + 0.18, 0.22, 0.16, 'triangle');
  } else if (type === 'fanfare') {
    playNote(523.25, now, 0.11, 0.15, 'triangle');
    playNote(659.25, now + 0.1, 0.11, 0.15, 'triangle');
    playNote(783.99, now + 0.2, 0.11, 0.15, 'triangle');
    playNote(1046.5, now + 0.3, 0.35, 0.18, 'triangle');
  } else if (type === 'oops') {
    playNote(320, now, 0.14, 0.12, 'sine');
    playNote(260, now + 0.13, 0.18, 0.12, 'sine');
  } else if (type === 'attack') {
    playNote(880, now, 0.08, 0.16, 'sawtooth');
    playNote(660, now + 0.06, 0.09, 0.15, 'triangle');
    playNote(1174, now + 0.12, 0.16, 0.18, 'triangle');
    playNote(440, now + 0.2, 0.22, 0.14, 'sawtooth');
  }
}

function pickBestVoice(lang: 'en-US' | 'zh-CN'): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredNames =
    lang === 'en-US'
      ? ['Samantha', 'Ava', 'Karen', 'Jenny', 'Aria', 'Daniel', 'Google US English']
      : ['Tingting', 'Ting-Ting', 'Xiaoxiao', 'Meijia', 'Sinji', 'Google 普通话'];

  for (const pref of preferredNames) {
    const found = voices.find((v) => v.name.includes(pref));
    if (found) return found;
  }

  const prefix = lang === 'en-US' ? 'en' : 'zh';
  return voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
}

export function speakText(
  text: string,
  lang: 'en-US' | 'zh-CN' = 'en-US',
  rate = 0.95
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    try {
      stopAllAudio();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = Math.max(0.55, Math.min(1.3, rate));
      const voice = pickBestVoice(lang);
      if (voice) utter.voice = voice;
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    } catch {
      resolve();
    }
  });
}

export interface PlayClipOptions {
  rate?: number;
  fallbackText?: string;
  fallbackLang?: 'en-US' | 'zh-CN';
}

export async function playAudioClip(audioId: string, opts: PlayClipOptions = {}): Promise<void> {
  const { rate = 1.0, fallbackText, fallbackLang = 'en-US' } = opts;
  const token = ++playGeneration;
  stopActivePlaybackOnly();
  const url = assetUrl(`audio/${audioId}.mp3`);

  // Fast, 206-proof Web Audio playback with strict token guard (zero overlap on rapid taps!)
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (token !== playGeneration) return;
      let buf = decodedAudioCache.get(audioId);
      if (!buf) {
        const resp = await fetch(url);
        if (token !== playGeneration) return;
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const arrayBuf = await resp.arrayBuffer();
        if (token !== playGeneration) return;
        buf = await ctx.decodeAudioData(arrayBuf.slice(0));
        decodedAudioCache.set(audioId, buf);
      }
      if (token !== playGeneration) return;
      stopActivePlaybackOnly();
      return await new Promise<void>((resolve) => {
        const source = ctx.createBufferSource();
        source.buffer = buf!;
        source.playbackRate.value = rate;
        source.connect(ctx.destination);
        currentBufferSource = source;
        let finished = false;
        const done = () => {
          if (!finished) {
            finished = true;
            if (currentBufferSource === source) currentBufferSource = null;
            resolve();
          }
        };
        source.onended = done;
        source.start(0);
      });
    } catch {
      if (token !== playGeneration) return;
    }
  }

  if (token !== playGeneration) return;
  return new Promise((resolve) => {
    stopActivePlaybackOnly();
    const audio = new Audio(url);
    audio.playbackRate = rate;
    (audio as any).preservesPitch = true;
    currentAudio = audio;

    let finished = false;
    const done = () => {
      if (!finished) {
        finished = true;
        if (currentAudio === audio) currentAudio = null;
        resolve();
      }
    };

    audio.onended = done;
    audio.onerror = () => {
      if (token !== playGeneration) {
        done();
        return;
      }
      if (fallbackText) {
        speakText(fallbackText, fallbackLang, rate * 0.92).then(done);
      } else {
        done();
      }
    };

    audio.play().catch(() => {
      if (token !== playGeneration) {
        done();
        return;
      }
      if (fallbackText) {
        speakText(fallbackText, fallbackLang, rate * 0.92).then(done);
      } else {
        done();
      }
    });
  });
}

export function playWordAudio(word: string, slow = false): Promise<void> {
  const clean = word.trim().toLowerCase().replace(/[^a-z]/g, '');
  return playAudioClip(`word_${clean}`, {
    rate: slow ? 0.72 : 1.0,
    fallbackText: word,
    fallbackLang: 'en-US',
  });
}

export function playLetterAudio(letter: string, mode: 'name' | 'example' = 'name'): Promise<void> {
  const lower = letter.toLowerCase();
  const id = mode === 'name' ? `let_name_${lower}` : `let_ex_${lower}`;
  return playAudioClip(id, {
    rate: 1.0,
    fallbackText: letter.toUpperCase(),
    fallbackLang: 'en-US',
  });
}

export function playPinyinAudio(audioId: string, fallbackChar?: string): Promise<void> {
  return playAudioClip(audioId, {
    rate: 1.0,
    fallbackText: fallbackChar,
    fallbackLang: 'zh-CN',
  });
}

// 超可爱自然喵喵配音播放器：零机械变声 + 严格抢占防重叠！默认英语可爱喵（en-US-AnaNeural），支持一键切中文可爱喵/台湾腔喵
export async function playMeowthVoice(
  audioId: string,
  style: 'en' | 'yunxia' | 'tw' = 'en',
  fallbackText?: string
): Promise<void> {
  const token = ++playGeneration;
  stopActivePlaybackOnly();
  const suffix = style === 'en' ? '_en' : style === 'tw' ? '_tw' : '';
  const clipKey = `${audioId}${suffix}`;
  const url = assetUrl(`audio/${clipKey}.mp3`);

  // Path 1 (Preferred): Web Audio API pure 1.0x clean playback with strict token guard
  const ctx = getAudioContext();
  if (ctx) {
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (token !== playGeneration) return;
      let buf = decodedAudioCache.get(clipKey);
      if (!buf) {
        const resp = await fetch(url);
        if (token !== playGeneration) return;
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const arrayBuf = await resp.arrayBuffer();
        if (token !== playGeneration) return;
        buf = await ctx.decodeAudioData(arrayBuf.slice(0));
        decodedAudioCache.set(clipKey, buf);
      }
      if (token !== playGeneration) return;
      stopActivePlaybackOnly();

      return await new Promise<void>((resolve) => {
        const source = ctx.createBufferSource();
        source.buffer = buf!;
        source.playbackRate.value = 1.0;
        const gain = ctx.createGain();
        gain.gain.value = 1.08;
        source.connect(gain);
        gain.connect(ctx.destination);

        currentBufferSource = source;
        let settled = false;
        const done = () => {
          if (!settled) {
            settled = true;
            if (currentBufferSource === source) currentBufferSource = null;
            resolve();
          }
        };
        source.onended = done;
        source.start(0);
      });
    } catch {
      if (token !== playGeneration) return;
    }
  }

  if (token !== playGeneration) return;
  return new Promise((resolve) => {
    stopActivePlaybackOnly();
    const audio = new Audio(url);
    currentAudio = audio;

    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        if (currentAudio === audio) currentAudio = null;
        resolve();
      }
    };

    audio.onended = finish;
    audio.onerror = () => {
      if (token !== playGeneration) {
        finish();
        return;
      }
      if (fallbackText) {
        speakMeowthText(fallbackText, style).finally(finish);
      } else {
        finish();
      }
    };

    audio.play().catch(() => {
      if (token !== playGeneration) {
        finish();
        return;
      }
      if (fallbackText) {
        speakMeowthText(fallbackText, style).finally(finish);
      } else {
        finish();
      }
    });
  });
}

export function speakMeowthText(
  text: string,
  style: 'en' | 'yunxia' | 'tw' = 'en'
): Promise<void> {
  stopAllAudio();
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    const cleanText = text.replace(/[\*_#`]/g, '').trim();
    if (!cleanText) {
      resolve();
      return;
    }
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = style === 'en' ? 'en-US' : style === 'tw' ? 'zh-TW' : 'zh-CN';
    utter.rate = style === 'en' ? 0.96 : 1.04;
    utter.pitch = 1.15;

    const voices = window.speechSynthesis.getVoices();
    const chosen =
      style === 'en'
        ? voices.find((v) => /ana|samantha|ava|emma|jenny/i.test(v.name)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en'))
        : style === 'tw'
        ? voices.find((v) => v.lang.toLowerCase().startsWith('zh-tw')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('zh'))
        : voices.find((v) => /yunxia|xiaoyi|tingting|meijia/i.test(v.name)) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (chosen) utter.voice = chosen;

    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    try {
      window.speechSynthesis.speak(utter);
    } catch {
      resolve();
    }
  });
}

// 复用国际象棋中通过试听的真实动漫宝可梦原声音效（sounds/sfx -> /audio/sfx/）
const ANIME_CRIES: Record<string, string[]> = {
  pikachu: ['pika_tap_1', 'pika_tap_2', 'pika_tap_3', 'pika_tap_4', 'pika_tap_5'],
  eevee: ['eevee_1', 'eevee_2', 'eevee_3', 'eevee_4'],
  mew: ['mew_1', 'mew_2', 'mew_3', 'mew_4'],
  charmander: ['charmander_1'],
  charizard: ['charizard_1'],
  bulbasaur: ['bulbasaur_1'],
  greninja: ['greninja_1'],
  jigglypuff: ['jiggly_1'],
  psyduck: ['psyduck_1'],
  mimikyu: ['mimikyu_1'],
  wobbuffet: ['wobbuffet_1'],
  garchomp: ['garchomp_roar'],
};

export function playPokemonAnimeVoice(pokemonId: string, kind: 'tap' | 'skill' | 'catch' | 'lvlup' = 'tap') {
  try {
    let file = '';
    if (kind === 'catch') {
      file = 'pokeball_pop';
    } else if (kind === 'lvlup') {
      file = 'win_lvlup';
    } else if (kind === 'skill') {
      file = pokemonId === 'pikachu' ? 'pika_thunderbolt' : 'skill_super';
    } else {
      const list = ANIME_CRIES[pokemonId];
      if (list && list.length) {
        file = list[Math.floor(Math.random() * list.length)];
      }
    }
    if (!file) return;
    stopAllAudio();
    const sfx = new Audio(assetUrl(`audio/sfx/${file}.mp3`));
    sfx.volume = 0.85;
    currentAudio = sfx;
    sfx.onended = () => {
      if (currentAudio === sfx) currentAudio = null;
    };
    sfx.play().catch(() => {});
  } catch {}
}

export async function precacheAllOfflineAudio(
  onProgress?: (done: number, total: number) => void
): Promise<{ ok: boolean; cached: number; total: number }> {
  try {
    const bust = `?v=${Date.now()}`;
    const [audioRes, pokeRes, modelsRes] = await Promise.all([
      fetch(`${assetUrl('audio/manifest.json')}${bust}`, { cache: 'no-store' }),
      fetch(`${assetUrl('pokemon-3d/manifest.json')}${bust}`, { cache: 'no-store' }).catch(() => null),
      fetch(`${assetUrl('models/manifest.json')}${bust}`, { cache: 'no-store' }).catch(() => null),
    ]);
    if (!audioRes.ok) return { ok: false, cached: 0, total: 0 };
    const manifest: { count: number; files: string[] } = await audioRes.json();
    let rawFiles = [
      ...(manifest.files || []),
      '/draco/draco_decoder.js',
      '/draco/draco_decoder.wasm',
      '/draco/draco_wasm_wrapper.js',
    ];
    if (pokeRes && pokeRes.ok) {
      const pokeManifest: { files?: string[] } = await pokeRes.json();
      if (pokeManifest.files) rawFiles = [...rawFiles, ...pokeManifest.files];
    }
    if (modelsRes && modelsRes.ok) {
      const modelsManifest: { files?: string[] } = await modelsRes.json();
      if (modelsManifest.files) rawFiles = [...rawFiles, ...modelsManifest.files];
    }
    const files = rawFiles.map((f) => assetUrl(f));
    const total = files.length;
    if (!total) return { ok: true, cached: 0, total: 0 };

    const cacheAvailable = typeof caches !== 'undefined';
    const cache = cacheAvailable ? await caches.open('starroad-audio-v5') : null;
    const appCache = cacheAvailable ? await caches.open('starroad-app-v16') : null;

    // Also explicitly cache the app shell + current hashed JS/CSS bundles so iPad opens 100% offline even on first visit!
    if (appCache) {
      const shellUrls = new Set<string>([
        assetUrl('./'),
        assetUrl('index.html'),
        assetUrl('manifest.json'),
        assetUrl('icon.svg'),
        assetUrl('icon-192.png'),
        assetUrl('icon-512.png'),
      ]);
      if (typeof document !== 'undefined') {
        document.querySelectorAll('script[src], link[rel="stylesheet"][href]').forEach((el) => {
          const raw = el.getAttribute('src') || el.getAttribute('href');
          if (raw) {
            try {
              shellUrls.add(new URL(raw, document.baseURI).href);
            } catch {}
          }
        });
      }
      await Promise.all(
        [...shellUrls].map(async (u) => {
          try {
            const resp = await fetch(u);
            if (resp.ok) await appCache.put(u, resp);
          } catch {}
        })
      );
    }

    let done = 0;
    const batchSize = 10;

    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (url) => {
          try {
            if (cache) {
              const existing = await cache.match(url);
              if (!existing) {
                const resp = await fetch(url);
                if (resp.ok) await cache.put(url, resp);
              }
            } else {
              await fetch(url);
            }
          } catch {}
          done++;
          onProgress?.(done, total);
        })
      );
    }

    localStorage.setItem('starroad_audio_cached_count', String(done));
    localStorage.setItem('starroad_audio_cached_at', new Date().toISOString());
    return { ok: true, cached: done, total };
  } catch {
    return { ok: false, cached: 0, total: 0 };
  }
}

export function getCachedAudioInfo(): { count: number; cachedAt: string | null } {
  const count = Number(localStorage.getItem('starroad_audio_cached_count') || '0');
  const cachedAt = localStorage.getItem('starroad_audio_cached_at');
  return { count, cachedAt };
}
