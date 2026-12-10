const REQUIRED_REPORT_SECTIONS = [
  'executiveSummary',
  'companyOverview',
  'financialPerformance',
  'bullishAnalysis',
  'bearishAnalysis',
  'fundamentalAnalysis',
  'riskAssessment',
  'relevantNews',
  'balancedConclusion',
];

/**
 * Evaluates completeness, balance, citation grounding, and disclaimer compliance of a final report.
 */
export function evaluateResearchReport(pipelineOutput) {
  const report = pipelineOutput?.report || {};
  const missingSections = REQUIRED_REPORT_SECTIONS.filter(
    (key) => typeof report[key] !== 'string' || report[key].trim().length < 20
  );

  const citedCount = Array.isArray(pipelineOutput?.citedFilings)
    ? pipelineOutput.citedFilings.length
    : 0;
  const hasBull = Boolean(pipelineOutput?.debate?.bullAnalyst?.trim());
  const hasBear = Boolean(pipelineOutput?.debate?.bearAnalyst?.trim());
  const hasRisk = Boolean(pipelineOutput?.debate?.riskMacroAuditor?.trim());
  const hasDisclaimer = Boolean(pipelineOutput?.disclaimerText?.trim());
  const hasForecastMethodology = Boolean(pipelineOutput?.forecast?.methodology?.trim());

  const checks = [
    missingSections.length === 0,
    citedCount > 0 || (report.missingInformation?.length ?? 0) > 0,
    hasBull && hasBear && hasRisk,
    hasDisclaimer,
    hasForecastMethodology,
  ];

  const passedChecks = checks.filter(Boolean).length;
  const qualityScore = Math.round((passedChecks / checks.length) * 100);

  return {
    qualityScore,
    passedChecks,
    totalChecks: checks.length,
    missingSections,
    hasBalancedDebate: hasBull && hasBear && hasRisk,
    hasCitationsOrGapDisclosure: citedCount > 0 || (report.missingInformation?.length ?? 0) > 0,
    hasDisclaimer,
    hasForecastMethodology,
  };
}
