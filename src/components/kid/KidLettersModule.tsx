import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eraser,
  Eye,
  EyeOff,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CONFUSABLE_LETTER_GROUPS, LETTERS } from '../../data/letters';
import { AISettings, LetterItem } from '../../types';
import { playAudioClip, playLetterAudio, playSfx } from '../../utils/audio';
import { gradeDictationPhoto } from '../../utils/ai';
import { getWrongLetters, toggleWrongLetter } from '../../utils/storage';

interface Props {
  aiSettings: AISettings;
  onEarnStar: (taskLabel: string) => void;
}

type SubMode = 'dictation' | 'quiz' | 'trace' | 'wall';

const PEN_COLORS = ['#2563eb', '#e11d48', '#16a34a', '#9333ea', '#ea580c'];

export const KidLettersModule: React.FC<Props> = ({ aiSettings, onEarnStar }) => {
  const [subMode, setSubMode] = useState<SubMode>('dictation');
  const [wrongLetters, setWrongLetters] = useState<string[]>(() => getWrongLetters());

  // === Dictation Announcer State ===
  const [dictPool, setDictPool] = useState<'all' | 'confusable' | 'wrong' | 'half1' | 'half2'>('all');
  const [dictQueue, setDictQueue] = useState<LetterItem[]>([]);
  const [dictIdx, setDictIdx] = useState(0);
  const [dictRunning, setDictRunning] = useState(false);
  const [dictPaused, setDictPaused] = useState(false);
  const [dictDone, setDictDone] = useState(false);
  const [dictIntervalSec, setDictIntervalSec] = useState(7);
  const [countdown, setCountdown] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [photoFeedback, setPhotoFeedback] = useState<string>('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string>('');

  // === Quiz State ===
  const [quizScope, setQuizScope] = useState<'all' | 'bdpq' | 'wrong'>('all');
  const [quizTarget, setQuizTarget] = useState<LetterItem>(LETTERS[0]);
  const [quizOptions, setQuizOptions] = useState<LetterItem[]>([]);
  const [quizUseLower, setQuizUseLower] = useState(true);
  const [quizFeedback, setQuizFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [quizStreak, setQuizStreak] = useState(0);

  // === Trace Canvas State ===
  const [traceIdx, setTraceIdx] = useState(0);
  const [traceCase, setTraceCase] = useState<'both' | 'upper' | 'lower'>('both');
  const [hideGuide, setHideGuide] = useState(false);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  // === Wall Selected Card ===
  const [selectedWall, setSelectedWall] = useState<LetterItem | null>(LETTERS[0]);

  // --- Dictation Helpers ---
  const buildDictationQueue = () => {
    let items: LetterItem[] = [...LETTERS];
    if (dictPool === 'confusable') {
      const set = new Set(['b', 'd', 'p', 'q', 'm', 'n', 'u', 'v', 'h', 'i', 'l', 'j', 'f', 't']);
      items = LETTERS.filter((l) => set.has(l.lower));
    } else if (dictPool === 'half1') {
      items = LETTERS.slice(0, 13);
    } else if (dictPool === 'half2') {
      items = LETTERS.slice(13);
    } else if (dictPool === 'wrong') {
      const set = new Set(wrongLetters);
      items = LETTERS.filter((l) => set.has(l.lower));
      if (items.length === 0) items = LETTERS.slice(0, 10);
    }
    // Fisher-Yates shuffle
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };

  const announceLetterAt = async (item: LetterItem) => {
    await playLetterAudio(item.lower, 'name');
  };

  const startDictation = async () => {
    const q = buildDictationQueue();
    setDictQueue(q);
    setDictIdx(0);
    setDictRunning(true);
    setDictPaused(false);
    setDictDone(false);
    setPhotoFeedback('');
    setPhotoPreview('');
    setCountdown(dictIntervalSec);
    await playAudioClip('ui_dict_start', { fallbackText: '准备好本子，我们开始听写啦！', fallbackLang: 'zh-CN' });
    setTimeout(() => {
      if (q[0]) announceLetterAt(q[0]);
    }, 350);
  };

  const goNextDictation = () => {
    if (dictIdx + 1 >= dictQueue.length) {
      setDictRunning(false);
      setDictDone(true);
      playSfx('fanfare');
      playAudioClip('ui_dict_done', { fallbackText: '听写完成啦，你真棒！', fallbackLang: 'zh-CN' });
      onEarnStar('完成英文字母纸笔默写');
      return;
    }
    const nextIdx = dictIdx + 1;
    setDictIdx(nextIdx);
    setCountdown(dictIntervalSec);
    announceLetterAt(dictQueue[nextIdx]);
  };

  useEffect(() => {
    if (!dictRunning || dictPaused || !autoAdvance) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          goNextDictation();
          return dictIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictRunning, dictPaused, autoAdvance, dictIdx, dictQueue, dictIntervalSec]);

  const handleToggleWrongLetter = (lower: string) => {
    const exists = wrongLetters.includes(lower);
    const next = toggleWrongLetter(lower, !exists);
    setWrongLetters(next);
    playSfx('click');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = String(reader.result || '');
      setPhotoPreview(base64);
      if (!aiSettings.apiKey.trim()) {
        setPhotoFeedback('💡 你还没有填写 AI API Key，目前可以在上方对照答案手工勾选易错字母；如需 AI 拍照自动批改，请在「爸爸书房 → AI与设置」填入 Gemini 或支持视觉的模型 Key。');
        return;
      }
      setPhotoLoading(true);
      setPhotoFeedback('');
      try {
        const expected = dictQueue.map((l) => `${l.upper}${l.lower}`);
        const reply = await gradeDictationPhoto(aiSettings, base64, expected, 'letters');
        setPhotoFeedback(reply);
        playSfx('fanfare');
      } catch (err: any) {
        setPhotoFeedback(`批改失败：${err?.message || '请检查网络连接和 API Key'}`);
      } finally {
        setPhotoLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // --- Quiz Helpers ---
  const nextQuizQuestion = (scope = quizScope) => {
    let pool = LETTERS;
    if (scope === 'bdpq') {
      const s = new Set(['b', 'd', 'p', 'q', 'm', 'n', 'u', 'v']);
      pool = LETTERS.filter((l) => s.has(l.lower));
    } else if (scope === 'wrong' && wrongLetters.length >= 2) {
      const s = new Set(wrongLetters);
      pool = LETTERS.filter((l) => s.has(l.lower));
    }
    const target = pool[Math.floor(Math.random() * pool.length)];
    const distractors: LetterItem[] = [];
    const candidatePool = scope === 'bdpq' ? pool : LETTERS;
    while (distractors.length < 3) {
      const c = candidatePool[Math.floor(Math.random() * candidatePool.length)];
      if (c.lower !== target.lower && !distractors.some((d) => d.lower === c.lower)) {
        distractors.push(c);
      }
    }
    const opts = [target, ...distractors].sort(() => Math.random() - 0.5);
    setQuizTarget(target);
    setQuizOptions(opts);
    setQuizFeedback('idle');
    setTimeout(() => playLetterAudio(target.lower, 'name'), 180);
  };

  useEffect(() => {
    if (subMode === 'quiz') {
      nextQuizQuestion(quizScope);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subMode, quizScope]);

  const handleQuizAnswer = (chosen: LetterItem) => {
    if (quizFeedback === 'correct') return;
    if (chosen.lower === quizTarget.lower) {
      setQuizFeedback('correct');
      const nextStreak = quizStreak + 1;
      setQuizStreak(nextStreak);
      playSfx('success');
      if (wrongLetters.includes(quizTarget.lower)) {
        setWrongLetters(toggleWrongLetter(quizTarget.lower, false));
      }
      if (nextStreak % 5 === 0) {
        playAudioClip('ui_awesome', { fallbackText: '哇，太聪明了！', fallbackLang: 'zh-CN' });
        onEarnStar('英文字母听音辨形连对5题');
      } else {
        playAudioClip('ui_great', { fallbackText: '太棒啦！', fallbackLang: 'zh-CN' });
      }
      setTimeout(() => nextQuizQuestion(quizScope), 1200);
    } else {
      setQuizFeedback('wrong');
      setQuizStreak(0);
      setWrongLetters(toggleWrongLetter(quizTarget.lower, true));
      playSfx('oops');
      playAudioClip('ui_try_again', { fallbackText: '再听一次哦！', fallbackLang: 'zh-CN' });
    }
  };

  // --- Canvas Tracing Helpers ---
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const currentTrace = LETTERS[traceIdx];

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap gap-2 bg-blue-100/70 p-2 rounded-2xl">
        {[
          { id: 'dictation', label: '📝 纸笔听写报幕', desc: '默写主力' },
          { id: 'quiz', label: '🎯 听音找字母', desc: '攻克 b/d/p/q' },
          { id: 'trace', label: '✍️ 大屏手写板', desc: '手指描红/盲写' },
          { id: 'wall', label: '🔤 26字母声卡', desc: '双音速查' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              playSfx('click');
              setSubMode(tab.id as SubMode);
            }}
            className={`flex-1 min-w-[130px] py-3 px-3 rounded-xl font-bold text-sm sm:text-base transition-all ${
              subMode === tab.id
                ? 'bg-blue-600 text-white shadow-md scale-[1.02]'
                : 'bg-white/80 text-blue-900 hover:bg-white'
            }`}
          >
            <div>{tab.label}</div>
            <div className={`text-xs font-normal ${subMode === tab.id ? 'text-blue-100' : 'text-blue-500'}`}>
              {tab.desc}
            </div>
          </button>
        ))}
      </div>

      {/* ================= 1. 纸笔听写报幕官 ================= */}
      {subMode === 'dictation' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border-2 border-blue-100 space-y-5">
          {!dictRunning && !dictDone && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-extrabold text-blue-950">📝 纸笔默写报幕官（护眼练真笔）</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    iPad 负责标准语音报读和倒计时，宝贝拿着真铅笔在四线三格本上默写，写完对照自查或拍照批改！
                  </p>
                </div>
              </div>

              {/* Scope pills */}
              <div>
                <div className="text-sm font-bold text-slate-700 mb-2">1. 选择听写范围：</div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: 'all', label: '全部 26 字母' },
                    { id: 'confusable', label: '易混特训 (14个)' },
                    { id: 'half1', label: '前半 A - M' },
                    { id: 'half2', label: '后半 N - Z' },
                    { id: 'wrong', label: `错题本 (${wrongLetters.length})` },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setDictPool(p.id as any)}
                      className={`py-2.5 px-3 rounded-xl text-sm font-bold border-2 transition ${
                        dictPool === p.id
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'bg-slate-50 border-transparent text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed & Pace */}
              <div className="grid sm:grid-cols-2 gap-4 bg-blue-50/60 p-4 rounded-2xl">
                <div>
                  <div className="text-sm font-bold text-blue-900 mb-2">2. 翻页节奏：</div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setAutoAdvance(true)}
                      className={`flex-1 py-2 rounded-xl text-sm font-bold ${
                        autoAdvance ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      ⏱️ 自动定时报读
                    </button>
                    <button
                      onClick={() => setAutoAdvance(false)}
                      className={`flex-1 py-2 rounded-xl text-sm font-bold ${
                        !autoAdvance ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      👆 手动点下一题
                    </button>
                  </div>
                </div>
                {autoAdvance && (
                  <div>
                    <div className="text-sm font-bold text-blue-900 mb-2">每个字母停顿时间：</div>
                    <div className="flex gap-2">
                      {[5, 7, 10, 14].map((sec) => (
                        <button
                          key={sec}
                          onClick={() => setDictIntervalSec(sec)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold ${
                            dictIntervalSec === sec ? 'bg-amber-500 text-white' : 'bg-white text-slate-600'
                          }`}
                        >
                          {sec}秒
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={startDictation}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-extrabold shadow-lg hover:brightness-105 active:scale-[0.99] transition flex items-center justify-center gap-2"
              >
                <Play className="w-6 h-6 fill-current" />
                开始听写报幕！
              </button>
            </>
          )}

          {/* Running Dictation */}
          {dictRunning && dictQueue[dictIdx] && (
            <div className="text-center py-4 space-y-6 animate-pop">
              <div className="flex items-center justify-between text-sm font-bold text-blue-700 bg-blue-50 px-4 py-2 rounded-full">
                <span>第 {dictIdx + 1} / {dictQueue.length} 个字母</span>
                {autoAdvance && (
                  <span className="text-amber-600">⏳ {countdown} 秒后下一题</span>
                )}
              </div>

              <div className="py-8">
                <div className="inline-flex items-center justify-center w-36 h-36 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl mb-4">
                  <button
                    onClick={() => announceLetterAt(dictQueue[dictIdx])}
                    className="flex flex-col items-center justify-center w-full h-full"
                  >
                    <Volume2 className="w-14 h-14 mb-1" />
                    <span className="text-sm font-bold">再听一遍</span>
                  </button>
                </div>
                <p className="text-slate-500 font-medium">
                  请把听到的大小写字母工整写在纸本上 ✏️
                </p>
                <button
                  onClick={() => playLetterAudio(dictQueue[dictIdx].lower, 'example')}
                  className="mt-3 px-4 py-2 rounded-full bg-amber-100 text-amber-800 text-sm font-bold hover:bg-amber-200"
                >
                  💡 听一下提示单词 ({dictQueue[dictIdx].emoji})
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {autoAdvance && (
                  <button
                    onClick={() => setDictPaused((p) => !p)}
                    className="px-6 py-3.5 rounded-2xl bg-slate-100 text-slate-800 font-bold flex items-center gap-2"
                  >
                    {dictPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                    {dictPaused ? '继续倒计时' : '暂停一下'}
                  </button>
                )}
                <button
                  onClick={goNextDictation}
                  className="px-8 py-3.5 rounded-2xl bg-blue-600 text-white font-extrabold text-base shadow-md"
                >
                  {dictIdx + 1 >= dictQueue.length ? '完成交卷 🎉' : '下一个字母 →'}
                </button>
                <button
                  onClick={() => setDictRunning(false)}
                  className="px-5 py-3.5 rounded-2xl bg-rose-50 text-rose-600 font-bold"
                >
                  结束
                </button>
              </div>
            </div>
          )}

          {/* Finished Dictation Check + AI Photo Grade */}
          {dictDone && (
            <div className="space-y-5 animate-pop">
              <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h4 className="text-lg font-extrabold text-emerald-900">🎉 听写完成！对照纸本批改吧</h4>
                  <p className="text-sm text-emerald-700">
                    点击写错或写反的字母（会标红），自动加入「错题本」下次重点练！
                  </p>
                </div>
                <button
                  onClick={() => {
                    setDictDone(false);
                    setPhotoFeedback('');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                >
                  再来一轮
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
                {dictQueue.map((item, i) => {
                  const isWrong = wrongLetters.includes(item.lower);
                  return (
                    <button
                      key={`${item.lower}-${i}`}
                      onClick={() => {
                        handleToggleWrongLetter(item.lower);
                        playLetterAudio(item.lower, 'name');
                      }}
                      className={`p-3 rounded-2xl border-2 text-center transition ${
                        isWrong
                          ? 'bg-rose-50 border-rose-400 text-rose-700'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-300'
                      }`}
                    >
                      <div className="text-xs text-slate-400">#{i + 1}</div>
                      <div className="text-2xl font-black tracking-wide">
                        {item.upper} {item.lower}
                      </div>
                      <div className="text-xs mt-1 font-bold">
                        {isWrong ? '❌ 记入错题' : '✅ 写对啦'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Optional AI Photo Grading */}
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                      <Camera className="w-5 h-5 text-indigo-600" />
                      拍照让 AI 老师批改纸本作业（联网可选）
                    </div>
                    <div className="text-xs text-indigo-700 mt-0.5">
                      自动检查有没有漏写或镜像反写（如 b/d/p/q）并给出温柔鼓励
                    </div>
                  </div>
                  <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition inline-flex items-center gap-2">
                    <Camera className="w-4 h-4" />
                    拍纸本照片
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {photoPreview && (
                  <img
                    src={photoPreview}
                    alt="听写本照片"
                    className="max-h-48 rounded-xl border border-indigo-200 object-contain"
                  />
                )}
                {photoLoading && (
                  <div className="text-sm font-bold text-indigo-700 animate-pulse">
                    ✨ AI 老师正在仔细看宝贝的字迹...
                  </div>
                )}
                {photoFeedback && (
                  <div className="bg-white rounded-xl p-4 text-sm text-slate-800 whitespace-pre-line leading-relaxed border border-indigo-100">
                    {photoFeedback}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= 2. 听音找字母闯关 ================= */}
      {subMode === 'quiz' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border-2 border-blue-100 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {[
                { id: 'all', label: '全部字母' },
                { id: 'bdpq', label: '🔥 镜像特训 b/d/p/q' },
                { id: 'wrong', label: `错题消灭 (${wrongLetters.length})` },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setQuizScope(s.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold ${
                    quizScope === s.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setQuizUseLower((v) => !v)}
                className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200"
              >
                当前：{quizUseLower ? '小写字母' : '大写字母'}（点击切换）
              </button>
              <span className="px-3 py-1.5 rounded-full bg-yellow-100 text-yellow-800 font-extrabold text-sm">
                🔥 连对 {quizStreak}
              </span>
            </div>
          </div>

          <div className="text-center py-4 space-y-3">
            <button
              onClick={() => playLetterAudio(quizTarget.lower, 'name')}
              className="inline-flex items-center gap-3 px-8 py-5 rounded-3xl bg-gradient-to-r from-blue-500 to-sky-500 text-white text-xl font-extrabold shadow-lg active:scale-95 transition"
            >
              <Volume2 className="w-8 h-8" />
              点我再听一遍字母发音
            </button>
            <div>
              <button
                onClick={() => playLetterAudio(quizTarget.lower, 'example')}
                className="text-sm font-bold text-blue-600 hover:underline"
              >
                💡 听听小提示：{quizTarget.emoji} ({quizTarget.wordCn})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
            {quizOptions.map((opt) => {
              const isTarget = opt.lower === quizTarget.lower;
              let btnStyle = 'bg-blue-50/70 border-blue-200 text-blue-950 hover:bg-blue-100';
              if (quizFeedback === 'correct' && isTarget) {
                btnStyle = 'bg-emerald-500 border-emerald-600 text-white scale-105';
              }
              return (
                <button
                  key={opt.lower}
                  onClick={() => handleQuizAnswer(opt)}
                  className={`py-8 rounded-3xl border-4 text-6xl font-black transition-all active:scale-95 shadow-sm ${btnStyle}`}
                >
                  {quizUseLower ? opt.lower : opt.upper}
                </button>
              );
            })}
          </div>

          {quizFeedback === 'correct' && (
            <div className="text-center text-emerald-600 font-extrabold text-lg flex items-center justify-center gap-2 animate-pop">
              <CheckCircle2 className="w-6 h-6" />
              答对啦！{quizTarget.upper} {quizTarget.lower} — {quizTarget.word} {quizTarget.emoji}
            </div>
          )}
          {quizFeedback === 'wrong' && (
            <div className="text-center text-rose-500 font-bold text-base flex flex-col items-center gap-1 animate-pop">
              <div className="flex items-center gap-1.5">
                <XCircle className="w-5 h-5" /> 差一点点，再仔细听一下声音哦！
              </div>
              {quizTarget.confusable && (
                <div className="text-xs bg-amber-50 text-amber-800 px-3 py-1 rounded-full">
                  口诀提示：{quizTarget.confusable}
                </div>
              )}
            </div>
          )}

          {/* Confusable Cheat Sheet */}
          <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            {CONFUSABLE_LETTER_GROUPS.map((g) => (
              <div key={g.id} className="bg-amber-50/70 rounded-2xl p-3 border border-amber-200/70">
                <div className="font-extrabold text-amber-900 text-sm">{g.title}</div>
                <div className="text-xs text-amber-800 mt-1">{g.tip}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ================= 3. 大屏四线三格手写板 ================= */}
      {subMode === 'trace' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border-2 border-blue-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  const next = (traceIdx - 1 + LETTERS.length) % LETTERS.length;
                  setTraceIdx(next);
                  clearCanvas();
                  playLetterAudio(LETTERS[next].lower, 'name');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
              >
                ← 上一个
              </button>
              <button
                onClick={() => playLetterAudio(currentTrace.lower, 'example')}
                className="px-5 py-2 rounded-xl bg-blue-600 text-white font-extrabold flex items-center gap-2"
              >
                <Volume2 className="w-5 h-5" />
                {currentTrace.upper} {currentTrace.lower} · {currentTrace.emoji}
              </button>
              <button
                onClick={() => {
                  const next = (traceIdx + 1) % LETTERS.length;
                  setTraceIdx(next);
                  clearCanvas();
                  playLetterAudio(LETTERS[next].lower, 'name');
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 font-bold text-slate-700"
              >
                下一个 →
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setHideGuide((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold flex items-center gap-1.5 ${
                  hideGuide ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-700'
                }`}
              >
                {hideGuide ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                {hideGuide ? '盲写默写中（点此看字帖）' : '切换为盲写默写'}
              </button>
              <button
                onClick={clearCanvas}
                className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-600 text-sm font-bold flex items-center gap-1"
              >
                <Eraser className="w-4 h-4" /> 清空重画
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              {(['both', 'upper', 'lower'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    setTraceCase(c);
                    clearCanvas();
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold ${
                    traceCase === c ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {c === 'both' ? '大小写 Aa' : c === 'upper' ? '只练大写 A' : '只练小写 a'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-bold">彩笔颜色：</span>
              {PEN_COLORS.map((col) => (
                <button
                  key={col}
                  onClick={() => setPenColor(col)}
                  style={{ backgroundColor: col }}
                  className={`w-7 h-7 rounded-full border-2 transition ${
                    penColor === col ? 'border-slate-900 scale-110' : 'border-white shadow'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Four-line Canvas */}
          <div className="relative rounded-3xl overflow-hidden border-4 border-blue-200 four-line-grid h-[280px] sm:h-[320px] select-none touch-none">
            {!hideGuide && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                <span
                  className="font-sans font-bold text-slate-200/90 tracking-widest leading-none"
                  style={{ fontSize: '185px', marginTop: '-12px' }}
                >
                  {traceCase === 'both'
                    ? `${currentTrace.upper} ${currentTrace.lower}`
                    : traceCase === 'upper'
                    ? currentTrace.upper
                    : currentTrace.lower}
                </span>
              </div>
            )}
            <canvas
              ref={canvasRef}
              width={900}
              height={360}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative z-10 w-full h-full cursor-crosshair touch-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-blue-50/70 rounded-2xl p-3.5">
            <div className="text-sm text-blue-950">
              <span className="font-extrabold">✏️ 笔顺小口诀：</span>
              {currentTrace.strokeTip}
              {currentTrace.confusable && (
                <span className="block text-amber-700 font-bold mt-1">
                  ⭐ 区分诀窍：{currentTrace.confusable}
                </span>
              )}
            </div>
            <button
              onClick={() => {
                playSfx('fanfare');
                playAudioClip('ui_awesome', { fallbackText: '写得真棒，奖励一颗小星星！', fallbackLang: 'zh-CN' });
                onEarnStar(`手写练习字母 ${currentTrace.upper}${currentTrace.lower}`);
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 text-white font-extrabold text-sm flex items-center gap-1.5 shadow"
            >
              <Sparkles className="w-4 h-4" /> 我写好啦！领星星
            </button>
          </div>

          {/* Quick A-Z bar */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {LETTERS.map((l, idx) => (
              <button
                key={l.lower}
                onClick={() => {
                  setTraceIdx(idx);
                  clearCanvas();
                  playLetterAudio(l.lower, 'name');
                }}
                className={`min-w-[42px] h-10 rounded-xl font-extrabold text-sm shrink-0 ${
                  idx === traceIdx ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {l.upper}{l.lower}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ================= 4. 26 字母声卡墙 ================= */}
      {subMode === 'wall' && (
        <div className="space-y-4">
          {selectedWall && (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-md">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-white/20 flex items-center justify-center text-4xl font-black">
                  {selectedWall.upper}{selectedWall.lower}
                </div>
                <div>
                  <div className="text-2xl font-extrabold flex items-center gap-2">
                    {selectedWall.emoji} {selectedWall.word} ({selectedWall.wordCn})
                  </div>
                  <div className="text-blue-100 text-sm mt-1">
                    字母名 {selectedWall.namePron} · 自然拼读 {selectedWall.phonics} — {selectedWall.phonicsTip}
                  </div>
                  {selectedWall.confusable && (
                    <div className="text-amber-200 text-xs font-bold mt-1">⚠️ {selectedWall.confusable}</div>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => playLetterAudio(selectedWall.lower, 'name')}
                  className="px-4 py-3 rounded-xl bg-white text-blue-700 font-extrabold text-sm flex items-center gap-1.5"
                >
                  <Volume2 className="w-4 h-4" /> 读字母名
                </button>
                <button
                  onClick={() => playLetterAudio(selectedWall.lower, 'example')}
                  className="px-4 py-3 rounded-xl bg-amber-400 text-slate-900 font-extrabold text-sm flex items-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" /> 读例词
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 gap-2.5">
            {LETTERS.map((l) => {
              const active = selectedWall?.lower === l.lower;
              const isWrong = wrongLetters.includes(l.lower);
              return (
                <button
                  key={l.lower}
                  onClick={() => {
                    setSelectedWall(l);
                    playLetterAudio(l.lower, 'name');
                  }}
                  className={`p-3 rounded-2xl border-2 text-center transition active:scale-95 ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                      : isWrong
                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                      : 'bg-white border-blue-100 text-blue-950 hover:border-blue-300'
                  }`}
                >
                  <div className="text-2xl font-black">
                    {l.upper}
                    <span className="font-bold opacity-85">{l.lower}</span>
                  </div>
                  <div className="text-lg mt-0.5">{l.emoji}</div>
                  <div className={`text-xs font-bold truncate ${active ? 'text-blue-100' : 'text-slate-500'}`}>
                    {l.word}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
