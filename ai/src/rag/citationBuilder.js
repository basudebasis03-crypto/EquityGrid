export function formatEvidenceBlock(citedPassages = []) {
  if (!citedPassages || citedPassages.length === 0) {
    return 'NO OFFICIAL FILINGS OR VERIFIED RECORDS WERE RETRIEVED FOR THIS QUERY. Do NOT invent financial numbers; mark unverified statements [UNSOURCED] and explain missing data clearly.';
  }

  return citedPassages
    .map((c) => {
      const snippet = String(c.passage || '').trim();
      const bounded = snippet.length > 220 ? `${snippet.slice(0, 217)}...` : snippet;
      return `[${c.citationIndex}] (${c.sourceType} | ${c.date} | ${c.dataProvider} | ${c.ticker}) ${c.docName}\nExcerpt: "${bounded}"`;
    })
    .join('\n\n');
}

export function extractCitedIndices(texts = []) {
  const indices = new Set();
  const regex = /\[(\d+)\]/g;
  for (const txt of texts) {
    if (typeof txt !== 'string') continue;
    let m;
    while ((m = regex.exec(txt)) !== null) {
      const n = Number(m[1]);
      if (Number.isInteger(n) && n > 0) {
        indices.add(n);
      }
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}
