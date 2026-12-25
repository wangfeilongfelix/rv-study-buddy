import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Lock,
  Mic,
  Play,
  RefreshCw,
  Sparkles,
  Square,
  Swords,
  Turtle,
  Volume2,
} from 'lucide-react';
import {
  BATTLE_SPELLS,
  BattleSpell,
  getBuddyStage,
  getPokemonById,
  matchKidSpeech,
  POKEMON_LIST,
  PokemonSpecies,
} from '../../data/pokemon';
import { playAudioClip, playPokemonAnimeVoice, playSfx, speakText } from '../../utils/audio';
import { PokemonTrainerState, saveTrainerState } from '../../utils/storage';
import { PokeBallIcon, PokemonArtwork } from './PokemonArtwork';
import { Pokemon3DStage } from './Pokemon3DStage';

interface Props {
  trainer: PokemonTrainerState;
  onUpdateTrainer: (next: PokemonTrainerState) => void;
  onGoStudy: () => void;
  onBattleWin?: (pokemonName: string) => void;
}

type DexSubTab = 'battle' | 'dex' | 'partner';
type BattlePhase = 'idle' | 'fighting' | 'ready_catch' | 'throwing' | 'caught';
type GenFilter = '全部' | '朱紫' | '经典';

function pickTwoSpells(excludeIds: string[] = []): [BattleSpell, BattleSpell] {
  const words = BATTLE_SPELLS.filter((s) => s.tier === 1 && !excludeIds.includes(s.id));
  const sentences = BATTLE_SPELLS.filter((s) => s.tier === 2 && !excludeIds.includes(s.id));
  const wPool = words.length ? words : BATTLE_SPELLS.filter((s) => s.tier === 1);
  const sPool = sentences.length ? sentences : BATTLE_SPELLS.filter((s) => s.tier === 2);
  return [
    wPool[Math.floor(Math.random() * wPool.length)],
    sPool[Math.floor(Math.random() * sPool.length)],
  ];
}

