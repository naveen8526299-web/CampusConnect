import React, { useState } from 'react';
import {
  BellOff,
  BellRing,
  BrainCircuit,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { askGeminiAssistant } from '../../lib/api';
import type { AcademicReminder, CampusQuiz } from '../../types/campus';
import { RichText } from '../ui/RichText';
import { Tilt3DCard } from '../ui/Tilt3DCard';

export const StudyProductivityView: React.FC = () => {
  const {
    reminders,
    addReminder,
    toggleReminder,
    deleteReminder,
    quietHoursEnabled,
    setQuietHoursEnabled,
    quizzes,
    saveQuizResult,
    currentUser,
  } = useCampus();

  const [remTitle, setRemTitle] = useState('');
  const [remCat, setRemCat] = useState<AcademicReminder['category']>('assignment');
  const [remDue, setRemDue] = useState('Dec 4 • 6:00 PM');

  // Active Quiz Runner
  const [activeQuiz, setActiveQuiz] = useState<CampusQuiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  // Gemini Quiz Generator
  const [quizTopic, setQuizTopic] = useState('');
  const [aiQuizText, setAiQuizText] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim()) return;
    addReminder({ title: remTitle.trim(), category: remCat, dueDate: remDue });
    setRemTitle('');
  };

  const handleGenerateAiQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTopic.trim()) return;
    setGenerating(true);
    const res = await askGeminiAssistant({
      mode: 'quiz_generate',
      prompt: `Generate 3 concise multiple-choice practice quiz questions with answers for: ${quizTopic}`,
      context: { userName: currentUser.fullName, department: currentUser.department },
    });
    setAiQuizText(res.reply);
    setGenerating(false);
  };

  const submitQuiz = () => {
    if (!activeQuiz) return;
    const correct = activeQuiz.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    saveQuizResult(activeQuiz.id, `${correct}/${activeQuiz.questions.length}`);
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="glass-3d flex flex-col justify-between gap-4 rounded-3xl p-6 md:flex-row md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-[11px] font-bold text-amber-300">
            <CalendarCheck className="h-3.5 w-3.5" />
            Academic Productivity & Practice
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
            Smart Reminders &amp; Campus Quizzes
          </h1>
          <p className="text-sm text-slate-400">
            Track assignments, hackathon deadlines, quiet notification hours, and practice quizzes.
          </p>
        </div>

        <button
          onClick={() => setQuietHoursEnabled(!quietHoursEnabled)}
          className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition ${
            quietHoursEnabled
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          {quietHoursEnabled ? <BellOff className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
          {quietHoursEnabled ? 'Quiet Hours Active (10 PM – 7 AM)' : 'Enable Quiet Hours'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Reminders Panel */}
        <div className="glass-3d space-y-4 rounded-3xl p-6 lg:col-span-5">
          <h3 className="font-display text-lg font-bold text-white">Academic Deadlines & Alerts</h3>

          <form onSubmit={handleAddReminder} className="space-y-2.5 rounded-2xl bg-white/[0.04] p-3.5">
            <input
              required
              value={remTitle}
              onChange={(e) => setRemTitle(e.target.value)}
              placeholder="New reminder (e.g. OS Lab Viva)"
              className="w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
            />
            <div className="flex gap-2">
              <select
                value={remCat}
                onChange={(e) => setRemCat(e.target.value as AcademicReminder['category'])}
                className="rounded-xl border border-white/10 bg-slate-900 px-2.5 py-2 text-xs text-white"
              >
                <option value="assignment">Assignment</option>
                <option value="project">Project</option>
                <option value="hackathon">Hackathon</option>
                <option value="exam">Exam</option>
                <option value="lab">Lab Record</option>
                <option value="meeting">Team Sync</option>
              </select>
              <input
                value={remDue}
                onChange={(e) => setRemDue(e.target.value)}
                className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                aria-label="Add academic reminder"
                className="ig-btn-gradient rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-xs"
              >
                <button
                  onClick={() => toggleReminder(rem.id)}
                  className="flex flex-1 items-start gap-2.5 text-left"
                >
                  {rem.completed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-400" />
                  )}
                  <div>
                    <p className={`font-semibold text-white ${rem.completed ? 'line-through opacity-55' : ''}`}>
                      {rem.title}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      <span className="uppercase text-cyan-300">{rem.category}</span> • {rem.dueDate}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Delete reminder: ${rem.title}`}
                  onClick={() => deleteReminder(rem.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Smart Quiz Runner & Gemini Quiz Generator */}
        <div className="space-y-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {quizzes.map((qz) => (
              <Tilt3DCard key={qz.id} intensity={5} className="glass-3d flex flex-col justify-between p-5">
                <div>
                  <span className="rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                    {qz.topic}
                  </span>
                  <h4 className="mt-2 font-display text-base font-bold text-white">{qz.title}</h4>
                  <p className="mt-1 text-xs text-slate-400">
                    {qz.questions.length} Questions • {qz.durationMinutes} min
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-300">
                    {qz.lastScore ? `Last: ${qz.lastScore}` : 'Not attempted'}
                  </span>
                  <button
                    onClick={() => {
                      setActiveQuiz(qz);
                      setAnswers({});
                      setSubmitted(false);
                    }}
                    className="ig-btn-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  >
                    Start Quiz
                  </button>
                </div>
              </Tilt3DCard>
            ))}
          </div>

          {/* Interactive Quiz Area */}
          {activeQuiz && (
            <div className="glass-3d space-y-4 rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-lg font-bold text-white">{activeQuiz.title}</h4>
                <button onClick={() => setActiveQuiz(null)} className="text-xs text-slate-400 hover:text-white">
                  Close
                </button>
              </div>

              {activeQuiz.questions.map((q, idx) => (
                <div key={q.id} className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-sm font-semibold text-white">
                    {idx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const picked = answers[q.id] === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      return (
                        <button
                          key={opt}
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                            submitted
                              ? isCorrect
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                : picked
                                ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                                : 'border-white/10 bg-white/5 text-slate-400'
                              : picked
                              ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && <p className="text-[11px] text-cyan-300">Explanation: {q.explanation}</p>}
                </div>
              ))}

              {!submitted && (
                <button
                  onClick={submitQuiz}
                  className="ig-btn-gradient w-full rounded-2xl py-2.5 text-sm font-semibold text-white"
                >
                  Submit Answers & Score
                </button>
              )}
            </div>
          )}

          {/* Gemini Practice Question Generator */}
          <div className="glass-3d space-y-3 rounded-3xl p-5">
            <h4 className="flex items-center gap-2 font-display text-sm font-bold text-white">
              <BrainCircuit className="h-4 w-4 text-cyan-400" />
              Generate Practice Quiz with Gemini AI
            </h4>
            <form onSubmit={handleGenerateAiQuiz} className="flex gap-2">
              <input
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                placeholder="Topic (e.g. C Pointers, Postgres RLS, Neural Networks)"
                className="flex-1 rounded-2xl border border-white/10 bg-slate-900 px-4 py-2 text-xs text-white"
              />
              <button
                type="submit"
                disabled={generating}
                className="ig-btn-gradient flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {generating ? 'Generating...' : 'Generate'}
              </button>
            </form>
            {aiQuizText && (
              <div className="rounded-2xl border border-cyan-500/25 bg-cyan-950/25 p-4">
                <p className="mb-1 text-[10px] font-bold uppercase text-cyan-300">
                  AI-Generated Practice Quiz • Verify with course material
                </p>
                <RichText content={aiQuizText} className="text-xs text-slate-200" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
