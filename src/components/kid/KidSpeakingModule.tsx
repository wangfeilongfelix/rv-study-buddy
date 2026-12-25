import React, { useRef, useState } from 'react';
import { Mic, Play, Send, Sparkles, Square, Turtle, Volume2 } from 'lucide-react';
import { SPEAKING_SCENARIOS } from '../../data/speaking';
import { AISettings, SpeakingScenario } from '../../types';
import { playAudioClip, playSfx, speakText } from '../../utils/audio';
import { chatWithAI, ChatMessage } from '../../utils/ai';

interface Props {
  aiSettings: AISettings;
  onEarnStar: (taskLabel: string) => void;
}

export const KidSpeakingModule: React.FC<Props> = ({ aiSettings, onEarnStar }) => {
  const kidScenarios = SPEAKING_SCENARIOS.filter((s) => s.audience === 'kid');
  const [selected, setSelected] = useState<SpeakingScenario>(kidScenarios[0]);
  const [mode, setMode] = useState<'offline' | 'ai'>('offline');

  // Offline recorder state (works 100% offline in RV on HTTPS!)
  const [recordingTurnIdx, setRecordingTurnIdx] = useState<number | null>(null);
  const [recordedUrls, setRecordedUrls] = useState<Record<string, string>>({});
  const [recordError, setRecordError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Online AI Chat state
  const [aiMessages, setAiMessages] = useState<{ role: 'ai' | 'user'; text: string }[]>([]);
  const [userInput, setUserInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [listening, setListening] = useState(false);

  const playTurnAudio = (audioId: string | undefined, text: string, slow = false) => {
    if (audioId) {
      playAudioClip(audioId, {
        rate: slow ? 0.74 : 1.0,
        fallbackText: text,
        fallbackLang: 'en-US',
      });
    } else {
      speakText(text, 'en-US', slow ? 0.72 : 0.9);
    }
  };

  const startRecording = async (turnIdx: number) => {
    setRecordError('');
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
        const key = `${selected.id}-${turnIdx}`;
        setRecordedUrls((prev) => ({ ...prev, [key]: url }));
        stream.getTracks().forEach((t) => t.stop());
        playSfx('success');
        playAudioClip('ui_great', { fallbackText: '哇，说得真棒！', fallbackLang: 'zh-CN' });
        onEarnStar(`英语口语跟读：${selected.title}`);
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecordingTurnIdx(turnIdx);
      playSfx('click');
    } catch {
      setRecordError('请在浏览器弹框中允许使用麦克风（需要 HTTPS 网址才能在 iPad 上录音哦）');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecordingTurnIdx(null);
  };

  const playRecordedClip = (url: string) => {
    const audio = new Audio(url);
    audio.play().catch(() => {});
  };

  // --- Online AI Live Roleplay ---
  const initAIChat = async (scenario: SpeakingScenario) => {
    const firstAi = scenario.turns[0];
    setAiMessages([{ role: 'ai', text: `${firstAi.en}\n(${firstAi.cn})` }]);
    playTurnAudio(firstAi.audioId, firstAi.en, false);
  };

  const handleSendAI = async (textToSend?: string) => {
    const text = (textToSend ?? userInput).trim();
    if (!text) return;
    setUserInput('');
    const nextMsgs = [...aiMessages, { role: 'user' as const, text }];
    setAiMessages(nextMsgs);
    setAiLoading(true);
    try {
      const apiMsgs: ChatMessage[] = [
        { role: 'system', content: selected.aiSystemPrompt },
        ...nextMsgs.map((m) => ({
          role: (m.role === 'ai' ? 'assistant' : 'user') as 'assistant' | 'user',
          content: m.text,
        })),
      ];
      const reply = await chatWithAI(aiSettings, apiMsgs);
      setAiMessages((prev) => [...prev, { role: 'ai', text: reply }]);
      // Speak the English part cleanly
      const englishOnly = reply.replace(/[\(（][\s\S]*?[\)）]/g, '').trim();
      speakText(englishOnly || reply, 'en-US', 0.85);
      onEarnStar(`AI英语口语对话：${selected.title}`);
    } catch (err: any) {
      setAiMessages((prev) => [
        ...prev,
        { role: 'ai', text: `⚠️ ${err?.message || '连接失败，可以先切换回“离线情景跟读”继续练习！'}` },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setRecordError('当前浏览器不支持实时语音转文字，你可以直接点击下方快捷短语或手动输入，或者在离线模式使用录音对比！');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setListening(false);
      if (transcript) handleSendAI(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-5">
      {/* Scenario Carousel */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
        {kidScenarios.map((sc) => (
          <button
            key={sc.id}
            onClick={() => {
              playSfx('click');
              setSelected(sc);
              if (mode === 'ai') initAIChat(sc);
            }}
            className={`px-4 py-3 rounded-2xl shrink-0 text-left transition border-2 ${
              selected.id === sc.id
                ? `bg-gradient-to-r ${sc.color} text-white border-transparent shadow-md scale-[1.02]`
                : 'bg-white text-slate-800 border-purple-100 hover:border-purple-300'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <span className="text-xl">{sc.emoji}</span>
              <span>{sc.title}</span>
            </div>
            <div className={`text-xs mt-0.5 ${selected.id === sc.id ? 'text-white/85' : 'text-slate-400'}`}>
              {sc.tag} · {sc.subtitle}
            </div>
          </button>
        ))}
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2 bg-purple-100/70 p-2 rounded-2xl">
        <button
          onClick={() => setMode('offline')}
          className={`py-3 rounded-xl font-extrabold text-sm sm:text-base transition ${
            mode === 'offline' ? 'bg-purple-600 text-white shadow' : 'bg-white/80 text-purple-900'
          }`}
        >
          🎭 离线情景跟读（断网畅玩）
        </button>
        <button
          onClick={() => {
            setMode('ai');
            if (aiMessages.length === 0) initAIChat(selected);
          }}
          className={`py-3 rounded-xl font-extrabold text-sm sm:text-base transition ${
            mode === 'ai' ? 'bg-purple-600 text-white shadow' : 'bg-white/80 text-purple-900'
          }`}
        >
          🤖 AI 外教自由聊（联网）
        </button>
      </div>

      {recordError && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold px-4 py-3 rounded-2xl">
          ⚠️ {recordError}
        </div>
      )}

      {/* ================= 离线情景跟读 ================= */}
      {mode === 'offline' && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 border-2 border-purple-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-purple-50">
            <div>
              <h3 className="text-lg font-extrabold text-purple-950">
                {selected.emoji} {selected.title}
              </h3>
              <p className="text-xs text-slate-500">先点蓝气泡听小伙伴提问，再点「录音跟读」录下宝贝的声音对比听！</p>
            </div>
          </div>

          <div className="space-y-4">
            {selected.turns.map((turn, idx) => {
              const recKey = `${selected.id}-${idx}`;
              const recUrl = recordedUrls[recKey];
              const isRec = recordingTurnIdx === idx;

              if (turn.speaker === 'ai') {
                return (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-purple-100 flex items-center justify-center text-2xl shrink-0">
                      {selected.emoji}
                    </div>
                    <div className="bg-purple-50 border border-purple-200 rounded-3xl rounded-tl-md p-4 max-w-[85%] space-y-2">
                      <div className="text-base sm:text-lg font-extrabold text-purple-950">{turn.en}</div>
                      <div className="text-xs sm:text-sm text-purple-700">{turn.cn}</div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => playTurnAudio(turn.audioId, turn.en, false)}
                          className="px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> 播放
                        </button>
                        <button
                          onClick={() => playTurnAudio(turn.audioId, turn.en, true)}
                          className="px-3 py-1.5 rounded-xl bg-white text-purple-700 border border-purple-200 text-xs font-bold flex items-center gap-1"
                        >
                          <Turtle className="w-3.5 h-3.5" /> 慢速
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={idx} className="flex items-start justify-end gap-3">
                  <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-3xl rounded-tr-md p-4 max-w-[88%] space-y-2">
                    <div className="text-xs font-extrabold text-amber-700">👧 轮到宝贝大声说：</div>
                    <div className="text-base sm:text-lg font-black text-slate-900">{turn.en}</div>
                    <div className="text-xs sm:text-sm text-slate-600">{turn.cn}</div>
                    {turn.tip && (
                      <div className="text-xs bg-white/80 text-amber-800 px-3 py-1 rounded-xl font-medium">
                        💡 {turn.tip}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        onClick={() => playTurnAudio(turn.audioId, turn.en, false)}
                        className="px-3.5 py-2 rounded-xl bg-amber-500 text-white text-xs font-extrabold flex items-center gap-1"
                      >
                        <Volume2 className="w-4 h-4" /> 听示范
                      </button>
                      <button
                        onClick={() => playTurnAudio(turn.audioId, turn.en, true)}
                        className="px-3 py-2 rounded-xl bg-white text-amber-800 border border-amber-300 text-xs font-bold flex items-center gap-1"
                      >
                        <Turtle className="w-4 h-4" /> 慢读
                      </button>
                      {!isRec ? (
                        <button
                          onClick={() => startRecording(idx)}
                          className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow active:scale-95"
                        >
                          <Mic className="w-4 h-4" /> 录音跟读
                        </button>
                      ) : (
                        <button
                          onClick={stopRecording}
                          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1.5 animate-pulse"
                        >
                          <Square className="w-4 h-4 fill-current" /> 录完点这里停止
                        </button>
                      )}
                      {recUrl && (
                        <button
                          onClick={() => playRecordedClip(recUrl)}
                          className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1"
                        >
                          <Play className="w-4 h-4 fill-current" /> 听我的声音
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-amber-100 flex items-center justify-center text-2xl shrink-0">
                    👧
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= AI 外教自由对话 ================= */}
      {mode === 'ai' && (
        <div className="bg-white rounded-3xl p-4 sm:p-6 border-2 border-purple-100 shadow-sm space-y-4">
          {!aiSettings.apiKey.trim() && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 text-xs sm:text-sm text-amber-900">
              🔑 当前尚未设置 AI API Key。请前往「爸爸书房 → AI与设置」填入 Key 后即可开启自由对话；无网或未填 Key 时，上面的<strong>「离线情景跟读」</strong>可以完整使用！
            </div>
          )}

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {aiMessages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`rounded-2xl px-4 py-3 max-w-[85%] text-sm sm:text-base whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-purple-600 text-white font-bold'
                      : 'bg-purple-50 text-purple-950 border border-purple-200'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.role === 'ai' && (
                    <button
                      onClick={() => speakText(m.text.replace(/[\(（][\s\S]*?[\)）]/g, ''), 'en-US', 0.85)}
                      className="mt-2 text-xs text-purple-700 font-bold inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> 再念一遍
                    </button>
                  )}
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="text-xs font-bold text-purple-600 animate-pulse flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> AI 小伙伴正在想回复...
              </div>
            )}
          </div>

          {/* Quick kid starter chips */}
          <div className="flex flex-wrap gap-1.5">
            {selected.turns
              .filter((t) => t.speaker === 'user')
              .map((t, i) => (
                <button
                  key={i}
                  onClick={() => handleSendAI(t.en)}
                  className="px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold border border-purple-200"
                >
                  💬 {t.en}
                </button>
              ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={startVoiceInput}
              className={`px-4 py-3 rounded-2xl font-extrabold text-sm flex items-center gap-1.5 shrink-0 ${
                listening ? 'bg-rose-500 text-white animate-pulse' : 'bg-rose-100 text-rose-700'
              }`}
            >
              <Mic className="w-5 h-5" /> {listening ? '正在听...' : '语音说'}
            </button>
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendAI()}
              placeholder="输入英语或点击左边的语音说..."
              className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm"
            />
            <button
              onClick={() => handleSendAI()}
              disabled={aiLoading}
              className="px-5 py-3 rounded-2xl bg-purple-600 text-white font-bold flex items-center gap-1"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
