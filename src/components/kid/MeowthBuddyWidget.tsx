import React, { useEffect, useRef, useState } from 'react';
import { Mic, Send, Sparkles, Volume2, X } from 'lucide-react';
import {
  getMeowthClip,
  matchOfflineMeowthReply,
  MEOWTH_AI_SYSTEM_PROMPT,
  MEOWTH_AI_SYSTEM_PROMPT_EN,
  MEOWTH_QUICK_TOPICS,
  MeowthVoiceClip,
  MeowthVoiceStyle,
} from '../../data/meowthBuddy';
import { getPokemonById } from '../../data/pokemon';
import { AISettings } from '../../types';
import {
  chatWithAI,
  ChatMessage,
  supportsExpressiveMeowthTTS,
  synthesizeExpressiveMeowthAudio,
} from '../../utils/ai';
import {
  playAudioArrayBuffer,
  playAudioClip,
  playMeowthVoice,
  playSfx,
  speakMeowthText,
  stopAllAudio,
  unlockAudioEngine,
} from '../../utils/audio';
import { Pokemon3DStage } from './Pokemon3DStage';

interface Props {
  aiSettings: AISettings;
  kidName: string;
  onEarnStar: (taskLabel: string) => void;
  externalOpenTrigger?: number;
}

interface BuddyMsg {
  id: string;
  role: 'meowth' | 'user';
  text: string;
  textEn?: string;
  audioId?: string;
  englishDemo?: MeowthVoiceClip['englishDemo'];
  quiz?: MeowthVoiceClip['quiz'];
  quizSolved?: boolean;
}

const VOICE_STYLE_OPTIONS: { id: MeowthVoiceStyle; label: string; hint: string }[] = [
  { id: 'en', label: '🇺🇸 英语可爱喵（推荐）', hint: '俏皮纯正英语+Meow!' },
  { id: 'yunxia', label: '🐱 中文可爱喵', hint: '软萌童声句句带喵' },
  { id: 'tw', label: '🧋 甜美台湾腔喵', hint: '柔和台湾国语' },
];

