import { getPrisma, resolveStorageBackend } from '../config/prisma.js';
import { devFallbackStore, noteDevFallbackActive } from './devFallbackStore.js';

async function getMode() {
  const mode = await resolveStorageBackend();
  if (mode === 'dev-fallback') noteDevFallbackActive('research');
  return mode;
}

export const researchRepository = {
  async listSessionsForUser(userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.listSessionsForUser(userId);
    if (mode !== 'prisma') return [];
    return getPrisma().researchSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      take: 40,
      include: {
        reports: {
          orderBy: { createdAt: 'asc' },
          include: { citations: { orderBy: { citationIndex: 'asc' } } },
        },
      },
    });
  },

  async findReportByIdForUser(reportId, userId) {
    const mode = await getMode();
    if (mode === 'dev-fallback') return devFallbackStore.findReportByIdForUser(reportId, userId);
    if (mode !== 'prisma') return null;
    return getPrisma().researchReport.findFirst({
      where: { id: reportId, userId },
      include: {
        citations: { orderBy: { citationIndex: 'asc' } },
        agentRuns: true,
        riskAssessment: true,
      },
    });
  },

  async createSession({ userId, title, category, ticker, experienceLevel }) {
    return getPrisma().researchSession.create({
      data: { userId, title, category, ticker, experienceLevel },
    });
  },

  async saveReportWithTelemetry({ sessionId, userId, ticker, query, pipelineResult, experienceLevel }) {
    const mode = await getMode();
    if (mode === 'dev-fallback') {
      return devFallbackStore.saveReportWithTelemetry({
        sessionId,
        userId,
        ticker,
        query,
        pipelineResult,
        experienceLevel,
      });
    }
    if (mode !== 'prisma') return null;
    const prisma = getPrisma();

    let activeSessionId = sessionId;
    if (activeSessionId) {
      const owned = await prisma.researchSession.findFirst({
        where: { id: activeSessionId, userId },
      });
      if (!owned) activeSessionId = null;
    }

    if (!activeSessionId) {
      const shortTitle = query.length > 36 ? `${query.slice(0, 34).trim()}…` : query;
      const category = /risk|drop|swing/i.test(query)
        ? 'Risk & Sector Checks'
        : /filing|rumour|verify|10-k|10-q/i.test(query)
          ? 'Filing Checks'
          : 'Stock Outlooks';
      const createdSession = await prisma.researchSession.create({
        data: {
          userId,
          title: shortTitle,
          category,
          ticker,
          experienceLevel: experienceLevel || 'BEGINNER',
        },
      });
      activeSessionId = createdSession.id;
    }

    const company = await prisma.company.findUnique({ where: { ticker } }).catch(() => null);

    const report = await prisma.researchReport.create({
      data: {
        sessionId: activeSessionId,
        userId,
        companyId: company?.id || null,
        ticker,
        query,
        headline: pipelineResult.headline,
        executiveSummary: pipelineResult.report?.executiveSummary || pipelineResult.finalAnswer,
        companyOverview: pipelineResult.report?.companyOverview || '',
        financialPerformance: pipelineResult.report?.financialPerformance || '',
        bullishAnalysis: pipelineResult.report?.bullishAnalysis || pipelineResult.debate?.bullAnalyst || '',
        bearishAnalysis: pipelineResult.report?.bearishAnalysis || pipelineResult.debate?.bearAnalyst || '',
        fundamentalAnalysis: pipelineResult.report?.fundamentalAnalysis || '',
        riskAssessmentText: pipelineResult.report?.riskAssessment || pipelineResult.debate?.riskMacroAuditor || '',
        newsAnalysis: pipelineResult.report?.relevantNews || '',
        indicatorsJson: pipelineResult.report?.importantIndicators || [],
        missingInformation: pipelineResult.report?.missingInformation || [],
        researchLimitations: pipelineResult.report?.researchLimitations || [],
        balancedConclusion: pipelineResult.report?.balancedConclusion || pipelineResult.finalAnswer,
        furtherResearchSuggestions: pipelineResult.report?.furtherResearchSuggestions || [],
        forecastJson: pipelineResult.forecast || null,
        debateJson: pipelineResult.debate || null,
        finalAnswer: pipelineResult.finalAnswer,
        rejectedClaimsJson: pipelineResult.rejectedClaims || [],
        disclaimerText: pipelineResult.disclaimerText,
        isAiGenerated: true,
        providerUsed: pipelineResult.providerUsed || null,
        modelUsed: pipelineResult.modelUsed || null,
        latencyMs: pipelineResult.totalLatencyMs || null,
      },
    });

    // Store Citations
    if (Array.isArray(pipelineResult.citedFilings) && pipelineResult.citedFilings.length > 0) {
      await prisma.citation.createMany({
        data: pipelineResult.citedFilings.map((c) => ({
          reportId: report.id,
          citationIndex: c.citationIndex,
          title: c.docName,
          sourceType: c.sourceType,
          sourceUrl: c.sourceUrl || null,
          publishedDate: c.date || null,
          excerpt: c.passage,
          verificationNote: c.dataProvider || null,
          isVerified: true,
        })),
      });
    }

    // Store AgentRuns & RiskAssessment
    if (Array.isArray(pipelineResult.agentRuns)) {
      for (const run of pipelineResult.agentRuns) {
        await prisma.agentRun.create({
          data: {
            reportId: report.id,
            agentName: run.agentName,
            status: run.status || 'COMPLETED',
            outputJson: run.data || null,
            durationMs: run.durationMs || null,
            tokenUsageJson: run.usage || null,
            errorMessage: run.errorMessage || null,
          },
        });
      }
    }

    if (pipelineResult.riskAssessment) {
      await prisma.riskAssessment.create({
        data: {
          reportId: report.id,
          companyId: company?.id || null,
          overallRiskLevel: pipelineResult.riskAssessment.overallRiskLevel || 'MODERATE',
          marketRisksJson: pipelineResult.riskAssessment.marketRisks || [],
          companyRisksJson: pipelineResult.riskAssessment.companyRisks || [],
          concentrationRisksJson: pipelineResult.riskAssessment.concentrationRisks || [],
          liquidityNotes: pipelineResult.riskAssessment.liquidityNotes || '',
          dataUncertaintyNotes: pipelineResult.riskAssessment.dataUncertaintyNotes || '',
        },
      });
    }

    await prisma.researchSession.update({
      where: { id: activeSessionId },
      data: { updatedAt: new Date() },
    });

    return { reportId: report.id, sessionId: activeSessionId };
  },
};
