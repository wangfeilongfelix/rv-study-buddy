import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, Sparkles, Volume2, XCircle } from 'lucide-react';
import {
  PINYIN_10DAY_LESSONS,
  PINYIN_BLENDS,
  PINYIN_SYMBOLS,
  TONE_DEMOS,
  TONE_RULE_CHANT,
} from '../../data/pinyin';
import { PinyinBlendEntry, PinyinSymbol } from '../../types';
import { playAudioClip, playPinyinAudio, playSfx } from '../../utils/audio';

interface Props {
  onEarnStar: (taskLabel: string) => void;
}

type PinyinTab = 'course' | 'blender' | 'tones' | 'quiz' | 'chart';

const DONE_DAYS_KEY = 'starroad_pinyin_done_days_v1';

export const KidPinyinModule: React.FC<Props> = ({ onEarnStar }) => {
  // 零基础默认进入「10天拼音启蒙课」，从第1天 a o e 一步一步开始学！
  const [tab, setTab] = useState<PinyinTab>('course');

  // === 0. 零基础 10 天启蒙课 State ===
  const [lessonDay, setLessonDay] = useState<number>(1);
  const [doneDays, setDoneDays] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DONE_DAYS_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [lessonStep, setLessonStep] = useState<'learn' | 'blend' | 'check'>('learn');
  const [learnCardIdx, setLearnCardIdx] = useState(0);
  const [checkIdx, setCheckIdx] = useState(0);
  const [checkTarget, setCheckTarget] = useState<PinyinSymbol | null>(null);
  const [checkOpts, setCheckOpts] = useState<PinyinSymbol[]>([]);
  const [checkStatus, setCheckStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lessonCompletedBanner, setLessonCompletedBanner] = useState(false);

  // === 1. Blender State ===
  const [blendIdx, setBlendIdx] = useState(0);
  const [toneIdx, setToneIdx] = useState(0);
  const [bumpAnim, setBumpAnim] = useState(false);

  // === 2. Quiz / Dictation State ===
  const [quizGroup, setQuizGroup] = useState<'all' | 'confusable' | 'initial' | 'final' | 'whole'>('initial');
  const [quizMode, setQuizMode] = useState<'choice' | 'paper'>('choice');
  const [quizTarget, setQuizTarget] = useState<PinyinSymbol>(PINYIN_SYMBOLS[0]);
  const [quizOptions, setQuizOptions] = useState<PinyinSymbol[]>([]);
  const [quizStatus, setQuizStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [quizStreak, setQuizStreak] = useState(0);

  // Paper Pinyin Dictation
  const [paperQueue, setPaperQueue] = useState<PinyinSymbol[]>([]);
  const [paperIdx, setPaperIdx] = useState(0);
  const [paperRunning, setPaperRunning] = useState(false);
  const [paperShowAnswers, setPaperShowAnswers] = useState(false);

  // === 3. Tone Game State ===
  const [activeToneDemo, setActiveToneDemo] = useState(0);
  const [toneQuizBlend, setToneQuizBlend] = useState<PinyinBlendEntry>(PINYIN_BLENDS[0]);
  const [toneQuizAnswer, setToneQuizAnswer] = useState<number>(0);
  const [toneQuizResult, setToneQuizResult] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // === 4. Chart Selected ===
  const [selectedSymbol, setSelectedSymbol] = useState<PinyinSymbol>(PINYIN_SYMBOLS[23]); // start at 'a'

  const currentLesson = PINYIN_10DAY_LESSONS[lessonDay - 1];
  const lessonSymbols: PinyinSymbol[] = currentLesson.symbols
    .map((sym) => PINYIN_SYMBOLS.find((p) => p.symbol === sym))
    .filter((x): x is PinyinSymbol => Boolean(x));
  const lessonBlends = PINYIN_BLENDS.filter((b) =>
    currentLesson.practiceBlends.includes(b.syllable)
  );

  const currentLearnSym = lessonSymbols[learnCardIdx] || lessonSymbols[0];

  // Build gentle 3-question mini check using ONLY today's learned symbols
  const prepareMiniCheck = (qIndex: number, syms = lessonSymbols) => {
    if (!syms.length) return;
    const target = syms[qIndex % syms.length];
    const pool = syms.length >= 3 ? syms : [...syms, ...PINYIN_SYMBOLS.slice(23, 29)];
    const distractors: PinyinSymbol[] = [];
    const maxChoices = Math.min(3, pool.length);
    let safety = 0;
    while (distractors.length < maxChoices - 1 && safety < 40) {
      safety++;
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (c.audioId !== target.audioId && !distractors.some((d) => d.audioId === c.audioId)) {
        distractors.push(c);
      }
    }
    const opts = [target, ...distractors].sort(() => Math.random() - 0.5);
    setCheckTarget(target);
    setCheckOpts(opts);
    setCheckStatus('idle');
    setTimeout(() => playPinyinAudio(target.audioId, target.readChar), 220);
  };

  const selectLessonDay = (day: number) => {
    setLessonDay(day);
    setLessonStep('learn');
    setLearnCardIdx(0);
    setCheckIdx(0);
    setLessonCompletedBanner(false);
    playSfx('click');
    const firstSymStr = PINYIN_10DAY_LESSONS[day - 1].symbols[0];
    const firstSym = PINYIN_SYMBOLS.find((p) => p.symbol === firstSymStr);
    if (firstSym) {
      setTimeout(() => playPinyinAudio(firstSym.audioId, firstSym.readChar), 180);
    }
  };

  const handleMiniCheckChoose = (opt: PinyinSymbol) => {
    if (!checkTarget || checkStatus === 'correct') return;
    if (opt.audioId === checkTarget.audioId) {
      setCheckStatus('correct');
      playSfx('success');
      const totalChecks = Math.min(4, lessonSymbols.length);
      if (checkIdx + 1 >= totalChecks) {
        playSfx('fanfare');
        playAudioClip('ui_awesome', { fallbackText: '哇，今天的拼音小课通关啦！', fallbackLang: 'zh-CN' });
        if (!doneDays.includes(lessonDay)) {
          const nextDone = [...doneDays, lessonDay];
          setDoneDays(nextDone);
          try {
            localStorage.setItem(DONE_DAYS_KEY, JSON.stringify(nextDone));
          } catch {}
        }
        onEarnStar(`拼音零基础第${lessonDay}天通关`);
        setLessonCompletedBanner(true);
      } else {
        playAudioClip('ui_great', { fallbackText: '答对啦！', fallbackLang: 'zh-CN' });
        const nextI = checkIdx + 1;
        setTimeout(() => {
          setCheckIdx(nextI);
          prepareMiniCheck(nextI);
        }, 1150);
      }
    } else {
      setCheckStatus('wrong');
      playSfx('oops');
      playAudioClip('ui_try_again', { fallbackText: '没关系，再听一次哦！', fallbackLang: 'zh-CN' });
    }
  };

  // --- Blender ---
  const currentBlend = PINYIN_BLENDS[blendIdx];
  useEffect(() => {
    if (!currentBlend.tones[toneIdx]) {
      const firstValid = currentBlend.tones.findIndex((t) => t !== null);
      if (firstValid >= 0) setToneIdx(firstValid);
    }
  }, [blendIdx, currentBlend, toneIdx]);

  const triggerBlendSpeak = (bIdx: number, tIdx: number) => {
    const entry = PINYIN_BLENDS[bIdx];
    const toneInfo = entry.tones[tIdx];
    if (!toneInfo) return;
    setBumpAnim(true);
    setTimeout(() => setBumpAnim(false), 320);
    playPinyinAudio(`py_bl_${entry.syllable}_${tIdx + 1}`, `${toneInfo.char}，${toneInfo.word}`);
  };

  // --- Quiz Setup ---
  const getPool = (grp = quizGroup): PinyinSymbol[] => {
    if (grp === 'confusable') {
      const confSet = new Set([
        'b', 'd', 'p', 'q', 'z', 'c', 's', 'zh', 'ch', 'sh', 'n', 'l',
        'an', 'en', 'in', 'ang', 'eng', 'ing', 'ei', 'ie', 'ui', 'iu',
      ]);
      return PINYIN_SYMBOLS.filter((p) => confSet.has(p.symbol));
    }
    if (grp === 'initial') return PINYIN_SYMBOLS.filter((p) => p.group === 'initial');
    if (grp === 'final') {
      return PINYIN_SYMBOLS.filter((p) =>
        ['single_final', 'compound_final', 'nasal_front', 'nasal_back'].includes(p.group)
      );
    }
    if (grp === 'whole') return PINYIN_SYMBOLS.filter((p) => p.group === 'whole');
    return PINYIN_SYMBOLS;
  };

  const nextPinyinQuiz = (grp = quizGroup) => {
    const pool = getPool(grp);
    const target = pool[Math.floor(Math.random() * pool.length)];
    const distractors: PinyinSymbol[] = [];
    while (distractors.length < 3) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (c.symbol !== target.symbol && !distractors.some((d) => d.symbol === c.symbol)) {
        distractors.push(c);
      }
    }
    setQuizTarget(target);
    setQuizOptions([target, ...distractors].sort(() => Math.random() - 0.5));
    setQuizStatus('idle');
    setTimeout(() => playPinyinAudio(target.audioId, target.readChar), 200);
  };

  useEffect(() => {
    if (tab === 'quiz' && quizMode === 'choice') {
      nextPinyinQuiz(quizGroup);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, quizGroup, quizMode]);

  const handlePinyinAnswer = (opt: PinyinSymbol) => {
    if (quizStatus === 'correct') return;
    if (opt.symbol === quizTarget.symbol) {
      setQuizStatus('correct');
      const nextStreak = quizStreak + 1;
      setQuizStreak(nextStreak);
      playSfx('success');
      if (nextStreak % 5 === 0) {
        playAudioClip('ui_awesome', { fallbackText: '太厉害了，奖励一颗星星！', fallbackLang: 'zh-CN' });
        onEarnStar('汉语拼音听音辨别连对5题');
      } else {
        playAudioClip('ui_great', { fallbackText: '答对啦！', fallbackLang: 'zh-CN' });
      }
      setTimeout(() => nextPinyinQuiz(quizGroup), 1250);
    } else {
      setQuizStatus('wrong');
      setQuizStreak(0);
      playSfx('oops');
      playAudioClip('ui_try_again', { fallbackText: '再仔细听一次哦！', fallbackLang: 'zh-CN' });
    }
  };

  const startPaperPinyin = () => {
    const pool = getPool(quizGroup);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
    setPaperQueue(shuffled);
    setPaperIdx(0);
    setPaperRunning(true);
    setPaperShowAnswers(false);
    playAudioClip('ui_dict_start', { fallbackText: '准备好本子，开始拼音听写啦！', fallbackLang: 'zh-CN' }).then(() => {
      setTimeout(() => playPinyinAudio(shuffled[0].audioId, shuffled[0].readChar), 300);
    });
  };

  // --- Tone Quiz Setup ---
  const nextToneQuiz = () => {
    const richBlends = PINYIN_BLENDS.filter((b) => b.tones.filter(Boolean).length >= 3);
    const b = richBlends[Math.floor(Math.random() * richBlends.length)];
    const validToneIndices = b.tones
      .map((t, idx) => (t ? idx : -1))
      .filter((i) => i >= 0);
    const ans = validToneIndices[Math.floor(Math.random() * validToneIndices.length)];
    setToneQuizBlend(b);
    setToneQuizAnswer(ans);
    setToneQuizResult('idle');
    const info = b.tones[ans]!;
    setTimeout(() => {
      playPinyinAudio(`py_bl_${b.syllable}_${ans + 1}`, `${info.char}，${info.word}`);
    }, 180);
  };

  useEffect(() => {
    if (tab === 'tones') nextToneQuiz();
  }, [tab]);

  const activeToneData = currentBlend.tones[toneIdx];

  return (
    <div className="space-y-5">
      {/* Visual Isolation Banner */}
      <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-emerald-500 text-white rounded-3xl px-5 py-3.5 shadow-sm flex items-center justify-between flex-wrap gap-2">
        <div className="font-extrabold text-base sm:text-lg flex items-center gap-2">
          🌱 汉语拼音乐园 · 零基础从头学
        </div>
        <div className="text-xs bg-white/20 px-3 py-1 rounded-full font-bold">
          部编版一年级顺序 · 已通关 {doneDays.length}/10 天
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-orange-100/80 p-2 rounded-2xl">
        {[
          { id: 'course', label: '🌱 10天零基础课', desc: '从 a o e 开始' },
          { id: 'tones', label: '🎢 声调过山车', desc: '先学会四声' },
          { id: 'blender', label: '🚂 拼读小火车', desc: '两拼/三拼演示' },
          { id: 'quiz', label: '🎯 听写与辨音', desc: '复习巩固' },
          { id: 'chart', label: '📚 63拼音总表', desc: '随时点读' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              playSfx('click');
              setTab(t.id as PinyinTab);
            }}
            className={`py-2.5 px-2.5 rounded-xl font-bold text-xs sm:text-sm transition ${
              tab === t.id
                ? 'bg-orange-500 text-white shadow-md scale-[1.02]'
                : 'bg-white/85 text-orange-950 hover:bg-white'
            }`}
          >
            <div>{t.label}</div>
            <div className={`text-[11px] font-normal ${tab === t.id ? 'text-orange-100' : 'text-orange-500'}`}>
              {t.desc}
            </div>
          </button>
        ))}
      </div>

      {/* ================= 0. 零基础 10 天启蒙课（默认入口！） ================= */}
      {tab === 'course' && (
        <div className="space-y-4">
          {/* 10-day progress rail */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {PINYIN_10DAY_LESSONS.map((l) => {
              const active = l.day === lessonDay;
              const isDone = doneDays.includes(l.day);
              return (
                <button
                  key={l.day}
                  onClick={() => selectLessonDay(l.day)}
                  className={`px-3.5 py-2.5 rounded-2xl border-2 shrink-0 text-left transition ${
                    active
                      ? 'bg-orange-500 text-white border-orange-600 shadow-md scale-[1.02]'
                      : isDone
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-white border-orange-200 text-orange-950'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-extrabold text-sm">
                    <span>{isDone ? '✅' : l.emoji}</span>
                    <span>第{l.day}天</span>
                  </div>
                  <div className={`text-[11px] font-bold mt-0.5 ${active ? 'text-orange-100' : 'text-slate-500'}`}>
                    {l.symbols.slice(0, 4).join(' ')}
                    {l.symbols.length > 4 ? '…' : ''}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Day Lesson Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-orange-200 shadow-sm space-y-5">
            {/* Lesson Header + Dad's teaching tip */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-xl font-black text-orange-950">
                    {currentLesson.emoji} {currentLesson.title}
                  </h3>
                  <div className="text-sm font-bold text-orange-600">{currentLesson.subtitle}</div>
                </div>
                <div className="flex gap-1.5 bg-orange-50 p-1 rounded-xl text-xs font-extrabold">
                  <button
                    onClick={() => setLessonStep('learn')}
                    className={`px-3 py-1.5 rounded-lg ${
                      lessonStep === 'learn' ? 'bg-orange-500 text-white' : 'text-orange-800'
                    }`}
                  >
                    1. 认识新朋友
                  </button>
                  <button
                    onClick={() => setLessonStep('blend')}
                    className={`px-3 py-1.5 rounded-lg ${
                      lessonStep === 'blend' ? 'bg-orange-500 text-white' : 'text-orange-800'
                    }`}
                  >
                    2. {lessonBlends.length > 0 ? '试着拼一拼' : '认识四声调'}
                  </button>
                  <button
                    onClick={() => {
                      setLessonStep('check');
                      setCheckIdx(0);
                      setLessonCompletedBanner(false);
                      prepareMiniCheck(0);
                    }}
                    className={`px-3 py-1.5 rounded-lg ${
                      lessonStep === 'check' ? 'bg-emerald-600 text-white' : 'text-orange-800'
                    }`}
                  >
                    3. 温柔小通关
                  </button>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs sm:text-sm text-amber-950 space-y-1">
                <div>
                  <span className="font-extrabold text-orange-700">📖 念给宝贝听：</span>
                  {currentLesson.storyIntro}
                </div>
                <div className="text-amber-800">
                  <span className="font-extrabold">👨 给爸爸的小锦囊：</span>
                  {currentLesson.parentTip}
                </div>
              </div>
            </div>

            {/* Step 1: One big friendly card at a time */}
            {lessonStep === 'learn' && currentLearnSym && (
              <div className="space-y-4">
                <div className="flex flex-wrap justify-center gap-2">
                  {lessonSymbols.map((s, idx) => (
                    <button
                      key={s.audioId}
                      onClick={() => {
                        setLearnCardIdx(idx);
                        playPinyinAudio(s.audioId, s.readChar);
                      }}
                      className={`min-w-[56px] px-3 py-2 rounded-2xl font-black text-xl border-2 transition ${
                        idx === learnCardIdx
                          ? 'bg-orange-500 text-white border-orange-600 shadow scale-105'
                          : 'bg-orange-50 text-orange-900 border-orange-200'
                      }`}
                    >
                      {s.symbol}
                    </button>
                  ))}
                </div>

                <div className="bg-gradient-to-b from-orange-50 to-amber-50/70 rounded-3xl p-6 border-2 border-orange-200 text-center space-y-4 animate-pop">
                  <button
                    onClick={() => playPinyinAudio(currentLearnSym.audioId, currentLearnSym.readChar)}
                    className="mx-auto w-36 h-36 sm:w-44 sm:h-44 rounded-[2rem] bg-white border-4 border-orange-400 shadow-lg flex flex-col items-center justify-center active:scale-95 transition"
                  >
                    <span className="text-7xl sm:text-8xl font-black text-orange-600 leading-none">
                      {currentLearnSym.symbol}
                    </span>
                    <span className="text-xs font-extrabold text-orange-500 mt-2 flex items-center gap-1">
                      <Volume2 className="w-4 h-4" /> 点我听标准发音
                    </span>
                  </button>

                  <div className="space-y-1.5">
                    <div className="text-2xl font-black text-slate-900">
                      {currentLearnSym.emoji} {currentLearnSym.exampleWord} ({currentLearnSym.examplePinyin})
                    </div>
                    <div className="inline-block bg-white px-4 py-2 rounded-2xl border border-orange-200 text-base font-extrabold text-orange-800 shadow-sm">
                      🎵 形象顺口溜：{currentLearnSym.rhyme}
                    </div>
                    {currentLearnSym.confusable && (
                      <div className="text-xs font-bold text-emerald-700 pt-1">
                        ⭐ 记住诀窍：{currentLearnSym.confusable}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        if (learnCardIdx > 0) {
                          const prev = learnCardIdx - 1;
                          setLearnCardIdx(prev);
                          playPinyinAudio(lessonSymbols[prev].audioId, lessonSymbols[prev].readChar);
                        }
                      }}
                      disabled={learnCardIdx === 0}
                      className="px-5 py-3 rounded-2xl bg-white border border-orange-200 text-slate-700 font-bold disabled:opacity-40"
                    >
                      ← 上一个
                    </button>

                    {learnCardIdx + 1 < lessonSymbols.length ? (
                      <button
                        onClick={() => {
                          const nxt = learnCardIdx + 1;
                          setLearnCardIdx(nxt);
                          playPinyinAudio(lessonSymbols[nxt].audioId, lessonSymbols[nxt].readChar);
                        }}
                        className="px-7 py-3 rounded-2xl bg-orange-500 text-white font-extrabold shadow"
                      >
                        认识下一个 ({lessonSymbols[learnCardIdx + 1].symbol}) →
                      </button>
                    ) : (
                      <button
                        onClick={() => setLessonStep('blend')}
                        className="px-7 py-3 rounded-2xl bg-emerald-600 text-white font-extrabold shadow"
                      >
                        都认识啦！进入第2步 →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Practice blending (or 4-tone car on Day 1 & Day 2) */}
            {lessonStep === 'blend' && (
              <div className="space-y-4 animate-pop">
                {lessonBlends.length === 0 ? (
                  <div className="space-y-4">
                    <div className="text-sm font-extrabold text-orange-950">
                      🚗 今天先学会用「小汽车四声调」来唱单韵母（点击每辆小汽车听口诀）：
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {TONE_DEMOS.map((demo) => (
                        <button
                          key={demo.tone}
                          onClick={() => playPinyinAudio(`py_tone_${demo.tone}`, demo.chant)}
                          className="p-4 rounded-2xl bg-orange-50/70 border-2 border-orange-200 hover:border-orange-500 text-left active:scale-95 transition"
                        >
                          <div className="font-black text-sm" style={{ color: demo.color }}>
                            {demo.name}
                          </div>
                          <svg viewBox="0 0 200 100" className="w-full h-14 my-1">
                            <path
                              d={demo.path}
                              fill="none"
                              stroke={demo.color}
                              strokeWidth="11"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          <div className="text-xs font-bold text-slate-700">{demo.chant}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="text-sm font-extrabold text-orange-950">
                      🚂 用今天刚学的拼音来碰一碰、拼一拼（点击声调卡片听标准发音）：
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {lessonBlends.map((b) => (
                        <div
                          key={b.syllable}
                          className="bg-orange-50/70 border-2 border-orange-200 rounded-2xl p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div className="font-black text-lg text-orange-900">
                              {b.initial}
                              {b.medial ? ` + ${b.medial}` : ''} + {b.final}
                            </div>
                            {b.uRuleNote && (
                              <span className="text-[11px] bg-yellow-100 text-amber-900 px-2 py-0.5 rounded-full font-bold">
                                🐟 ü 摘墨镜！
                              </span>
                            )}
                          </div>
                          {b.uRuleNote && (
                            <div className="text-xs text-amber-800 font-bold">{b.uRuleNote}</div>
                          )}
                          <div className="grid grid-cols-4 gap-1.5">
                            {b.tones.map((t, ti) =>
                              t ? (
                                <button
                                  key={ti}
                                  onClick={() =>
                                    playPinyinAudio(`py_bl_${b.syllable}_${ti + 1}`, `${t.char}，${t.word}`)
                                  }
                                  className="p-2 rounded-xl bg-white border border-orange-200 hover:border-orange-500 text-center active:scale-95 transition"
                                >
                                  <div className="text-lg">{t.emoji}</div>
                                  <div className="text-sm font-black text-orange-700">{t.marked}</div>
                                  <div className="text-[11px] font-bold text-slate-600 truncate">
                                    {t.char}
                                  </div>
                                </button>
                              ) : (
                                <div key={ti} className="p-2 rounded-xl bg-white/40 text-slate-300 text-[10px] flex items-center justify-center">
                                  -
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-center pt-2">
                  <button
                    onClick={() => {
                      setLessonStep('check');
                      setCheckIdx(0);
                      setLessonCompletedBanner(false);
                      prepareMiniCheck(0);
                    }}
                    className="px-8 py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-base shadow-md"
                  >
                    太棒了！开始第3步温柔小通关 →
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Super gentle mini-quiz ONLY on today's symbols */}
            {lessonStep === 'check' && (
              <div className="text-center space-y-5 py-2 animate-pop">
                {lessonCompletedBanner ? (
                  <div className="bg-emerald-50 border-2 border-emerald-300 rounded-3xl p-6 space-y-4">
                    <div className="text-6xl">🎉</div>
                    <h4 className="text-2xl font-black text-emerald-800">
                      太棒啦！第 {lessonDay} 天拼音启蒙通关！
                    </h4>
                    <p className="text-sm text-emerald-700 font-bold">
                      已为宝贝点亮一颗闪亮的小星星 ⭐ 今天学会了：{currentLesson.symbols.join(' · ')}
                    </p>
                    <div className="flex justify-center gap-3 flex-wrap">
                      <button
                        onClick={() => {
                          setLessonStep('learn');
                          setLearnCardIdx(0);
                          setLessonCompletedBanner(false);
                        }}
                        className="px-5 py-3 rounded-2xl bg-white border border-emerald-300 text-emerald-800 font-bold"
                      >
                        再复习一遍今天
                      </button>
                      {lessonDay < 10 && (
                        <button
                          onClick={() => selectLessonDay(lessonDay + 1)}
                          className="px-6 py-3 rounded-2xl bg-orange-500 text-white font-extrabold shadow"
                        >
                          明天预告：看看第 {lessonDay + 1} 天 →
                        </button>
                      )}
                    </div>
                  </div>
                ) : checkTarget ? (
                  <>
                    <div className="text-sm font-bold text-orange-700">
                      只考今天学的新朋友哦 · 第 {checkIdx + 1} / {Math.min(4, lessonSymbols.length)} 题
                    </div>
                    <button
                      onClick={() => playPinyinAudio(checkTarget.audioId, checkTarget.readChar)}
                      className="inline-flex items-center gap-3 px-8 py-5 rounded-3xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xl font-extrabold shadow-lg active:scale-95 transition"
                    >
                      <Volume2 className="w-8 h-8" />
                      听一听，这是哪位好朋友？
                    </button>

                    <div className="grid grid-cols-3 gap-3 sm:gap-4 max-w-lg mx-auto">
                      {checkOpts.map((opt) => {
                        const isAns = opt.audioId === checkTarget.audioId;
                        let style = 'bg-orange-50 border-orange-200 text-orange-950 hover:bg-orange-100';
                        if (checkStatus === 'correct' && isAns) {
                          style = 'bg-emerald-500 border-emerald-600 text-white scale-105';
                        }
                        return (
                          <button
                            key={opt.audioId}
                            onClick={() => handleMiniCheckChoose(opt)}
                            className={`py-7 rounded-3xl border-4 text-5xl font-black transition active:scale-95 ${style}`}
                          >
                            {opt.symbol}
                          </button>
                        );
                      })}
                    </div>

                    {checkStatus === 'correct' && (
                      <div className="text-emerald-600 font-extrabold text-lg flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-6 h-6" /> 答对啦！{checkTarget.rhyme}
                      </div>
                    )}
                    {checkStatus === 'wrong' && (
                      <div className="text-rose-500 font-bold text-sm">
                        没关系哦，再点上面大按钮听一次，试试看顺口溜：{checkTarget.rhyme.slice(0, 6)}...
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 1. 拼读小火车 ================= */}
      {tab === 'blender' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-orange-200 shadow-sm space-y-6">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {PINYIN_BLENDS.map((b, idx) => (
              <button
                key={b.syllable}
                onClick={() => {
                  setBlendIdx(idx);
                  const firstValid = b.tones.findIndex(Boolean);
                  const chosenTone = firstValid >= 0 ? firstValid : 0;
                  setToneIdx(chosenTone);
                  triggerBlendSpeak(idx, chosenTone);
                }}
                className={`px-4 py-2 rounded-2xl font-extrabold text-base shrink-0 border-2 transition ${
                  idx === blendIdx
                    ? 'bg-orange-500 text-white border-orange-500 shadow'
                    : 'bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100'
                }`}
              >
                {b.initial}
                {b.medial ? `+${b.medial}` : ''}+{b.final}
              </button>
            ))}
          </div>

          <div className="bg-gradient-to-b from-amber-50 to-orange-50/60 rounded-3xl p-6 border-2 border-orange-200 text-center space-y-5">
            <div className="flex items-center justify-center flex-wrap gap-3 sm:gap-4">
              <button
                onClick={() => {
                  const sym = PINYIN_SYMBOLS.find((s) => s.symbol === currentBlend.initial && s.group === 'initial');
                  if (sym) playPinyinAudio(sym.audioId, sym.readChar);
                }}
                className="px-6 py-4 rounded-2xl bg-sky-500 text-white shadow-md active:scale-95 transition"
              >
                <div className="text-xs text-sky-100 font-bold">声母</div>
                <div className="text-4xl sm:text-5xl font-black">{currentBlend.initial}</div>
              </button>

              <span className="text-3xl font-black text-orange-400">+</span>

              {currentBlend.medial && (
                <>
                  <button
                    onClick={() => {
                      const sym = PINYIN_SYMBOLS.find((s) => s.symbol === currentBlend.medial);
                      if (sym) playPinyinAudio(sym.audioId, sym.readChar);
                    }}
                    className="px-5 py-4 rounded-2xl bg-purple-500 text-white shadow-md active:scale-95 transition"
                  >
                    <div className="text-xs text-purple-100 font-bold">介母(三拼!)</div>
                    <div className="text-4xl sm:text-5xl font-black">{currentBlend.medial}</div>
                  </button>
                  <span className="text-3xl font-black text-orange-400">+</span>
                </>
              )}

              <button
                onClick={() => {
                  const sym = PINYIN_SYMBOLS.find((s) => s.symbol === currentBlend.final && s.group !== 'initial');
                  if (sym) playPinyinAudio(sym.audioId, sym.readChar);
                }}
                className="px-6 py-4 rounded-2xl bg-emerald-500 text-white shadow-md active:scale-95 transition"
              >
                <div className="text-xs text-emerald-100 font-bold">韵母</div>
                <div className="text-4xl sm:text-5xl font-black">{currentBlend.final}</div>
              </button>

              <span className="text-3xl font-black text-orange-500">=</span>

              {activeToneData && (
                <button
                  onClick={() => triggerBlendSpeak(blendIdx, toneIdx)}
                  className={`px-7 py-4 rounded-3xl bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg transition-transform ${
                    bumpAnim ? 'scale-110' : 'scale-100'
                  }`}
                >
                  <div className="text-xs text-orange-100 font-bold flex items-center justify-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" /> 点我拼读
                  </div>
                  <div className="text-4xl sm:text-5xl font-black">{activeToneData.marked}</div>
                </button>
              )}
            </div>

            {currentBlend.uRuleNote && (
              <div className="inline-block bg-yellow-100 border-2 border-yellow-300 text-amber-900 font-extrabold text-sm px-4 py-2 rounded-2xl">
                🐟 神奇拼音魔法：{currentBlend.uRuleNote}
              </div>
            )}

            <div className="grid grid-cols-4 gap-2.5 max-w-xl mx-auto">
              {[0, 1, 2, 3].map((ti) => {
                const t = currentBlend.tones[ti];
                if (!t) {
                  return (
                    <div
                      key={ti}
                      className="p-3 rounded-2xl bg-slate-100/70 text-slate-300 text-xs flex items-center justify-center"
                    >
                      {ti + 1}声（少用）
                    </div>
                  );
                }
                const selected = toneIdx === ti;
                return (
                  <button
                    key={ti}
                    onClick={() => {
                      setToneIdx(ti);
                      triggerBlendSpeak(blendIdx, ti);
                    }}
                    className={`p-3 rounded-2xl border-2 transition active:scale-95 ${
                      selected
                        ? 'bg-orange-500 text-white border-orange-600 shadow-md scale-105'
                        : 'bg-white text-slate-800 border-orange-200 hover:border-orange-400'
                    }`}
                  >
                    <div className="text-2xl">{t.emoji}</div>
                    <div className="text-xl font-black mt-0.5">{t.marked}</div>
                    <div className={`text-sm font-bold ${selected ? 'text-orange-100' : 'text-slate-600'}`}>
                      {t.char} · {t.word}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. 听写与辨音 ================= */}
      {tab === 'quiz' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-orange-200 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'initial', label: '23 声母' },
                { id: 'final', label: '24 韵母' },
                { id: 'whole', label: '16 整体认读' },
                { id: 'confusable', label: '🔥 进阶易混特训' },
                { id: 'all', label: '全部 63 个' },
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    setQuizGroup(g.id as any);
                    setPaperRunning(false);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold ${
                    quizGroup === g.id ? 'bg-orange-500 text-white' : 'bg-orange-50 text-orange-900'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setQuizMode('choice')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${
                  quizMode === 'choice' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                🎯 点选闯关
              </button>
              <button
                onClick={() => setQuizMode('paper')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold ${
                  quizMode === 'paper' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                📝 纸笔默写报幕
              </button>
            </div>
          </div>

          {quizMode === 'choice' ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-orange-700">学完启蒙课后来这里听音闯关巩固吧！</span>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-extrabold text-sm">
                  🔥 连对 {quizStreak}
                </span>
              </div>

              <div className="text-center">
                <button
                  onClick={() => playPinyinAudio(quizTarget.audioId, quizTarget.readChar)}
                  className="inline-flex items-center gap-3 px-8 py-5 rounded-3xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xl font-extrabold shadow-lg active:scale-95 transition"
                >
                  <Volume2 className="w-8 h-8" />
                  听声音找拼音
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-lg mx-auto">
                {quizOptions.map((opt) => {
                  const isAns = opt.symbol === quizTarget.symbol;
                  let style = 'bg-orange-50 border-orange-200 text-orange-950 hover:bg-orange-100';
                  if (quizStatus === 'correct' && isAns) {
                    style = 'bg-emerald-500 border-emerald-600 text-white scale-105';
                  }
                  return (
                    <button
                      key={opt.audioId}
                      onClick={() => handlePinyinAnswer(opt)}
                      className={`py-7 rounded-3xl border-4 text-5xl font-black transition active:scale-95 ${style}`}
                    >
                      {opt.symbol}
                    </button>
                  );
                })}
              </div>

              {quizStatus === 'correct' && (
                <div className="text-center text-emerald-700 font-extrabold animate-pop flex flex-col items-center gap-1">
                  <div className="flex items-center gap-1.5 text-lg">
                    <CheckCircle2 className="w-6 h-6" /> 太棒啦！{quizTarget.symbol} — {quizTarget.exampleWord} {quizTarget.emoji}
                  </div>
                  <div className="text-xs text-emerald-600">{quizTarget.rhyme}</div>
                </div>
              )}
              {quizStatus === 'wrong' && (
                <div className="text-center text-rose-600 font-bold animate-pop space-y-1">
                  <div className="flex items-center justify-center gap-1.5">
                    <XCircle className="w-5 h-5" /> 再仔细听一遍哦！
                  </div>
                  {quizTarget.confusable && (
                    <div className="text-xs bg-amber-50 text-amber-800 inline-block px-3 py-1 rounded-full">
                      💡 区分提示：{quizTarget.confusable}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 space-y-5">
              {!paperRunning ? (
                <div className="space-y-4">
                  <p className="text-slate-600 text-sm">
                    从当前分组随机抽取 10 个拼音逐一报读，女儿在纸本上默写，写完一键亮答案核对！
                  </p>
                  <button
                    onClick={startPaperPinyin}
                    className="px-8 py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 text-white text-lg font-extrabold shadow-lg inline-flex items-center gap-2"
                  >
                    <Play className="w-6 h-6 fill-current" /> 开始拼音纸笔默写 (10个)
                  </button>
                </div>
              ) : !paperShowAnswers ? (
                <div className="space-y-5 animate-pop">
                  <div className="text-sm font-bold text-orange-700">
                    第 {paperIdx + 1} / {paperQueue.length} 个拼音
                  </div>
                  <button
                    onClick={() => playPinyinAudio(paperQueue[paperIdx].audioId, paperQueue[paperIdx].readChar)}
                    className="w-36 h-36 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-xl inline-flex flex-col items-center justify-center"
                  >
                    <Volume2 className="w-14 h-14" />
                    <span className="text-sm font-bold mt-1">再听一遍</span>
                  </button>
                  <div className="text-xs text-slate-500">
                    提示词：{paperQueue[paperIdx].emoji} {paperQueue[paperIdx].exampleWord}
                  </div>
                  <button
                    onClick={() => {
                      if (paperIdx + 1 >= paperQueue.length) {
                        setPaperShowAnswers(true);
                        playSfx('fanfare');
                        onEarnStar('完成汉语拼音纸笔默写');
                      } else {
                        const nxt = paperIdx + 1;
                        setPaperIdx(nxt);
                        playPinyinAudio(paperQueue[nxt].audioId, paperQueue[nxt].readChar);
                      }
                    }}
                    className="px-8 py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold"
                  >
                    {paperIdx + 1 >= paperQueue.length ? '全部写完，亮答案！🎉' : '下一个拼音 →'}
                  </button>
                </div>
              ) : (
                <div className="space-y-4 animate-pop">
                  <div className="text-lg font-extrabold text-emerald-700">🎉 拼音默写答案对照表（点击可重听发音）</div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {paperQueue.map((p, idx) => (
                      <button
                        key={p.audioId}
                        onClick={() => playPinyinAudio(p.audioId, p.readChar)}
                        className="p-3 rounded-2xl bg-orange-50 border-2 border-orange-200 text-center"
                      >
                        <div className="text-xs text-orange-400">#{idx + 1}</div>
                        <div className="text-3xl font-black text-orange-950">{p.symbol}</div>
                        <div className="text-xs text-slate-600 mt-1">{p.emoji} {p.exampleWord}</div>
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setPaperRunning(false)}
                    className="px-6 py-2.5 rounded-xl bg-orange-500 text-white font-bold"
                  >
                    再来一组
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= 3. 声调过山车 ================= */}
      {tab === 'tones' && (
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-orange-200 shadow-sm space-y-4">
            <h3 className="text-lg font-extrabold text-orange-950">🎢 小汽车声调过山车（点一下听口诀）</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {TONE_DEMOS.map((demo, idx) => {
                const active = activeToneDemo === idx;
                return (
                  <button
                    key={demo.tone}
                    onClick={() => {
                      setActiveToneDemo(idx);
                      playPinyinAudio(`py_tone_${demo.tone}`, demo.chant);
                    }}
                    className={`p-4 rounded-2xl border-2 text-left transition ${
                      active ? 'bg-orange-50 border-orange-500 shadow-md scale-[1.02]' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="font-extrabold text-sm" style={{ color: demo.color }}>
                      {demo.name}
                    </div>
                    <svg viewBox="0 0 200 100" className="w-full h-16 my-1">
                      <path
                        d={demo.path}
                        fill="none"
                        stroke={demo.color}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div className="text-xs font-bold text-slate-700">{demo.chant}</div>
                    <div className="flex gap-1.5 mt-2 flex-wrap">
                      {demo.examples.map((ex) => (
                        <span key={ex.marked} className="text-xs bg-white px-2 py-0.5 rounded-lg border font-bold">
                          {ex.marked}({ex.char})
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-extrabold text-emerald-900 text-sm">👒 标调戴帽子儿歌：</div>
                <div className="text-emerald-800 font-bold text-sm sm:text-base mt-1">
                  {TONE_RULE_CHANT.join(' ')}
                </div>
              </div>
              <span className="text-xs bg-white px-3 py-1.5 rounded-xl text-emerald-700 font-bold">
                例：shuǐ (i u并列标后) · guā (有a标a)
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-orange-200 shadow-sm text-center space-y-4">
            <h4 className="text-lg font-extrabold text-orange-950">🎯 听声音，给音节戴对声调帽子！</h4>
            <button
              onClick={() => {
                const info = toneQuizBlend.tones[toneQuizAnswer]!;
                playPinyinAudio(`py_bl_${toneQuizBlend.syllable}_${toneQuizAnswer + 1}`, `${info.char}，${info.word}`);
              }}
              className="px-7 py-4 rounded-2xl bg-orange-500 text-white font-extrabold text-lg inline-flex items-center gap-2 shadow"
            >
              <Volume2 className="w-6 h-6" />
              听发音：{toneQuizBlend.tones[toneQuizAnswer]?.emoji} {toneQuizBlend.tones[toneQuizAnswer]?.word}
            </button>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto pt-2">
              {toneQuizBlend.tones.map((t, idx) => {
                if (!t) return null;
                const isCorrect = toneQuizResult === 'correct' && idx === toneQuizAnswer;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (idx === toneQuizAnswer) {
                        setToneQuizResult('correct');
                        playSfx('success');
                        playAudioClip('ui_great', { fallbackText: '声调完全正确！', fallbackLang: 'zh-CN' });
                        onEarnStar('完成拼音声调辨音');
                        setTimeout(nextToneQuiz, 1150);
                      } else {
                        setToneQuizResult('wrong');
                        playSfx('oops');
                      }
                    }}
                    className={`py-5 rounded-2xl border-3 transition active:scale-95 ${
                      isCorrect
                        ? 'bg-emerald-500 text-white border-emerald-600 scale-105'
                        : 'bg-amber-50 border-amber-200 text-amber-950 hover:bg-amber-100'
                    }`}
                  >
                    <div className="text-3xl font-black">{t.marked}</div>
                    <div className="text-xs font-bold mt-1">第 {idx + 1} 声</div>
                  </button>
                );
              })}
            </div>

            {toneQuizResult === 'correct' && (
              <div className="text-emerald-600 font-extrabold flex items-center justify-center gap-1.5">
                <Sparkles className="w-5 h-5" /> 戴对帽子啦！
              </div>
            )}
            {toneQuizResult === 'wrong' && (
              <div className="text-rose-500 font-bold text-sm">再听一遍高低起伏，试试另一个声调哦！</div>
            )}
          </div>
        </div>
      )}

      {/* ================= 4. 63 拼音完整点读表 ================= */}
      {tab === 'chart' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-md">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-2xl bg-white/25 flex items-center justify-center text-4xl font-black">
                {selectedSymbol.symbol}
              </div>
              <div>
                <div className="text-2xl font-black flex items-center gap-2">
                  {selectedSymbol.emoji} {selectedSymbol.exampleWord} ({selectedSymbol.examplePinyin})
                </div>
                <div className="text-orange-50 text-sm mt-1 font-bold">{selectedSymbol.rhyme}</div>
                {selectedSymbol.confusable && (
                  <div className="text-yellow-100 text-xs mt-1">⭐ {selectedSymbol.confusable}</div>
                )}
              </div>
            </div>
            <button
              onClick={() => playPinyinAudio(selectedSymbol.audioId, selectedSymbol.readChar)}
              className="px-5 py-3 rounded-2xl bg-white text-orange-600 font-extrabold flex items-center gap-2 shadow"
            >
              <Volume2 className="w-5 h-5" /> 再读一遍
            </button>
          </div>

          {[
            { title: '6 个单韵母（零基础最先学！）', groups: ['single_final'], badge: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
            { title: '23 个声母', groups: ['initial'], badge: 'bg-sky-100 text-sky-900 border-sky-200' },
            { title: '9 个复韵母', groups: ['compound_final'], badge: 'bg-amber-100 text-amber-900 border-amber-200' },
            { title: '5 个前鼻韵母 + 4 个后鼻韵母', groups: ['nasal_front', 'nasal_back'], badge: 'bg-orange-100 text-orange-900 border-orange-200' },
            { title: '16 个整体认读音节（直接读不用拼！）', groups: ['whole'], badge: 'bg-rose-100 text-rose-900 border-rose-200' },
          ].map((sec) => (
            <div key={sec.title} className="bg-white rounded-3xl p-4 border-2 border-orange-100 space-y-2.5">
              <div className="font-extrabold text-orange-950 text-sm">{sec.title}</div>
              <div className="flex flex-wrap gap-2">
                {PINYIN_SYMBOLS.filter((s) => sec.groups.includes(s.group)).map((sym) => {
                  const active = selectedSymbol.audioId === sym.audioId;
                  return (
                    <button
                      key={sym.audioId}
                      onClick={() => {
                        setSelectedSymbol(sym);
                        playPinyinAudio(sym.audioId, sym.readChar);
                      }}
                      className={`min-w-[58px] px-3 py-2.5 rounded-2xl border-2 text-center font-black text-xl transition active:scale-95 ${
                        active ? 'bg-orange-500 text-white border-orange-600 shadow' : sec.badge
                      }`}
                    >
                      {sym.symbol}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
