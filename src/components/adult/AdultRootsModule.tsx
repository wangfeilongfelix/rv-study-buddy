import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GitBranch,
  HelpCircle,
  MessageSquare,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { DEFAULT_WORD_ROOTS, ROOT_CATEGORIES } from '../../data/wordRoots';
import { AISettings, WordRootEntry } from '../../types';
import { playSfx, speakText, stopAllAudio } from '../../utils/audio';
import { generateCustomWordRoot } from '../../utils/ai';
import {
  getCustomRoots,
  getMasteredRootWords,
  saveCustomRoots,
  toggleMasteredRootWord,
} from '../../utils/storage';

interface Props {
  aiSettings: AISettings;
  onEarnStar: (taskLabel: string) => void;
  onJumpToSpeaking: (rootEntry: WordRootEntry) => void;
}

export const AdultRootsModule: React.FC<Props> = ({
  aiSettings,
  onEarnStar,
  onJumpToSpeaking,
}) => {
  const [customRoots, setCustomRoots] = useState<WordRootEntry[]>(() => getCustomRoots());
  const allRoots = useMemo(() => [...customRoots, ...DEFAULT_WORD_ROOTS], [customRoots]);

  const [selectedCategory, setSelectedCategory] = useState<string>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_WORD_ROOTS[0].id);

  // Detail controls
  const [showAdvanced, setShowAdvanced] = useState(true);
  const [viewLayout, setViewLayout] = useState<'tree' | 'cards'>('tree');
  const [showStoryCn, setShowStoryCn] = useState(false);
  const [mastered, setMastered] = useState<string[]>(() => getMasteredRootWords());
  const [expandedWord, setExpandedWord] = useState<string | null>(null);

  // Quiz state
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  // AI Custom Root Generator
  const [aiRootInput, setAiRootInput] = useState('');
  const [aiGenLoading, setAiGenLoading] = useState(false);
  const [aiGenError, setAiGenError] = useState('');

  const filteredRoots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRoots.filter((r) => {
      if (selectedCategory !== '全部' && r.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        r.root.toLowerCase().includes(q) ||
        r.meaning.toLowerCase().includes(q) ||
        r.words.some(
          (w) => w.word.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q)
        )
      );
    });
  }, [allRoots, selectedCategory, searchQuery]);

  const activeRoot = useMemo(
    () => allRoots.find((r) => r.id === selectedId) || filteredRoots[0] || allRoots[0],
    [allRoots, filteredRoots, selectedId]
  );

  const visibleWords = useMemo(() => {
    if (!activeRoot) return [];
    return showAdvanced
      ? activeRoot.words
      : activeRoot.words.filter((w) => w.tier === 'core');
  }, [activeRoot, showAdvanced]);

  const totalMasteredInActive = activeRoot
    ? activeRoot.words.filter((w) => mastered.includes(w.word.toLowerCase())).length
    : 0;

  const handleToggleMastered = (word: string) => {
    const next = toggleMasteredRootWord(word);
    setMastered(next);
    playSfx('click');
  };

  const handleGenerateCustomRoot = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = aiRootInput.trim();
    if (!q) return;
    setAiGenError('');
    setAiGenLoading(true);
    try {
      const entry = await generateCustomWordRoot(aiSettings, q);
      const next = [entry, ...customRoots];
      setCustomRoots(next);
      saveCustomRoots(next);
      setSelectedId(entry.id);
      setAiRootInput('');
      setQuizChoice(null);
      playSfx('fanfare');
      onEarnStar(`AI生成新词根族：${entry.root}`);
    } catch (err: any) {
      setAiGenError(err?.message || '生成失败，请检查 AI API Key 与网络');
    } finally {
      setAiGenLoading(false);
    }
  };

  const renderStoryWithHighlights = (story: string) => {
    const parts = story.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        const cleanWord = part.slice(2, -2);
        return (
          <button
            key={idx}
            onClick={() => speakText(cleanWord, 'en-US', 0.92)}
            className="inline-block mx-0.5 px-1.5 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 font-extrabold hover:bg-indigo-200 transition"
            title="点击听发音"
          >
            {cleanWord}
          </button>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const cleanStoryText = (story: string) => story.replace(/\*\*/g, '');

  return (
    <div className="space-y-5">
      {/* Top Search & AI Root Explorer */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="grid md:grid-cols-2 gap-3">
          {/* Search built-in roots & words */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜词根、中文或任意衍生词（如 spect / respect / 看）..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:border-indigo-400"
            />
          </div>

          {/* Generate ANY new root with AI */}
          <form onSubmit={handleGenerateCustomRoot} className="flex gap-2">
            <input
              type="text"
              value={aiRootInput}
              onChange={(e) => setAiRootInput(e.target.value)}
              placeholder="联网扩展任意新词根（如 path / mal / psych）..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-indigo-50/50 border border-indigo-200 text-sm focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={aiGenLoading}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 shrink-0 flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {aiGenLoading ? '生成中...' : 'AI展开词族'}
            </button>
          </form>
        </div>

        {aiGenError && (
          <div className="text-xs text-rose-600 font-bold bg-rose-50 px-3 py-2 rounded-xl">
            ⚠️ {aiGenError}
          </div>
        )}

        {/* Categories */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {ROOT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="text-xs font-bold text-slate-500">
            内置 {allRoots.length} 个词根 · 已掌握 {mastered.length} 个衍生词
          </div>
        </div>
      </div>

      {/* Main Responsive 2-Pane Study Workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Root Selector List */}
        <div className="lg:col-span-4 min-w-0 space-y-2">
          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto lg:max-h-[760px] no-scrollbar pb-1">
            {filteredRoots.map((r) => {
              const isSelected = activeRoot?.id === r.id;
              const doneCount = r.words.filter((w) => mastered.includes(w.word.toLowerCase())).length;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    setSelectedId(r.id);
                    setQuizChoice(null);
                    setExpandedWord(null);
                    stopAllAudio();
                    playSfx('click');
                  }}
                  className={`min-w-[205px] lg:min-w-0 lg:w-full p-3.5 rounded-2xl border text-left transition shrink-0 ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-base">
                      <span>{r.icon}</span>
                      <span>-{r.root}-</span>
                    </div>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {doneCount}/{r.words.length}词
                    </span>
                  </div>
                  <div className={`text-xs mt-1 truncate ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
                    {r.meaning}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Deep Associative Detail */}
        {activeRoot && (
          <div className="lg:col-span-8 min-w-0 space-y-5">
            {/* Root Core Header Card */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white rounded-3xl p-5 sm:p-6 shadow-md space-y-4">
              <div className="flex items-start justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center text-4xl shrink-0">
                    {activeRoot.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                        -{activeRoot.root}-
                      </h2>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/40 text-indigo-100 font-bold">
                        {activeRoot.origin}
                      </span>
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/30 text-emerald-200 font-bold">
                        已掌握 {totalMasteredInActive}/{activeRoot.words.length}
                      </span>
                    </div>
                    <div className="text-lg font-bold text-amber-300 mt-1">
                      核心含义：{activeRoot.meaning}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onJumpToSpeaking(activeRoot)}
                  className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center gap-1.5 shadow transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  去口语实战激活本组词
                </button>
              </div>

              <div className="bg-white/10 rounded-2xl p-3.5 text-sm text-indigo-100 leading-relaxed">
                <span className="font-extrabold text-amber-200">🧠 画面联想锚点：</span>
                {activeRoot.coreImage}
              </div>
            </div>

            {/* Word Family Controls */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                  <GitBranch className="w-4 h-4 text-indigo-600" />
                  同根联想词族（共 {visibleWords.length} 词）
                </span>
                <button
                  onClick={() => setShowAdvanced((v) => !v)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    showAdvanced
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {showAdvanced ? '已展开：核心 + 进阶' : '精简模式：仅核心高频'}
                </button>
              </div>

              <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                <button
                  onClick={() => setViewLayout('tree')}
                  className={`px-3 py-1.5 rounded-lg ${
                    viewLayout === 'tree' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  🌳 联想脉络
                </button>
                <button
                  onClick={() => setViewLayout('cards')}
                  className={`px-3 py-1.5 rounded-lg ${
                    viewLayout === 'cards' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  🗂️ 卡片网格
                </button>
              </div>
            </div>

            {/* Word Family Visual Tree / Cards */}
            <div
              className={
                viewLayout === 'cards'
                  ? 'grid sm:grid-cols-2 gap-3'
                  : 'space-y-2.5 border-l-4 border-indigo-200 pl-4 ml-2'
              }
            >
              {visibleWords.map((w) => {
                const isMastered = mastered.includes(w.word.toLowerCase());
                const isExpanded = expandedWord === w.word;
                return (
                  <div
                    key={w.word}
                    className={`bg-white rounded-2xl p-4 border transition relative ${
                      isMastered
                        ? 'border-emerald-300 bg-emerald-50/20'
                        : 'border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {viewLayout === 'tree' && (
                      <div className="w-4 h-0.5 bg-indigo-200 absolute -left-4 top-7" />
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="flex-1 cursor-pointer"
                        onClick={() => {
                          speakText(w.word, 'en-US', 0.92);
                          setExpandedWord(isExpanded ? null : w.word);
                        }}
                      >
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="text-xl font-black text-slate-900">{w.word}</span>
                          <span className="text-xs text-slate-400 font-mono">{w.phonetic}</span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                            {w.pos}
                          </span>
                          {w.tier === 'advanced' && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-bold">
                              进阶
                            </span>
                          )}
                        </div>
                        <div className="text-base font-bold text-indigo-700 mt-1">{w.meaning}</div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => speakText(w.word, 'en-US', 0.92)}
                          className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                          title="朗读单词"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleToggleMastered(w.word)}
                          className={`p-2 rounded-xl transition ${
                            isMastered
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-100 text-slate-400 hover:text-emerald-600'
                          }`}
                          title={isMastered ? '已掌握' : '标为已掌握'}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Formula + Associative Bridge */}
                    <div className="mt-2.5 flex flex-col gap-1.5 text-xs">
                      <div className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-900 px-2.5 py-1 rounded-lg font-bold self-start">
                        <span>🔬 构词：</span>
                        <span>{w.formula}</span>
                      </div>
                      <div className="text-slate-600 leading-relaxed">
                        <span className="font-bold text-slate-700">💡 联想：</span>
                        {w.logic}
                      </div>
                    </div>

                    {/* Example Sentence (always visible in tree or click to expand) */}
                    {(isExpanded || viewLayout === 'tree') && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-start justify-between gap-2 text-xs">
                        <div>
                          <div className="text-slate-800 font-medium">{w.example}</div>
                          <div className="text-slate-500 mt-0.5">{w.exampleCn}</div>
                        </div>
                        <button
                          onClick={() => speakText(w.example, 'en-US', 0.9)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-700 font-bold shrink-0 flex items-center gap-1"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> 例句
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Micro-Story Chaining Card */}
            <div className="bg-gradient-to-br from-indigo-50 to-sky-50 rounded-3xl p-5 border border-indigo-200 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-extrabold text-indigo-950 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" />
                  一段微故事 · 串记全家族（点击高亮词可单读）
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => speakText(cleanStoryText(activeRoot.story), 'en-US', 0.9)}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
                  >
                    <Volume2 className="w-4 h-4" /> 整篇朗读
                  </button>
                  <button
                    onClick={() => setShowStoryCn((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-white text-indigo-700 border border-indigo-200 text-xs font-bold"
                  >
                    {showStoryCn ? '隐藏中文' : '显示中文对照'}
                  </button>
                </div>
              </div>

              <p className="text-slate-800 leading-8 text-sm sm:text-base font-medium">
                {renderStoryWithHighlights(activeRoot.story)}
              </p>

              {showStoryCn && (
                <p className="text-slate-600 text-sm leading-relaxed bg-white/80 rounded-2xl p-3.5 border border-indigo-100">
                  {activeRoot.storyCn}
                </p>
              )}
            </div>

            {/* Guess-New-Word Root Quiz */}
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="font-extrabold text-slate-900 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-amber-500" />
                  以旧猜新挑战：活学活用词根 -{activeRoot.root}-
                </div>
                <button
                  onClick={() => speakText(activeRoot.quiz.targetWord, 'en-US', 0.9)}
                  className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> 听生词读音：{activeRoot.quiz.targetWord}
                </button>
              </div>

              <div className="bg-amber-50/70 rounded-2xl p-3.5">
                <div className="text-xl font-black text-slate-900">{activeRoot.quiz.targetWord}</div>
                <div className="text-xs font-bold text-amber-800 mt-1">
                  拆解提示：{activeRoot.quiz.formulaHint}
                </div>
                <div className="text-sm text-slate-700 mt-1">{activeRoot.quiz.question}</div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {activeRoot.quiz.options.map((opt, idx) => {
                  const chosen = quizChoice === idx;
                  const isCorrect = idx === activeRoot.quiz.answerIndex;
                  let cls = 'bg-slate-50 border-slate-200 text-slate-800 hover:border-indigo-400';
                  if (quizChoice !== null) {
                    if (isCorrect) cls = 'bg-emerald-500 border-emerald-600 text-white font-bold';
                    else if (chosen) cls = 'bg-rose-100 border-rose-400 text-rose-800';
                  }
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (quizChoice !== null) return;
                        setQuizChoice(idx);
                        if (isCorrect) {
                          playSfx('success');
                          onEarnStar(`攻克词根 -${activeRoot.root}- 以旧猜新`);
                        } else {
                          playSfx('oops');
                        }
                      }}
                      className={`p-3 rounded-xl border-2 text-left text-sm font-medium transition ${cls}`}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  );
                })}
              </div>

              {quizChoice !== null && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-sm text-emerald-900 animate-pop">
                  <span className="font-extrabold">✨ 词根拆解解析：</span>
                  {activeRoot.quiz.explanation}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
