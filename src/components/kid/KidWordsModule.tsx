import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Lightbulb,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Turtle,
  Volume2,
} from 'lucide-react';
import { DEFAULT_KID_WORDS, KID_WORD_CATEGORIES } from '../../data/kidWords';
import { AISettings, KidWord } from '../../types';
import { playAudioClip, playSfx, playWordAudio, speakText } from '../../utils/audio';
import { gradeDictationPhoto } from '../../utils/ai';
import {
  getCustomKidWords,
  getWrongWords,
  saveCustomKidWords,
  toggleWrongWord,
} from '../../utils/storage';

interface Props {
  aiSettings: AISettings;
  onEarnStar: (taskLabel: string) => void;
}

type WordMode = 'spell' | 'dictation' | 'cards';

export const KidWordsModule: React.FC<Props> = ({ aiSettings, onEarnStar }) => {
  const [category, setCategory] = useState<string>('rv');
  const [mode, setMode] = useState<WordMode>('spell');
  const [customWords, setCustomWords] = useState<KidWord[]>(() => getCustomKidWords());
  const [wrongWords, setWrongWords] = useState<string[]>(() => getWrongWords());

  // Add custom word modal
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWordEn, setNewWordEn] = useState('');
  const [newWordCn, setNewWordCn] = useState('');
  const [newWordEmoji, setNewWordEmoji] = useState('⭐');

  // Spelling Tile Game State
  const [spellIdx, setSpellIdx] = useState(0);
  const [selectedTileIds, setSelectedTileIds] = useState<number[]>([]);
  const [tiles, setTiles] = useState<{ id: number; ch: string }[]>([]);
  const [spellStatus, setSpellStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [showPhonicsHint, setShowPhonicsHint] = useState(true);

  // Dictation Announcer State
  const [dictQueue, setDictQueue] = useState<KidWord[]>([]);
  const [dictIdx, setDictIdx] = useState(0);
  const [dictRunning, setDictRunning] = useState(false);
  const [dictPaused, setDictPaused] = useState(false);
  const [dictDone, setDictDone] = useState(false);
  const [dictInterval, setDictInterval] = useState(10);
  const [countdown, setCountdown] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoFeedback, setPhotoFeedback] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);

  const allWords = useMemo(() => [...DEFAULT_KID_WORDS, ...customWords], [customWords]);

  const activeWords = useMemo(() => {
    if (category === 'wrong') {
      const set = new Set(wrongWords);
      const list = allWords.filter((w) => set.has(w.word.toLowerCase()));
      return list.length > 0 ? list : DEFAULT_KID_WORDS.slice(0, 8);
    }
    if (category === 'custom') {
      return customWords;
    }
    return allWords.filter((w) => w.category === category);
  }, [allWords, category, customWords, wrongWords]);

  const currentSpellWord = activeWords[spellIdx % Math.max(1, activeWords.length)];

  // Build letter tiles when word changes
  useEffect(() => {
    if (!currentSpellWord) return;
    const letters = currentSpellWord.word.toLowerCase().split('');
    // Add 2 fun decoy letters so she thinks carefully
    const decoys = 'aeiourstlnbcdpmg'.split('').filter((c) => !letters.includes(c));
    const extra = decoys.sort(() => Math.random() - 0.5).slice(0, 2);
    const pool = [...letters, ...extra]
      .sort(() => Math.random() - 0.5)
      .map((ch, idx) => ({ id: idx, ch }));
    setTiles(pool);
    setSelectedTileIds([]);
    setSpellStatus('playing');
    if (mode === 'spell') {
      setTimeout(() => playWordAudio(currentSpellWord.word), 200);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSpellWord?.id, mode, category]);

  const typedString = selectedTileIds.map((id) => tiles.find((t) => t.id === id)?.ch || '').join('');

  const handleTileTap = (tileId: number) => {
    if (spellStatus === 'correct' || !currentSpellWord) return;
    if (selectedTileIds.includes(tileId)) return;
    if (selectedTileIds.length >= currentSpellWord.word.length) return;

    playSfx('click');
    const nextIds = [...selectedTileIds, tileId];
    setSelectedTileIds(nextIds);

    const candidate = nextIds.map((id) => tiles.find((t) => t.id === id)?.ch || '').join('');
    if (candidate.length === currentSpellWord.word.length) {
      if (candidate === currentSpellWord.word.toLowerCase()) {
        setSpellStatus('correct');
        playSfx('success');
        if (wrongWords.includes(currentSpellWord.word.toLowerCase())) {
          setWrongWords(toggleWrongWord(currentSpellWord.word, false));
        }
        playAudioClip('ui_great', { fallbackText: '太棒啦！拼对咯！', fallbackLang: 'zh-CN' });
        if ((spellIdx + 1) % 4 === 0) {
          onEarnStar(`完成4个英语单词拼写 (${category})`);
        }
      } else {
        setSpellStatus('wrong');
        playSfx('oops');
        setWrongWords(toggleWrongWord(currentSpellWord.word, true));
        playAudioClip('ui_try_again', { fallbackText: '再听听读音试一次哦！', fallbackLang: 'zh-CN' });
        setTimeout(() => {
          setSelectedTileIds([]);
          setSpellStatus('playing');
          playWordAudio(currentSpellWord.word, true);
        }, 1050);
      }
    }
  };

  const handleUndoSlot = (slotIdx: number) => {
    if (spellStatus === 'correct') return;
    playSfx('click');
    setSelectedTileIds((prev) => prev.filter((_, i) => i !== slotIdx));
  };

  const handleHintOneLetter = () => {
    if (!currentSpellWord || spellStatus === 'correct') return;
    const target = currentSpellWord.word.toLowerCase();
    // Keep only prefix that already matches target
    let validPrefix: number[] = [];
    for (let i = 0; i < selectedTileIds.length; i++) {
      const ch = tiles.find((t) => t.id === selectedTileIds[i])?.ch;
      if (ch === target[i]) validPrefix.push(selectedTileIds[i]);
      else break;
    }
    const nextCharNeeded = target[validPrefix.length];
    const matchTile = tiles.find((t) => t.ch === nextCharNeeded && !validPrefix.includes(t.id));
    if (matchTile) {
      const next = [...validPrefix, matchTile.id];
      setSelectedTileIds(next);
      playSfx('click');
      if (next.length === target.length) {
        setSpellStatus('correct');
        playSfx('success');
      }
    }
  };

  const handleAddCustomWord = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newWordEn.trim().toLowerCase().replace(/[^a-z]/g, '');
    if (!clean || !newWordCn.trim()) return;
    const newItem: KidWord = {
      id: `custom-${Date.now()}`,
      word: clean,
      cn: newWordCn.trim(),
      emoji: newWordEmoji.trim() || '⭐',
      category: 'custom',
      phonicsHint: clean.split('').join(' - '),
      sentence: `This is ${clean}.`,
      sentenceCn: `这是${newWordCn.trim()}。`,
      isCustom: true,
    };
    const next = [newItem, ...customWords];
    setCustomWords(next);
    saveCustomKidWords(next);
    setNewWordEn('');
    setNewWordCn('');
    setShowAddForm(false);
    setCategory('custom');
    playSfx('success');
    playWordAudio(clean);
  };

  const handleDeleteCustomWord = (id: string) => {
    const next = customWords.filter((w) => w.id !== id);
    setCustomWords(next);
    saveCustomKidWords(next);
  };

  // --- Dictation Announcer for Words ---
  const startWordDictation = async () => {
    if (!activeWords.length) return;
    const shuffled = [...activeWords].sort(() => Math.random() - 0.5).slice(0, 10);
    setDictQueue(shuffled);
    setDictIdx(0);
    setDictRunning(true);
    setDictPaused(false);
    setDictDone(false);
    setPhotoPreview('');
    setPhotoFeedback('');
    setCountdown(dictInterval);
    await playAudioClip('ui_dict_start', { fallbackText: '拿好铅笔，我们开始听写单词啦！', fallbackLang: 'zh-CN' });
    setTimeout(() => playWordAudio(shuffled[0].word), 400);
  };

  const nextWordDict = () => {
    if (dictIdx + 1 >= dictQueue.length) {
      setDictRunning(false);
      setDictDone(true);
      playSfx('fanfare');
      playAudioClip('ui_dict_done', { fallbackText: '单词听写全部完成啦！', fallbackLang: 'zh-CN' });
      onEarnStar('完成英语单词纸笔默写');
      return;
    }
    const nxt = dictIdx + 1;
    setDictIdx(nxt);
    setCountdown(dictInterval);
    playWordAudio(dictQueue[nxt].word);
  };

  useEffect(() => {
    if (!dictRunning || dictPaused || !autoNext) return;
    const t = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          nextWordDict();
          return dictInterval;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictRunning, dictPaused, autoNext, dictIdx, dictQueue, dictInterval]);

  const handleWordPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = String(reader.result || '');
      setPhotoPreview(base64);
      if (!aiSettings.apiKey.trim()) {
        setPhotoFeedback('💡 暂未填写 AI API Key，可在上方直接对照答案并把写错的词点红存入「错题小怪兽」；填入 Key 后即可自动批改纸本照片。');
        return;
      }
      setPhotoLoading(true);
      setPhotoFeedback('');
      try {
        const reply = await gradeDictationPhoto(
          aiSettings,
          base64,
          dictQueue.map((w) => w.word),
          'words'
        );
        setPhotoFeedback(reply);
        playSfx('fanfare');
      } catch (err: any) {
        setPhotoFeedback(`批改失败：${err?.message || '请检查网络和 API 设置'}`);
      } finally {
        setPhotoLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      {/* Category Horizontal Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {KID_WORD_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              playSfx('click');
              setCategory(cat.id);
              setSpellIdx(0);
              setDictRunning(false);
              setDictDone(false);
            }}
            className={`px-4 py-2.5 rounded-2xl font-bold text-sm shrink-0 transition flex items-center gap-1.5 ${
              category === cat.id
                ? `bg-gradient-to-r ${cat.color} text-white shadow-md scale-[1.03]`
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>{cat.emoji}</span>
            <span>{cat.name}</span>
            {cat.id === 'custom' && customWords.length > 0 && (
              <span className="text-xs bg-black/15 px-1.5 rounded-full">{customWords.length}</span>
            )}
          </button>
        ))}

        <button
          onClick={() => {
            playSfx('click');
            setCategory('wrong');
            setSpellIdx(0);
          }}
          className={`px-4 py-2.5 rounded-2xl font-bold text-sm shrink-0 transition flex items-center gap-1.5 ${
            category === 'wrong'
              ? 'bg-rose-500 text-white shadow-md'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          🚀 火箭队捣蛋词 ({wrongWords.length})
        </button>

        <button
          onClick={() => setShowAddForm((v) => !v)}
          className="px-4 py-2.5 rounded-2xl font-extrabold text-sm shrink-0 bg-blue-600 text-white shadow hover:bg-blue-700 flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> 爸爸加新词
        </button>
      </div>

      {/* Add Custom Word Panel */}
      {showAddForm && (
        <form
          onSubmit={handleAddCustomWord}
          className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-4 flex flex-wrap items-end gap-3 animate-pop"
        >
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-bold text-amber-900 mb-1">英文单词（如 train）</label>
            <input
              type="text"
              value={newWordEn}
              onChange={(e) => setNewWordEn(e.target.value)}
              placeholder="输入英文单词"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-base font-bold"
              required
            />
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-bold text-amber-900 mb-1">中文意思（如 火车）</label>
            <input
              type="text"
              value={newWordCn}
              onChange={(e) => setNewWordCn(e.target.value)}
              placeholder="输入中文释义"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-amber-300 text-base"
              required
            />
          </div>
          <div className="w-20">
            <label className="block text-xs font-bold text-amber-900 mb-1">图标</label>
            <input
              type="text"
              value={newWordEmoji}
              onChange={(e) => setNewWordEmoji(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-amber-300 text-center text-lg"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-amber-500 text-white font-extrabold hover:bg-amber-600"
          >
            保存进词库
          </button>
        </form>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-2 bg-blue-100/70 p-2 rounded-2xl">
        {[
          { id: 'spell', label: '🧩 积木拼词默写' },
          { id: 'dictation', label: '📝 纸笔听写报幕' },
          { id: 'cards', label: '🃏 看图点读词卡' },
        ].map((m) => (
          <button
            key={m.id}
            onClick={() => {
              playSfx('click');
              setMode(m.id as WordMode);
            }}
            className={`py-3 rounded-xl font-extrabold text-sm sm:text-base transition ${
              mode === m.id ? 'bg-blue-600 text-white shadow' : 'bg-white/80 text-blue-900'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Empty Custom Category */}
      {activeWords.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border-2 border-dashed border-slate-200 space-y-3">
          <div className="text-5xl">⭐</div>
          <div className="text-lg font-extrabold text-slate-700">爸爸还没有添加自定义单词哦</div>
          <button
            onClick={() => setShowAddForm(true)}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold"
          >
            + 现在添加第一个新词
          </button>
        </div>
      ) : (
        <>
          {/* ================= 1. 积木拼词默写 ================= */}
          {mode === 'spell' && currentSpellWord && (
            <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-sm border-2 border-blue-100 space-y-6">
              <div className="flex items-center justify-between text-sm font-bold text-slate-500">
                <span>进度：{(spellIdx % activeWords.length) + 1} / {activeWords.length}</span>
                <button
                  onClick={() => setShowPhonicsHint((v) => !v)}
                  className="text-blue-600 bg-blue-50 px-3 py-1 rounded-full text-xs font-bold"
                >
                  {showPhonicsHint ? '隐藏拼读拆解' : '显示拼读拆解'}
                </button>
              </div>

              {/* Word Visual Prompt */}
              <div className="text-center space-y-3">
                <div className="text-7xl sm:text-8xl animate-float">{currentSpellWord.emoji}</div>
                <div className="text-2xl font-black text-slate-800">{currentSpellWord.cn}</div>
                {showPhonicsHint && (
                  <div className="text-xs font-bold text-blue-500 tracking-wider">
                    自然拼读提示：{currentSpellWord.phonicsHint}
                  </div>
                )}

                {/* Audio Controls */}
                <div className="flex justify-center gap-3 pt-1">
                  <button
                    onClick={() => playWordAudio(currentSpellWord.word, false)}
                    className="px-6 py-3 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center gap-2 shadow active:scale-95"
                  >
                    <Volume2 className="w-5 h-5" /> 听发音
                  </button>
                  <button
                    onClick={() => playWordAudio(currentSpellWord.word, true)}
                    className="px-5 py-3 rounded-2xl bg-emerald-500 text-white font-extrabold flex items-center gap-2 shadow active:scale-95"
                  >
                    <Turtle className="w-5 h-5" /> 小乌龟慢读
                  </button>
                </div>
              </div>

              {/* Answer Slots */}
              <div className="flex justify-center flex-wrap gap-2.5">
                {currentSpellWord.word.split('').map((_, idx) => {
                  const ch = typedString[idx] || '';
                  return (
                    <button
                      key={idx}
                      onClick={() => ch && handleUndoSlot(idx)}
                      className={`w-14 h-16 sm:w-16 sm:h-20 rounded-2xl border-4 text-3xl sm:text-4xl font-black flex items-center justify-center transition-all ${
                        spellStatus === 'correct'
                          ? 'bg-emerald-500 border-emerald-600 text-white scale-105'
                          : spellStatus === 'wrong'
                          ? 'bg-rose-100 border-rose-400 text-rose-700'
                          : ch
                          ? 'bg-blue-50 border-blue-500 text-blue-900'
                          : 'bg-slate-50 border-dashed border-slate-300 text-slate-300'
                      }`}
                    >
                      {ch || '_'}
                    </button>
                  );
                })}
              </div>

              {/* Letter Tiles Pool */}
              <div className="flex justify-center flex-wrap gap-3 max-w-xl mx-auto">
                {tiles.map((tile) => {
                  const used = selectedTileIds.includes(tile.id);
                  return (
                    <button
                      key={tile.id}
                      disabled={used || spellStatus === 'correct'}
                      onClick={() => handleTileTap(tile.id)}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl text-2xl sm:text-3xl font-black border-b-4 transition-all ${
                        used
                          ? 'bg-slate-100 text-slate-300 border-slate-200 scale-90'
                          : 'bg-amber-400 hover:bg-amber-300 text-slate-900 border-amber-600 shadow active:translate-y-0.5'
                      }`}
                    >
                      {tile.ch}
                    </button>
                  );
                })}
              </div>

              {/* Success / Controls */}
              {spellStatus === 'correct' ? (
                <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4 text-center space-y-3 animate-pop">
                  <div className="text-xl font-black text-emerald-700 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-7 h-7" />
                    拼对啦！{currentSpellWord.word} ({currentSpellWord.cn})
                  </div>
                  <button
                    onClick={() => speakText(currentSpellWord.sentence, 'en-US', 0.88)}
                    className="text-sm text-emerald-800 bg-white px-4 py-2 rounded-xl border border-emerald-200 inline-flex items-center gap-2 font-bold"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-600" />
                    {currentSpellWord.sentence} · {currentSpellWord.sentenceCn}
                  </button>
                  <div>
                    <button
                      onClick={() => setSpellIdx((i) => i + 1)}
                      className="px-8 py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-lg shadow-md"
                    >
                      下一个单词 →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={() => setSelectedTileIds([])}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm flex items-center gap-1"
                  >
                    <RotateCcw className="w-4 h-4" /> 重拼
                  </button>
                  <button
                    onClick={handleHintOneLetter}
                    className="px-4 py-2.5 rounded-xl bg-amber-100 text-amber-900 font-bold text-sm flex items-center gap-1"
                  >
                    <Lightbulb className="w-4 h-4" /> 帮我提示一个字母
                  </button>
                  <button
                    onClick={() => setSpellIdx((i) => i + 1)}
                    className="px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 font-bold text-sm"
                  >
                    换一个词 →
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= 2. 单词纸笔听写报幕 ================= */}
          {mode === 'dictation' && (
            <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border-2 border-blue-100 space-y-5">
              {!dictRunning && !dictDone && (
                <>
                  <div>
                    <h3 className="text-xl font-extrabold text-blue-950">📝 单词纸笔听写报幕官</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      从当前主题随机抽最多 10 个单词，按节奏报读，宝贝在纸本上默写，写完核对或拍照让 AI 批改！
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4 bg-blue-50/70 p-4 rounded-2xl">
                    <div>
                      <div className="text-sm font-bold text-blue-900 mb-2">翻页方式：</div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setAutoNext(true)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold ${
                            autoNext ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                          }`}
                        >
                          ⏱️ 自动计时
                        </button>
                        <button
                          onClick={() => setAutoNext(false)}
                          className={`flex-1 py-2 rounded-xl text-sm font-bold ${
                            !autoNext ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                          }`}
                        >
                          👆 手动切词
                        </button>
                      </div>
                    </div>
                    {autoNext && (
                      <div>
                        <div className="text-sm font-bold text-blue-900 mb-2">每词书写停顿：</div>
                        <div className="flex gap-2">
                          {[8, 10, 14, 18].map((s) => (
                            <button
                              key={s}
                              onClick={() => setDictInterval(s)}
                              className={`flex-1 py-2 rounded-xl text-sm font-bold ${
                                dictInterval === s ? 'bg-amber-500 text-white' : 'bg-white text-slate-600'
                              }`}
                            >
                              {s}秒
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={startWordDictation}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-extrabold shadow-lg flex items-center justify-center gap-2"
                  >
                    <Play className="w-6 h-6 fill-current" />
                    开始本组听写 ({Math.min(10, activeWords.length)} 个词)
                  </button>
                </>
              )}

              {dictRunning && dictQueue[dictIdx] && (
                <div className="text-center py-4 space-y-5 animate-pop">
                  <div className="flex items-center justify-between text-sm font-bold text-blue-800 bg-blue-50 px-4 py-2 rounded-full">
                    <span>第 {dictIdx + 1} / {dictQueue.length} 词</span>
                    {autoNext && <span className="text-amber-600">⏳ {countdown} 秒</span>}
                  </div>
                  <div className="text-6xl">{dictQueue[dictIdx].emoji}</div>
                  <div className="text-xl font-extrabold text-slate-700">{dictQueue[dictIdx].cn}</div>
                  <div className="flex justify-center gap-3">
                    <button
                      onClick={() => playWordAudio(dictQueue[dictIdx].word, false)}
                      className="px-6 py-3.5 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center gap-2 shadow"
                    >
                      <Volume2 className="w-5 h-5" /> 正常再读一遍
                    </button>
                    <button
                      onClick={() => playWordAudio(dictQueue[dictIdx].word, true)}
                      className="px-5 py-3.5 rounded-2xl bg-emerald-500 text-white font-extrabold flex items-center gap-2 shadow"
                    >
                      <Turtle className="w-5 h-5" /> 慢速读
                    </button>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    {autoNext && (
                      <button
                        onClick={() => setDictPaused((p) => !p)}
                        className="px-5 py-3 rounded-2xl bg-slate-100 font-bold text-slate-700 flex items-center gap-1.5"
                      >
                        {dictPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                        {dictPaused ? '继续' : '暂停'}
                      </button>
                    )}
                    <button
                      onClick={nextWordDict}
                      className="px-8 py-3 rounded-2xl bg-indigo-600 text-white font-extrabold shadow"
                    >
                      {dictIdx + 1 >= dictQueue.length ? '完成交卷 🎉' : '下一个词 →'}
                    </button>
                  </div>
                </div>
              )}

              {dictDone && (
                <div className="space-y-4 animate-pop">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div className="font-extrabold text-emerald-900 text-lg">🎉 单词听写完成！</div>
                      <div className="text-xs text-emerald-700">点击写错的单词，关进「🚀 火箭队捣蛋词」下次打飞它们夺回精灵球！</div>
                    </div>
                    <button
                      onClick={() => setDictDone(false)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                    >
                      再听写一次
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {dictQueue.map((w, i) => {
                      const isWrong = wrongWords.includes(w.word.toLowerCase());
                      return (
                        <button
                          key={w.id}
                          onClick={() => {
                            setWrongWords(toggleWrongWord(w.word, !isWrong));
                            playWordAudio(w.word);
                          }}
                          className={`p-3 rounded-2xl border-2 text-center ${
                            isWrong ? 'bg-rose-50 border-rose-400' : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="text-xs text-slate-400">#{i + 1} {w.emoji}</div>
                          <div className="text-xl font-black text-slate-900">{w.word}</div>
                          <div className="text-xs text-slate-600">{w.cn}</div>
                          <div className="text-xs font-bold mt-1">
                            {isWrong ? '🚀 火箭队捣蛋词' : '✅ 拼对啦'}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Photo Grading */}
                  <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="font-bold text-indigo-950 text-sm">📸 拍一下纸本单词，让 AI 老师批改（联网可选）</div>
                      <label className="cursor-pointer px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-sm inline-flex items-center gap-1.5">
                        <Camera className="w-4 h-4" /> 拍照批改
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleWordPhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {photoPreview && <img src={photoPreview} alt="单词听写本" className="max-h-48 rounded-xl" />}
                    {photoLoading && <div className="text-sm font-bold text-indigo-700 animate-pulse">✨ 正在批改中...</div>}
                    {photoFeedback && (
                      <div className="bg-white rounded-xl p-4 text-sm text-slate-800 whitespace-pre-line border border-indigo-100">
                        {photoFeedback}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= 3. 看图点读词卡 ================= */}
          {mode === 'cards' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {activeWords.map((w) => (
                <div
                  key={w.id}
                  onClick={() => playWordAudio(w.word, false)}
                  className="bg-white rounded-3xl p-4 border-2 border-blue-100 hover:border-blue-400 shadow-sm cursor-pointer active:scale-[0.98] transition relative flex flex-col items-center text-center"
                >
                  {w.isCustom && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCustomWord(w.id);
                      }}
                      className="absolute top-2.5 right-2.5 p-1.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50"
                      title="删除自定义词"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <div className="text-5xl mb-2">{w.emoji}</div>
                  <div className="text-2xl font-black text-blue-950">{w.word}</div>
                  <div className="text-sm font-bold text-slate-600">{w.cn}</div>
                  <div className="text-xs text-blue-500 mt-1">{w.phonicsHint}</div>
                  <div className="flex gap-2 mt-3 w-full">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        playWordAudio(w.word, false);
                      }}
                      className="flex-1 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> 读词
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(w.sentence, 'en-US', 0.88);
                      }}
                      className="flex-1 py-1.5 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold"
                    >
                      读例句
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
