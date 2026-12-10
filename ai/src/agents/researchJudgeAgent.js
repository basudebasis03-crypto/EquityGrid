import { z } from 'zod';
import { AGENT_PROMPTS, FINANCIAL_DISCLAIMER } from '../prompts/agentPrompts.js';
import { flexString, runAgentStep } from './runAgentStep.js';

export const JudgeOutputSchema = z.object({
  ticker: flexString,
  headline: flexString,
  forecast: z.object({
    probability: z.coerce.number().int().min(30).max(80).catch(55),
    direction: z.preprocess(
      (v) => {
        const up = String(v || 'NEUTRAL').trim().toUpperCase();
        if (['OUTPERFORM', 'NEUTRAL', 'UNDERPERFORM'].includes(up)) return up;
        if (/UP|BULL/i.test(up)) return 'OUTPERFORM';
        if (/DOWN|BEAR/i.test(up)) return 'UNDERPERFORM';
        return 'NEUTRAL';
      },
      z.enum(['OUTPERFORM', 'NEUTRAL', 'UNDERPERFORM'])
    ),
    benchmark: flexString,
    horizon: flexString,
    summary: flexString,
    upsideScenario: flexString.optional().default(''),
    downsideScenario: flexString.optional().default(''),
    expectedSwingProfile: flexString.optional().default(''),
    keyTriggersToWatch: z.array(flexString).optional().default([]),
    methodology: flexString,
    assumptions: z.array(flexString).default([]),
    dataDate: flexString,
    uncertaintyNote: flexString,
  }),
  debate: z.object({
    bullAnalyst: flexString,
    bearAnalyst: flexString,
    riskMacroAuditor: flexString,
    judgeThesis: flexString,
  }),
  report: z.object({
    executiveSummary: flexString,
    companyOverview: flexString,
    financialPerformance: flexString,
    bullishAnalysis: flexString,
    bearishAnalysis: flexString,
    fundamentalAnalysis: flexString,
    riskAssessment: flexString,
    relevantNews: flexString,
    missingInformation: z.array(flexString).default([]),
    researchLimitations: z.array(flexString).default([]),
    balancedConclusion: flexString,
    furtherResearchSuggestions: z.array(flexString).default([]),
  }),
  finalAnswer: flexString,
  citedIndices: z.array(z.coerce.number().int().positive()).default([]),
  rejectedClaims: z.array(flexString).default([]),
  contradictionsNoted: z.array(flexString).default([]),
});

function trimStr(val, max = 240) {
  const str = String(val || '').trim();
  return str.length > max ? `${str.slice(0, max - 3)}...` : str;
}

function compactAgentOutputsForJudge(agentOutputs = {}) {
  return {
    dataResearch: agentOutputs.dataResearch
      ? {
          primaryTicker: agentOutputs.dataResearch.primaryTicker,
          market: agentOutputs.dataResearch.market,
          timeHorizon: agentOutputs.dataResearch.timeHorizon,
          companyOverview: trimStr(agentOutputs.dataResearch.companyOverview, 220),
          dataFreshnessNotes: trimStr(agentOutputs.dataResearch.dataFreshnessNotes, 160),
          missingInformation: (agentOutputs.dataResearch.missingInformation || []).slice(0, 3),
        }
      : null,
    bullish: agentOutputs.bullish
      ? {
          summaryBullets: trimStr(agentOutputs.bullish.summaryBullets, 260),
          growthCatalysts: (agentOutputs.bullish.growthCatalysts || []).slice(0, 2),
        }
      : null,
    bearish: agentOutputs.bearish
      ? {
          summaryBullets: trimStr(agentOutputs.bearish.summaryBullets, 260),
          downsideFactors: (agentOutputs.bearish.downsideFactors || []).slice(0, 2),
        }
      : null,
    fundamental: agentOutputs.fundamental
      ? {
          financialPerformance: trimStr(agentOutputs.fundamental.financialPerformance, 240),
          fundamentalAnalysis: trimStr(agentOutputs.fundamental.fundamentalAnalysis, 220),
        }
      : null,
    risk: agentOutputs.risk
      ? {
          overallRiskLevel: agentOutputs.risk.overallRiskLevel,
          summaryBullets: trimStr(agentOutputs.risk.summaryBullets, 260),
        }
      : null,
    newsSentiment: agentOutputs.newsSentiment
      ? {
          newsAnalysis: trimStr(agentOutputs.newsSentiment.newsAnalysis, 220),
          misleadingOrDuplicateFlags: (agentOutputs.newsSentiment.misleadingOrDuplicateFlags || []).slice(0, 2),
        }
      : null,
  };
}