export const MeowthBuddyWidget: React.FC<Props> = ({
  aiSettings,
  kidName,
  onEarnStar,
  externalOpenTrigger = 0,
}) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'offline' | 'ai'>('offline');
  const [voiceStyle, setVoiceStyle] = useState<MeowthVoiceStyle>('en');
  const [messages, setMessages] = useState<BuddyMsg[]>(() => {
    const welcome = getMeowthClip('mw_hi_1');
    return [
      {
        id: 'init-1',
        role: 'meowth',
        text: welcome.textCn,
        textEn: welcome.textEn,
        audioId: welcome.id,
      },
    ];
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingNow, setSpeakingNow] = useState(false);
  const [micNote, setMicNote] = useState('');
  const [hasGreeted, setHasGreeted] = useState(false);
  const [lastMeowthAudio, setLastMeowthAudio] = useState<{ audioId?: string; text: string; textEn?: string }>({
    audioId: 'mw_hi_1',
    text: getMeowthClip('mw_hi_1').textCn,
    textEn: getMeowthClip('mw_hi_1').textEn,
  });

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const speakSeqRef = useRef(0);
  const meowthSpecies = getPokemonById('meowth');

  useEffect(() => {
    if (externalOpenTrigger > 0) {
      setOpen(true);
    }
  }, [externalOpenTrigger]);

  useEffect(() => {
    if (open && !hasGreeted) {
      setHasGreeted(true);
      const welcome = getMeowthClip('mw_hi_1');
      speakBubble(welcome.id, voiceStyle === 'en' ? welcome.textEn : welcome.textCn, undefined, welcome.textEn);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (open) {
      const id = setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
      return () => clearTimeout(id);
    }
  }, [messages, open, loading]);

  const proTtsReady = supportsExpressiveMeowthTTS(aiSettings);

  const speakBubble = (
    audioId: string | undefined,
    text: string,
    styleOverride?: MeowthVoiceStyle,
    textEn?: string
  ) => {
    const st = styleOverride || voiceStyle;
    const seq = ++speakSeqRef.current;
    unlockAudioEngine();
    setLastMeowthAudio({ audioId, text, textEn });
    setSpeakingNow(true);
    const finish = () => {
      if (speakSeqRef.current === seq) setSpeakingNow(false);
    };
    const spokenText = st === 'en' && textEn ? textEn : text;
    if (audioId) {
      playMeowthVoice(audioId, st, spokenText).finally(finish);
      return;
    }
    if (proTtsReady) {
      synthesizeExpressiveMeowthAudio(aiSettings, spokenText)
        .then((buf) => playAudioArrayBuffer(buf))
        .catch(() => speakMeowthText(spokenText, st))
        .finally(finish);
      return;
    }
    speakMeowthText(spokenText, st).finally(finish);
  };

  const pushClipReply = (clip: MeowthVoiceClip, userText?: string) => {
    setMessages((prev) => {
      const next = [...prev];
      if (userText) {
        next.push({ id: `u-${Date.now()}-${Math.random()}`, role: 'user', text: userText });
      }
      next.push({
        id: `m-${Date.now()}-${Math.random()}`,
        role: 'meowth',
        text: clip.textCn,
        textEn: clip.textEn,
        audioId: clip.id,
        englishDemo: clip.englishDemo,
        quiz: clip.quiz,
      });
      return next;
    });
    speakBubble(clip.id, clip.textCn, undefined, clip.textEn);
  };

  const handlePoke3DMeowth = () => {
    const pokeIds = ['mw_hi_2', 'mw_hi_4', 'mw_hi_6', 'mw_fn_4'];
    const clip = getMeowthClip(pokeIds[Math.floor(Math.random() * pokeIds.length)]);
    pushClipReply(clip);
  };

  const handleQuickTopic = (topic: (typeof MEOWTH_QUICK_TOPICS)[number]) => {
    playSfx('click');
    const userSay = voiceStyle === 'en' ? topic.userSayEn : topic.userSayCn;
    if (mode === 'ai' && aiSettings.apiKey.trim()) {
      handleSend(userSay);
      return;
    }
    if (topic.clipId === 'random_quiz') {
      const quizIds = ['mw_st_4', 'mw_st_5', 'mw_st_6'];
      const clip = getMeowthClip(quizIds[Math.floor(Math.random() * quizIds.length)]);
      pushClipReply(clip, userSay);
      return;
    }
    const clip = getMeowthClip(topic.clipId);
    pushClipReply(clip, userSay);
  };

  const handleQuizPick = (msgId: string, optionLabel: string, isCorrect: boolean) => {
    if (isCorrect) {
      playSfx('fanfare');
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, quizSolved: true } : m))
      );
      const winClip = getMeowthClip('mw_fn_1');
      pushClipReply(winClip, `我选：${optionLabel}`);
      onEarnStar('喵喵陪读英语小问答');
    } else {
      playSfx('click');
      const retryClip = getMeowthClip('mw_fn_2');
      pushClipReply(retryClip, `我选：${optionLabel}`);
    }
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text) return;
    setInput('');
    setMicNote('');

    if (mode === 'offline' || !aiSettings.apiKey.trim()) {
      const replyClip = matchOfflineMeowthReply(text);
      pushClipReply(replyClip, text);
      return;
    }

    // Online AI Meowth free conversation!
    const userMsg: BuddyMsg = { id: `u-${Date.now()}`, role: 'user', text };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);
    setLoading(true);
    try {
      const apiMsgs: ChatMessage[] = [
        {
          role: 'system',
          content: `${voiceStyle === 'en' ? MEOWTH_AI_SYSTEM_PROMPT_EN : MEOWTH_AI_SYSTEM_PROMPT}\n当前正在陪伴的6岁小女孩昵称叫「${kidName}」。`,
        },
        ...nextMsgs.slice(-8).map((m) => ({
          role: (m.role === 'meowth' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: m.text,
        })),
      ];
      const reply = await chatWithAI(aiSettings, apiMsgs);
      setMessages((prev) => [
        ...prev,
        { id: `m-${Date.now()}`, role: 'meowth', text: reply },
      ]);
      speakBubble(undefined, reply);
      onEarnStar('和台配喵喵自由聊天');
    } catch (err: any) {
      const fallback = matchOfflineMeowthReply(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'meowth',
          text: `${fallback.textCn}\n（提示：AI连线暂不可用，本喵先用离线台配语音陪你聊喵！${err?.message || ''}）`,
          audioId: fallback.id,
          englishDemo: fallback.englishDemo,
        },
      ]);
      speakBubble(fallback.id, fallback.textCn);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceTalk = () => {
    setMicNote('');
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote('当前浏览器不支持语音识别，直接点下面话题气泡或打字就能跟喵喵语音对话喔喵！');
      return;
    }
    try {
      stopAllAudio();
      const rec = new SpeechRec();
      rec.lang = voiceStyle === 'en' ? 'en-US' : 'zh-CN';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setListening(false);
        if (transcript) {
          handleSend(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setMicNote('没听清或未开启麦克风权限，可以直接点下方快捷话题和本喵聊喔喵！');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setMicNote('请在 HTTPS 网址下允许麦克风，或直接点下方话题和本喵聊天喵！');
    }
  };

  const handleStyleSwitch = (nextStyle: MeowthVoiceStyle) => {
    setVoiceStyle(nextStyle);
    speakBubble(lastMeowthAudio.audioId, lastMeowthAudio.text, nextStyle, lastMeowthAudio.textEn);
  };

  return (
    <>
      {/* Floating Meowth Buddy Launcher Button */}
      {!open && (
        <button
          onClick={() => {
            unlockAudioEngine();
            setOpen(true);
            setHasGreeted(true);
            const welcome = getMeowthClip('mw_hi_1');
            speakBubble(welcome.id, welcome.textCn, undefined, welcome.textEn);
          }}
          aria-label="打开喵喵陪读助手"
          className="fixed bottom-4 right-4 z-40 group flex items-center gap-2 pl-2 pr-4 py-2 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-slate-950 font-black shadow-2xl border-2 border-white hover:scale-105 active:scale-95 transition"
        >
          <div className="w-12 h-12 rounded-full bg-white/95 flex items-center justify-center shadow-inner overflow-hidden shrink-0">
            <img
              src="./pokemon-3d/52.png"
              alt="喵喵"
              className="w-11 h-11 object-contain animate-float"
            />
          </div>
          <div className="text-left leading-tight">
            <div className="text-xs sm:text-sm font-black flex items-center gap-1">
              <span>🪙 喵喵陪读</span>
            </div>
            <div className="text-[10px] font-bold text-amber-950/80">
              英语/中文双语喵 · 点我聊
            </div>
          </div>
        </button>
      )}

      {/* Interactive Meowth Study Buddy Drawer / Modal */}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-amber-50 w-full sm:max-w-lg h-[92vh] sm:h-[86vh] sm:rounded-[2rem] rounded-t-[2rem] shadow-2xl border-2 border-amber-300 flex flex-col overflow-hidden">
            {/* Live 3D Meowth Stage Header */}
            <div className="relative h-40 sm:h-44 bg-gradient-to-b from-amber-200 to-amber-100 shrink-0 border-b-2 border-amber-300 overflow-hidden">
              <Pokemon3DStage
                mode="showcase"
                showcasePokemon={meowthSpecies}
                onTapShowcase={handlePoke3DMeowth}
                className="!h-full !min-h-0"
              />

              {/* Top Overlay Controls */}
              <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none">
                <div className="pointer-events-auto px-3 py-1 rounded-full bg-amber-400/95 text-slate-950 text-xs font-black shadow flex items-center gap-1.5 border border-white">
                  <span>🪙 喵喵陪读助手</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/80 text-amber-900">
                    {speakingNow ? '🔊 说话中...' : '句句带喵~'}
                  </span>
                </div>

                <button
                  onClick={() => {
                    stopAllAudio();
                    setOpen(false);
                  }}
                  aria-label="关闭喵喵陪读助手"
                  className="pointer-events-auto w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Voice Style & Mode Strip */}
            <div className="px-3 py-2 bg-white border-b border-amber-200 space-y-2 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {VOICE_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => handleStyleSwitch(opt.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 transition border ${
                      voiceStyle === opt.id
                        ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                        : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => setMode('offline')}
                  className={`py-1.5 rounded-xl text-xs font-extrabold transition ${
                    mode === 'offline'
                      ? 'bg-slate-900 text-amber-300 shadow-sm'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  🎭 离线台配语音畅聊（断网可用）
                </button>
                <button
                  onClick={() => setMode('ai')}
                  className={`py-1.5 rounded-xl text-xs font-extrabold transition ${
                    mode === 'ai'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  🤖 AI 自由陪读（需联网+Key）
                </button>
              </div>

              {mode === 'ai' && !aiSettings.apiKey.trim() && (
                <div className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1.5 rounded-xl font-bold">
                  🔑 填入 OpenAI 或 Gemini Key 后，喵喵会解锁「大模型演技配音」中英双语自由聊喔喵！
                </div>
              )}
              {mode === 'ai' && proTtsReady && (
                <div className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-900 px-2.5 py-1 rounded-xl font-bold">
                  ✨ 大模型演技喵喵配音已激活（中英双语零机械味！）
                </div>
              )}
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-2 ${
                    m.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {m.role === 'meowth' && (
                    <div className="w-9 h-9 rounded-2xl bg-amber-200 border border-amber-400 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                      <img src="./pokemon-3d/52.png" alt="喵喵" className="w-8 h-8 object-contain" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm space-y-2 ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white font-bold rounded-tr-sm'
                        : 'bg-white text-slate-900 border border-amber-200 rounded-tl-sm'
                    }`}
                  >
                    {m.role === 'meowth' && voiceStyle === 'en' && m.textEn ? (
                      <div className="space-y-1">
                        <div className="font-extrabold text-slate-900">{m.textEn}</div>
                        <div className="text-xs text-slate-500">{m.text}</div>
                      </div>
                    ) : (
                      <div className="whitespace-pre-line font-medium">{m.text}</div>
                    )}

                    {m.role === 'meowth' && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <button
                          onClick={() =>
                            speakBubble(m.audioId, voiceStyle === 'en' && m.textEn ? m.textEn : m.text)
                          }
                          className="px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 shadow-xs"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> {voiceStyle === 'en' ? '再听英语喵喵说' : '再听喵喵说'}
                        </button>
                      </div>
                    )}

                    {/* Bilingual Travel English Mini-Card inside Meowth's reply */}
                    {m.englishDemo && (
                      <div className="bg-sky-50 border border-sky-200 rounded-xl p-2.5 space-y-1">
                        <div className="text-[11px] font-extrabold text-sky-700">
                          🇬🇧 喵喵教你顺口说这句英语：
                        </div>
                        <div className="text-sm font-black text-slate-900">
                          {m.englishDemo.en}
                        </div>
                        <div className="text-xs text-slate-500">{m.englishDemo.cn}</div>
                        <button
                          onClick={() =>
                            playAudioClip(m.englishDemo!.audioId, {
                              fallbackText: m.englishDemo!.en,
                              fallbackLang: 'en-US',
                            })
                          }
                          className="mt-1 px-3 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> 听标准美音示范
                        </button>
                      </div>
                    )}

                    {/* Interactive Quiz Buttons */}
                    {m.quiz && (
                      <div className="grid grid-cols-1 gap-1.5 pt-1">
                        {m.quiz.options.map((opt) => (
                          <button
                            key={opt.value}
                            disabled={m.quizSolved}
                            onClick={() => handleQuizPick(m.id, opt.label, opt.isCorrect)}
                            className={`text-left px-3 py-2 rounded-xl text-xs font-extrabold border transition ${
                              m.quizSolved
                                ? opt.isCorrect
                                  ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                                  : 'bg-slate-50 border-slate-200 text-slate-400'
                                : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-slate-900 active:scale-[0.98]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 animate-pulse pl-11">
                  <Sparkles className="w-4 h-4" /> 喵喵正在摸额头金币想回复喵...
                </div>
              )}
              <div ref={listEndRef} />
            </div>

            {/* Quick Kid Topic Chips */}
            <div className="px-3 py-2 bg-amber-100/70 border-t border-amber-200 shrink-0">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {MEOWTH_QUICK_TOPICS.map((t) => (
                  <button
                    key={t.label}
                    onClick={() => handleQuickTopic(t)}
                    className="px-3 py-1.5 rounded-full bg-white hover:bg-amber-200 text-amber-950 text-xs font-extrabold border border-amber-300 shrink-0 shadow-xs active:scale-95 transition"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Talk & Input Bar */}
            <div className="p-3 bg-white border-t border-amber-200 space-y-1.5 shrink-0">
              {micNote && (
                <div className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                  💡 {micNote}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  onClick={startVoiceTalk}
                  className={`px-3.5 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 transition ${
                    listening
                      ? 'bg-rose-500 text-white animate-pulse shadow-md'
                      : 'bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-200'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                  <span>{listening ? '正在听...' : '语音聊'}</span>
                </button>

                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="说“海滩 / 房车 / 笑话 / 考考我”试试喵..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-amber-400"
                />

                <button
                  onClick={() => handleSend()}
                  disabled={loading}
                  aria-label="发送给喵喵"
                  className="px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black flex items-center justify-center shrink-0 shadow-sm"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
