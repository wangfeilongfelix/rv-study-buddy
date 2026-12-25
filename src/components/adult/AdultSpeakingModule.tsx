import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  Play,
  Send,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { SPEAKING_SCENARIOS } from '../../data/speaking';
import { DEFAULT_WORD_ROOTS } from '../../data/wordRoots';
import { AISettings, SpeakingScenario, WordRootEntry } from '../../types';
import { playAudioClip, playSfx, speakText } from '../../utils/audio';
import { chatWithAI, ChatMessage } from '../../utils/ai';

interface Props {
  aiSettings: AISettings;
  initialRootForPractice: WordRootEntry | null;
  onEarnStar: (taskLabel: string) => void;
}

export const AdultSpeakingModule: React.FC<Props> = ({
  aiSettings,
  initialRootForPractice,
  onEarnStar,
}) => {
  const adultScenarios = SPEAKING_SCENARIOS.filter((s) => s.audience === 'adult');
  const [selected, setSelected] = useState<SpeakingScenario>(
    initialRootForPractice
      ? adultScenarios.find((s) => s.id === 'adult-root-practice') || adultScenarios[0]
      : adultScenarios[0]
  );
  const [mode, setMode] = useState<'offline' | 'ai'>(initialRootForPractice ? 'ai' : 'offline');
  const [hideEnglishPrompt, setHideEnglishPrompt] = useState(false);

  // Target root words activation (词根消消乐!)
  const [practiceRoot, setPracticeRoot] = useState<WordRootEntry>(
    initialRootForPractice || DEFAULT_WORD_ROOTS[0]
  );
  const [activatedWords, setActivatedWords] = useState<string[]>([]);

  // Offline voice recorder
  const [recordingTurn, setRecordingTurn] = useState<number | null>(null);
  const [recordings, setRecordings] = useState<Record<string, string>>({});
  const [recError, setRecError] = useState('');
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Live AI chat
  const [chatMsgs, setChatMsgs] = useState<{ role: 'ai' | 'user'; text: string }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    if (initialRootForPractice) {
      setPracticeRoot(initialRootForPractice);
      setSelected(adultScenarios.find((s) => s.id === 'adult-root-practice') || adultScenarios[0]);
      setActivatedWords([]);
      setMode('ai');
      setChatMsgs([
        {
          role: 'ai',
          text: `Welcome to the Root Activation Challenge! Today's root is -${initialRootForPractice.root}- (${initialRootForPractice.meaning}). Try using any of the target words above in your answer!\n\nQuestion: How has your trip or week been going so far?`,
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRootForPractice?.id]);

  const targetRootWords = practiceRoot.words.slice(0, 7).map((w) => w.word);

  const checkActivatedWords = (text: string) => {
    const lower = text.toLowerCase();
    const newlyMatched: string[] = [];
    for (const w of targetRootWords) {
      const stem = w.length > 5 ? w.slice(0, -1).toLowerCase() : w.toLowerCase();
      if (lower.includes(stem) && !activatedWords.includes(w)) {
        newlyMatched.push(w);
      }
    }
    if (newlyMatched.length > 0) {
      setActivatedWords((prev) => [...prev, ...newlyMatched]);
      playSfx('fanfare');
      onEarnStar(`口语激活词根词：${newlyMatched.join(', ')}`);
    }
  };

  const playTurn = (audioId: string | undefined, text: string) => {
    if (audioId) {
      playAudioClip(audioId, { fallbackText: text, fallbackLang: 'en-US' });
    } else {
      speakText(text, 'en-US', 0.94);
    }
  };

  const startRec = async (turnIdx: number) => {
    setRecError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/mp4' });
        const url = URL.createObjectURL(blob);
        setRecordings((prev) => ({ ...prev, [`${selected.id}-${turnIdx}`]: url }));
        stream.getTracks().forEach((t) => t.stop());
        playSfx('success');
        onEarnStar(`成人口语跟读：${selected.title}`);
      };
      mediaRecRef.current = mr;
      mr.start();
      setRecordingTurn(turnIdx);
    } catch {
      setRecError('需要浏览器麦克风权限（请在 HTTPS 网址下允许访问麦克风）');
    }
  };

  const stopRec = () => {
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
    setRecordingTurn(null);
  };

  const startAIConversation = (sc: SpeakingScenario) => {
    if (sc.id === 'adult-root-practice') {
      const starter = `Let's activate the -${practiceRoot.root}- (${practiceRoot.meaning}) word family! Try weaving words like ${targetRootWords.slice(0, 3).join(', ')} into your reply.\n\nTo kick off: What are you looking forward to most on this ten-day RV trip?`;
      setChatMsgs([{ role: 'ai', text: starter }]);
      speakText(starter, 'en-US', 0.95);
    } else {
      const first = sc.turns[0];
      setChatMsgs([{ role: 'ai', text: first.en }]);
      playTurn(first.audioId, first.en);
    }
  };

  const sendMessage = async (override?: string) => {
    const content = (override ?? input).trim();
    if (!content) return;
    setInput('');

    // Check root word hits right away!
    if (selected.id === 'adult-root-practice') {
      checkActivatedWords(content);
    }

    const next = [...chatMsgs, { role: 'user' as const, text: content }];
    setChatMsgs(next);

    if (!aiSettings.apiKey.trim()) {
      setChatMsgs((prev) => [
        ...prev,
        {
          role: 'ai',
          text: '✨ 已记录你的表达（词根词检测离线也能点亮哦！）。如需 AI 陪练实时回复和地道润色，请在「AI与离线设置」填入 API Key。',
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const extraRootPrompt =
        selected.id === 'adult-root-practice'
          ? `\nTarget root family words for user to practice: ${targetRootWords.join(', ')}. Subtly steer the conversation so the user can naturally use remaining words.`
          : '';
      const messages: ChatMessage[] = [
        { role: 'system', content: selected.aiSystemPrompt + extraRootPrompt },
        ...next.map((m) => ({
          role: (m.role === 'ai' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: m.text,
        })),
      ];
      const reply = await chatWithAI(aiSettings, messages);
      setChatMsgs((prev) => [...prev, { role: 'ai', text: reply }]);
      const englishSection = reply.split('💡')[0].trim();
      if (englishSection) speakText(englishSection, 'en-US', 0.95);
      onEarnStar(`成人口语实战：${selected.title}`);
    } catch (err: any) {
      setChatMsgs((prev) => [
        ...prev,
        { role: 'ai', text: `⚠️ ${err?.message || '连接 AI 失败，可切换离线跟读模式继续练习。'}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startSpeechToText = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setRecError('当前浏览器暂不支持语音转文字，可直接打字练习，或在离线模式里录音回放对比。');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e: any) => {
      const text = e.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (text) sendMessage(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-5">
      {/* Scenario Pills */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
        {adultScenarios.map((sc) => (
          <button
            key={sc.id}
            onClick={() => {
              playSfx('click');
              setSelected(sc);
              if (mode === 'ai') startAIConversation(sc);
            }}
            className={`px-4 py-3 rounded-2xl shrink-0 text-left border transition ${
              selected.id === sc.id
                ? `bg-gradient-to-r ${sc.color} text-white border-transparent shadow-md`
                : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-300'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <span>{sc.emoji}</span>
              <span>{sc.title}</span>
            </div>
            <div className={`text-xs mt-0.5 ${selected.id === sc.id ? 'text-white/80' : 'text-slate-400'}`}>
              {sc.tag} · {sc.subtitle}
            </div>
          </button>
        ))}
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2 bg-slate-200/70 p-1.5 rounded-2xl">
        <button
          onClick={() => setMode('offline')}
          className={`py-2.5 rounded-xl font-bold text-sm transition ${
            mode === 'offline' ? 'bg-slate-900 text-white shadow' : 'text-slate-700'
          }`}
        >
          🎙️ 离线场景演练 & 盲说自测
        </button>
        <button
          onClick={() => {
            setMode('ai');
            if (chatMsgs.length === 0) startAIConversation(selected);
          }}
          className={`py-2.5 rounded-xl font-bold text-sm transition ${
            mode === 'ai' ? 'bg-indigo-600 text-white shadow' : 'text-slate-700'
          }`}
        >
          🤖 AI 陪练 + 词根消消乐
        </button>
      </div>

      {recError && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold px-4 py-2.5 rounded-xl">
          ⚠️ {recError}
        </div>
      )}

      {/* ================= 离线场景演练 ================= */}
      {mode === 'offline' && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {selected.emoji} {selected.title}
              </h3>
              <p className="text-xs text-slate-500">
                建议开启“隐藏英文参考”，先看中文自己张口试说，再听地道原声对比！
              </p>
            </div>
            <button
              onClick={() => setHideEnglishPrompt((v) => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                hideEnglishPrompt ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {hideEnglishPrompt ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {hideEnglishPrompt ? '显示英文参考' : '隐藏英文（挑战盲说）'}
            </button>
          </div>

          <div className="space-y-4">
            {selected.turns.map((turn, idx) => {
              const recKey = `${selected.id}-${idx}`;
              const recUrl = recordings[recKey];
              const isRec = recordingTurn === idx;

              if (turn.speaker === 'ai') {
                return (
                  <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-slate-400 mb-1">对方说：</div>
                        <div className="text-base font-bold text-slate-900">{turn.en}</div>
                        <div className="text-xs text-slate-500 mt-1">{turn.cn}</div>
                      </div>
                      <button
                        onClick={() => playTurn(turn.audioId, turn.en)}
                        className="p-2.5 rounded-xl bg-slate-900 text-white shrink-0"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div key={idx} className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-indigo-700">👨 你的地道回应：</div>
                  <div className="text-sm font-bold text-slate-700">中文意图：{turn.cn}</div>
                  {!hideEnglishPrompt ? (
                    <div className="text-base font-black text-indigo-950">{turn.en}</div>
                  ) : (
                    <div className="text-xs italic text-indigo-500 bg-white/70 px-3 py-2 rounded-lg">
                      （英文参考已隐藏，先自己说一遍，再点「听地道原声」核对！）
                    </div>
                  )}
                  {turn.tip && (
                    <div className="text-xs bg-white text-indigo-800 px-3 py-1.5 rounded-lg border border-indigo-100">
                      💡 {turn.tip}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => playTurn(turn.audioId, turn.en)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Volume2 className="w-4 h-4" /> 听地道原声
                    </button>
                    {!isRec ? (
                      <button
                        onClick={() => startRec(idx)}
                        className="px-3.5 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Mic className="w-4 h-4" /> 录音对比
                      </button>
                    ) : (
                      <button
                        onClick={stopRec}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1 animate-pulse"
                      >
                        <Square className="w-4 h-4 fill-current" /> 停止录音
                      </button>
                    )}
                    {recUrl && (
                      <button
                        onClick={() => new Audio(recUrl).play()}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
                      >
                        <Play className="w-4 h-4 fill-current" /> 听我的录音
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= AI 陪练 + 词根消消乐 ================= */}
      {mode === 'ai' && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
          {/* Root Activation Bar when in root practice scenario */}
          {selected.id === 'adult-root-practice' && (
            <div className="bg-gradient-to-r from-violet-50 to-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-extrabold text-indigo-950 text-sm">
                  🎯 词根实战消消乐：在对话里用出下方单词即自动点亮！
                </div>
                <select
                  value={practiceRoot.id}
                  onChange={(e) => {
                    const found = DEFAULT_WORD_ROOTS.find((r) => r.id === e.target.value);
                    if (found) {
                      setPracticeRoot(found);
                      setActivatedWords([]);
                    }
                  }}
                  className="text-xs font-bold bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-indigo-900"
                >
                  {DEFAULT_WORD_ROOTS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.icon} -{r.root}- ({r.meaning})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                {targetRootWords.map((w) => {
                  const hit = activatedWords.includes(w);
                  return (
                    <button
                      key={w}
                      onClick={() => speakText(w, 'en-US', 0.92)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition flex items-center gap-1 ${
                        hit
                          ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm scale-105'
                          : 'bg-white text-indigo-800 border-indigo-200 hover:bg-indigo-100'
                      }`}
                    >
                      {hit && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {w}
                    </button>
                  );
                })}
              </div>
              <div className="text-xs text-indigo-700 font-bold">
                已激活：{activatedWords.length} / {targetRootWords.length} 个词
              </div>
            </div>
          )}

          {/* Chat Thread */}
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {chatMsgs.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`rounded-2xl px-4 py-3 max-w-[85%] text-sm whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white font-medium'
                      : 'bg-slate-50 text-slate-800 border border-slate-200'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.role === 'ai' && (
                    <button
                      onClick={() => speakText(m.text.split('💡')[0], 'en-US', 0.94)}
                      className="mt-2 text-xs text-indigo-600 font-bold inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> 朗读英文部分
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs font-bold text-indigo-600 animate-pulse flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> AI 教练正在思考并准备地道润色...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <div className="flex gap-2">
            <button
              onClick={startSpeechToText}
              className={`px-4 py-3 rounded-2xl font-bold text-sm flex items-center gap-1.5 shrink-0 ${
                listening ? 'bg-rose-500 text-white animate-pulse' : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              <Mic className="w-4 h-4" /> {listening ? '聆听中...' : '语音输入'}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="用英语回复，试试用上刚背的词根单词..."
              className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400"
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading}
              className="px-5 py-3 rounded-2xl bg-indigo-600 text-white font-bold flex items-center gap-1"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
