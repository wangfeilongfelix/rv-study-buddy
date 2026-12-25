// Optional Vercel Serverless Proxy for Expressive Bilingual Meowth TTS (OpenAI gpt-4o-mini-tts & Gemini 2.5 Flash TTS)
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { provider, apiKey, baseUrl, text, voice } = req.body || {};
    if (!apiKey || !text) {
      return res.status(400).json({ error: '缺少 API Key 或朗读文本' });
    }

    const actingInstructions =
      'Act as an adorable, super cheeky, lively, energetic animated talking cat buddy from a kids Pokémon anime. ' +
      'Speak with rich cartoon expressiveness, cheerful bounce, smiling energy, and playful rising pitch on every "喵" or "meow". ' +
      'Never sound robotic or flat. Speak English sentences clearly and joyfully for a 6-year-old child!';

    if (provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const prompt = `Perform this line in a super cute, cheeky, bouncy, joyful cartoon talking cat anime voice (playfully lift the tone on every "喵" and "meow", speak English brightly and clearly for a 6-year-old girl, zero robotic tone):\n\n${text}`;
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voice || 'Puck' },
              },
            },
          },
        }),
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        return res.status(upstream.status).json({ error: data?.error?.message || 'Gemini TTS 失败' });
      }
      const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inline?.data) {
        return res.status(502).json({ error: 'Gemini TTS 未返回音频数据' });
      }
      return res.status(200).json({ audioBase64: inline.data, mimeType: inline.mimeType || 'audio/L16;rate=24000' });
    }

    // OpenAI gpt-4o-mini-tts
    const cleanBase = (baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const upstream = await fetch(`${cleanBase}/audio/speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        voice: voice || 'coral',
        input: text,
        instructions: actingInstructions,
        response_format: 'mp3',
      }),
    });
    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(upstream.status).json({ error: errText || 'OpenAI TTS 请求失败' });
    }
    const buf = Buffer.from(await upstream.arrayBuffer());
    return res.status(200).json({ audioBase64: buf.toString('base64'), mimeType: 'audio/mpeg' });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'TTS 转发异常' });
  }
}
