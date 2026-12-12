import { env } from '../config/env.js';
import { getDashboardSummary } from './financeService.js';

const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'C$',
  AUD: 'A$',
};

const fmt = (amount, currency = 'INR') => {
  const sym = CURRENCY_SYMBOLS[currency] || '₹';
  const val = Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  return `${sym}${val}`;
};

export const buildFinancialContext = async (user) => {
  const now = new Date();
  const summary = await getDashboardSummary(user, {
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear(),
  });

  const currency = user.currency || 'INR';
  return {
    currency,
    profile: {
      fullName: user.fullName,
      educationLevel: user.educationLevel || 'Not specified',
      schoolName: user.schoolName || 'Not specified',
      courseDepartment: user.courseDepartment || 'Not specified',
      monthlyIncomeBaseline: Number(user.monthlyIncome || 0),
      incomeSource: user.incomeSource || 'Not specified',
      familySupport: Number(user.familySupport || 0),
      initialSavings: Number(user.initialSavings || 0),
      monthlySavingsTarget: Number(user.monthlySavingsTarget || 0),
      savingsGoal: user.savingsGoal || 'Not specified',
      targetAmount: Number(user.targetAmount || 0),
      targetDate: user.targetDate ? new Date(user.targetDate).toISOString().slice(0, 10) : 'Not specified',
    },
    summary,
  };
};

