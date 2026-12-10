import { describe, expect, it } from 'vitest';
import {
  evaluateResearchReport,
  evaluateStockMarketTopic,
  getGuidanceForLevel,
  retrieveEvidence,
  runResearchPipeline,
  verifyAgentClaims,
} from '@equitygrid/ai';

describe('@equitygrid/ai Multi-Agent Engine & Guardrails', () => {
  it('retrieves and numbers relevant filings while excluding flagged rumours', () => {
    const evidence = retrieveEvidence({
      query: 'Apple services growth margins',
      tickers: ['AAPL'],
      filings: [
        {
          id: 'f1',
          ticker: 'AAPL',
          docName: 'Apple 10-Q',
          sourceType: 'Quarterly Filing',
          date: '2026-11-02',
          passage: 'Services revenue rose 12.1% to $25.0 billion and gross margin hit 46.2%.',
        },
      ],
      news: [
        {
          id: 'n-bad',
          ticker: 'AAPL',
          headline: 'Fake rumour of shutdown',
          summary: 'Unverified social chatter',
          verificationStatus: 'FLAGGED_RUMOUR',
        },
      ],
    });

    expect(evidence).toHaveLength(1);
    expect(evidence[0].citationIndex).toBe(1);
    expect(evidence[0].docName).toBe('Apple 10-Q');
  });

  it('detects fabricated citation indices and prohibited guaranteed-return phrasing', () => {
    const audit = verifyAgentClaims({
      citedPassages: [{ citationIndex: 1 }],
      texts: ['Revenue rose [1] and [99] guarantees a guaranteed profit next month.'],
    });

    expect(audit.validCitationIndices).toEqual([1]);
    expect(audit.invalidCitationIndices).toEqual([99]);
    expect(audit.hasFabricatedCitations).toBe(true);
    expect(audit.prohibitedPhrasingDetected.length).toBeGreaterThan(0);
  });

  it('returns 10-step researcher guidance customized by experience level', () => {
    const beginner = getGuidanceForLevel('BEGINNER');
    const advanced = getGuidanceForLevel('ADVANCED');

    expect(beginner.steps).toHaveLength(10);
    expect(advanced.steps).toHaveLength(10);
    expect(beginner.steps[0].levelGuidance).not.toEqual(advanced.steps[0].levelGuidance);
  });

  it('executes full 7-agent LangGraph workflow with deterministic provider adapter', async () => {
    const mockProvider = {
      providerName: 'mock-test',
      model: 'mock-model',
      isConfigured: () => true,
      async generateStructured({ systemInstruction }) {
        if (systemInstruction.includes('Agent 1')) {
          return {
            provider: 'mock-test',
            model: 'mock-model',
            usage: { totalTokens: 50 },
            data: {
              primaryTicker: 'AAPL',
              comparedTickers: [],
              market: 'US',
              timeHorizon: '4 weeks',
              needsClarification: false,
              clarificationQuestion: null,
              companyOverview: 'Apple builds consumer devices and digital services.',
              dataFreshnessNotes: 'Seed reference snapshot 2026-11-02.',
              missingInformation: ['Q4 full segment breakdown unavailable'],
              verifiedFactsCount: 1,
            },
          };
        }
        if (systemInstruction.includes('Agent 2')) {
          return {
            provider: 'mock-test',
            model: 'mock-model',
            usage: { totalTokens: 60 },
            data: {
              summaryBullets: '• Services revenue climbed 12.1% to $25.0B [1].',
              detailedAnalysis: 'Services growth lifts gross margin to 46.2% [1].',
              growthCatalysts: ['Services expansion'],
              findings: [{ claimText: 'Services revenue up 12.1% [1]', confidenceNote: '10-Q' }],
            },
          };
        }
        if (systemInstruction.includes('Agent 3')) {
          return {
            provider: 'mock-test',
            model: 'mock-model',
            usage: { totalTokens: 60 },
            data: {
              summaryBullets: '• Valuation sits at 34.1x earnings [1].',
              detailedAnalysis: 'High multiple leaves sensitivity to hardware demand [1].',
              downsideFactors: ['Multiple compression risk'],
              findings: [{ claimText: '34.1x earnings multiple [1]', confidenceNote: 'Snapshot' }],
            },
          };
        }
        if (systemInstruction.includes('Agent 4')) {
          return {
            provider: 'mock-test',
            model: 'mock-model',
            usage: { totalTokens: 60 },
            data: {
              financialPerformance: 'Services revenue hit $25.0B with 46.2% gross margin [1].',
              fundamentalAnalysis: 'Strong cash generation supports capital returns [1].',
              importantIndicators: [{ name: 'Gross Margin', value: '46.2%', interpretation: 'Strong software mix', sourceTag: '[1]' }],
              periodComparison: 'Services up 12.1% YoY [1].',
            },
          };
        }
        if (systemInstruction.includes('Agent 5')) {
          return {
            provider: 'mock-test',
            model: 'mock-model',
            usage: { totalTokens: 60 },
            data: {
              overallRiskLevel: 'MODERATE',
              summaryBullets: '• Regional competition remains elevated [1].',
              detailedRiskAssessment: 'Hardware cycle and competitive concentration risks apply [1].',
              marketRisks: ['Interest rate sensitivity'],
              companyRisks: ['China smartphone share'],
              concentrationRisks: ['Hardware ecosystem reliance'],
              liquidityNotes: 'High equity liquidity.',
              dataUncertaintyNotes: 'Limited to provided quarterly excerpt.',
            },
          };
        }
        if (systemInstruction.includes('Agent 6')) {
          return {
            provider: 'mock-test',
            model: 'mock-model',
            usage: { totalTokens: 60 },
            data: {
              newsAnalysis: 'Verified filing aligns with services growth report [1].',
              verifiedHighlights: [],
              misleadingOrDuplicateFlags: [],
            },
          };
        }
        return {
          provider: 'mock-test',
          model: 'mock-model',
          usage: { totalTokens: 120 },
          data: {
            ticker: 'AAPL',
            headline: 'Apple Services Margin Growth vs Valuation Risk',
            forecast: {
              probability: 58,
              direction: 'OUTPERFORM',
              benchmark: 'S&P 500',
              horizon: '4 weeks',
              summary: 'Balanced educational scenario noting services momentum.',
              methodology: 'Multi-agent filing synthesis',
              assumptions: ['Services margin stays near 46%'],
              dataDate: '2026-11-02',
              uncertaintyNote: 'Illustrative scenario only.',
            },
            debate: {
              bullAnalyst: '• Services rose 12.1% to $25.0B [1].',
              bearAnalyst: '• Elevated valuation multiple limits margin of safety [1].',
              riskMacroAuditor: '• Regional competition and macro rates require monitoring [1].',
              judgeThesis: 'Balanced outlook supported by services margin [1].',
            },
            report: {
              executiveSummary: 'Services revenue grew 12.1% to $25.0B with 46.2% gross margin [1].',
              companyOverview: 'Apple designs consumer devices and digital services globally.',
              financialPerformance: 'Services revenue rose 12.1% YoY to $25.0B in the quarter [1].',
              bullishAnalysis: 'High-margin recurring services lift overall profitability [1].',
              bearishAnalysis: 'Premium valuation creates downside sensitivity if growth slows [1].',
              fundamentalAnalysis: 'Gross margin of 46.2% reflects favorable software mix [1].',
              riskAssessment: 'Moderate risk driven by competition and macro valuation sensitivity [1].',
              relevantNews: 'Official filing confirms steady services momentum [1].',
              missingInformation: ['Full FY cash flow footnote not loaded'],
              researchLimitations: ['Based on provided excerpt only'],
              balancedConclusion: 'Strong services profitability is balanced by valuation discipline [1].',
              furtherResearchSuggestions: ['Review full Form 10-K Segment Note'],
            },
            finalAnswer: 'Services grew 12.1% to $25.0B [1] while valuation remains elevated.',
            citedIndices: [1, 99], // Test that judge output sanitizes invalid [99]!
            rejectedClaims: ['Unverified supply chain rumour [UNSOURCED]'],
            contradictionsNoted: [],
          },
        };
      },
    };

    const result = await runResearchPipeline({
      query: 'Analyze Apple revenue and profit margins',
      ticker: 'AAPL',
      filings: [
        {
          id: 'fil-aapl-1',
          ticker: 'AAPL',
          docName: 'Apple Form 10-Q',
          sourceType: 'Quarterly Filing',
          date: '2026-11-02',
          passage: 'Services revenue rose 12.1% year-over-year to $25.0 billion with 46.2% gross margin.',
        },
      ],
      llmProvider: mockProvider,
    });

    expect(result.ticker).toBe('AAPL');
    expect(result.agentRuns).toHaveLength(7);
    expect(result.citedIndices).toEqual([1]); // [99] stripped safely!
    expect(result.evaluation.qualityScore).toBe(100);
    expect(evaluateResearchReport(result).hasDisclaimer).toBe(true);
  });

  it('rejects off-topic non-stock-market questions and accepts market ups/downs queries', async () => {
    const offTopic = await evaluateStockMarketTopic({ query: 'How do I bake a pizza recipe?' });
    expect(offTopic.isStockMarketRelated).toBe(false);
    expect(offTopic.refusalMessage).toMatch(/stock market/i);

    const onTopic = await evaluateStockMarketTopic({
      query: 'Debate stock market ups and downs for S&P 500 and NIFTY 50',
    });
    expect(onTopic.isStockMarketRelated).toBe(true);
  });
});