export async function runResearchJudgeAgent({
  llmProvider,
  query,
  ticker,
  queryIntent = 'GENERAL_MARKET',
  entityResolution = null,
  backtestSummary = null,
  experienceLevel,
  evidenceBlock,
  agentOutputs,
  claimVerificationSummary,
}) {
  const digest = compactAgentOutputsForJudge(agentOutputs);
  const intentHint =
    queryIntent === 'PRICE_MARKET_CAP'
      ? '\nDirect Question Focus: Answer Share Price vs Market Capitalization + parent listing status directly in finalAnswer & executiveSummary.'
      : '';
  const parentHint = entityResolution?.resolutionNote ? `\nParent Entity Note: ${entityResolution.resolutionNote}` : '';
  const backtestHint = backtestSummary
    ? `\nWalk-Forward Backtest: ${backtestSummary}`
    : '';

  const prompt = `User Question: "${query}"
Intent: ${queryIntent} | Focus Ticker: ${ticker} | Target Level: ${experienceLevel}${intentHint}${parentHint}${backtestHint}

Specialist Agent Findings Digest:
${JSON.stringify(digest, null, 2)}

Citation Audit: valid=${JSON.stringify(claimVerificationSummary?.validCitationIndices || [])}, invalid=${JSON.stringify(claimVerificationSummary?.invalidCitationIndices || [])}, prohibited=${claimVerificationSummary?.prohibitedPhrasingDetected?.length || 0}

Primary Citations:
${evidenceBlock}

Synthesize a balanced, citation-grounded research report, 3-agent debate summary, and scenario-based future ups & downs prediction.
Never confuse Share Price, Market Capitalization, Enterprise Value, Revenue, or Net Profit. Never invent numbers or favor Bull over Bear automatically.
Remember: ${FINANCIAL_DISCLAIMER}

Return strict JSON matching this exact top-level structure:
{
  "ticker": "${ticker}",
  "headline": "Concise analytical headline",
  "forecast": {
    "probability": 58,
    "direction": "OUTPERFORM | NEUTRAL | UNDERPERFORM",
    "benchmark": "S&P 500 or NIFTY 50",
    "horizon": "1-3 months & 6-12 months",
    "summary": "1-2 sentence scenario outlook summary",
    "upsideScenario": "Concrete drivers/triggers pushing price/market UP",
    "downsideScenario": "Concrete headwinds/triggers pulling price/market DOWN",
    "expectedSwingProfile": "Near-term vs medium-term ups & downs volatility profile",
    "keyTriggersToWatch": ["Trigger 1", "Trigger 2", "Trigger 3"],
    "methodology": "Multi-agent fundamental, macro, and filing synthesis",
    "assumptions": ["Assumption 1", "Assumption 2"],
    "dataDate": "YYYY-MM-DD",
    "uncertaintyNote": "Key data uncertainties and non-guarantee note"
  },
  "debate": {
    "bullAnalyst": "• Bull point 1 [1]\\n• Bull point 2 [1]",
    "bearAnalyst": "• Bear point 1 [1]\\n• Bear point 2 [1]",
    "riskMacroAuditor": "• Risk & macro strategist counter-point 1 [1]\\n• Volatility/gap check 2 [UNSOURCED]",
    "judgeThesis": "2 balanced sentences summarizing the 3-agent debate conclusion [1]."
  },
  "report": {
    "executiveSummary": "2-3 sentence summary [1]",
    "companyOverview": "2 sentence business/market overview [1]",
    "financialPerformance": "Revenue, margin, cash flow assessment [1]",
    "bullishAnalysis": "Detailed upside factors [1]",
    "bearishAnalysis": "Detailed downside factors [1]",
    "fundamentalAnalysis": "Valuation, debt, ROE assessment",
    "riskAssessment": "Market, liquidity, concentration risks",
    "relevantNews": "News vs official filings check",
    "missingInformation": ["Missing metric/period"],
    "researchLimitations": ["Educational non-advisory disclaimer"],
    "balancedConclusion": "Neutral takeaway weighing upside vs downside",
    "furtherResearchSuggestions": ["Next filing or metric to review"]
  },
  "finalAnswer": "Crisp 3-sentence plain-English takeaway [1].",
  "citedIndices": [1],
  "rejectedClaims": [],
  "contradictionsNoted": []
}`;

  return runAgentStep({
    agentName: 'ResearchJudgeAgent',
    llmProvider,
    systemInstruction: AGENT_PROMPTS.RESEARCH_JUDGE,
    prompt,
    schema: JudgeOutputSchema,
    maxOutputTokens: 1350,
    temperature: 0.15,
  });
}
