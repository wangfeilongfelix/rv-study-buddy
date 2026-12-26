import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { AISettings } from '../types';
import {
  getCachedAudioInfo,
  playAudioArrayBuffer,
  playSfx,
  precacheAllOfflineAudio,
  unlockAudioEngine,
} from '../utils/audio';
import { chatWithAI, synthesizeExpressiveMeowthAudio } from '../utils/ai';
import { saveAISettings, saveKidName } from '../utils/storage';

interface Props {
  aiSettings: AISettings;
  onChangeAI: (s: AISettings) => void;
  kidName: string;
  onChangeKidName: (name: string) => void;
}

const PRESETS = [
  {
    label: 'Google Gemini (推荐：口语+拍照批改)',
    provider: 'gemini' as const,
    baseUrl: '',
    model: 'gemini-2.0-flash',
  },
  {
    label: 'DeepSeek (性价比高)',
    provider: 'openai' as const,
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    label: 'OpenAI (GPT-4o-mini)',
    provider: 'openai' as const,
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  {
    label: '通义千问 DashScope',
    provider: 'openai' as const,
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
  },
  {
    label: '硅基流动 SiliconFlow',
    provider: 'openai' as const,
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen2.5-72B-Instruct',
  },
];

export const SettingsPanel: React.FC<Props> = ({
  aiSettings,
  onChangeAI,
  kidName,
  onChangeKidName,
}) => {
  const [localAI, setLocalAI] = useState<AISettings>(aiSettings);
  const [localKidName, setLocalKidName] = useState(kidName);
  const [savedTip, setSavedTip] = useState('');
  const [testResult, setTestResult] = useState('');
  const [testing, setTesting] = useState(false);
  const [testingVoice, setTestingVoice] = useState(false);

  // Offline audio precache
  const [cacheInfo, setCacheInfo] = useState(() => getCachedAudioInfo());
  const [caching, setCaching] = useState(false);
  const [cacheProg, setCacheProg] = useState({ done: 0, total: 0 });

  const handleSave = () => {
    saveAISettings(localAI);
    onChangeAI(localAI);
    saveKidName(localKidName);
    onChangeKidName(localKidName);
    playSfx('success');
    setSavedTip('✅ 设置已保存到本机 iPad！');
    setTimeout(() => setSavedTip(''), 2500);
  };

  const handleTestAI = async () => {
    setTesting(true);
    setTestResult('');
    try {
      const reply = await chatWithAI(localAI, [
        { role: 'user', content: 'Say "Connected! Have a great RV trip!" in one short sentence.' },
      ]);
      setTestResult(`✅ 连通成功！AI 回复：${reply}`);
      playSfx('success');
    } catch (err: any) {
      setTestResult(`❌ 测试失败：${err?.message || '请检查 API Key / 模型名 / 网络'}`);
      playSfx('oops');
    } finally {
      setTesting(false);
    }
  };

  const handleTestMeowthVoice = async () => {
    unlockAudioEngine();
    setTestingVoice(true);
    setTestResult('');
    try {
      const sample =
        "Hey little trainer! Let's go to the beach, meow! 哇塞，海边堆沙堡超好玩的啦喵！快跟本喵一起大声说英语吧喵！";
      const buf = await synthesizeExpressiveMeowthAudio(localAI, sample);
      setTestResult('🐱 正在播放大模型演技喵喵（中英双语）！听听是不是完全没有机械味！');
      await playAudioArrayBuffer(buf);
    } catch (err: any) {
      setTestResult(
        `❌ 大模型演技配音试听失败：${err?.message || '请确认已选择 OpenAI 或 Google Gemini 协议并填入有效 Key'}`
      );
      playSfx('oops');
    } finally {
      setTestingVoice(false);
    }
  };

  const handleDownloadOfflineAudio = async () => {
    setCaching(true);
    setCacheProg({ done: 0, total: 0 });
    const res = await precacheAllOfflineAudio((done, total) => {
      setCacheProg({ done, total });
    });
    setCaching(false);
    if (res.ok) {
      setCacheInfo(getCachedAudioInfo());
      playSfx('fanfare');
    }
  };

  const pct = cacheProg.total ? Math.round((cacheProg.done / cacheProg.total) * 100) : 0;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      {/* 1. RV Offline Audio Cache Center */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-lg font-extrabold text-emerald-950 flex items-center gap-2">
              <WifiOff className="w-5 h-5 text-emerald-600" />
              🚐 房车出发前必点：离线语音包缓存中心
            </h3>
            <p className="text-xs sm:text-sm text-emerald-800 mt-1">
              在家连好 Wi-Fi 点一次下方按钮，把全部标准拼音、26字母、136+个旅游与启蒙单词、41只真3D宝可梦及喵喵陪读语音全部存进 iPad 缓存，明天进山没信号也能秒播！
            </p>
          </div>
          {cacheInfo.count > 0 && (
            <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> 已缓存 {cacheInfo.count} 条语音
            </span>
          )}
        </div>

        {caching && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-emerald-800">
              <span>正在把语音存进 iPad 本地缓存...</span>
              <span>
                {cacheProg.done} / {cacheProg.total} ({pct}%)
              </span>
            </div>
            <div className="w-full h-3 bg-emerald-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}

        <button
          onClick={handleDownloadOfflineAudio}
          disabled={caching}
          className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Download className="w-5 h-5" />
          {caching ? '正在下载缓存中...' : cacheInfo.count > 0 ? '重新校验 / 更新离线语音与 3D 模型包' : '一键下载全部离线语音 + 41 只 3D 宝可梦模型'}
        </button>

        {/* iPad Home Screen Guide */}
        <div className="bg-white/80 rounded-2xl p-4 border border-emerald-200 text-xs text-slate-700 space-y-1.5">
          <div className="font-extrabold text-emerald-950 flex items-center gap-1.5 text-sm">
            <Smartphone className="w-4 h-4 text-emerald-600" />
            iPad 断网也能打开的正确 3 步顺序（非常重要！）：
          </div>
          <div>1. 先用 iPad 的 <strong>Safari</strong> 打开本网址，点 <strong>分享（方块带向上箭头）→ 添加到主屏幕</strong>；</div>
          <div>2. <strong>从 iPad 桌面点开刚添加的「星途伴学」图标</strong>（注意：不要在 Safari 里点缓存，因为苹果把桌面图标和 Safari 缓存分开存！）；</div>
          <div>3. 在桌面打开的 App 里点 <strong>「一键缓存离线语音与 3D 包」</strong>等到 100%，之后关掉 Wi-Fi / 开飞行模式也能秒开畅玩！</div>
        </div>
      </div>

      {/* 2. Family Profile */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
        <h3 className="text-base font-extrabold text-slate-900">👧 宝贝专属昵称</h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={localKidName}
            onChange={(e) => setLocalKidName(e.target.value)}
            placeholder="输入女儿小名（如 朵朵 / 小糖果）"
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold"
          />
          <button
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm"
          >
            保存昵称
          </button>
        </div>
      </div>

      {/* 3. AI Settings (Optional) */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-indigo-600" />
            🤖 AI 口语陪练 / 新词根生成 / 拍照批改设置（可选）
          </h3>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            API Key 仅保存在你自己 iPad 本地浏览器中，不填也能离线完整使用所有基础模块。
          </p>
        </div>

        {/* Quick presets */}
        <div>
          <div className="text-xs font-bold text-slate-600 mb-2">一键填入常用服务商模板：</div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  setLocalAI((prev) => ({
                    ...prev,
                    provider: p.provider,
                    baseUrl: p.baseUrl,
                    model: p.model,
                  }))
                }
                className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold border border-indigo-200"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">接口协议</label>
            <select
              value={localAI.provider}
              onChange={(e) => setLocalAI({ ...localAI, provider: e.target.value as 'gemini' | 'openai' })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold"
            >
              <option value="gemini">Google Gemini 原生协议</option>
              <option value="openai">OpenAI 兼容协议（DeepSeek / 通义 / GPT 等）</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">模型名称 (Model)</label>
            <input
              type="text"
              value={localAI.model}
              onChange={(e) => setLocalAI({ ...localAI, model: e.target.value })}
              placeholder="如 gemini-2.0-flash 或 deepseek-chat"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono"
            />
          </div>
        </div>

        {localAI.provider === 'openai' && (
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">API Base URL</label>
            <input
              type="text"
              value={localAI.baseUrl}
              onChange={(e) => setLocalAI({ ...localAI, baseUrl: e.target.value })}
              placeholder="https://api.deepseek.com/v1"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">你的 API Key</label>
          <input
            type="password"
            value={localAI.apiKey}
            onChange={(e) => setLocalAI({ ...localAI, apiKey: e.target.value })}
            placeholder="粘贴你的 sk-... 或 AIza..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={localAI.useProxy}
            onChange={(e) => setLocalAI({ ...localAI, useProxy: e.target.checked })}
            className="rounded"
          />
          优先使用内置安全转发路由（解决 iPad Safari 跨域限制，推荐勾选）
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            onClick={handleSave}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm shadow"
          >
            保存配置
          </button>
          <button
            onClick={handleTestAI}
            disabled={testing || !localAI.apiKey.trim()}
            className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            {testing ? '测试中...' : '测试连通性'}
          </button>
          <button
            onClick={handleTestMeowthVoice}
            disabled={testingVoice || !localAI.apiKey.trim()}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-1.5 disabled:opacity-50 shadow-sm"
          >
            <Volume2 className="w-4 h-4" />
            {testingVoice ? '合成中...' : '🐱 试听大模型演技喵喵（中英双语）'}
          </button>
          {savedTip && <span className="text-sm font-bold text-emerald-600">{savedTip}</span>}
        </div>

        {testResult && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800">
            {testResult}
          </div>
        )}
      </div>
    </div>
  );
};
