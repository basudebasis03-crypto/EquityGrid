import { chunkDocument } from './chunker.js';

function tokenize(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s.%]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

/**
 * Deterministic BM25-inspired lexical + ticker + source-tier retriever over official filings and financial records.
 */
export function retrieveEvidence({
  query,
  tickers = [],
  filings = [],
  news = [],
  limit = 8,
}) {
  const queryTokens = tokenize(query);
  const tickerSet = new Set(tickers.map((t) => String(t).toUpperCase()));

  const chunks = [];
  for (const filing of filings) {
    chunks.push(...chunkDocument(filing));
  }

  for (const article of news) {
    if (article.verificationStatus === 'FLAGGED_RUMOUR' || article.status === 'FLAGGED: RUMOUR / HYPE') {
      continue; // Never retrieve unverified social hype as primary evidence
    }
    chunks.push({
      id: article.id,
      ticker: article.ticker,
      docName: `${article.source || article.newsSource?.name || 'Verified News'} — ${article.headline}`,
      sourceType: article.verificationStatus || article.status || 'News Release',
      date: article.publishedAt
        ? new Date(article.publishedAt).toISOString().slice(0, 10)
        : article.timestamp || 'Recent',
      sourceUrl: article.originalUrl || null,
      dataProvider: article.source || 'OPEN_NEWS',
      passage: article.summary || article.headline,
      highlightedPhrase: article.headline,
    });
  }

  const scored = chunks.map((chunk) => {
    const docTokens = tokenize(`${chunk.ticker} ${chunk.docName} ${chunk.passage}`);
    const freqMap = new Map();
    for (const tok of docTokens) {
      freqMap.set(tok, (freqMap.get(tok) || 0) + 1);
    }

    let score = 0;
    if (tickerSet.has(String(chunk.ticker || '').toUpperCase())) {
      score += 8;
    }
    if (/10-Q|10-K|Quarterly Filing|Regulatory Filing|SEC/i.test(chunk.sourceType)) {
      score += 2.5;
    }
    for (const qt of queryTokens) {
      const tf = freqMap.get(qt) || 0;
      if (tf > 0) {
        score += 1 + Math.log(1 + tf);
      }
    }
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  const selected = scored.slice(0, limit).map((item, idx) => ({
    ...item.chunk,
    citationIndex: idx + 1,
    relevanceScore: Number(item.score.toFixed(2)),
  }));

  return selected;
}
