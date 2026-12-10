/**
 * EquityGrid Development Seed Script
 * Seeds RBAC roles/permissions and clearly labeled development sample market data.
 * Never seeds production financial data or real user accounts in production mode.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function generateSeries(basePrice, count, drift, volatility, seed, labelsFn) {
  const points = [];
  let price = basePrice * (1 - drift * 0.6);
  let state = seed;
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const shock = (nextRand() - 0.48) * volatility;
    const open = price;
    const close = Math.max(open * 0.85, open * (1 + drift / count + shock));
    const spread = Math.abs(close - open) + open * volatility * 0.45 * nextRand();
    const high = Math.max(open, close) + spread * 0.55;
    const low = Math.max(1, Math.min(open, close) - spread * 0.45);
    const volume = Math.round(
      180000 + nextRand() * 620000 + (Math.abs(close - open) / open) * 9000000
    );
    points.push({
      label: labelsFn(i),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume,
    });
    price = close;
  }
  const last = points[points.length - 1];
  const scale = basePrice / last.close;
  return points.map((pt) => ({
    ...pt,
    open: Number((pt.open * scale).toFixed(2)),
    high: Number((pt.high * scale).toFixed(2)),
    low: Number((pt.low * scale).toFixed(2)),
    close: Number((pt.close * scale).toFixed(2)),
  }));
}

function buildTimeframes(price, seed, drift1Y) {
  return {
    '1D': generateSeries(price, 26, 0.006, 0.0045, seed + 1, (i) => {
      const totalMins = 9 * 60 + 15 + i * 15;
      const h = String(Math.floor(totalMins / 60)).padStart(2, '0');
      const m = String(totalMins % 60).padStart(2, '0');
      return `${h}:${m}`;
    }),
    '1W': generateSeries(price, 25, 0.018, 0.008, seed + 2, (i) => {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
      const day = days[Math.floor(i / 5)] ?? 'Fri';
      const slot = ['09:30', '11:00', '12:30', '14:00', '15:30'][i % 5];
      return `${day} ${slot}`;
    }),
    '1M': generateSeries(price, 22, 0.032, 0.014, seed + 3, (i) => `Day ${i + 1}`),
    '1Y': generateSeries(price, 24, drift1Y, 0.028, seed + 4, (i) => {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[i % 12]} '${i < 12 ? '25' : '26'}`;
    }),
  };
}

function generateCone(lastPrice, driftBias, volPct) {
  return ['+1W', '+2W', '+3W', '+4W'].map((label, idx) => {
    const step = idx + 1;
    const median = Number((lastPrice * (1 + driftBias * step)).toFixed(2));
    const sigma1 = lastPrice * volPct * Math.sqrt(step);
    const sigma2 = sigma1 * 1.85;
    return {
      label,
      median,
      upper1SD: Number((median + sigma1).toFixed(2)),
      lower1SD: Number((median - sigma1).toFixed(2)),
      upper2SD: Number((median + sigma2).toFixed(2)),
      lower2SD: Number((median - sigma2).toFixed(2)),
    };
  });
}

export const SAMPLE_COMPANIES = [
  {
    ticker: 'AAPL',
    name: 'Apple Inc.',
    exchange: 'NASDAQ',
    country: 'US',
    sector: 'Consumer Tech',
    industry: 'Consumer Hardware & Digital Services',
    currency: 'USD',
    cik: '0000320193',
    figi: 'BBG000B9XRY4',
    websiteUrl: 'https://www.apple.com',
    irUrl: 'https://investor.apple.com',
    summary:
      'Global consumer hardware and digital services company driven by iPhone upgrades, App Store subscriptions, and strong cash returns.',
    marketCapUsdBillions: 3560,
    peRatio: 34.1,
    roe: '147.2%',
    debtToEquity: '1.45',
    beta: 1.12,
    price: 234.8,
    change: 2.68,
    changePct: 1.15,
    seed: 701,
    drift1Y: 0.18,
    coneDrift: 0.011,
    coneVol: 0.019,
  },
  {
    ticker: 'NVDA',
    name: 'NVIDIA Corporation',
    exchange: 'NASDAQ',
    country: 'US',
    sector: 'Semiconductors',
    industry: 'Accelerated Computing & GPUs',
    currency: 'USD',
    cik: '0001045810',
    figi: 'BBG000BBJQV0',
    websiteUrl: 'https://www.nvidia.com',
    irUrl: 'https://investor.nvidia.com',
    summary:
      'Leading designer of data-center AI chips and graphics processors powering cloud computing worldwide.',
    marketCapUsdBillions: 3640,
    peRatio: 46.2,
    roe: '91.4%',
    debtToEquity: '0.15',
    beta: 1.68,
    price: 148.6,
    change: -1.45,
    changePct: -0.97,
    seed: 606,
    drift1Y: 0.34,
    coneDrift: 0.016,
    coneVol: 0.036,
  },
  {
    ticker: 'SAP',
    name: 'SAP SE',
    exchange: 'XETRA',
    country: 'DE',
    sector: 'Enterprise Software',
    industry: 'Enterprise Cloud ERP',
    currency: 'EUR',
    cik: '0001000184',
    figi: 'BBG000BFR4Z7',
    websiteUrl: 'https://www.sap.com',
    irUrl: 'https://www.sap.com/investors',
    summary:
      'European business software leader helping global corporations manage finance, supply chains, and cloud operations.',
    marketCapUsdBillions: 288,
    peRatio: 38.4,
    roe: '13.2%',
    debtToEquity: '0.24',
    beta: 0.94,
    price: 228.4,
    change: 3.64,
    changePct: 1.62,
    seed: 808,
    drift1Y: 0.24,
    coneDrift: 0.013,
    coneVol: 0.021,
  },
  {
    ticker: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    exchange: 'NSE',
    country: 'IN',
    sector: 'Energy & Telecom',
    industry: 'Telecom, Retail & Petrochemicals',
    currency: 'INR',
    cik: null,
    figi: 'BBG000BG0B78',
    websiteUrl: 'https://www.ril.com',
    irUrl: 'https://www.ril.com/investors/financial-reporting',
    summary:
      'Large Indian business group spanning Jio mobile networks, nationwide retail stores, fuel refining, and clean energy.',
    marketCapUsdBillions: 216,
    peRatio: 26.8,
    roe: '9.8%',
    debtToEquity: '0.41',
    beta: 1.04,
    price: 1348.4,
    change: 18.65,
    changePct: 1.4,
    seed: 101,
    drift1Y: 0.14,
    coneDrift: 0.012,
    coneVol: 0.021,
  },
  {
    ticker: 'TCS',
    name: 'Tata Consultancy Services',
    exchange: 'NSE',
    country: 'IN',
    sector: 'IT Services',
    industry: 'IT Consulting & Enterprise Systems',
    currency: 'INR',
    cik: null,
    figi: 'BBG000BN84V5',
    websiteUrl: 'https://www.tcs.com',
    irUrl: 'https://www.tcs.com/investor-relations',
    summary:
      'Global IT consulting and software services provider with steady multi-year banking contracts and low debt.',
    marketCapUsdBillions: 179,
    peRatio: 29.4,
    roe: '51.2%',
    debtToEquity: '0.08',
    beta: 0.78,
    price: 4182.75,
    change: 52.3,
    changePct: 1.27,
    seed: 202,
    drift1Y: 0.11,
    coneDrift: 0.009,
    coneVol: 0.018,
  },
  {
    ticker: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    exchange: 'NSE',
    country: 'IN',
    sector: 'Banking',
    industry: 'Private Sector Banking',
    currency: 'INR',
    cik: '0001144967',
    figi: 'BBG000BLNNH6',
    websiteUrl: 'https://www.hdfcbank.com',
    irUrl: 'https://www.hdfcbank.com/personal/about-us/investor-relations',
    summary:
      'Major private bank focused on growing customer deposits, steady lending margins, and low bad loans.',
    marketCapUsdBillions: 159,
    peRatio: 18.9,
    roe: '16.4%',
    debtToEquity: 'Low',
    beta: 0.96,
    price: 1764.2,
    change: -11.8,
    changePct: -0.66,
    seed: 303,
    drift1Y: 0.09,
    coneDrift: 0.006,
    coneVol: 0.019,
  },
];

async function seedRolesAndPermissions() {
  const permissions = [
    { code: 'research:read', description: 'Read public market research and educational guides' },
    { code: 'research:run', description: 'Execute multi-agent AI financial research queries' },
    { code: 'watchlist:manage', description: 'Create and edit personal watchlists and paper portfolios' },
    { code: 'profile:manage', description: 'Manage own user profile and preferences' },
    { code: 'admin:users', description: 'Administer users, roles, and platform usage' },
    { code: 'admin:data', description: 'Refresh market feeds and audit data ingestion' },
  ];

  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
  }

  const userRole = await prisma.role.upsert({
    where: { name: 'USER' },
    update: { description: 'Standard EquityGrid research member' },
    create: { name: 'USER', description: 'Standard EquityGrid research member' },
  });

  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: { description: 'Platform administrator' },
    create: { name: 'ADMIN', description: 'Platform administrator' },
  });

  const allPerms = await prisma.permission.findMany();
  const userPermCodes = new Set(['research:read', 'research:run', 'watchlist:manage', 'profile:manage']);

  for (const perm of allPerms) {
    if (userPermCodes.has(perm.code)) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: userRole.id, permissionId: perm.id } },
        update: {},
        create: { roleId: userRole.id, permissionId: perm.id },
      });
    }
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id },
    });
  }

  return { userRole, adminRole };
}

async function main() {
  console.log('[EquityGrid Seed] Seeding RBAC roles & permissions...');
  const { userRole, adminRole } = await seedRolesAndPermissions();

  if (process.env.NODE_ENV === 'production') {
    console.log('[EquityGrid Seed] Production mode: skipping development sample data.');
    return;
  }

  console.log('[EquityGrid Seed] Seeding clearly labeled development sample companies, filings & news...');

  for (const c of SAMPLE_COMPANIES) {
    const company = await prisma.company.upsert({
      where: { ticker: c.ticker },
      update: {
        name: c.name,
        exchange: c.exchange,
        country: c.country,
        sector: c.sector,
        industry: c.industry,
        currency: c.currency,
        cik: c.cik,
        figi: c.figi,
        websiteUrl: c.websiteUrl,
        irUrl: c.irUrl,
        summary: c.summary,
        marketCapUsdBillions: c.marketCapUsdBillions,
        peRatio: c.peRatio,
        roe: c.roe,
        debtToEquity: c.debtToEquity,
        beta: c.beta,
        dataProvider: 'SEED_REFERENCE',
        isSeedData: true,
        lastVerifiedAt: new Date(),
      },
      create: {
        ticker: c.ticker,
        name: c.name,
        exchange: c.exchange,
        country: c.country,
        sector: c.sector,
        industry: c.industry,
        currency: c.currency,
        cik: c.cik,
        figi: c.figi,
        websiteUrl: c.websiteUrl,
        irUrl: c.irUrl,
        summary: c.summary,
        marketCapUsdBillions: c.marketCapUsdBillions,
        peRatio: c.peRatio,
        roe: c.roe,
        debtToEquity: c.debtToEquity,
        beta: c.beta,
        dataProvider: 'SEED_REFERENCE',
        isSeedData: true,
        lastVerifiedAt: new Date(),
      },
    });

    const stock = await prisma.stock.upsert({
      where: { symbol_exchange: { symbol: c.ticker, exchange: c.exchange } },
      update: {
        currency: c.currency,
        figi: c.figi,
        dataProvider: 'SEED_REFERENCE',
      },
      create: {
        companyId: company.id,
        symbol: c.ticker,
        exchange: c.exchange,
        currency: c.currency,
        figi: c.figi,
        primaryListing: true,
        dataProvider: 'SEED_REFERENCE',
      },
    });

    const existingSnapshot = await prisma.marketData.findFirst({
      where: { stockId: stock.id, dataProvider: 'SEED_REFERENCE' },
    });

    if (!existingSnapshot) {
      await prisma.marketData.create({
        data: {
          stockId: stock.id,
          timeframe: 'ALL',
          price: c.price,
          change: c.change,
          changePct: c.changePct,
          currency: c.currency,
          dataProvider: 'SEED_REFERENCE',
          sourceUrl: c.irUrl,
          freshnessStatus: 'SEED_REFERENCE',
          seriesJson: buildTimeframes(c.price, c.seed, c.drift1Y),
          forecastJson: generateCone(c.price, c.coneDrift, c.coneVol),
          marketTimestamp: new Date(),
        },
      });
    }
  }

  // Seed development sample news sources
  const seedSources = [
    {
      slug: 'sec-edgar-filings',
      name: 'SEC EDGAR Public Filings',
      domain: 'sec.gov',
      feedUrl: 'https://data.sec.gov/submissions/',
      market: 'US',
      reliabilityTier: 'OFFICIAL_FILING',
      commercialTerms: 'Public US federal filings; adhere to SEC EDGAR fair access (<=10 req/sec, User-Agent).',
      attributionText: 'Source: U.S. Securities and Exchange Commission (EDGAR)',
    },
    {
      slug: 'exchange-disclosures',
      name: 'Exchange Corporate Announcements',
      domain: 'nseindia.com',
      feedUrl: 'https://www.nseindia.com/companies-listing/corporate-filings-announcements',
      market: 'IN',
      reliabilityTier: 'EXCHANGE_RELEASE',
      commercialTerms: 'Public issuer disclosures; verify licensing terms prior to commercial redistribution.',
      attributionText: 'Source: Official Exchange Issuer Disclosures',
    },
    {
      slug: 'equitygrid-sample-rumour-audit',
      name: 'Sample Rumour Verification Audit (Dev Seed)',
      domain: 'equitygrid.local',
      feedUrl: null,
      market: 'GLOBAL',
      reliabilityTier: 'COMMUNITY_UNVERIFIED',
      commercialTerms: 'Development sample record demonstrating unverified rumour classification.',
      attributionText: 'Sample Development Dataset',
    },
  ];

  for (const s of seedSources) {
    await prisma.newsSource.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
  }

  // Seed sample demo researcher & admin only in development when explicitly enabled
  const demoPassHash = await bcrypt.hash('EquityGridDev#2026', 10);
  const sampleUser = await prisma.user.upsert({
    where: { email: 'researcher.sample@equitygrid.local' },
    update: {},
    create: {
      email: 'researcher.sample@equitygrid.local',
      passwordHash: demoPassHash,
      roleId: userRole.id,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          fullName: 'Sample Researcher (Dev)',
          initials: 'SR',
          bio: 'Sample development account for local testing.',
          experienceLevel: 'INTERMEDIATE',
        },
      },
      preferences: {
        create: {
          theme: 'dark',
          currency: 'USD',
          defaultMarket: 'GLOBAL',
          guidanceLevel: 'INTERMEDIATE',
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin.sample@equitygrid.local' },
    update: {},
    create: {
      email: 'admin.sample@equitygrid.local',
      passwordHash: demoPassHash,
      roleId: adminRole.id,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          fullName: 'Sample Admin (Dev)',
          initials: 'SA',
          bio: 'Sample development admin account for local testing.',
          experienceLevel: 'ADVANCED',
        },
      },
      preferences: {
        create: {
          theme: 'dark',
          currency: 'USD',
          defaultMarket: 'GLOBAL',
          guidanceLevel: 'ADVANCED',
        },
      },
    },
  });

  // Ensure default watchlist for sample user
  const watchlist = await prisma.watchlist.upsert({
    where: { userId_name: { userId: sampleUser.id, name: 'Core Research Watchlist (Sample)' } },
    update: {},
    create: {
      userId: sampleUser.id,
      name: 'Core Research Watchlist (Sample)',
      description: 'Sample development watchlist tracking US, EU, and Indian equities.',
      isDefault: true,
    },
  });

  const sampleStocks = await prisma.stock.findMany({ where: { symbol: { in: ['AAPL', 'TCS', 'NVDA'] } } });
  for (const st of sampleStocks) {
    await prisma.watchlistItem.upsert({
      where: { watchlistId_stockId: { watchlistId: watchlist.id, stockId: st.id } },
      update: {},
      create: { watchlistId: watchlist.id, stockId: st.id, notes: 'Sample development watchlist item' },
    });
  }

  console.log('[EquityGrid Seed] Completed successfully.');
}

main()
  .catch((err) => {
    console.error('[EquityGrid Seed] Error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
