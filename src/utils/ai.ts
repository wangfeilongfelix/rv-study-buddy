import { AISettings, WordRootEntry } from '../types';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatWithAI(
  settings: AISettings,
  messages: ChatMessage[],
  imageBase64?: string
): Promise<string> {
  if (!settings.apiKey.trim()) {
    throw new Error('请先在「爸爸书房 → AI与离线设置」中填入 API Key');
  }

  // Try Vercel serverless proxy first when enabled & deployed over http(s)
  if (settings.useProxy) {
    try {
      const resp = await fetch('/api/ai-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: settings.provider,
          apiKey: settings.apiKey.trim(),
          baseUrl: settings.baseUrl.trim(),
          model: settings.model.trim(),
          messages,
          imageBase64,
        }),
      });
      if (resp.status !== 404) {
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'AI 接口返回错误');
        return data.text || '';
      }
    } catch (err: any) {
      // If proxy route doesn't exist locally (e.g., vite dev), fall through to direct call
      if (err?.message && !err.message.includes('Failed to fetch') && !err.message.includes('Unexpected token')) {
        throw err;
      }
    }
  }

  // Direct browser fetch (works natively for Gemini, OpenAI, DeepSeek, SiliconFlow, etc.)
  if (settings.provider === 'gemini') {
    const targetModel = settings.model.trim() || 'gemini-2.0-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
    )}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;

    const systemMsg = messages.find((m) => m.role === 'system');
    const chatMsgs = messages.filter((m) => m.role !== 'system');

    const contents = chatMsgs.map((m, idx) => {
      const parts: any[] = [{ text: m.content }];
      if (imageBase64 && idx === chatMsgs.length - 1 && m.role === 'user') {
        const match = /^data:(image\/[a-zA-Z+]+);base64,(.+)$/.exec(imageBase64);
        if (match) {
          parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
        }
      }
      return { role: m.role === 'assistant' ? 'model' : 'user', parts };
    });

    const body: any = { contents };
    if (systemMsg) body.systemInstruction = { parts: [{ text: systemMsg.content }] };

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error?.message || 'Gemini 请求失败');
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  // OpenAI-compatible direct fetch
  const cleanBase = (settings.baseUrl.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions')
    ? cleanBase
    : `${cleanBase}/chat/completions`;

  const formattedMessages = messages.map((m, idx) => {
    if (imageBase64 && idx === messages.length - 1 && m.role === 'user') {
      return {
        role: m.role,
        content: [
          { type: 'text', text: m.content },
          { type: 'image_url', image_url: { url: imageBase64 } },
        ],
      };
    }
    return m;
  });

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model.trim() || 'gpt-4o-mini',
      messages: formattedMessages,
      temperature: 0.7,
    }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data?.error?.message || data?.message || 'API 请求失败');
  return data?.choices?.[0]?.message?.content || '';
}

export async function gradeDictationPhoto(
  settings: AISettings,
  imageBase64: string,
  expectedItems: string[],
  kind: 'letters' | 'words'
): Promise<string> {
  const prompt =
    kind === 'letters'
      ? `这是一位6岁中国小女孩在纸本上默写英文字母的照片。刚才听写的目标字母依次是：[${expectedItems.join(', ')}]。
请你用温柔、充满鼓励的语气（给家长看同时也能念给孩子听）帮她批改：
1. 先大力表扬写得工整正确的字母；
2. 仔细指出有没有漏写、写错，或镜像反写（特别是 b/d/p/q/s/z 等）的地方；
3. 给出 1 条具体可爱的小建议（不超过180字）。`
      : `这是一位6岁中国小女孩在纸本上默写英语单词的照片。刚才听写的目标单词依次是：[${expectedItems.join(', ')}]。
请你用温柔、充满鼓励的语气批改：
1. 先表扬拼写正确的单词；
2. 逐一指出拼写有误或漏字母的单词并给出正确拼法；
3. 给一句暖心鼓励（不超过180字）。`;

  return chatWithAI(
    settings,
    [
      {
        role: 'system',
        content: '你是一位温柔耐心、深受6岁小朋友喜爱的英语启蒙老师，擅长识别儿童手写体并给予正向鼓励。',
      },
      { role: 'user', content: prompt },
    ],
    imageBase64
  );
}

