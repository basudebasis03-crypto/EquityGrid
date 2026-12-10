/**
 * Chunks official company filings, financial summaries, and verified announcements
 * into normalized citation passages for RAG retrieval.
 */
export function chunkDocument(doc, maxChars = 750) {
  const text = String(doc.passage || doc.rawExcerpt || doc.summary || '').trim();
  if (!text) return [];

  if (text.length <= maxChars) {
    return [
      {
        id: doc.id,
        ticker: doc.ticker,
        docName: doc.docName || doc.title || 'Company Filing',
        sourceType: doc.sourceType || doc.formType || 'Regulatory Filing',
        date: doc.date || doc.filingDate || new Date().toISOString().slice(0, 10),
        sourceUrl: doc.sourceUrl || doc.documentUrl || null,
        dataProvider: doc.dataProvider || 'SEC_EDGAR',
        passage: text,
        highlightedPhrase: doc.highlightedPhrase || text.slice(0, 120),
      },
    ];
  }

  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const chunks = [];
  let buffer = '';
  let partIdx = 1;

  for (const sentence of sentences) {
    if ((buffer + ' ' + sentence).trim().length > maxChars && buffer.length > 0) {
      chunks.push({
        id: `${doc.id}-p${partIdx++}`,
        ticker: doc.ticker,
        docName: doc.docName || doc.title || 'Company Filing',
        sourceType: doc.sourceType || doc.formType || 'Regulatory Filing',
        date: doc.date || doc.filingDate || new Date().toISOString().slice(0, 10),
        sourceUrl: doc.sourceUrl || doc.documentUrl || null,
        dataProvider: doc.dataProvider || 'SEC_EDGAR',
        passage: buffer.trim(),
        highlightedPhrase: buffer.trim().slice(0, 120),
      });
      buffer = sentence;
    } else {
      buffer = `${buffer} ${sentence}`.trim();
    }
  }

  if (buffer.trim()) {
    chunks.push({
      id: `${doc.id}-p${partIdx}`,
      ticker: doc.ticker,
      docName: doc.docName || doc.title || 'Company Filing',
      sourceType: doc.sourceType || doc.formType || 'Regulatory Filing',
      date: doc.date || doc.filingDate || new Date().toISOString().slice(0, 10),
      sourceUrl: doc.sourceUrl || doc.documentUrl || null,
      dataProvider: doc.dataProvider || 'SEC_EDGAR',
      passage: buffer.trim(),
      highlightedPhrase: buffer.trim().slice(0, 120),
    });
  }

  return chunks;
}