export const buildRuleBasedInsights = (ctx) => {
  const { currency, profile, summary } = ctx;
  const { kpis, spendingByCategory, overallBudget, categoryBudgets, hasAnyTransactions } = summary;

  const suggestions = [];
  const expenseReductions = [];
  const budgetingTips = [];
  const incomeIdeas = [];
  const goalRecommendations = [];
  const monthlyInsights = [];

  if (!hasAnyTransactions) {
    monthlyInsights.push(
      `No transactions recorded yet for ${summary.period.label}. Add your first income or expense transaction so SpendWise can track live cash flow.`
    );
    suggestions.push(
      `You have ${fmt(profile.initialSavings, currency)} in initial savings and a monthly savings target of ${fmt(
        kpis.monthlySavingsTarget,
        currency
      )}. Log daily expenses to measure how close you are each week.`
    );
  } else {
    monthlyInsights.push(
      `In ${summary.period.label}, your recorded income is ${fmt(kpis.monthlyIncome, currency)}, expenses are ${fmt(
        kpis.monthlyExpenses,
        currency
      )}, and net monthly savings stand at ${fmt(kpis.monthlySavings, currency)}.`
    );

    if (kpis.monthlySavings < 0) {
      suggestions.push(
        `Your expenses exceeded income by ${fmt(Math.abs(kpis.monthlySavings), currency)} this month. Prioritize cutting discretionary categories until monthly cash flow turns positive.`
      );
    } else if (kpis.monthlySavingsTarget > 0 && kpis.monthlySavings >= kpis.monthlySavingsTarget) {
      suggestions.push(
        `Great discipline! You achieved ${kpis.savingsProgressPercent}% of your ${fmt(
          kpis.monthlySavingsTarget,
          currency
        )} monthly savings target.`
      );
    } else if (kpis.monthlySavingsTarget > 0) {
      suggestions.push(
        `You are ${fmt(kpis.savingsRemaining, currency)} away from your ${fmt(
          kpis.monthlySavingsTarget,
          currency
        )} monthly savings target (${kpis.savingsProgressPercent}% complete).`
      );
    }
  }

  // Expense reduction based on real top category
  if (spendingByCategory.length > 0) {
    const top = spendingByCategory[0];
    const save15 = Math.round(top.amount * 0.15);
    expenseReductions.push(
      `Your highest spending category this month is ${top.category} at ${fmt(top.amount, currency)} (${
        top.percentage
      }% of expenses). Trimming ${top.category} by 15% would save ${fmt(save15, currency)}/month.`
    );
    if (spendingByCategory.length > 1) {
      const second = spendingByCategory[1];
      expenseReductions.push(
        `Second-largest expense is ${second.category} (${fmt(second.amount, currency)}, ${
          second.percentage
        }%). Review small recurring purchases in this category.`
      );
    }
  } else {
    expenseReductions.push(
      'Once you record expenses across categories like Food, Travel, and Shopping, SpendWise will highlight your highest-spend areas automatically.'
    );
  }

  // Budgeting suggestions from actual budgets
  if (!overallBudget && categoryBudgets.length === 0) {
    const suggestedLimit = Math.round(
      (profile.monthlyIncomeBaseline || kpis.monthlyIncome || 10000) * 0.7
    );
    budgetingTips.push(
      `You have not created a budget for ${summary.period.label} yet. Consider setting an Overall monthly budget around ${fmt(
        Math.max(1000, suggestedLimit),
        currency
      )} to protect your savings target.`
    );
  } else {
    const exceeded = [overallBudget, ...categoryBudgets].filter((b) => b && b.status === 'exceeded');
    const warning = [overallBudget, ...categoryBudgets].filter((b) => b && b.status === 'warning');

    if (exceeded.length > 0) {
      budgetingTips.push(
        `Exceeded budgets: ${exceeded
          .map((b) => `${b.category} (${fmt(b.spent, currency)}/${fmt(b.limitAmount, currency)})`)
          .join(', ')}. Pause non-essential spending in these categories.`
      );
    }
    if (warning.length > 0) {
      budgetingTips.push(
        `Approaching limit: ${warning
          .map((b) => `${b.category} at ${b.percent}%`)
          .join(', ')}. Keep remaining spend paced for the rest of the month.`
      );
    }
    if (exceeded.length === 0 && warning.length === 0) {
      budgetingTips.push(
        `All configured budgets for ${summary.period.label} are currently within healthy thresholds.`
      );
    }
  }

  // Income improvement tailored to student/education & income source profile
  if (profile.courseDepartment && profile.courseDepartment !== 'Not specified') {
    incomeIdeas.push(
      `Leverage your ${profile.courseDepartment} (${profile.educationLevel}) background for part-time freelance projects, paid internships, or peer tutoring to supplement your ${profile.incomeSource} income.`
    );
  } else {
    incomeIdeas.push(
      `Diversify beyond ${profile.incomeSource || 'your primary income'} with skill-based freelancing, weekend tutoring, or paid internships to grow monthly surplus.`
    );
  }
  if (profile.monthlyIncomeBaseline > 0 && kpis.monthlyIncome < profile.monthlyIncomeBaseline && hasAnyTransactions) {
    incomeIdeas.push(
      `Recorded income this month (${fmt(kpis.monthlyIncome, currency)}) is below your profile baseline (${fmt(
        profile.monthlyIncomeBaseline,
        currency
      )}). Verify if any income entry is yet to be logged.`
    );
  }

  // Goal recommendation using real targetAmount, targetDate & totalSavings
  if (profile.targetAmount > 0) {
    const gap = Math.max(0, profile.targetAmount - kpis.totalSavings);
    if (gap === 0) {
      goalRecommendations.push(
        `Congratulations! Your current savings (${fmt(kpis.totalSavings, currency)}) already cover your "${profile.savingsGoal}" goal (${fmt(
          profile.targetAmount,
          currency
        )}).`
      );
    } else {
      let timelineNote = `You need ${fmt(gap, currency)} more to reach "${profile.savingsGoal}" (${fmt(
        profile.targetAmount,
        currency
      )}).`;
      if (profile.targetDate !== 'Not specified') {
        const msLeft = new Date(profile.targetDate).getTime() - Date.now();
        const monthsLeft = Math.max(1, Math.ceil(msLeft / (1000 * 60 * 60 * 24 * 30)));
        const requiredPerMonth = Math.ceil(gap / monthsLeft);
        timelineNote += ` With target date ${profile.targetDate} (~${monthsLeft} month(s) away), aim to save roughly ${fmt(
          requiredPerMonth,
          currency
        )}/month.`;
      } else if (kpis.monthlySavingsTarget > 0) {
        const estMonths = Math.ceil(gap / kpis.monthlySavingsTarget);
        timelineNote += ` At your ${fmt(kpis.monthlySavingsTarget, currency)}/month target, you can reach it in ~${estMonths} month(s).`;
      }
      goalRecommendations.push(timelineNote);
    }
  } else {
    goalRecommendations.push(
      'Set a clear Savings Goal and Target Amount in your Profile to track automated timeline projections.'
    );
  }

  return {
    source: 'rule-based',
    generatedAt: new Date().toISOString(),
    snapshot: {
      period: summary.period.label,
      totalBalance: kpis.totalBalance,
      monthlyIncome: kpis.monthlyIncome,
      monthlyExpenses: kpis.monthlyExpenses,
      monthlySavings: kpis.monthlySavings,
      monthlySavingsTarget: kpis.monthlySavingsTarget,
      topCategory: spendingByCategory[0] || null,
      goalProgressPercent: kpis.goalProgressPercent,
    },
    sections: {
      savingSuggestions: suggestions,
      expenseReductions,
      budgetingSuggestions: budgetingTips,
      incomeIdeas,
      goalRecommendations,
      monthlyInsights,
    },
  };
};