export const KidPokemonDex: React.FC<Props> = ({
  trainer,
  onUpdateTrainer,
  onBattleWin,
}) => {
  const [subTab, setSubTab] = useState<DexSubTab>('battle');
  const [genFilter, setGenFilter] = useState<GenFilter>('朱紫');

  // === Battle State ===
  const [phase, setPhase] = useState<BattlePhase>('idle');
  const [enemy, setEnemy] = useState<PokemonSpecies | null>(null);
  const [enemyMaxHp, setEnemyMaxHp] = useState(3);
  const [enemyHp, setEnemyHp] = useState(3);
  const [attackTrigger, setAttackTrigger] = useState(0);

  const [spellPair, setSpellPair] = useState<[BattleSpell, BattleSpell]>(() => pickTwoSpells());
  const [activeSpellIdx, setActiveSpellIdx] = useState<0 | 1>(0);

  // Voice recognition & offline referee fallback
  const [listening, setListening] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [battleFeedback, setBattleFeedback] = useState('');
  const [offlineRefereeMode, setOfflineRefereeMode] = useState(false);
  const [recordingOffline, setRecordingOffline] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);

  // Battle VFX Banner, Anime English Subtitle & Poké Ball
  const [skillBanner, setSkillBanner] = useState<{ text: string; dmg: number } | null>(null);
  const [animeSubtitle, setAnimeSubtitle] = useState<{ en: string; cn: string } | null>(null);
  const [usedBallKind, setUsedBallKind] = useState<'poke' | 'great'>('poke');
  const [catchListening, setCatchListening] = useState(false);

  const playRotomDexVoice = (mon: PokemonSpecies) => {
    playPokemonAnimeVoice(mon.id, 'tap');
    setTimeout(() => {
      playAudioClip(`dex_en_${mon.id}`, {
        fallbackText: `Bzzzt! ${mon.nameEn}! ${mon.englishBio}`,
        fallbackLang: 'en-US',
      });
    }, 380);
  };

  const getAnimeAttackClip = (mon: PokemonSpecies): { id: string; en: string; cn: string } => {
    if (mon.id === 'pikachu') return { id: 'anime_atk_pika', en: 'Yeah! Pikachu, use Thunderbolt!', cn: '太棒了！皮卡丘，使出十万伏特！' };
    if (mon.type === '火') return { id: 'anime_atk_fire', en: 'Way to go! Use Flamethrower! Full power!', cn: '干得好！使出喷射火焰！全力出击！' };
    if (mon.type === '水') return { id: 'anime_atk_water', en: 'Awesome! Use Water Gun! Splash!', cn: '太帅了！使出水枪冲击！' };
    if (mon.type === '草') return { id: 'anime_atk_grass', en: 'Great job! Use Razor Leaf!', cn: '做得好！使出飞叶快刀！' };
    if (mon.type === '妖精' || mon.type === '超能力') return { id: 'anime_atk_fairy', en: 'Sparkle time! Use Magic Star!', cn: '闪耀时刻！使出星光魔法！' };
    if (mon.type === '龙') return { id: 'anime_atk_dragon', en: 'Whoa, super cool! Use Dragon Pulse!', cn: '哇超酷！使出龙之波动！' };
    return { id: 'anime_atk_generic', en: 'You did it! Super effective attack!', cn: '你做到啦！效果拔群的攻击！' };
  };

  // Pokédex & Partner State
  const [inspectMon, setInspectMon] = useState<PokemonSpecies>(getPokemonById(trainer.partnerId));
  const [petHearts, setPetHearts] = useState(false);

  const activePartner = getPokemonById(trainer.partnerId);
  const stage = getBuddyStage(trainer.xp);
  const activeSpell = spellPair[activeSpellIdx];

  const filteredList = useMemo(() => {
    if (genFilter === '全部') return POKEMON_LIST;
    return POKEMON_LIST.filter((p) => p.gen === genFilter);
  }, [genFilter]);

  const playSpellDemo = (spell: BattleSpell, slow = false) => {
    if (spell.audioId) {
      playAudioClip(spell.audioId, {
        rate: slow ? 0.72 : 1.0,
        fallbackText: spell.en,
        fallbackLang: 'en-US',
      });
    } else {
      speakText(spell.en, 'en-US', slow ? 0.72 : 0.9);
    }
  };

  // Start a REAL Three.js 3D Animated Pokémon English Battle!
  const startBattle = (specificTarget?: PokemonSpecies) => {
    let chosen = specificTarget;
    if (!chosen) {
      const uncaught = filteredList.filter((p) => !trainer.caughtIds.includes(p.id));
      const pool =
        uncaught.length > 0
          ? uncaught
          : filteredList.filter((p) => p.id !== trainer.partnerId);
      chosen = pool[Math.floor(Math.random() * pool.length)] || POKEMON_LIST[0];
    }
    const maxHp = chosen.rarity === '传说' ? 4 : 3;
    const nextSpells = pickTwoSpells();
    setEnemy(chosen);
    setEnemyMaxHp(maxHp);
    setEnemyHp(maxHp);
    setSpellPair(nextSpells);
    setActiveSpellIdx(0);
    setHeardText('');
    setBattleFeedback('');
    setRecordedAudioUrl('');
    setPhase('fighting');
    const startIdx = (Math.floor(Math.random() * 3) + 1) as 1 | 2 | 3;
    const startLines: Record<1 | 2 | 3, { en: string; cn: string }> = {
      1: { en: `Whoa! A wild ${chosen.nameEn} appeared! ${activePartner.nameEn}, I choose you!`, cn: `哇！野生${chosen.nameCn}出现了！就决定是你了，${activePartner.nameCn}！` },
      2: { en: `Awesome! A wild ${chosen.nameEn}! Let's battle together!`, cn: `太棒了！遇到野生${chosen.nameCn}！我们并肩作战吧！` },
      3: { en: `Look out! It's battle time! Show your English power!`, cn: `注意啦！对战开始，展现你的英语能量！` },
    };
    setAnimeSubtitle(startLines[startIdx]);
    playPokemonAnimeVoice(chosen.id, 'tap');
    playAudioClip(`anime_start_${startIdx}`, {
      fallbackText: startLines[startIdx].en,
      fallbackLang: 'en-US',
    });
  };

  // Unleash REAL 3D Skill Attack when English speech passes!
  const unleashSkillAttack = (spell: BattleSpell) => {
    if (!enemy || phase !== 'fighting') return;
    const dmg = spell.tier === 2 ? 2 : 1;
    const nextHp = Math.max(0, enemyHp - dmg);

    const atkVoice = getAnimeAttackClip(activePartner);
    setAttackTrigger((n) => n + 1);
    setSkillBanner({
      text: `${activePartner.skillEmoji} ${activePartner.nameCn} 使出【${activePartner.skillNameCn}】！`,
      dmg,
    });
    setAnimeSubtitle({ en: atkVoice.en, cn: atkVoice.cn });
    playSfx('attack');
    playPokemonAnimeVoice(activePartner.id, 'skill');
    playAudioClip(atkVoice.id, { fallbackText: atkVoice.en, fallbackLang: 'en-US' });

    setTimeout(() => {
      setEnemyHp(nextHp);
    }, 420);

    setTimeout(() => {
      setSkillBanner(null);
      setRecordedAudioUrl('');
      setHeardText('');

      if (nextHp <= 0) {
        setPhase('ready_catch');
        setAnimeSubtitle({ en: `Awesome! ${enemy.nameEn} is dizzy! Shout: Go, Poké Ball!`, cn: `太棒了！${enemy.nameCn}头晕啦！快喊：Go, Poké Ball!` });
        setBattleFeedback('💫 对手体力耗尽啦！大声喊出 "Go, Poké ball!" 或点按钮扔出 3D 精灵球捕捉吧！');
        playSfx('fanfare');
        playAudioClip('anime_weaken_1', {
          fallbackText: 'Awesome! It is dizzy now! Shout: Go, Poké Ball!',
          fallbackLang: 'en-US',
        });
      } else {
        const refreshed = pickTwoSpells([spell.id]);
        setSpellPair(refreshed);
        setActiveSpellIdx(0);
        setBattleFeedback(`🔥 太厉害了！命中伤害 -${dmg}！还剩 ${nextHp} 格体力，继续说英语攻击吧！`);
      }
    }, 1250);
  };

  // Live English Speech Recognition to cast skill!
  const handleVoiceCastSkill = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setOfflineRefereeMode(true);
      setBattleFeedback('💡 当前浏览器不支持在线语音识别，已自动切到「房车离线录音裁判模式」：录音大声念完后爸爸点确认即可发技能！');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 3;

      setListening(true);
      setHeardText('');
      setBattleFeedback(`👂 ${activePartner.nameCn}正竖起耳朵听你大声说「${activeSpell.en}」...`);

      rec.onresult = (event: any) => {
        setListening(false);
        const results = event.results?.[0];
        const candidates: string[] = [];
        if (results) {
          for (let i = 0; i < results.length; i++) {
            if (results[i]?.transcript) candidates.push(results[i].transcript);
          }
        }
        const primaryHeard = candidates[0] || '';
        setHeardText(primaryHeard);

        let bestMatched = false;
        for (const cand of candidates) {
          if (matchKidSpeech(cand, activeSpell).matched) {
            bestMatched = true;
            break;
          }
        }

        if (bestMatched) {
          setBattleFeedback(`✅ 听清啦「${primaryHeard}」！发音超级标准，发射真 3D 技能！`);
          unleashSkillAttack(activeSpell);
        } else {
          playSfx('oops');
          setAnimeSubtitle({ en: `Nice try! Listen closely and say "${activeSpell.en}" loud!`, cn: `差一点点！再听示范大声念出「${activeSpell.en}」吧！` });
          setBattleFeedback(
            `刚刚听成了「${primaryHeard || '声音太小啦'}」，没关系！再听一遍慢速示范，大声对着麦克风念「${activeSpell.en}」就可以放招哦！`
          );
          playAudioClip('anime_retry', { fallbackText: 'Nice try! Listen closely and say it loud!', fallbackLang: 'en-US' }).then(() => {
            setTimeout(() => playSpellDemo(activeSpell, true), 250);
          });
        }
      };

      rec.onerror = (ev: any) => {
        setListening(false);
        if (ev?.error === 'network' || ev?.error === 'service-not-allowed') {
          setOfflineRefereeMode(true);
          setBattleFeedback('📡 当前房车无网或语音服务不可用，已切到「离线录音模式」：先点录音大声念出英语，再让爸爸点发招！');
        } else if (ev?.error === 'not-allowed') {
          setBattleFeedback('🎤 请允许浏览器访问麦克风权限（或使用离线录音裁判模式）');
        } else {
          setBattleFeedback(`没听清楚呢，再点一下麦克风大声念「${activeSpell.en}」试试！`);
        }
      };

      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setOfflineRefereeMode(true);
    }
  };

  // Offline Recorder
  const startOfflineRecord = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) recChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(recChunksRef.current, { type: mr.mimeType || 'audio/mp4' });
        setRecordedAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        playSfx('click');
        setBattleFeedback('🎙️ 录好啦！点「听我的声音」听一听，爸爸觉得说对了就点绿色按钮发招！');
      };
      mediaRecRef.current = mr;
      mr.start();
      setRecordingOffline(true);
    } catch {
      setBattleFeedback('🎤 无法开启麦克风，可以直接跟爸爸大声念完后点击下方绿色按钮发技能！');
      setRecordedAudioUrl('dad-verified');
    }
  };

  const stopOfflineRecord = () => {
    if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
      mediaRecRef.current.stop();
    }
    setRecordingOffline(false);
  };

  // Throw 3D Poké Ball inside Three.js Arena!
  const handleThrowCaptureBall = (kind: 'poke' | 'great') => {
    if (!enemy || phase !== 'ready_catch') return;
    setUsedBallKind(kind);
    setPhase('throwing');
    setAnimeSubtitle({ en: 'Go, Poké Ball!', cn: '去吧，精灵球！' });
    playAudioClip('anime_throw', { fallbackText: 'Go, Poké Ball!', fallbackLang: 'en-US' });
    setTimeout(() => playPokemonAnimeVoice(enemy.id, 'catch'), 420);

    setTimeout(() => {
      const nextCaught = trainer.caughtIds.includes(enemy.id)
        ? trainer.caughtIds
        : [...trainer.caughtIds, enemy.id];

      const nextState: PokemonTrainerState = {
        ...trainer,
        caughtIds: nextCaught,
        pokeBalls:
          kind === 'poke' && trainer.pokeBalls > 0
            ? trainer.pokeBalls - 1
            : trainer.pokeBalls,
        greatBalls:
          kind === 'great' && trainer.greatBalls > 0
            ? trainer.greatBalls - 1
            : trainer.greatBalls,
        xp: trainer.xp + 20,
      };
      saveTrainerState(nextState);
      onUpdateTrainer(nextState);
      setPhase('caught');
      playPokemonAnimeVoice(enemy.id, 'lvlup');
      playAudioClip('anime_gotcha', {
        fallbackText: 'Gotcha! You caught a brand new Pokémon! High five!',
        fallbackLang: 'en-US',
      }).then(() => {
        setTimeout(() => playRotomDexVoice(enemy), 400);
      });
      onBattleWin?.(enemy.nameCn);
    }, 1750);
  };

  const handleVoiceCatchShout = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      handleThrowCaptureBall(trainer.greatBalls > 0 ? 'great' : 'poke');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    setCatchListening(true);
    rec.onresult = () => {
      setCatchListening(false);
      handleThrowCaptureBall(trainer.greatBalls > 0 ? 'great' : 'poke');
    };
    rec.onerror = () => {
      setCatchListening(false);
      handleThrowCaptureBall(trainer.greatBalls > 0 ? 'great' : 'poke');
    };
    rec.onend = () => setCatchListening(false);
    rec.start();
  };

  const handleSetPartner = (id: string) => {
    if (!trainer.caughtIds.includes(id)) return;
    const next = { ...trainer, partnerId: id };
    saveTrainerState(next);
    onUpdateTrainer(next);
    const mon = getPokemonById(id);
    playPokemonAnimeVoice(id, 'tap');
    speakText(`${mon.nameEn}! ${mon.skillNameEn}!`, 'en-US', 0.9);
  };

  const hpPercent = Math.round((enemyHp / Math.max(1, enemyMaxHp)) * 100);
  const svCount = POKEMON_LIST.filter((p) => p.gen === '朱紫').length;

  return (
    <div className="space-y-5">
      {/* Top 3D Trainer Header */}
      <div className="bg-gradient-to-r from-red-500 via-rose-500 to-amber-500 text-white rounded-3xl p-4 sm:p-5 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-2xl bg-white/25 backdrop-blur flex items-center justify-center shadow-inner">
            <PokemonArtwork id={activePartner.id} size={62} className="animate-float" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-yellow-200">
              ⚡ NS朱紫 & 全世代 · 会动的真 3D 宝可梦训练家
            </div>
            <div className="text-xl font-black">
              3D 图鉴收集：{trainer.caughtIds.length} / {POKEMON_LIST.length} 只
            </div>
            <div className="text-xs text-rose-100 mt-0.5">
              出战搭档：{activePartner.nameCn} · 绝招：{activePartner.skillEmoji} {activePartner.skillNameCn} (Lv.{stage.level})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="bg-white/20 backdrop-blur rounded-2xl px-3.5 py-2 flex items-center gap-2">
            <PokeBallIcon kind="poke" size={28} />
            <div>
              <div className="text-[10px] text-rose-100 font-bold">精灵球</div>
              <div className="text-lg font-black leading-none">× {trainer.pokeBalls}</div>
            </div>
          </div>
          <div className="bg-white/20 backdrop-blur rounded-2xl px-3.5 py-2 flex items-center gap-2">
            <PokeBallIcon kind="great" size={28} />
            <div>
              <div className="text-[10px] text-rose-100 font-bold">超级球</div>
              <div className="text-lg font-black leading-none">× {trainer.greatBalls}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-2 bg-rose-100/80 p-2 rounded-2xl">
        {[
          { id: 'battle', label: '⚔️ 3D动画对战', desc: '说对英语发技能！' },
          { id: 'dex', label: '📖 40只3D图鉴', desc: `含${svCount}只朱紫萌宠` },
          { id: 'partner', label: '⚡ 3D搭档屋', desc: `Lv.${stage.level} 可360°转` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              playSfx('click');
              setSubTab(t.id as DexSubTab);
            }}
            className={`py-2.5 px-2 rounded-xl font-extrabold text-xs sm:text-sm transition ${
              subTab === t.id
                ? 'bg-rose-500 text-white shadow-md scale-[1.02]'
                : 'bg-white/85 text-rose-950 hover:bg-white'
            }`}
          >
            <div>{t.label}</div>
            <div className={`text-[11px] font-normal ${subTab === t.id ? 'text-rose-100' : 'text-rose-500'}`}>
              {t.desc}
            </div>
          </button>
        ))}
      </div>

      {/* ================= 1. 真 3D WebGL 动画对战捕捉竞技场 ================= */}
      {subTab === 'battle' && (
        <div className="space-y-4">
          {/* IDLE: Live Rotating 3D Partner + Scarlet/Violet & Classic Opponent Picker */}
          {phase === 'idle' && (
            <div className="bg-white rounded-3xl p-4 sm:p-6 border-2 border-emerald-200 shadow-sm space-y-5">
              {/* Live Interactive 3D Showcase of Active Partner */}
              <div className="grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5">
                  <Pokemon3DStage
                    mode="showcase"
                    showcasePokemon={activePartner}
                    onTapShowcase={() => {
                      playPokemonAnimeVoice(activePartner.id, 'tap');
                      speakText(`${activePartner.nameEn}!`, 'en-US', 0.9);
                    }}
                    className="w-full h-[250px] sm:h-[270px] rounded-3xl border-3 border-emerald-200 shadow-inner"
                  />
                </div>
                <div className="md:col-span-7 text-center md:text-left space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
                    🎮 Nintendo Switch 朱紫同款会动的真 3D 模型
                  </div>
                  <h3 className="text-2xl font-black text-emerald-950">
                    ⚔️ 3D 宝可梦英语对战收服！
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    大声说对英语单词或句子 → <strong>3D {activePartner.nameCn} 立刻冲刺发射【{activePartner.skillNameCn}】</strong> → 打空野生宝可梦体力 → 喊出 <strong>"Go, Poké ball!"</strong> 扔出 3D 精灵球收服！
                  </p>
                  <button
                    onClick={() => startBattle()}
                    className="w-full sm:w-auto px-8 py-4 rounded-3xl bg-gradient-to-r from-red-500 via-rose-500 to-amber-500 hover:brightness-105 text-white text-lg font-black shadow-xl active:scale-95 transition inline-flex items-center justify-center gap-2.5"
                  >
                    <Swords className="w-6 h-6" />
                    随机遭遇野生 3D 宝可梦！
                  </button>
                </div>
              </div>

              {/* Filterable 40-Pokémon Challenger Picker (NS 朱紫 vs 经典) */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-xs sm:text-sm font-extrabold text-emerald-900">
                    👇 点任意一只直接进入 3D 英语对战收服：
                  </div>
                  <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-extrabold">
                    {(['朱紫', '经典', '全部'] as GenFilter[]).map((gf) => (
                      <button
                        key={gf}
                        onClick={() => setGenFilter(gf)}
                        className={`px-3 py-1.5 rounded-lg transition ${
                          genFilter === gf ? 'bg-rose-500 text-white shadow' : 'text-slate-600'
                        }`}
                      >
                        {gf === '朱紫' ? `🔥 NS朱紫 (${svCount})` : gf === '经典' ? '⚡ 经典与象棋 (26)' : `全部 (${POKEMON_LIST.length})`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {filteredList
                    .filter((p) => p.id !== trainer.partnerId)
                    .map((target) => {
                      const alreadyCaught = trainer.caughtIds.includes(target.id);
                      return (
                        <button
                          key={target.id}
                          onClick={() => startBattle(target)}
                          className="p-2.5 rounded-2xl bg-slate-50 hover:bg-amber-50 border-2 border-slate-200 hover:border-rose-400 transition active:scale-95 flex flex-col items-center relative"
                        >
                          {target.gen === '朱紫' && (
                            <span className="absolute top-1 left-1 text-[9px] px-1.5 py-0.5 rounded bg-violet-600 text-white font-black">
                              朱紫
                            </span>
                          )}
                          {alreadyCaught && (
                            <span className="absolute top-1 right-1 text-[10px]">✅</span>
                          )}
                          <PokemonArtwork id={target.id} size={58} />
                          <span className="text-xs font-black text-slate-800 mt-1 truncate max-w-full">
                            {target.nameCn}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 truncate max-w-full">
                            {target.nameEn}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE LIVE THREE.JS 3D BATTLE ARENA */}
          {(phase === 'fighting' || phase === 'ready_catch' || phase === 'throwing') && enemy && (
            <div className="space-y-4 animate-pop">
              {/* REAL WEBGL 3D BATTLEFIELD + NINTENDO SWITCH OVERLAY HUD */}
              <div className="relative rounded-[2rem] overflow-hidden border-4 border-emerald-300 shadow-xl">
                <Pokemon3DStage
                  mode="battle"
                  playerPokemon={activePartner}
                  enemyPokemon={enemy}
                  battlePhase={phase}
                  attackTrigger={attackTrigger}
                  ballKind={usedBallKind}
                  className="w-full h-[310px] sm:h-[360px]"
                />

                {/* Top-Left Enemy HP Overlay */}
                <div className="absolute top-3 left-3 z-20 bg-white/90 backdrop-blur rounded-2xl p-2.5 sm:p-3 border-2 border-slate-200 shadow-md min-w-[165px] sm:min-w-[215px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-sm text-slate-900">
                      {enemy.nameCn}
                      <span className="text-[11px] font-bold text-slate-400 ml-1">{enemy.nameEn}</span>
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${enemy.typeColor}`}>
                      {enemy.type}系
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span>
                        {Array.from({ length: enemyMaxHp }).map((_, i) => (
                          <span key={i}>{i < enemyHp ? '❤️' : '🤍'}</span>
                        ))}
                      </span>
                      <span className="text-slate-600">
                        HP {enemyHp}/{enemyMaxHp}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${
                          hpPercent > 50 ? 'bg-emerald-500' : hpPercent > 0 ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${hpPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Top-Right Switch Opponent Button */}
                <button
                  onClick={() => setPhase('idle')}
                  className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur text-slate-700 text-xs font-extrabold shadow hover:bg-white"
                >
                  换个对手
                </button>

                {/* Bottom-Right Player Partner Badge */}
                <div className="absolute bottom-3 right-3 z-20 bg-white/90 backdrop-blur rounded-2xl px-3.5 py-2 border-2 border-amber-300 shadow-md text-right">
                  <div className="font-black text-xs sm:text-sm text-slate-900">
                    {activePartner.nameCn} <span className="text-amber-600">Lv.{stage.level}</span>
                  </div>
                  <div className="text-[11px] font-extrabold text-indigo-700">
                    绝招：{activePartner.skillEmoji} {activePartner.skillNameCn}
                  </div>
                </div>

                {/* Live English Anime Subtitle Bar */}
                {animeSubtitle && (
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 hidden md:block max-w-[44%] bg-slate-900/75 backdrop-blur-md text-white px-4 py-2 rounded-2xl border border-white/20 text-center shadow-lg pointer-events-none">
                    <div className="text-xs font-extrabold text-amber-300 leading-snug">
                      🧢 "{animeSubtitle.en}"
                    </div>
                    <div className="text-[10px] text-slate-200 mt-0.5">{animeSubtitle.cn}</div>
                  </div>
                )}

                {/* Center Dramatic Skill Burst Banner */}
                {skillBanner && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                    <div
                      className={`px-7 py-4 rounded-3xl bg-gradient-to-r ${activePartner.skillEffectColor} text-white font-black text-xl sm:text-2xl shadow-2xl border-4 border-white animate-skill-burst text-center`}
                    >
                      <div>{skillBanner.text}</div>
                      <div className="text-base mt-0.5 text-yellow-100">
                        效果拔群！-{skillBanner.dmg} HP 💥
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ====== PHASE A: FIGHTING — SPEAK ENGLISH TO CAST 3D SKILL! ====== */}
              {phase === 'fighting' && (
                <div className="bg-white rounded-3xl p-4 sm:p-6 border-2 border-amber-200 shadow-sm space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="font-extrabold text-slate-900 text-sm sm:text-base">
                      🗣️ 第 1 步：选一招，听示范后大声说对英语发射 3D 技能！
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          setSpellPair(pickTwoSpells(spellPair.map((s) => s.id)));
                          setHeardText('');
                          setBattleFeedback('');
                          setRecordedAudioUrl('');
                          playSfx('click');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> 换英语题
                      </button>
                      <button
                        onClick={() => setOfflineRefereeMode((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                          offlineRefereeMode
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {offlineRefereeMode ? '📡 当前：房车离线裁判模式' : '🎤 切换离线裁判'}
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {spellPair.map((sp, idx) => {
                      const selected = activeSpellIdx === idx;
                      return (
                        <button
                          key={sp.id}
                          onClick={() => {
                            setActiveSpellIdx(idx as 0 | 1);
                            setHeardText('');
                            setBattleFeedback('');
                            setRecordedAudioUrl('');
                            playSpellDemo(sp, false);
                          }}
                          className={`p-4 rounded-2xl border-3 text-left transition active:scale-[0.99] ${
                            selected
                              ? idx === 0
                                ? 'bg-amber-50 border-amber-400 shadow-md'
                                : 'bg-rose-50 border-rose-400 shadow-md'
                              : 'bg-slate-50 border-slate-200 hover:border-amber-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                                idx === 0
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-rose-500 text-white'
                              }`}
                            >
                              {idx === 0 ? '⚡ 快捷单词技 (-1血)' : '🔥 超级句子绝招 (-2血)'}
                            </span>
                            <span className="text-2xl">{sp.emoji}</span>
                          </div>
                          <div className="text-lg sm:text-xl font-black text-slate-900 mt-2">
                            {sp.en}
                          </div>
                          <div className="text-xs font-bold text-slate-500 mt-0.5">{sp.cn}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-amber-50 rounded-2xl p-4 border border-indigo-200 text-center space-y-3">
                    <div className="flex justify-center flex-wrap gap-2">
                      <button
                        onClick={() => playSpellDemo(activeSpell, false)}
                        className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-sm"
                      >
                        <Volume2 className="w-4 h-4" /> 先听标准示范：{activeSpell.en}
                      </button>
                      <button
                        onClick={() => playSpellDemo(activeSpell, true)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 text-white text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-sm"
                      >
                        <Turtle className="w-4 h-4" /> 小乌龟慢读
                      </button>
                    </div>

                    {!offlineRefereeMode ? (
                      <div className="space-y-2.5">
                        <button
                          onClick={handleVoiceCastSkill}
                          disabled={listening}
                          className={`w-full sm:w-auto px-9 py-4 rounded-3xl text-lg font-black text-white shadow-xl transition active:scale-95 inline-flex items-center justify-center gap-2.5 ${
                            listening
                              ? 'bg-rose-600 animate-pulse'
                              : 'bg-gradient-to-r from-red-500 via-rose-500 to-amber-500 hover:brightness-105'
                          }`}
                        >
                          <Mic className="w-6 h-6" />
                          {listening
                            ? `正在听你念「${activeSpell.en}」...`
                            : `大声说英语！发射【${activePartner.skillNameCn}】`}
                        </button>
                        {heardText && (
                          <div className="text-xs font-bold text-indigo-700">
                            语音识别听到：<span className="bg-white px-2 py-0.5 rounded-lg border">"{heardText}"</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-center gap-2.5">
                        {!recordingOffline ? (
                          <button
                            onClick={startOfflineRecord}
                            className="px-6 py-3.5 rounded-2xl bg-rose-500 text-white font-extrabold text-base flex items-center gap-2 shadow"
                          >
                            <Mic className="w-5 h-5" /> 1. 录音大声念出英语
                          </button>
                        ) : (
                          <button
                            onClick={stopOfflineRecord}
                            className="px-6 py-3.5 rounded-2xl bg-rose-600 text-white font-extrabold text-base flex items-center gap-2 animate-pulse"
                          >
                            <Square className="w-5 h-5 fill-current" /> 念完点这里停止
                          </button>
                        )}

                        {recordedAudioUrl && recordedAudioUrl !== 'dad-verified' && (
                          <button
                            onClick={() => new Audio(recordedAudioUrl).play()}
                            className="px-4 py-3.5 rounded-2xl bg-blue-100 text-blue-800 font-extrabold text-sm flex items-center gap-1"
                          >
                            <Play className="w-4 h-4 fill-current" /> 听我的声音
                          </button>
                        )}

                        {recordedAudioUrl && (
                          <button
                            onClick={() => unleashSkillAttack(activeSpell)}
                            className="px-6 py-3.5 rounded-2xl bg-emerald-600 text-white font-black text-base shadow-lg flex items-center gap-1.5 animate-pop"
                          >
                            ⚡ 2. 爸爸确认说对啦，发射 3D 技能！
                          </button>
                        )}
                      </div>
                    )}

                    {battleFeedback && (
                      <div className="text-xs sm:text-sm font-extrabold text-slate-800 bg-white/90 px-4 py-2 rounded-xl border border-indigo-100">
                        {battleFeedback}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500 bg-slate-100 py-2.5 px-4 rounded-2xl">
                    <Lock className="w-4 h-4 text-slate-400" />
                    3D 精灵球已锁定：再说英语打掉 {enemy.nameCn} 剩下的 {enemyHp} 格体力，就能扔精灵球捕捉啦！
                  </div>
                </div>
              )}

              {/* ====== PHASE B: CAPTURE TIME! ====== */}
              {phase === 'ready_catch' && (
                <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-rose-50 rounded-3xl p-5 sm:p-6 border-3 border-amber-400 shadow-md text-center space-y-4 animate-pop">
                  <div className="text-xl sm:text-2xl font-black text-rose-600">
                    💫 对手冒星星啦！快捕捉 3D {enemy.nameCn}！
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-700">
                    大声喊出 <strong>“Go, Poké ball!”</strong> 自动扔出 3D 精灵球，或直接点击捕捉！
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      onClick={handleVoiceCatchShout}
                      disabled={catchListening}
                      className={`px-7 py-4 rounded-3xl text-lg font-black text-white shadow-xl flex items-center gap-2.5 transition active:scale-95 ${
                        catchListening ? 'bg-rose-600 animate-pulse' : 'bg-gradient-to-r from-red-500 to-rose-500'
                      }`}
                    >
                      <Mic className="w-6 h-6" />
                      {catchListening ? '大声喊 "Go, Poké ball!" ...' : '🎤 喊 "Go, Poké ball!" 捕捉！'}
                    </button>

                    <button
                      onClick={() => handleThrowCaptureBall(trainer.greatBalls > 0 ? 'great' : 'poke')}
                      className="px-7 py-4 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-black shadow-xl active:scale-95 transition flex items-center gap-2.5"
                    >
                      <PokeBallIcon kind={trainer.greatBalls > 0 ? 'great' : 'poke'} size={32} />
                      直接扔出 3D {trainer.greatBalls > 0 ? '超级球' : '精灵球'}！
                    </button>
                  </div>
                </div>
              )}

              {phase === 'throwing' && (
                <div className="bg-white rounded-3xl p-5 border-2 border-rose-200 text-center space-y-2">
                  <div className="text-xl font-black text-rose-600 animate-pulse">
                    🔴 3D 精灵球晃一晃…… 晃两晃…… 晃三晃…… ✨
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ====== PHASE D: CAUGHT CELEBRATION WITH LIVE 3D SHOWCASE! ====== */}
          {phase === 'caught' && enemy && (
            <div className="bg-white rounded-3xl p-5 sm:p-7 border-4 border-amber-400 shadow-lg text-center space-y-4 animate-pop">
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-amber-400 text-slate-950 font-black text-base shadow">
                <Sparkles className="w-5 h-5" /> 叮！成功收服会动的 3D {enemy.nameCn} ({enemy.nameEn})！
              </div>

              <div className="max-w-sm mx-auto">
                <Pokemon3DStage
                  mode="showcase"
                  showcasePokemon={enemy}
                  onTapShowcase={() => {
                    playPokemonAnimeVoice(enemy.id, 'tap');
                    speakText(`${enemy.nameEn}! ${enemy.englishBio}`, 'en-US', 0.88);
                  }}
                  className="w-full h-[250px] rounded-3xl border-3 border-amber-300 shadow-inner"
                />
              </div>

              <div className="bg-amber-50 rounded-2xl p-4 max-w-md mx-auto border border-amber-200 space-y-1.5">
                <div className="font-black text-slate-900">{enemy.englishBio}</div>
                <div className="text-xs text-slate-600">{enemy.englishBioCn}</div>
                <button
                  onClick={() => playRotomDexVoice(enemy)}
                  className="mt-1 text-xs font-extrabold text-blue-600 inline-flex items-center gap-1"
                >
                  <Volume2 className="w-4 h-4" /> 📱 听洛托姆图鉴英文配音
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  onClick={() => {
                    handleSetPartner(enemy.id);
                    setPhase('idle');
                  }}
                  className="px-6 py-3.5 rounded-2xl bg-amber-500 text-white font-extrabold shadow"
                >
                  ⭐ 派 {enemy.nameCn} 下次出战！
                </button>
                <button
                  onClick={() => startBattle()}
                  className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-extrabold shadow"
                >
                  ⚔️ 继续挑战下一只 3D 宝可梦！
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= 2. 40 只真 3D 宝可梦图鉴馆 ================= */}
      {subTab === 'dex' && (
        <div className="space-y-4">
          {/* Live 360° Interactive 3D Showcase Banner */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-amber-300 shadow-sm grid md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5">
              <Pokemon3DStage
                mode="showcase"
                showcasePokemon={inspectMon}
                silhouette={!trainer.caughtIds.includes(inspectMon.id)}
                onTapShowcase={() => {
                  if (trainer.caughtIds.includes(inspectMon.id)) {
                    playRotomDexVoice(inspectMon);
                  }
                }}
                className="w-full h-[240px] rounded-2xl border-2 border-amber-200"
              />
            </div>

            <div className="md:col-span-7 space-y-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold text-slate-400">{inspectMon.dexNo}</span>
                {inspectMon.gen === '朱紫' && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-violet-600 text-white font-extrabold">
                    NS 朱紫
                  </span>
                )}
                <span className="text-2xl font-black text-slate-900">
                  {trainer.caughtIds.includes(inspectMon.id)
                    ? `${inspectMon.nameCn} · ${inspectMon.nameEn}`
                    : '？？？ (未收服)'}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${inspectMon.typeColor}`}>
                  {inspectMon.type}系
                </span>
              </div>

              <div className="text-xs font-extrabold text-indigo-700">
                招牌绝招：{inspectMon.skillEmoji} {inspectMon.skillNameCn} ({inspectMon.skillNameEn})
              </div>
              <div className="text-sm font-bold text-slate-700">{inspectMon.englishBio}</div>
              <div className="text-xs text-slate-500">{inspectMon.englishBioCn}</div>

              <div className="flex flex-wrap gap-2 pt-1">
                {trainer.caughtIds.includes(inspectMon.id) ? (
                  <>
                    <button
                      onClick={() => playRotomDexVoice(inspectMon)}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-extrabold text-sm flex items-center gap-1.5 shadow"
                    >
                      <Volume2 className="w-4 h-4" /> 📱 洛托姆英文配音 & 原声
                    </button>
                    {trainer.partnerId !== inspectMon.id ? (
                      <button
                        onClick={() => handleSetPartner(inspectMon.id)}
                        className="px-4 py-2.5 rounded-xl bg-amber-500 text-white font-extrabold text-sm shadow"
                      >
                        ⭐ 设为出战搭档
                      </button>
                    ) : (
                      <span className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold text-sm flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> 当前出战中
                      </span>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() => {
                      setSubTab('battle');
                      startBattle(inspectMon);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-rose-500 text-white font-extrabold text-sm shadow flex items-center gap-1.5"
                  >
                    <Swords className="w-4 h-4" /> 立即 3D 对战收服它！
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex gap-1.5 bg-rose-100/70 p-1 rounded-xl text-xs font-extrabold">
              {(['全部', '朱紫', '经典'] as GenFilter[]).map((gf) => (
                <button
                  key={gf}
                  onClick={() => setGenFilter(gf)}
                  className={`px-3.5 py-1.5 rounded-lg transition ${
                    genFilter === gf ? 'bg-rose-500 text-white shadow' : 'text-rose-900'
                  }`}
                >
                  {gf === '朱紫' ? `🔥 NS朱紫 (${svCount}只)` : gf === '经典' ? '⚡ 经典与象棋 (26只)' : `全部 (${POKEMON_LIST.length}只)`}
                </button>
              ))}
            </div>
            <div className="text-xs font-bold text-slate-500">点已收服看 360° 3D 模型 · 点剪影直接开战！</div>
          </div>

          {/* 40 Pokémon Thumbnail Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {filteredList.map((p) => {
              const caught = trainer.caughtIds.includes(p.id);
              const isPartner = trainer.partnerId === p.id;
              const isInspecting = inspectMon.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setInspectMon(p);
                    if (caught) {
                      playPokemonAnimeVoice(p.id, 'tap');
                      speakText(p.nameEn, 'en-US', 0.9);
                    } else {
                      playSfx('click');
                    }
                  }}
                  className={`p-3 rounded-3xl border-2 text-center transition relative ${
                    isInspecting ? 'ring-3 ring-rose-400' : ''
                  } ${
                    caught
                      ? `bg-gradient-to-b ${p.bgGradient} border-amber-300 hover:scale-[1.03] shadow-sm`
                      : 'bg-slate-100 border-dashed border-slate-300 hover:border-rose-400'
                  }`}
                >
                  {p.gen === '朱紫' && (
                    <span className="absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded bg-violet-600 text-white font-black z-10">
                      朱紫
                    </span>
                  )}
                  {isPartner && (
                    <span className="absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-white font-extrabold z-10">
                      出战
                    </span>
                  )}
                  <div className="flex justify-center">
                    <PokemonArtwork id={p.id} size={76} silhouette={!caught} />
                  </div>
                  <div className="font-black text-xs sm:text-sm text-slate-900 mt-1 truncate">
                    {caught ? p.nameCn : '？？？'}
                  </div>
                  <div className="text-[10px] font-bold text-slate-500 truncate">
                    {caught ? p.nameEn : '⚔️ 待收服'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 3. 3D 搭档进化屋 ================= */}
      {subTab === 'partner' && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-amber-200 shadow-sm space-y-5 text-center">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-amber-600 uppercase tracking-wider">
              ✨ 会动的 3D 搭档成长进化屋
            </div>
            <h3 className="text-2xl font-black text-slate-900">
              {activePartner.nameCn} · {activePartner.evolutionChain[stage.stageIdx]} ({activePartner.nameEn})
            </h3>
            <p className="text-sm text-slate-600">
              招牌技能：{activePartner.skillEmoji} {activePartner.skillNameCn} · “{activePartner.cheerCn}”
            </p>
          </div>

          <div className="max-w-md mx-auto relative">
            <Pokemon3DStage
              mode="showcase"
              showcasePokemon={activePartner}
              onTapShowcase={() => {
                setPetHearts(true);
                playRotomDexVoice(activePartner);
                setTimeout(() => setPetHearts(false), 900);
              }}
              className="w-full h-[270px] rounded-3xl border-4 border-amber-300 shadow-lg"
            />
            {petHearts && (
              <span className="absolute top-4 right-5 text-4xl animate-pop pointer-events-none">💖</span>
            )}
          </div>

          <div className="text-xs font-bold text-rose-500 flex items-center justify-center gap-1">
            <Heart className="w-4 h-4 fill-current" /> 拖动可以 360° 欣赏 3D {activePartner.nameCn}，点它还会开心跳跃说英语！
          </div>

          {/* Evolution Progress */}
          <div className="max-w-md mx-auto space-y-2">
            <div className="flex justify-between text-xs font-extrabold text-slate-700">
              <span>当前等级：Lv.{stage.level}（总经验 {trainer.xp} XP）</span>
              <span>距离下一级还差 {stage.nextXp} XP</span>
            </div>
            <div className="w-full h-4 bg-amber-100 rounded-full overflow-hidden border border-amber-200">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-300"
                style={{ width: `${stage.progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3">
              {activePartner.evolutionChain.map((evoName, idx) => {
                const unlocked = stage.stageIdx >= idx;
                const reqLv = idx === 0 ? 1 : idx === 1 ? 3 : 5;
                return (
                  <div
                    key={evoName}
                    className={`p-3 rounded-2xl border-2 text-center ${
                      unlocked
                        ? 'bg-amber-50 border-amber-400 text-amber-950 font-extrabold'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <div className="text-xs">Lv.{reqLv} {unlocked ? '✅' : '🔒'}</div>
                    <div className="text-sm font-black mt-0.5">{evoName}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Switch among caught 3D buddies */}
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-500 mb-2">点击已收服的 3D 宝可梦切换出战搭档：</div>
            <div className="flex flex-wrap justify-center gap-2">
              {trainer.caughtIds.map((cid) => {
                const m = getPokemonById(cid);
                const selected = cid === trainer.partnerId;
                return (
                  <button
                    key={cid}
                    onClick={() => handleSetPartner(cid)}
                    className={`px-3 py-2 rounded-2xl border-2 flex items-center gap-2 text-xs font-extrabold transition ${
                      selected
                        ? 'bg-amber-400 border-amber-500 text-slate-950 shadow'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-amber-50'
                    }`}
                  >
                    <PokemonArtwork id={cid} size={32} />
                    {m.nameCn}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
