import { createLLMProvider } from '../providers/llmProvider.js';
import { buildResearchGraph } from './researchGraph.js';

let compiledGraph = null;

function getCompiledGraph() {
  if (!compiledGraph) {
    compiledGraph = buildResearchGraph();
  }
  return compiledGraph;
}

/**
 * Executes the 7-agent LangGraph research workflow with timing, telemetry, and evaluation.
 */
export async function runResearchPipeline({
  query,
  ticker,
  comparedTickers = [],
  queryIntent = 'GENERAL_MARKET',
  entityResolution = null,
  backtestSummary = null,
  experienceLevel = 'BEGINNER',
  companySnapshot = null,
  financialStatements = [],
  filings = [],
  news = [],
  macroSummary = '',
  imageBase64 = '',
  imageMimeType = 'image/png',
  llmProvider = null,
}) {
  const provider = llmProvider || createLLMProvider();
  const startedAt = Date.now();
  const graph = getCompiledGraph();

  const finalState = await graph.invoke({
    query,
    ticker,
    comparedTickers,
    queryIntent,
    entityResolution,
    backtestSummary,
    experienceLevel,
    companySnapshot,
    financialStatements,
    filings,
    news,
    macroSummary,
    imageBase64,
    imageMimeType,
    llmProvider: provider,
  });

  return {
    ...finalState.finalReport,
    totalLatencyMs: Date.now() - startedAt,
  };
}
