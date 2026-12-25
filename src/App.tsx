import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  GitBranch,
  Home,
  MessageCircle,
  Settings,
  Star,
} from 'lucide-react';
import { AdultTab, AppRole, KidTab, WordRootEntry } from './types';
import { KidLettersModule } from './components/kid/KidLettersModule';
import { KidWordsModule } from './components/kid/KidWordsModule';
import { KidPinyinModule } from './components/kid/KidPinyinModule';
import { KidSpeakingModule } from './components/kid/KidSpeakingModule';
import { KidPokemonDex } from './components/kid/KidPokemonDex';
import { MeowthBuddyWidget } from './components/kid/MeowthBuddyWidget';
import { PokeBallIcon, PokemonArtwork } from './components/kid/PokemonArtwork';
import { AdultRootsModule } from './components/adult/AdultRootsModule';
import { AdultSpeakingModule } from './components/adult/AdultSpeakingModule';
import { SettingsPanel } from './components/SettingsPanel';
import { getBuddyStage, getPokemonById, POKEMON_LIST } from './data/pokemon';
import { DEFAULT_WORD_ROOTS } from './data/wordRoots';
import {
  awardStar,
  getAISettings,
  getCurrentTripDay,
  getInitialTripDays,
  getKidName,
  getTrainerState,
  rewardTrainerProgress,
  saveCurrentTripDay,
} from './utils/storage';
import {
  getCachedAudioInfo,
  playAudioClip,
  playSfx,
  precacheAllOfflineAudio,
  speakText,
  stopAllAudio,
  unlockAudioEngine,
} from './utils/audio';