const callOpenRouter = async ({ messages, temperature = 0.4, maxTokens = 700 }) => {
  if (!env.openrouterApiKey) return null;

  const candidateModels = Array.from(
    new Set([env.openrouterModel || 'google/gemini-2.5-flash-lite', 'openrouter/free'])
  );

  for (const model of candidateModels) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.openrouterApiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': env.clientUrl || 'http://localhost:5173',
          'X-Title': 'SpendWise Smart Financial Management System',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.warn(`[OpenRouter ${model}]`, response.status, errBody.slice(0, 180));
        continue;
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (content) return content;
    } catch (err) {
      console.warn(`[OpenRouter ${model} Network Error]`, err.message);
    }
  }

  return null;
};

const callGeminiDirect = async ({ systemInstruction, userPrompt }) => {
  if (!env.geminiApiKey) return null;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
    env.geminiApiKey
  )}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
};

export const generateRuleBasedChatReply = (message, ctx) => {
  const q = message.toLowerCase();
  const insights = buildRuleBasedInsights(ctx);
  const { currency, profile, summary } = ctx;
  const { kpis, spendingByCategory, overallBudget, categoryBudgets } = summary;

  if (q.includes('budget') || q.includes('limit') || q.includes('overspend')) {
    const budgetLines = [overallBudget, ...categoryBudgets]
      .filter(Boolean)
      .map(
        (b) =>
          `• **${b.category}**: ${fmt(b.spent, currency)} spent of ${fmt(b.limitAmount, currency)} (${b.percent}% — ${b.status})`
      );
    return [
      `Here is your real budget status for **${summary.period.label}**:`,
      budgetLines.length > 0 ? budgetLines.join('\n') : '• No budgets are set for this month yet.',
      '',
      ...insights.sections.budgetingSuggestions,
    ].join('\n');
  }

  if (q.includes('save') || q.includes('saving') || q.includes('target') || q.includes('goal')) {
    return [
      `Your savings snapshot for **${summary.period.label}**:`,
      `• **Total Savings / Balance:** ${fmt(kpis.totalSavings, currency)}`,
      `• **This Month Net Savings:** ${fmt(kpis.monthlySavings, currency)}`,
      `• **Monthly Savings Target:** ${fmt(kpis.monthlySavingsTarget, currency)} (${kpis.savingsProgressPercent}% reached, ${fmt(kpis.savingsRemaining, currency)} remaining)`,
      '',
      ...insights.sections.savingSuggestions,
      ...insights.sections.goalRecommendations,
    ].join('\n');
  }

  if (q.includes('expense') || q.includes('spend') || q.includes('cut') || q.includes('reduce')) {
    const topList = spendingByCategory
      .slice(0, 4)
      .map((c) => `• **${c.category}:** ${fmt(c.amount, currency)} (${c.percentage}%)`);
    return [
      `Your real expense breakdown for **${summary.period.label}** (Total: ${fmt(kpis.monthlyExpenses, currency)}):`,
      topList.length > 0 ? topList.join('\n') : '• No expense transactions recorded this month yet.',
      '',
      ...insights.sections.expenseReductions,
    ].join('\n');
  }

  if (q.includes('income') || q.includes('earn') || q.includes('job') || q.includes('freelance')) {
    return [
      `Your income overview (${profile.incomeSource || 'Primary Source'}):`,
      `• **Profile Monthly Income Baseline:** ${fmt(profile.monthlyIncomeBaseline, currency)}`,
      `• **Family Support:** ${fmt(profile.familySupport, currency)}`,
      `• **Recorded Income (${summary.period.label}):** ${fmt(kpis.monthlyIncome, currency)}`,
      '',
      ...insights.sections.incomeIdeas,
    ].join('\n');
  }

  return [
    `Here is your personalized SpendWise financial summary for **${summary.period.label}**:`,
    `• **Total Balance:** ${fmt(kpis.totalBalance, currency)}`,
    `• **Monthly Income:** ${fmt(kpis.monthlyIncome, currency)} | **Expenses:** ${fmt(kpis.monthlyExpenses, currency)}`,
    `• **Monthly Savings:** ${fmt(kpis.monthlySavings, currency)} (Target: ${fmt(kpis.monthlySavingsTarget, currency)})`,
    '',
    ...insights.sections.monthlyInsights,
    ...insights.sections.savingSuggestions,
    ...insights.sections.expenseReductions,
  ].join('\n');
};

