import { NewsItem } from '../types';

export const NEWS_ITEMS: NewsItem[] = [
  {
    id: 'news-1',
    ticker: 'AAPL',
    sector: 'Consumer Tech',
    headline: 'Apple Services revenue climbs 12.1% to $25.0B as profit margins hit 46.2%',
    summary:
      'Quarterly filing confirms recurring subscription and App Store growth lifted overall profitability.',
    source: 'SEC Quarterly Filing',
    timestamp: '14m ago',
    status: 'VERIFIED FILING',
    filingId: 'fil-aapl-1',
  },
  {
    id: 'news-2',
    ticker: 'SAP',
    sector: 'Enterprise Software',
    headline: 'SAP cloud revenue jumps 25% to €4.35B on strong corporate software demand',
    summary:
      'Quarterly report shows a €15.4B cloud order backlog and raised full-year cash flow outlook.',
    source: 'Frankfurt Exchange Filing',
    timestamp: '35m ago',
    status: 'VERIFIED FILING',
    filingId: 'fil-sap-1',
  },
  {
    id: 'news-3',
    ticker: 'NVDA',
    sector: 'Semiconductors',
    headline: 'Social channels circulate unconfirmed chip recall rumour without vendor notice',
    summary:
      'Anonymous posts claim shipment delays despite zero manufacturer alerts or exchange disclosures.',
    source: 'Rumour Filter',
    timestamp: '50m ago',
    status: 'FLAGGED: RUMOUR / HYPE',
    manipulationReason:
      'Zero official filing or customer notice exists; identical copy repeated across hype accounts.',
  },
  {
    id: 'news-4',
    ticker: 'RELIANCE',
    sector: 'Energy & Telecom',
    headline: 'Reliance Jio profit grows 16.4% as 5G tower spending eases',
    summary:
      'Company filing shows steady mobile user revenue growth alongside lower quarterly capital spending.',
    source: 'Exchange Filing',
    timestamp: '1h ago',
    status: 'VERIFIED FILING',
    filingId: 'fil-rel-1',
  },
  {
    id: 'news-5',
    ticker: 'TCS',
    sector: 'IT Services',
    headline: 'Institutional investors add $168M into major IT service stocks',
    summary:
      'End-of-day exchange trading data records steady institutional buying across large software exporters.',
    source: 'Exchange Market Data',
    timestamp: '2h ago',
    status: 'EXCHANGE DATA',
    filingId: 'fil-tcs-1',
  },
  {
    id: 'news-6',
    ticker: 'RELIANCE',
    sector: 'Energy & Telecom',
    headline: 'Viral clip promises guaranteed 40% spin-off IPO profit next week',
    summary:
      'Promotional videos circulate unverified listing dates and fixed return claims.',
    source: 'Rumour Filter',
    timestamp: '3h ago',
    status: 'FLAGGED: RUMOUR / HYPE',
    manipulationReason:
      'No official IPO prospectus exists, and fixed return guarantees violate market rules.',
  },
  {
    id: 'news-7',
    ticker: 'NVDA',
    sector: 'Semiconductors',
    headline: 'NVIDIA logs $30.8B Data Center revenue as new server chips ship',
    summary:
      'Quarterly filing confirms 112% annual segment growth and 73.0% gross profit margin guidance.',
    source: 'SEC Quarterly Filing',
    timestamp: '4h ago',
    status: 'VERIFIED FILING',
    filingId: 'fil-nvda-1',
  },
  {
    id: 'news-8',
    ticker: 'HDFCBANK',
    sector: 'Banking',
    headline: 'HDFC Bank retail deposits rise 18.2% with bad loans held at 1.33%',
    summary:
      'Quarterly investor report confirms steady deposit growth and healthy loan quality.',
    source: 'Investor Filing',
    timestamp: '5h ago',
    status: 'VERIFIED FILING',
    filingId: 'fil-hdfc-1',
  },
];
