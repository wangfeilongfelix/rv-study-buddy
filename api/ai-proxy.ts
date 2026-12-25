// Optional Vercel Serverless Proxy for CORS-free AI requests from iPad Safari.
// Never logs or persists user API keys; simply forwards requests to the chosen provider.
export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { provider, apiKey, baseUrl, model, messages, imageBase64 } = req.body || {};

    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(400).json({ error: '请先在设置中填写 API Key' });
    }

    if (provider === 'gemini') {
      const targetModel = model || 'gemini-2.0-flash';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        targetModel
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const systemMsg = (messages || []).find((m: any) => m.role === 'system');
      const chatMsgs = (messages || []).filter((m: any) => m.role !== 'system');

      const contents = chatMsgs.map((m: any, idx: number) => {
        const parts: any[] = [{ text: m.content }];
        if (imageBase64 && idx === chatMsgs.length - 1 && m.role === 'user') {
          const match = /^data:(image\/[a-zA-Z+]+);base64,(.+)$/.exec(imageBase64);
          if (match) {
            parts.push({
              inlineData: {
                mimeType: match[1],
                data: match[2],
              },
            });
          }
        }
        return {
          role: m.role === 'assistant' ? 'model' : 'user',
          parts,
        };
      });

      const body: any = { contents };
      if (systemMsg) {
        body.systemInstruction = { parts: [{ text: systemMsg.content }] };
      }

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await upstream.json();
      if (!upstream.ok) {
        return res.status(upstream.status).json({
          error: data?.error?.message || 'Gemini 请求失败，请检查 API Key 或模型名称',
        });
      }

      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return res.status(200).json({ text });
    }

    // OpenAI-compatible provider (OpenAI, DeepSeek, Qwen/DashScope, SiliconFlow, Moonshot, etc.)
    const cleanBase = (baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const endpoint = cleanBase.endsWith('/chat/completions')
      ? cleanBase
      : `${cleanBase}/chat/completions`;

    const formattedMessages = (messages || []).map((m: any, idx: number) => {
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

    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages: formattedMessages,
        temperature: 0.7,
      }),
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error?.message || data?.message || 'AI 接口请求失败，请检查 Key/Base URL/模型名',
      });
    }

    const text = data?.choices?.[0]?.message?.content || '';
    return res.status(200).json({ text });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || '服务端转发异常' });
  }
}
