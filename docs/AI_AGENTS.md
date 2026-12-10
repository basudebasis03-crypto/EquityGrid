# Multi-Agent AI Research Architecture (`@equitygrid/ai`)

EquityGrid orchestrates 7 specialized financial research agents in JavaScript using `@langchain/langgraph` (`StateGraph`), Zod structured schemas, and configurable LLM adapters.

## Agents & Responsibilities

1. **Agent 1 — Data Research Agent (`dataResearchAgent.js`)**: Identifies company/ticker/market/horizon, audits data freshness and missing statements, and checks whether a clarifying question is needed.
2. **Agent 2 — Bullish Analyst Agent (`bullishAnalystAgent.js`)**: Evaluates growth drivers, margin expansion, and catalysts strictly grounded in `[N]` citations.
3. **Agent 3 — Bearish Analyst Agent (`bearishAnalystAgent.js`)**: Evaluates competitive pressure, margin headwinds, valuation risk, and downside scenarios.
4. **Agent 4 — Fundamental Analysis Agent (`fundamentalAnalysisAgent.js`)**: Analyzes revenue, profitability, cash flows, debt, ROE, and cross-period trends.
5. **Agent 5 — Risk Analysis Agent (`riskAnalysisAgent.js`)**: Evaluates market beta/volatility, concentration, liquidity, macro sensitivity, and data uncertainty.
6. **Agent 6 — News & Sentiment Agent (`newsSentimentAgent.js`)**: Classifies news against primary filings, detects duplicates, and surfaces unverified rumours.
7. **Agent 7 — Research Judge / Synthesis Agent (`researchJudgeAgent.js`)**: Neutrally compares Bull vs. Bear arguments, rejects unsupported claims (`[UNSOURCED]`), produces all 14 structured report sections, and attaches educational scenario methodology & disclaimers.

## RAG & Verification Guardrails

- **Chunking & Retrieval** (`ai/src/rag/`): Official filings and verified news are chunked and scored before being indexed `[1]..[N]`.
- **Claim Verification** (`ai/src/evaluation/claimVerifier.js`): Checks for fabricated citation indices outside `[1..N]` and flags prohibited investment-advice phrasing (`guaranteed profit`, `risk-free return`, etc.).
- **No Unconfigured Fabrication**: If `LLM_API_KEY` / `GEMINI_API_KEY` is missing, the provider throws `LLMConfigurationError` (HTTP 503) rather than faking AI output.