export async function generateCustomWordRoot(
  settings: AISettings,
  rootQuery: string
): Promise<WordRootEntry> {
  const systemPrompt = `你是精通英语词源学与联想记忆法的词汇专家。请根据用户输入的英语词根，严格输出一个合法的 JSON 对象（不要用 markdown 代码块包裹，直接输出纯 JSON），结构如下：
{
  "id": "custom_英文小写",
  "root": "词根（含常见变体）",
  "meaning": "中文核心含义 (英文原义)",
  "origin": "拉丁语/希腊语来源",
  "icon": "1个贴合意象的emoji",
  "category": "动作感知" | "方向移动" | "表达思维" | "构建变化" | "自然人文",
  "coreImage": "一句生动的画面联想记忆核心",
  "words": [
    {
      "word": "单词",
      "phonetic": "/音标/",
      "pos": "词性",
      "meaning": "简洁中文释义",
      "formula": "前缀(义) + 词根(义) + 后缀",
      "logic": "一句话联想推导逻辑",
      "example": "地道实用英文例句",
      "exampleCn": "中文翻译",
      "tier": "core" 或 "advanced"
    }
  ],
  "story": "一段80词以内的生动英文微故事，自然串联6-8个上述同根词，并用 **word** 加粗",
  "storyCn": "对应的中文故事翻译（括号标出英文词）",
  "quiz": {
    "targetWord": "一个没出现在words里的同根词",
    "formulaHint": "构词拆解提示",
    "question": "根据词根联想，猜一猜这个词是什么意思？",
    "options": ["正确答案", "干扰项1", "干扰项2", "干扰项3"],
    "answerIndex": 0,
    "explanation": "一句话词根解析"
  }
}
请给出 7-9 个最常用、最具代表性的衍生词（前5-6个标 core，后2-3个标 advanced）。`;

  const raw = await chatWithAI(settings, [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `请为英语词根「${rootQuery}」生成完整的联想词族 JSON：` },
  ]);

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('AI 返回格式无法解析，请重试');
  }
  const parsed = JSON.parse(jsonMatch[0]) as WordRootEntry;
  return {
    ...parsed,
    id: `custom_${Date.now()}`,
    isCustom: true,
  };
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function wrapPcm24kToWav(pcmBytes: Uint8Array): ArrayBuffer {
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.byteLength;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  new Uint8Array(buffer, 44).set(pcmBytes);
  return buffer;
}

export function supportsExpressiveMeowthTTS(settings: AISettings): boolean {
  if (!settings.apiKey.trim()) return false;
  if (settings.provider === 'gemini') return true;
  const base = (settings.baseUrl || 'https://api.openai.com/v1').toLowerCase();
  return base.includes('openai.com') || base.includes('tts');
}

/** Synthesize expressive anime-acting bilingual Meowth audio via OpenAI gpt-4o-mini-tts or Gemini 2.5 Flash TTS */
export async function synthesizeExpressiveMeowthAudio(
  settings: AISettings,
  text: string
): Promise<ArrayBuffer> {
  if (!settings.apiKey.trim()) {
    throw new Error('请先在设置中填写 Gemini 或 OpenAI API Key');
  }

  const actingInstructions =
    'Act as an adorable, super cheeky, lively, energetic animated talking cat buddy from a kids Pokémon anime. ' +
    'Speak with rich cartoon expressiveness, cheerful bounce, smiling energy, and playful rising pitch on every "喵" or "meow". ' +
    'Never sound robotic or flat. Speak English sentences clearly and joyfully for a 6-year-old child!';

  // Try Vercel serverless proxy first when enabled
  if (settings.useProxy) {
    try {
      const resp = await fetch('/api/ai-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: settings.provider,
          apiKey: settings.apiKey.trim(),
          baseUrl: settings.baseUrl.trim(),
          text,
          voice: settings.provider === 'gemini' ? 'Puck' : 'coral',
        }),
      });
      if (resp.status !== 404) {
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || '大模型语音合成失败');
        const bytes = base64ToUint8Array(data.audioBase64);
        if (String(data.mimeType || '').includes('L16') || String(data.mimeType || '').includes('pcm')) {
          return wrapPcm24kToWav(bytes);
        }
        return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      }
    } catch (err: any) {
      if (err?.message && !err.message.includes('Failed to fetch') && !err.message.includes('Unexpected token')) {
        throw err;
      }
    }
  }

  // Direct Gemini 2.5 Flash TTS
  if (settings.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
      settings.apiKey.trim()
    )}`;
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
              prebuiltVoiceConfig: { voiceName: 'Puck' },
            },
          },
        },
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error?.message || 'Gemini TTS 合成失败');
    const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline?.data) throw new Error('Gemini TTS 未返回音频');
    const bytes = base64ToUint8Array(inline.data);
    return String(inline.mimeType || '').includes('wav') || String(inline.mimeType || '').includes('mpeg')
      ? (bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer)
      : wrapPcm24kToWav(bytes);
  }

  // Direct OpenAI gpt-4o-mini-tts
  const cleanBase = (settings.baseUrl.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const resp = await fetch(`${cleanBase}/audio/speech`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini-tts',
      voice: 'coral',
      input: text,
      instructions: actingInstructions,
      response_format: 'mp3',
    }),
  });
  if (!resp.ok) {
    throw new Error(`OpenAI TTS 失败 (${resp.status})：${await resp.text()}`);
  }
  return await resp.arrayBuffer();
}
