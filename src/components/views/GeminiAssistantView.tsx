import React, { useState } from 'react';
import { Bot, Code2, FileText, GraduationCap, Lightbulb, Send, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import { RichText } from '../ui/RichText';

interface ChatTurn {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  model?: string;
  privacyNotice?: string;
}

const MODES = [
  { id: 'doubt', label: 'Academic Doubt', icon: GraduationCap, sample: 'Explain backpropagation and vanishing gradients simply with an example.' },
  { id: 'code', label: 'Code & Debug', icon: Code2, sample: 'How do I structure a clean React + Supabase RLS query for student profiles?' },
  { id: 'hackathon', label: 'Hackathon Idea', icon: Lightbulb, sample: 'Evaluate our AI healthcare triage wearable idea for a 48-hour hackathon.' },
  { id: 'study_plan', label: 'Study Planner', icon: FileText, sample: 'Build a 5-day study plan for Deep Learning and Computer Networks finals.' },
  { id: 'resume', label: 'Portfolio & Resume', icon: Sparkles, sample: 'How can I quantify my CampusVerse hackathon projects on my resume?' },
  { id: 'teammate_match', label: 'Teammate Finder', icon: Users, sample: 'What roles do I need for an AI + IoT smart campus energy project?' },
];

export const GeminiAssistantView: React.FC = () => {
  const { currentUser, activeCollege } = useCampus();
  const [mode, setMode] = useState<string>('doubt');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: `Hi ${currentUser.fullName.split(' ')[0]}! I'm your **Gemini Campus Assistant** for **${activeCollege.shortName}**.\nPick a capability mode above or ask anything about coursework, code, hackathons, resumes, or campus notices.`,
      model: 'gemini-4-hydrogen',
      privacyNotice: 'AI-generated assistant • Institutional data stays isolated and private.',
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    if (!promptText.trim() || loading) return;
    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: promptText.trim(),
    };
    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setLoading(true);

    const res = await askGeminiAssistant({
      prompt: promptText.trim(),
      mode,
      previousInteractionId: interactionId,
      context: {
        collegeName: activeCollege.name,
        department: currentUser.department,
        userName: currentUser.fullName,
      },
    });

    if (res.interactionId) {
      setInteractionId(res.interactionId);
    }

    setTurns((prev) => [
      ...prev,
      {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: res.reply,
        model: res.model,
        privacyNotice: res.privacyNotice,
      },
    ]);
    setLoading(false);
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-5xl flex-col overflow-hidden rounded-3xl glass-3d">
      {/* Top Header */}
      <div className="border-b border-white/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="ig-btn-gradient flex h-11 w-11 items-center justify-center rounded-2xl shadow-lg">
              <Bot className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-display text-lg font-extrabold text-white">
                Gemini AI Campus Assistant
              </h1>
              <p className="text-xs text-slate-400">
                Secure server-side Gemini integration • Multi-turn contextual reasoning
              </p>
            </div>
          </div>

          <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            AI-Labeled & Privacy Guarded
          </span>
        </div>

        {/* Mode Selector Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'ig-btn-gradient text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Conversation */}
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`flex flex-col ${turn.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-3xl px-5 py-3.5 text-sm leading-relaxed ${
                turn.sender === 'user'
                  ? 'ig-btn-gradient text-white rounded-br-sm'
                  : 'border border-white/10 bg-white/[0.06] text-slate-100 rounded-bl-sm'
              }`}
            >
              {turn.sender === 'ai' && (
                <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  <Sparkles className="h-3 w-3" />
                  AI-Generated • {turn.model}
                </div>
              )}
              <RichText content={turn.text} />
              {turn.privacyNotice && (
                <p className="mt-2 border-t border-white/10 pt-1.5 text-[10px] text-slate-400">
                  {turn.privacyNotice}
                </p>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-cyan-300">
            <Sparkles className="h-4 w-4 animate-spin" />
            Gemini 4 Hydrogen is thinking...
          </div>
        )}
      </div>

      {/* Quick Prompt Suggestion + Input */}
      <div className="border-t border-white/10 p-4">
        <div className="mb-2.5 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-[11px] font-semibold text-slate-400">Try prompt:</span>
          {MODES.filter((m) => m.id === mode).map((m) => (
            <button
              key={m.id}
              onClick={() => sendPrompt(m.sample)}
              className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-cyan-300 hover:bg-white/10"
            >
              “{m.sample}”
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Gemini about academics, code, hackathons, resumes, or campus planning..."
            className="flex-1 rounded-full border border-white/10 bg-slate-900/80 px-5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            aria-label="Send prompt to Gemini AI"
            className="ig-btn-gradient flex h-11 w-11 items-center justify-center rounded-full text-white disabled:opacity-50"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
