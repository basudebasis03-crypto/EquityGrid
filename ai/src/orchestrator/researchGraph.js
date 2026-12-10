import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { runDataResearchAgent } from '../agents/dataResearchAgent.js';
import { runBullishAnalystAgent } from '../agents/bullishAnalystAgent.js';
import { runBearishAnalystAgent } from '../agents/bearishAnalystAgent.js';
import { runFundamentalAnalysisAgent } from '../agents/fundamentalAnalysisAgent.js';
import { runRiskAnalysisAgent } from '../agents/riskAnalysisAgent.js';
import { runNewsSentimentAgent } from '../agents/newsSentimentAgent.js';
import { runResearchJudgeAgent } from '../agents/researchJudgeAgent.js';
import { runPreDebateAuditAgent } from '../agents/preDebateAuditAgent.js';
import { runThreeAgentDebate } from '../agents/threeAgentDebateAgent.js';
import { FINANCIAL_DISCLAIMER } from '../prompts/agentPrompts.js';
import { formatEvidenceBlock } from '../rag/citationBuilder.js';
import { retrieveEvidence } from '../rag/retriever.js';
import { verifyAgentClaims } from '../evaluation/claimVerifier.js';
import { evaluateResearchReport } from '../evaluation/reportEvaluator.js';
import { evaluateStockMarketTopic, STOCK_SCOPE_REFUSAL_MESSAGE } from './topicGuardrail.js';

const ResearchState = Annotation.Root({
  query: Annotation(),
  ticker: Annotation(),
  comparedTickers: Annotation(),
  queryIntent: Annotation(),
  entityResolution: Annotation(),
  backtestSummary: Annotation(),
  experienceLevel: Annotation(),
  companySnapshot: Annotation(),
  financialStatements: Annotation(),
  filings: Annotation(),
  news: Annotation(),
  macroSummary: Annotation(),
  imageBase64: Annotation(),
  imageMimeType: Annotation(),
  llmProvider: Annotation(),

  citedPassages: Annotation(),
  evidenceBlock: Annotation(),
  agentRuns: Annotation(),
  topicCheck: Annotation(),
  preDebateAudit: Annotation(),
  dataResearchResult: Annotation(),
  specialistResults: Annotation(),
  claimAudit: Annotation(),
  finalReport: Annotation(),
});