export const getAdvisorInsightsForUser = async (user) => {
  const ctx = await buildFinancialContext(user);
  const baseInsights = buildRuleBasedInsights(ctx);

  // Enhance with concise AI executive brief if API key configured, without fabricating numbers
  const systemPrompt = `You are SpendWise Advisor, a practical personal finance advisor for students and young earners.
STRICT RULES:
- Use ONLY the exact figures and categories provided in the JSON financial snapshot below. Never invent transactions, balances, or percentages.
- Keep advice concise, actionable, encouraging, and directly tied to the user's real numbers.
- Return valid JSON with optional string arrays: {"executiveSummary": string, "aiTips": string[] } with max 3 short bullet tips.`;

  const userPrompt = `User Financial Snapshot:\n${JSON.stringify({
    currency: ctx.currency,
    profile: ctx.profile,
    period: ctx.summary.period.label,
    kpis: ctx.summary.kpis,
    topSpendingCategories: ctx.summary.spendingByCategory.slice(0, 5),
    budgets: [ctx.summary.overallBudget, ...ctx.summary.categoryBudgets].filter(Boolean).map((b) => ({
      category: b.category,
      limit: b.limitAmount,
      spent: b.spent,
      percent: b.percent,
      status: b.status,
    })),
  })}`;

  let aiText = await callOpenRouter({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.3,
    maxTokens: 450,
  });

  if (!aiText && env.geminiApiKey) {
    aiText = await callGeminiDirect({ systemInstruction: systemPrompt, userPrompt });
  }

  if (aiText) {
    try {
      const cleaned = aiText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      if (parsed?.executiveSummary || Array.isArray(parsed?.aiTips)) {
        return {
          ...baseInsights,
          source: env.openrouterApiKey ? 'openrouter' : 'gemini',
          aiSummary: parsed.executiveSummary || null,
          aiTips: Array.isArray(parsed.aiTips) ? parsed.aiTips.slice(0, 4) : [],
        };
      }
    } catch {
      // If model returned plain prose, attach cleanly as aiSummary
      return {
        ...baseInsights,
        source: env.openrouterApiKey ? 'openrouter' : 'gemini',
        aiSummary: aiText.slice(0, 600),
        aiTips: [],
      };
    }
  }

  return baseInsights;
};

export const chatWithAdvisor = async (user, { message, history = [] }) => {
  const ctx = await buildFinancialContext(user);
  const snapshotData = {
    currency: ctx.currency,
    profile: ctx.profile,
    period: ctx.summary.period.label,
    hasAnyTransactions: ctx.summary.hasAnyTransactions,
    kpis: ctx.summary.kpis,
    spendingByCategory: ctx.summary.spendingByCategory,
    budgets: [ctx.summary.overallBudget, ...ctx.summary.categoryBudgets].filter(Boolean).map((b) => ({
      category: b.category,
      limitAmount: b.limitAmount,
      spent: b.spent,
      remaining: b.remaining,
      percent: b.percent,
      status: b.status,
    })),
    monthlyTrends: ctx.summary.monthlyTrends,
    recentTransactions: ctx.summary.recentTransactions.map((t) => ({
      title: t.title,
      amount: t.amount,
      category: t.category,
      type: t.type,
      date: new Date(t.date).toISOString().slice(0, 10),
    })),
  };

  const systemPrompt = `You are Advisor inside SpendWise (Smart Financial Management System).
Your job is to give topic-related personal finance, budgeting, expense reduction, savings goal, student finance, and income growth advice based strictly on the user's real MongoDB financial data below.

CRITICAL RULES:
1. NEVER fabricate transactions, balances, percentages, or expenses that are not in the snapshot.
2. If hasAnyTransactions is false, acknowledge clearly that they haven't logged transactions yet and advise based on their profile baseline, initial savings, and target, while encouraging them to log their first transaction.
3. Stay on financial/budgeting/career-income topics; if asked an unrelated question, politely steer back to SpendWise financial planning.
4. Format responses cleanly with concise bullets and exact numbers formatted in ${ctx.currency}.

REAL USER FINANCIAL SNAPSHOT:
${JSON.stringify(snapshotData)}`;

  const cleanHistory = Array.isArray(history)
    ? history
        .slice(-8)
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }))
    : [];

  const messages = [
    { role: 'system', content: systemPrompt },
    ...cleanHistory,
    { role: 'user', content: message },
  ];

  let reply = await callOpenRouter({ messages, temperature: 0.45, maxTokens: 700 });
  let provider = 'openrouter';

  if (!reply && env.geminiApiKey) {
    reply = await callGeminiDirect({
      systemInstruction: systemPrompt,
      userPrompt: `Conversation history:\n${JSON.stringify(cleanHistory)}\n\nUser question: ${message}`,
    });
    provider = 'gemini';
  }

  if (!reply) {
    reply = generateRuleBasedChatReply(message, ctx);
    provider = 'rule-based';
  }

  return {
    reply,
    provider,
    timestamp: new Date().toISOString(),
  };
};