export default function App() {
  const [role, setRole] = useState<AppRole>('home');
  const [kidTab, setKidTab] = useState<KidTab>('letters');
  const [adultTab, setAdultTab] = useState<AdultTab>('roots');

  const [kidName, setKidName] = useState(() => getKidName());
  const [aiSettings, setAISettings] = useState(() => getAISettings());
  const [tripDays, setTripDays] = useState(() => getInitialTripDays());
  const [currentDay, setCurrentDay] = useState(() => getCurrentTripDay());
  const [trainer, setTrainer] = useState(() => getTrainerState());

  // Cross-module bridge: Dad jumps from a Root directly to Speaking activation
  const [speakingRootTarget, setSpeakingRootTarget] = useState<WordRootEntry | null>(null);

  // Toast notification for earned stars & Poké Balls
  const [starToast, setStarToast] = useState<string>('');

  // Quick offline audio status on Home
  const [audioCacheInfo, setAudioCacheInfo] = useState(() => getCachedAudioInfo());
  const [quickCaching, setQuickCaching] = useState(false);
  const [quickProgress, setQuickProgress] = useState(0);
  const [meowthOpenTrigger, setMeowthOpenTrigger] = useState(0);

  const activePartner = getPokemonById(trainer.partnerId);
  const partnerStage = getBuddyStage(trainer.xp);
  const totalBalls = trainer.pokeBalls + trainer.greatBalls;

  const handleEarnStar = (who: 'kid' | 'adult', taskLabel: string) => {
    const next = awardStar(who, taskLabel);
    setTripDays(next);

    if (who === 'kid') {
      const isMajor = taskLabel.includes('通关') || taskLabel.includes('纸笔默写');
      const { next: nextTrainer, earnedBall } = rewardTrainerProgress({
        xp: isMajor ? 20 : 12,
        greatBall: isMajor,
      });
      setTrainer(nextTrainer);

      if (earnedBall) {
        setStarToast(
          `🔴 ${kidName} 获得${isMajor ? '超级球' : '精灵球'}！快去草丛收服宝可梦！`
        );
        setTimeout(() => {
          playAudioClip('ui_poke_ball', {
            fallbackText: '太棒啦，奖励一颗精灵球！',
            fallbackLang: 'zh-CN',
          });
        }, 900);
      } else {
        setStarToast(`⚡ ${kidName} +1⭐ +12XP · ${taskLabel}`);
      }
    } else {
      setStarToast(`👨 爸爸 +1🌟 · ${taskLabel}`);
    }

    setTimeout(() => setStarToast(''), 3800);
  };

  const switchRole = (next: AppRole) => {
    stopAllAudio();
    playSfx('click');
    setRole(next);
  };

  const handleSelectDay = (day: number) => {
    setCurrentDay(day);
    saveCurrentTripDay(day);
    playSfx('click');
  };

  const handleQuickCacheAudio = async () => {
    setQuickCaching(true);
    const res = await precacheAllOfflineAudio((done, total) => {
      setQuickProgress(total ? Math.round((done / total) * 100) : 0);
    });
    setQuickCaching(false);
    if (res.ok) {
      setAudioCacheInfo(getCachedAudioInfo());
      playSfx('fanfare');
    }
  };

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  const totalKidStars = tripDays.reduce((s, d) => s + d.kidStars, 0);
  const totalAdultStars = tripDays.reduce((s, d) => s + d.adultStars, 0);
  const totalRootWords = DEFAULT_WORD_ROOTS.reduce((s, r) => s + r.words.length, 0);
  const todayData = tripDays[currentDay - 1];

  return (
    <div
      className={`min-h-screen overflow-x-hidden transition-colors duration-300 ${
        role === 'kid'
          ? kidTab === 'pinyin'
            ? 'bg-orange-50/70'
            : kidTab === 'speaking'
            ? 'bg-purple-50/60'
            : kidTab === 'pokemon'
            ? 'bg-rose-50/60'
            : 'bg-sky-50/70'
          : 'bg-slate-50'
      }`}
    >
      {/* Floating Star & Poké Ball Celebration Toast */}
      {starToast && (
        <div
          onClick={() => {
            if (starToast.includes('精灵球') || starToast.includes('超级球')) {
              setRole('kid');
              setKidTab('pokemon');
            }
          }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 cursor-pointer bg-amber-400 text-slate-950 font-extrabold px-5 py-3 rounded-full shadow-xl border-2 border-white flex items-center gap-2 animate-pop text-sm sm:text-base max-w-[92vw]"
        >
          <Star className="w-5 h-5 fill-current shrink-0" />
          <span className="truncate">{starToast}</span>
        </div>
      )}

      {/* ==================== HOME SCREEN ==================== */}
      {role === 'home' && (
        <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
          {/* Hero RV Banner */}
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 via-indigo-600 to-amber-500 text-white p-6 sm:p-8 shadow-xl">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-extrabold">
                  🚐 房车十日游 · ⚡ 宝可梦训练家离线伴学舱
                </div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
                  星途伴学 · 亲子英语与拼音
                </h1>
                <p className="text-blue-100 text-sm sm:text-base max-w-xl">
                  陪 {kidName} 边抓宝可梦边练 26 字母、单词默写、零基础汉语拼音与口语；爸爸用词根星图联想背单词！
                </p>
              </div>

              {/* Offline Cache Quick Pill */}
              <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                {audioCacheInfo.count >= 700 && !quickCaching ? (
                  <button
                    onClick={handleQuickCacheAudio}
                    title="点击重新核验并补齐离线资源"
                    className="px-4 py-2 rounded-2xl bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    离线语音与3D包已就绪 ({audioCacheInfo.count}项) · 断网放心出发
                  </button>
                ) : (
                  <button
                    onClick={handleQuickCacheAudio}
                    disabled={quickCaching}
                    className="px-4 py-2.5 rounded-2xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-md transition"
                  >
                    <Download className="w-4 h-4" />
                    {quickCaching
                      ? `正在缓存离线语音与3D包 ${quickProgress}%...`
                      : audioCacheInfo.count > 0
                      ? `有新增台配喵喵语音包！点我一键补齐离线缓存`
                      : '出发前点我：一键缓存离线语音与3D包'}
                  </button>
                )}
                <button
                  onClick={() => {
                    unlockAudioEngine();
                    setMeowthOpenTrigger((n) => n + 1);
                  }}
                  className="px-4 py-2 rounded-2xl bg-white/95 hover:bg-white text-amber-950 font-black text-xs sm:text-sm flex items-center gap-2 shadow-md transition active:scale-95"
                >
                  <img src="./pokemon-3d/52.png" alt="喵喵" className="w-6 h-6 object-contain" />
                  <span>🪙 呼叫 3D 台配喵喵陪读助手</span>
                </button>
                <button
                  onClick={() => {
                    setAdultTab('settings');
                    switchRole('adult');
                  }}
                  className="text-xs text-white/90 hover:text-white underline font-bold flex items-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5" /> AI接口 / 昵称 / iPad离线指南
                </button>
              </div>
            </div>
          </div>

          {/* Two Huge Role Cards */}
          <div className="grid md:grid-cols-2 gap-5">
            {/* Kid Entry with Live Pokémon Partner */}
            <button
              onClick={() => {
                setKidTab('letters');
                switchRole('kid');
              }}
              className="group text-left rounded-[2rem] p-6 sm:p-7 bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 text-white shadow-lg hover:shadow-xl active:scale-[0.99] transition relative overflow-hidden"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="w-20 h-20 rounded-3xl bg-white/25 backdrop-blur flex items-center justify-center shadow-inner">
                  <PokemonArtwork id={activePartner.id} size={74} className="animate-float" />
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="px-3.5 py-1.5 rounded-full bg-amber-300 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-1 shadow">
                    ⭐ {totalKidStars} 星 · 📖 {trainer.caughtIds.length}/{POKEMON_LIST.length}
                  </span>
                  {totalBalls > 0 && (
                    <span className="px-3 py-1 rounded-full bg-rose-500 text-white font-extrabold text-xs flex items-center gap-1 animate-pulse shadow">
                      🔴 有 {totalBalls} 颗精灵球待抓捕！
                    </span>
                  )}
                </div>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black mt-4">
                {kidName}的宝可梦乐园
              </h2>
              <p className="text-sky-100 text-sm mt-1.5">
                3D搭档：{activePartner.nameCn} (Lv.{partnerStage.level}) · 说对英语发技能，对战收服 {POKEMON_LIST.length} 只 3D 宝可梦！
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                {['⚔️ 3D英语对战抓宠', '🪙 台配喵喵陪读', '🏖️ 旅游单词与口语', '🌱 10天零基础拼音'].map((tag) => (
                  <span key={tag} className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-extrabold">
                    {tag}
                  </span>
                ))}
              </div>
            </button>

            {/* Adult Entry */}
            <button
              onClick={() => {
                setAdultTab('roots');
                switchRole('adult');
              }}
              className="group text-left rounded-[2rem] p-6 sm:p-7 bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-white shadow-lg hover:shadow-xl active:scale-[0.99] transition relative overflow-hidden"
            >
              <div className="flex items-start justify-between">
                <div className="w-20 h-20 rounded-3xl bg-white/15 flex items-center justify-center text-4xl">
                  👨
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-emerald-400 text-slate-950 font-black text-sm flex items-center gap-1 shadow">
                  🌟 {totalAdultStars} 颗星
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black mt-4">爸爸的书房</h2>
              <p className="text-slate-300 text-sm mt-1.5">
                {DEFAULT_WORD_ROOTS.length}组高频词根（含旅游探索，{totalRootWords}+衍生词）联想树 · 微故事磨耳朵 · 自驾/景区/亲子实战口语
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                {['🛣️ 旅游探索词根', '🏕️ 6大旅行实战口语', '📖 串联微故事', '🧠 词根实战消消乐'].map((tag) => (
                  <span key={tag} className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-extrabold">
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          </div>

          {/* 10-Day RV Family Gym Map */}
          <div className="bg-white rounded-[2rem] p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  🗺️ 10天房车宝可梦道馆打卡路线图
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  当前停靠：<strong>第 {currentDay} 天营地道馆</strong>（点任意天数可切换；每完成任务点亮星星 + 掉落精灵球！）
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-extrabold">
                <span className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-900">
                  今日{kidName} ⭐ {todayData?.kidStars || 0}
                </span>
                <span className="px-3 py-1.5 rounded-full bg-indigo-100 text-indigo-900">
                  今日爸爸 🌟 {todayData?.adultStars || 0}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {tripDays.map((d) => {
                const isToday = d.day === currentDay;
                const bothDone = d.kidStars > 0 && d.adultStars > 0;
                return (
                  <button
                    key={d.day}
                    onClick={() => handleSelectDay(d.day)}
                    className={`p-2.5 rounded-2xl border-2 text-center transition relative ${
                      isToday
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-105'
                        : bothDone
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-blue-300'
                    }`}
                  >
                    <div className="text-lg leading-none">{isToday ? '🚐' : bothDone ? '🏅' : '⛺'}</div>
                    <div className="text-xs font-black mt-1">Day {d.day}</div>
                    <div className={`text-[10px] font-bold mt-0.5 ${isToday ? 'text-blue-100' : 'text-slate-500'}`}>
                      ⭐{d.kidStars} · 🌟{d.adultStars}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== KID MODE ==================== */}
      {role === 'kid' && (
        <div className="max-w-5xl mx-auto px-3 sm:px-5 pb-10">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 backdrop-blur-md bg-white/90 border-b border-slate-200/70 -mx-3 sm:-mx-5 px-4 py-2.5 mb-4 flex items-center justify-between gap-2">
            <button
              onClick={() => switchRole('home')}
              className="px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-sm flex items-center gap-1.5"
            >
              <Home className="w-4 h-4" /> 首页
            </button>

            <div className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
              <span>⚡ {kidName}训练家</span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                ⭐ {totalKidStars}
              </span>
            </div>

            <button
              onClick={() => switchRole('adult')}
              className="px-3 py-2 rounded-2xl bg-slate-900 text-white text-xs font-bold"
            >
              爸爸端
            </button>
          </header>

          {/* Live Pokémon Partner Companion HUD Bar (Always cheers her on!) */}
          {kidTab !== 'pokemon' && (
            <div
              className={`mb-4 rounded-3xl p-3 sm:px-4 bg-gradient-to-r ${activePartner.bgGradient} border-2 border-amber-300/80 shadow-sm flex items-center justify-between gap-3 flex-wrap`}
            >
              <button
                onClick={() => {
                  playSfx('click');
                  speakText(`${activePartner.nameEn}!`, 'en-US', 0.9);
                }}
                className="flex items-center gap-3 text-left"
              >
                <div className="w-12 h-12 rounded-2xl bg-white/90 flex items-center justify-center shadow-sm shrink-0">
                  <PokemonArtwork id={activePartner.id} size={46} className="animate-float" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <span>{activePartner.evolutionChain[partnerStage.stageIdx]}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-extrabold">
                      Lv.{partnerStage.level}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 font-bold">
                    “{activePartner.cheerCn}”
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  stopAllAudio();
                  playSfx('click');
                  setKidTab('pokemon');
                }}
                className={`px-4 py-2 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition active:scale-95 ${
                  totalBalls > 0
                    ? 'bg-gradient-to-r from-red-500 to-rose-500 text-white animate-pulse'
                    : 'bg-white text-slate-800 border border-amber-300'
                }`}
              >
                <PokeBallIcon kind={trainer.greatBalls > 0 ? 'great' : 'poke'} size={24} />
                {totalBalls > 0
                  ? `⚔️ 去3D对战抓宠！(×${totalBalls}球)`
                  : `⚔️ 3D英语对战 · 图鉴 ${trainer.caughtIds.length}/${POKEMON_LIST.length}`}
              </button>
            </div>
          )}

          {/* 5 Big Tactile Kid Nav Tabs */}
          <nav className="grid grid-cols-5 gap-1.5 sm:gap-2.5 mb-5">
            {[
              { id: 'letters', emoji: '🔤', label: '26字母', activeCls: 'bg-blue-600 text-white shadow-blue-200' },
              { id: 'words', emoji: '⚡', label: '单词默写', activeCls: 'bg-sky-600 text-white shadow-sky-200' },
              { id: 'pinyin', emoji: '🌱', label: '汉语拼音', activeCls: 'bg-orange-500 text-white shadow-orange-200' },
              { id: 'speaking', emoji: '🎤', label: '口语剧场', activeCls: 'bg-purple-600 text-white shadow-purple-200' },
              {
                id: 'pokemon',
                emoji: '⚔️',
                label: '3D对战',
                activeCls: 'bg-rose-500 text-white shadow-rose-200',
              },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  stopAllAudio();
                  playSfx('click');
                  setKidTab(item.id as KidTab);
                }}
                className={`py-2.5 sm:py-3 px-1.5 rounded-2xl font-extrabold text-[11px] sm:text-sm transition flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 shadow-sm ${
                  kidTab === item.id
                    ? `${item.activeCls} shadow-lg scale-[1.03]`
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span className="text-lg sm:text-xl leading-none">{item.emoji}</span>
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Module Body */}
          {kidTab === 'letters' && (
            <KidLettersModule
              aiSettings={aiSettings}
              onEarnStar={(task) => handleEarnStar('kid', task)}
            />
          )}
          {kidTab === 'words' && (
            <KidWordsModule
              aiSettings={aiSettings}
              onEarnStar={(task) => handleEarnStar('kid', task)}
            />
          )}
          {kidTab === 'pinyin' && (
            <KidPinyinModule onEarnStar={(task) => handleEarnStar('kid', task)} />
          )}
          {kidTab === 'speaking' && (
            <KidSpeakingModule
              aiSettings={aiSettings}
              onEarnStar={(task) => handleEarnStar('kid', task)}
            />
          )}
          {kidTab === 'pokemon' && (
            <KidPokemonDex
              trainer={trainer}
              onUpdateTrainer={setTrainer}
              onGoStudy={() => setKidTab('words')}
              onBattleWin={(pokemonName) => handleEarnStar('kid', `英语对战收服 3D ${pokemonName}`)}
            />
          )}
        </div>
      )}

      {/* ==================== ADULT MODE ==================== */}
      {role === 'adult' && (
        <div className="max-w-6xl mx-auto px-3 sm:px-5 pb-10">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 backdrop-blur-md bg-white/90 border-b border-slate-200 -mx-3 sm:-mx-5 px-4 py-3 mb-5 flex items-center justify-between gap-2">
            <button
              onClick={() => switchRole('home')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" /> 返回首页
            </button>

            <div className="font-black text-base sm:text-lg text-slate-900 flex items-center gap-2">
              <span>👨 爸爸的书房</span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800">
                🌟 {totalAdultStars}
              </span>
            </div>

            <button
              onClick={() => switchRole('kid')}
              className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-extrabold"
            >
              去{kidName}乐园
            </button>
          </header>

          {/* Adult Nav Tabs */}
          <nav className="grid grid-cols-3 gap-2.5 mb-5 max-w-2xl">
            {[
              { id: 'roots', label: '词根联想背词', icon: GitBranch },
              { id: 'speaking', label: '口语实战', icon: MessageCircle },
              { id: 'settings', label: 'AI与离线设置', icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    stopAllAudio();
                    playSfx('click');
                    setAdultTab(item.id as AdultTab);
                  }}
                  className={`py-3 px-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
                    adultTab === item.id
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {adultTab === 'roots' && (
            <AdultRootsModule
              aiSettings={aiSettings}
              onEarnStar={(task) => handleEarnStar('adult', task)}
              onJumpToSpeaking={(rootEntry) => {
                setSpeakingRootTarget(rootEntry);
                setAdultTab('speaking');
                playSfx('click');
              }}
            />
          )}
          {adultTab === 'speaking' && (
            <AdultSpeakingModule
              aiSettings={aiSettings}
              initialRootForPractice={speakingRootTarget}
              onEarnStar={(task) => handleEarnStar('adult', task)}
            />
          )}
          {adultTab === 'settings' && (
            <SettingsPanel
              aiSettings={aiSettings}
              onChangeAI={setAISettings}
              kidName={kidName}
              onChangeKidName={setKidName}
            />
          )}
        </div>
      )}

      {/* Always-Ready 3D Taiwan-Dub Meowth Study Buddy (Home & Kid Mode) */}
      {(role === 'home' || role === 'kid') && (
        <MeowthBuddyWidget
          aiSettings={aiSettings}
          kidName={kidName}
          onEarnStar={(task) => handleEarnStar('kid', task)}
          externalOpenTrigger={meowthOpenTrigger}
        />
      )}
    </div>
  );
}
