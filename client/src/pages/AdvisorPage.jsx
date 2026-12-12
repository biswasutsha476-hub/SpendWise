import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bot,
  Briefcase,
  Lightbulb,
  PiggyBank,
  RefreshCw,
  Scissors,
  Send,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { formatCurrency } from '../utils/format';

const TOPIC_CHIPS = [
  'How can I reduce unnecessary expenses?',
  'Am I on track for my monthly savings target?',
  'Review my current budgets and limits',
  'Suggest income improvement ideas for me',
  'Give me a monthly financial health check',
];

const renderInlineBold = (text) => {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const FormattedAdvisorText = ({ content }) => {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        const bulletMatch = line.match(/^([*\-•]|\d+\.)\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-current opacity-70 shrink-0" />
              <span>{renderInlineBold(bulletMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
};

export const AdvisorPage = () => {
  const { user } = useAuth();
  const [insights, setInsights] = useState(null);
  const [loadingInsights, setLoadingInsights] = useState(true);
  const [error, setError] = useState('');

  // Interactive Advisor Chatbot State
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hello! I am your SpendWise Advisor. Ask me anything about your expenses, budgets, savings targets, or financial goals — my guidance is grounded directly in your real account data.',
    },
  ]);
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  const currency = user?.currency || 'INR';
  const isMidnight = user?.theme === 'midnight';

  const fetchInsights = useCallback(async () => {
    setLoadingInsights(true);
    setError('');
    try {
      const data = await apiRequest('/advisor/insights');
      setInsights(data);
    } catch (err) {
      setError(err.message || 'Unable to load Advisor insights.');
    } finally {
      setLoadingInsights(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? prompt).trim();
    if (!clean || sending) return;

    const nextHistory = [...messages, { role: 'user', content: clean }];
    setMessages(nextHistory);
    if (!textToSend) setPrompt('');
    setSending(true);

    try {
      const res = await apiRequest('/advisor/chat', {
        method: 'POST',
        body: {
          message: clean,
          history: nextHistory.slice(-8),
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          provider: res.provider,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err.message ||
            'Sorry, I could not analyze that right now. Please try again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const surfaceCard = isMidnight
    ? 'bg-[#1a103b]/85 border-violet-300/15 text-white'
    : 'bg-white/90 border-violet-200/70 text-[#171230] shadow-[0_10px_30px_rgba(109,40,217,0.08)]';

  const sectionCards = insights
    ? [
        {
          title: 'Monthly Financial Insights',
          icon: Sparkles,
          color: 'text-[#7c3aed] bg-violet-500/15',
          items: insights.sections.monthlyInsights,
        },
        {
          title: 'Personalized Saving Suggestions',
          icon: PiggyBank,
          color: 'text-emerald-600 bg-emerald-500/15',
          items: insights.sections.savingSuggestions,
        },
        {
          title: 'Reduce Unnecessary Expenses',
          icon: Scissors,
          color: 'text-rose-500 bg-rose-500/15',
          items: insights.sections.expenseReductions,
        },
        {
          title: 'Better Budgeting Suggestions',
          icon: Wallet,
          color: 'text-indigo-600 bg-indigo-500/15',
          items: insights.sections.budgetingSuggestions,
        },
        {
          title: 'Income Improvement Ideas',
          icon: Briefcase,
          color: 'text-amber-600 bg-amber-500/15',
          items: insights.sections.incomeIdeas,
        },
        {
          title: 'Savings Goal Recommendations',
          icon: Target,
          color: 'text-fuchsia-600 bg-fuchsia-500/15',
          items: insights.sections.goalRecommendations,
        },
      ]
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header — strictly titled "Advisor" */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display">Advisor</h1>
            <p className={`text-sm mt-1 ${isMidnight ? 'text-violet-200/80' : 'text-[#655b8a]'}`}>
              Topic-related financial guidance and personalized recommendations powered by your real
              SpendWise data.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchInsights}
            disabled={loadingInsights}
            className="self-start sm:self-auto px-4 py-2 rounded-2xl bg-violet-500/15 hover:bg-violet-500/25 text-[#7c3aed] text-xs sm:text-sm font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loadingInsights ? 'animate-spin' : ''}`} />
            <span>Refresh Analysis</span>
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        )}

        {/* Snapshot Strip */}
        {insights?.snapshot && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
              <p className="text-xs opacity-70">Total Balance</p>
              <p className="text-lg font-extrabold font-display mt-1">
                {formatCurrency(insights.snapshot.totalBalance, currency)}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
              <p className="text-xs opacity-70">{insights.snapshot.period} Income</p>
              <p className="text-lg font-extrabold font-display text-emerald-600 mt-1">
                {formatCurrency(insights.snapshot.monthlyIncome, currency)}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
              <p className="text-xs opacity-70">{insights.snapshot.period} Expenses</p>
              <p className="text-lg font-extrabold font-display text-rose-500 mt-1">
                {formatCurrency(insights.snapshot.monthlyExpenses, currency)}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 ${surfaceCard}`}>
              <p className="text-xs opacity-70">Monthly Savings Target</p>
              <p className="text-lg font-extrabold font-display text-[#7c3aed] mt-1">
                {formatCurrency(insights.snapshot.monthlySavingsTarget, currency)}
              </p>
            </div>
          </div>
        )}

        {/* Main 12-Col Grid: Interactive Chatbot + Personalized Analysis */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Interactive Advisor Chatbot (Left 5 cols) */}
          <div className={`xl:col-span-5 rounded-3xl border flex flex-col h-[580px] overflow-hidden ${surfaceCard}`}>
            <div className="px-5 py-4 bg-gradient-to-r from-[#7c3aed] to-[#5b21b6] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm sm:text-base font-display">Advisor Chat</h2>
                  <p className="text-[11px] text-violet-100/85">
                    Topic-specific guidance from your real MongoDB metrics
                  </p>
                </div>
              </div>
              <Lightbulb className="w-4 h-4 text-amber-300" />
            </div>

            {/* Topic Quick Chips */}
            <div className="px-4 py-2.5 border-b border-violet-200/30 flex gap-2 overflow-x-auto">
              {TOPIC_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => sendMessage(chip)}
                  disabled={sending}
                  className="shrink-0 px-3 py-1 rounded-full bg-violet-500/12 hover:bg-violet-500/22 text-[#7c3aed] text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
                >
                  <span>{chip}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ))}
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white rounded-br-xs'
                        : isMidnight
                        ? 'bg-white/10 text-violet-50 rounded-bl-xs'
                        : 'bg-[#f4f0ff] text-[#1f1742] rounded-bl-xs'
                    }`}
                  >
                    <FormattedAdvisorText content={msg.content} />
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-xs ${
                      isMidnight ? 'bg-white/10 text-violet-200' : 'bg-[#f4f0ff] text-[#5b5182]'
                    }`}
                  >
                    Analyzing your financial data...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3.5 border-t border-violet-200/30 flex items-center gap-2"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask Advisor about budgets, saving, expenses..."
                className={`flex-1 px-4 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 ${
                  isMidnight
                    ? 'bg-[#251852] border-violet-300/25 text-white placeholder-slate-400'
                    : 'bg-white border-violet-200 text-[#171230]'
                }`}
              />
              <button
                type="submit"
                disabled={sending || !prompt.trim()}
                aria-label="Send message to Advisor"
                className="p-2.5 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] text-white shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Real-Data Insights Grid (Right 7 cols) */}
          <div className="xl:col-span-7 space-y-4">
            {insights?.aiSummary && (
              <div className="rounded-3xl bg-gradient-to-r from-[#6d28d9] to-[#4c1d95] text-white p-5 shadow-md">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-200 mb-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Advisor Summary</span>
                </div>
                <p className="text-sm leading-relaxed">{insights.aiSummary}</p>
                {insights.aiTips?.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-violet-100 list-disc list-inside">
                    {insights.aiTips.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {loadingInsights ? (
              <div className={`rounded-3xl border p-10 text-center text-sm opacity-70 ${surfaceCard}`}>
                Loading personalized financial insights...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sectionCards.map((sec) => {
                  const Icon = sec.icon;
                  return (
                    <div key={sec.title} className={`rounded-3xl border p-5 ${surfaceCard}`}>
                      <div className="flex items-center gap-2.5 mb-3">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${sec.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <h3 className="font-bold text-sm font-display">{sec.title}</h3>
                      </div>
                      <ul className="space-y-2 text-xs sm:text-[13px] leading-relaxed opacity-90">
                        {sec.items.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7c3aed] mt-1.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};