export function buildResearchGraph() {
  async function topicGuardrailNode(state) {
    const topicCheck = await evaluateStockMarketTopic({
      query: state.query,
      ticker: state.ticker,
      hasImage: Boolean(state.imageBase64),
      llmProvider: state.llmProvider,
    });

    if (!topicCheck.isStockMarketRelated) {
      return {
        topicCheck,
        finalReport: {
          isOffTopic: true,
          needsClarification: false,
          ticker: 'OFF_TOPIC',
          headline: 'Stock Market Research Scope Only',
          guardrailMessage: topicCheck.refusalMessage || STOCK_SCOPE_REFUSAL_MESSAGE,
          citedFilings: [],
          rejectedClaims: [],
          agentRuns: [],
          disclaimerText: FINANCIAL_DISCLAIMER,
        },
      };
    }

    return { topicCheck };
  }

  function routeAfterGuardrail(state) {
    return state.topicCheck?.isStockMarketRelated === false ? 'offTopic' : 'retrieve';
  }

  async function retrieveAndInspectNode(state) {
    const tickers = [state.ticker, ...(state.comparedTickers || [])].filter(Boolean);
    const citedPassages = retrieveEvidence({
      query: state.query,
      tickers,
      filings: state.filings || [],
      news: state.news || [],
      limit: 5,
    });
    const evidenceBlock = formatEvidenceBlock(citedPassages);

    if (state.llmProvider?.isGroq) {
      const auditRun = await runPreDebateAuditAgent({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: state.ticker,
        queryIntent: state.queryIntent || 'GENERAL_MARKET',
        entityResolution: state.entityResolution || null,
        experienceLevel: state.experienceLevel || 'BEGINNER',
        companySnapshot: state.companySnapshot,
        financialStatements: state.financialStatements,
        newsItems: state.news || [],
        evidenceBlock,
        macroSummary: state.macroSummary,
        hasImage: Boolean(state.imageBase64),
        imageBase64: state.imageBase64,
        imageMimeType: state.imageMimeType,
      });

      const dataRun = {
        ...auditRun,
        agentName: 'DataResearchAgent',
        data: auditRun.data?.dataResearch || null,
      };

      return {
        citedPassages,
        evidenceBlock,
        preDebateAudit: auditRun,
        dataResearchResult: dataRun,
        agentRuns: [dataRun],
      };
    }

    const dataRun = await runDataResearchAgent({
      llmProvider: state.llmProvider,
      query: state.query,
      ticker: state.ticker,
      companySnapshot: state.companySnapshot,
      evidenceBlock,
      macroSummary: state.macroSummary,
      hasImage: Boolean(state.imageBase64),
      imageBase64: state.imageBase64,
      imageMimeType: state.imageMimeType,
    });

    return {
      citedPassages,
      evidenceBlock,
      preDebateAudit: null,
      dataResearchResult: dataRun,
      agentRuns: [dataRun],
    };
  }

  function routeAfterInspection(state) {
    const data = state.dataResearchResult?.data;
    if (
      data?.needsClarification &&
      data?.clarificationQuestion &&
      !state.ticker &&
      !state.imageBase64
    ) {
      return 'clarify';
    }
    return 'analyze';
  }

  async function clarificationNode(state) {
    const question =
      state.dataResearchResult?.data?.clarificationQuestion ||
      'Which company or stock ticker (for example AAPL, NVDA, TCS, RELIANCE, or SAP) and time period would you like to research?';

    return {
      finalReport: {
        needsClarification: true,
        clarificationQuestion: question,
        ticker: state.ticker || 'GENERAL',
        headline: 'Clarification Needed Before Multi-Agent Analysis',
        citedFilings: state.citedPassages || [],
        rejectedClaims: [],
        agentRuns: state.agentRuns || [],
        disclaimerText: FINANCIAL_DISCLAIMER,
      },
    };
  }

  async function specialistFanoutNode(state) {
    const focusTicker =
      state.dataResearchResult?.data?.primaryTicker || state.ticker || 'MARKET';
    const level = state.experienceLevel || 'BEGINNER';

    if (state.llmProvider?.isGroq && state.preDebateAudit?.data) {
      // Execute the 3-Agent Debate (Bull vs Bear vs Risk/Macro Strategist) cleanly within Groq TPM budget
      const debateRun = await runThreeAgentDebate({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: focusTicker,
        experienceLevel: level,
        companySnapshot: state.companySnapshot,
        macroSummary: state.macroSummary,
        evidenceBlock: state.evidenceBlock,
        preDebateAudit: state.preDebateAudit.data,
        imageBase64: state.imageBase64,
        imageMimeType: state.imageMimeType,
      });

      const bullRun = {
        agentName: 'BullishAnalystAgent',
        status: debateRun.status,
        data: debateRun.data?.bullish || null,
        usage: debateRun.usage,
        provider: debateRun.provider,
        model: debateRun.model,
        durationMs: debateRun.durationMs,
        errorMessage: debateRun.errorMessage,
      };
      const bearRun = {
        agentName: 'BearishAnalystAgent',
        status: debateRun.status,
        data: debateRun.data?.bearish || null,
        usage: debateRun.usage,
        provider: debateRun.provider,
        model: debateRun.model,
        durationMs: debateRun.durationMs,
        errorMessage: debateRun.errorMessage,
      };
      const riskRun = {
        agentName: 'RiskAnalysisAgent',
        status: debateRun.status,
        data: debateRun.data?.risk || null,
        usage: debateRun.usage,
        provider: debateRun.provider,
        model: debateRun.model,
        durationMs: debateRun.durationMs,
        errorMessage: debateRun.errorMessage,
      };

      const audit = state.preDebateAudit;
      const fundamentalRun = {
        agentName: 'FundamentalAnalysisAgent',
        status: audit.status,
        data: audit.data.fundamental,
        usage: audit.usage,
        provider: audit.provider,
        model: audit.model,
        durationMs: audit.durationMs,
        errorMessage: null,
      };
      const newsRun = {
        agentName: 'NewsSentimentAgent',
        status: audit.status,
        data: audit.data.newsSentiment,
        usage: audit.usage,
        provider: audit.provider,
        model: audit.model,
        durationMs: audit.durationMs,
        errorMessage: null,
      };

      return {
        specialistResults: {
          dataResearch: state.dataResearchResult?.data || null,
          bullish: bullRun.data || { error: bullRun.errorMessage },
          bearish: bearRun.data || { error: bearRun.errorMessage },
          fundamental: fundamentalRun.data || { error: fundamentalRun.errorMessage },
          risk: riskRun.data || { error: riskRun.errorMessage },
          newsSentiment: newsRun.data || { error: newsRun.errorMessage },
        },
        agentRuns: [
          ...(state.agentRuns || []),
          bullRun,
          bearRun,
          fundamentalRun,
          riskRun,
          newsRun,
        ],
      };
    }

    // Standard full fan-out for non-Groq / test providers
    const [bullRun, bearRun, fundamentalRun] = await Promise.all([
      runBullishAnalystAgent({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: focusTicker,
        experienceLevel: level,
        evidenceBlock: state.evidenceBlock,
        imageBase64: state.imageBase64,
        imageMimeType: state.imageMimeType,
      }),
      runBearishAnalystAgent({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: focusTicker,
        experienceLevel: level,
        evidenceBlock: state.evidenceBlock,
        imageBase64: state.imageBase64,
        imageMimeType: state.imageMimeType,
      }),
      runFundamentalAnalysisAgent({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: focusTicker,
        experienceLevel: level,
        financialStatements: state.financialStatements,
        companySnapshot: state.companySnapshot,
        evidenceBlock: state.evidenceBlock,
      }),
    ]);

    // Wave 2: Risk/Macro Strategist (Agent 3 of debate) + News Sentiment audit
    const [riskRun, newsRun] = await Promise.all([
      runRiskAnalysisAgent({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: focusTicker,
        experienceLevel: level,
        companySnapshot: state.companySnapshot,
        macroSummary: state.macroSummary,
        evidenceBlock: state.evidenceBlock,
      }),
      runNewsSentimentAgent({
        llmProvider: state.llmProvider,
        query: state.query,
        ticker: focusTicker,
        newsItems: state.news || [],
        evidenceBlock: state.evidenceBlock,
      }),
    ]);

    return {
      specialistResults: {
        dataResearch: state.dataResearchResult?.data || null,
        bullish: bullRun.data || { error: bullRun.errorMessage },
        bearish: bearRun.data || { error: bearRun.errorMessage },
        fundamental: fundamentalRun.data || { error: fundamentalRun.errorMessage },
        risk: riskRun.data || { error: riskRun.errorMessage },
        newsSentiment: newsRun.data || { error: newsRun.errorMessage },
      },
      agentRuns: [
        ...(state.agentRuns || []),
        bullRun,
        bearRun,
        fundamentalRun,
        riskRun,
        newsRun,
      ],
    };
  }

  async function verifyEvidenceNode(state) {
    const s = state.specialistResults || {};
    const texts = [
      s.bullish?.summaryBullets,
      s.bullish?.detailedAnalysis,
      s.bearish?.summaryBullets,
      s.bearish?.detailedAnalysis,
      s.fundamental?.financialPerformance,
      s.fundamental?.fundamentalAnalysis,
      s.risk?.summaryBullets,
      s.risk?.detailedRiskAssessment,
      s.newsSentiment?.newsAnalysis,
    ].filter(Boolean);

    const audit = verifyAgentClaims({
      citedPassages: state.citedPassages || [],
      texts,
    });

    return { claimAudit: audit };
  }

  async function synthesizeJudgeNode(state) {
    const focusTicker =
      state.dataResearchResult?.data?.primaryTicker || state.ticker || 'MARKET';

    const judgeRun = await runResearchJudgeAgent({
      llmProvider: state.llmProvider,
      query: state.query,
      ticker: focusTicker,
      queryIntent: state.queryIntent || 'GENERAL_MARKET',
      entityResolution: state.entityResolution || null,
      backtestSummary: state.backtestSummary || null,
      experienceLevel: state.experienceLevel || 'BEGINNER',
      evidenceBlock: state.evidenceBlock,
      agentOutputs: state.specialistResults,
      claimVerificationSummary: state.claimAudit,
    });

    const allRuns = [...(state.agentRuns || []), judgeRun];

    if (!judgeRun.data) {
      const err = new Error(judgeRun.errorMessage || 'ResearchJudgeAgent failed to synthesize report.');
      if (judgeRun.statusCode) err.statusCode = judgeRun.statusCode;
      throw err;
    }

    const validIndexSet = new Set((state.citedPassages || []).map((c) => c.citationIndex));
    const citedIndices = (judgeRun.data.citedIndices || []).filter((i) => validIndexSet.has(i));
    const citedFilings =
      citedIndices.length > 0
        ? (state.citedPassages || []).filter((c) => citedIndices.includes(c.citationIndex))
        : state.citedPassages || [];

    const newsFlags = state.specialistResults?.newsSentiment?.misleadingOrDuplicateFlags || [];
    const mergedRejectedClaims = Array.from(
      new Set([...(judgeRun.data.rejectedClaims || []), ...newsFlags])
    );

    const missingInfo = Array.from(
      new Set([
        ...(judgeRun.data.report?.missingInformation || []),
        ...(state.dataResearchResult?.data?.missingInformation || []),
      ])
    );

    const payload = {
      needsClarification: false,
      ticker: judgeRun.data.ticker || focusTicker,
      headline: judgeRun.data.headline,
      forecast: judgeRun.data.forecast,
      debate: judgeRun.data.debate,
      report: {
        ...judgeRun.data.report,
        importantIndicators: state.specialistResults?.fundamental?.importantIndicators || [],
        missingInformation: missingInfo,
      },
      riskAssessment: {
        overallRiskLevel: state.specialistResults?.risk?.overallRiskLevel || 'MODERATE',
        marketRisks: state.specialistResults?.risk?.marketRisks || [],
        companyRisks: state.specialistResults?.risk?.companyRisks || [],
        concentrationRisks: state.specialistResults?.risk?.concentrationRisks || [],
        liquidityNotes: state.specialistResults?.risk?.liquidityNotes || '',
        dataUncertaintyNotes: state.specialistResults?.risk?.dataUncertaintyNotes || '',
      },
      finalAnswer: judgeRun.data.finalAnswer,
      citedIndices: citedFilings.map((c) => c.citationIndex),
      citedFilings,
      rejectedClaims: mergedRejectedClaims,
      contradictionsNoted: judgeRun.data.contradictionsNoted || [],
      disclaimerText: FINANCIAL_DISCLAIMER,
      isAiGenerated: true,
      providerUsed: judgeRun.provider,
      modelUsed: judgeRun.model,
      agentRuns: allRuns,
      claimAudit: state.claimAudit,
    };

    payload.evaluation = evaluateResearchReport(payload);
    return {
      agentRuns: allRuns,
      finalReport: payload,
    };
  }

  const graph = new StateGraph(ResearchState)
    .addNode('topicGuardrail', topicGuardrailNode)
    .addNode('retrieveAndInspect', retrieveAndInspectNode)
    .addNode('clarify', clarificationNode)
    .addNode('specialists', specialistFanoutNode)
    .addNode('verifyEvidence', verifyEvidenceNode)
    .addNode('judge', synthesizeJudgeNode)
    .addEdge(START, 'topicGuardrail')
    .addConditionalEdges('topicGuardrail', routeAfterGuardrail, {
      offTopic: END,
      retrieve: 'retrieveAndInspect',
    })
    .addConditionalEdges('retrieveAndInspect', routeAfterInspection, {
      clarify: 'clarify',
      analyze: 'specialists',
    })
    .addEdge('clarify', END)
    .addEdge('specialists', 'verifyEvidence')
    .addEdge('verifyEvidence', 'judge')
    .addEdge('judge', END);

  return graph.compile();
}
