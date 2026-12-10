import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Camera,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  GraduationCap,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { chatApi, researchApi } from '../../services/endpoints.js';
import {
  buildInitialChatSessions,
  buildPreloadedResearch,
  PRELOADED_FILINGS,
} from '../../utils/researchTemplates.js';
import { AnimatedNumber } from '../common/AnimatedNumber.jsx';
import { EquityGridLogo } from '../common/EquityGridLogo.jsx';
import { ResearcherGuidancePanel } from '../research/ResearcherGuidancePanel.jsx';
import { CameraCaptureModal } from './CameraCaptureModal.jsx';

const SIDEBAR_CATEGORIES = ['Stock Outlooks', 'Risk & Sector Checks', 'Filing Checks'];

const WELCOME_STARTER_PILLS = [
  {
    label: '3-Agent Market Ups & Downs Debate',
    ticker: '',
    query:
      'Run a 3-agent debate predicting future stock market ups and downs across S&P 500, NIFTY 50, and major tech leaders.',
    category: 'Stock Outlooks',
  },
  {
    label: 'Analyze AAPL services & margins',
    ticker: 'AAPL',
    query: 'Analyze Apple revenue, services growth, and profit margins.',
    category: 'Stock Outlooks',
  },
  {
    label: 'Market value of Royal Enfield stock',
    ticker: 'EICHERMOT',
    query: 'Tell me the market value and listed parent share price of Royal Enfield stock.',
    category: 'Stock Outlooks',
  },
  {
    label: 'Compare TCS vs SAP',
    ticker: 'TCS',
    query: 'Compare TCS and SAP using fundamental indicators and cloud/IT growth.',
    category: 'Stock Outlooks',
  },
  {
    label: 'Check NVDA financial performance',
    ticker: 'NVDA',
    query: "Analyze NVIDIA's financial performance, valuation risk, and data center outlook.",
    category: 'Risk & Sector Checks',
  },
  {
    label: 'Verify Reliance Q3 filings',
    ticker: 'RELIANCE',
    query: 'Analyze Reliance latest company filing, Jio profit growth, and lower 5G spending.',
    category: 'Filing Checks',
  },
];

const VOICE_DEMO_SAMPLES = [
  'Predict stock market ups and downs over the next 3 months.',
  'Explain risks associated with NVIDIA stock over 4 weeks.',
  'Compare TCS and SAP using fundamental indicators.',
];

const KNOWN_TICKERS = [
  'AAPL',
  'NVDA',
  'SAP',
  'RELIANCE',
  'TCS',
  'HDFCBANK',
  'EICHERMOT',
  'SUNPHARMA',
  'ITC',
  'MSFT',
  'TSLA',
  'GOOGL',
  'AMZN',
  'META',
  'INFY',
];

const QUERY_COMPANY_MAP = [
  [/\broyal\s*enfield\b|\beicher\s*motors\b|\beichermot\b/i, 'EICHERMOT'],
  [/\bsun\s*pharma\b/i, 'SUNPHARMA'],
  [/\bitc\b/i, 'ITC'],
  [/\bapple\b/i, 'AAPL'],
  [/\bnvidia\b/i, 'NVDA'],
  [/\bmicrosoft\b/i, 'MSFT'],
  [/\btesla\b/i, 'TSLA'],
  [/\bgoogle\b|\balphabet\b/i, 'GOOGL'],
  [/\bamazon\b/i, 'AMZN'],
  [/\breliance\b|\bjio\b/i, 'RELIANCE'],
  [/\binfosys\b/i, 'INFY'],
  [/\bhdfc\b/i, 'HDFCBANK'],
];

export const AiResearchChat = ({ selectedTicker, onSelectTicker, openRequest }) => {
  const [sessions, setSessions] = useState(() => buildInitialChatSessions());
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [queryInput, setQueryInput] = useState('');
  const [attachedImage, setAttachedImage] = useState(null);
  const [attachedDocs, setAttachedDocs] = useState([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [experienceLevel, setExperienceLevel] = useState('BEGINNER');
  const [showGuideDrawer, setShowGuideDrawer] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatusNote, setVoiceStatusNote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pendingQueryLabel, setPendingQueryLabel] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const [activeAgentTab, setActiveAgentTab] = useState({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [highlightedFilingId, setHighlightedFilingId] = useState(null);
  const [highlightPulseKey, setHighlightPulseKey] = useState(0);
  const [speakingId, setSpeakingId] = useState(null);

  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const docInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const voiceTimerRef = useRef(null);
  const feedEndRef = useRef(null);

  // Hydrate saved research sessions from PostgreSQL if authenticated & available
  useEffect(() => {
    researchApi
      .listSessions()
      .then((data) => {
        const dbSessions = data?.sessions || [];
        if (dbSessions.length === 0) return;
        const mapped = dbSessions.map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category || 'Stock Outlooks',
          ticker: s.ticker,
          updatedAt: new Date(s.updatedAt).toLocaleDateString(),
          isPreloaded: false,
          analyses: (s.reports || []).map((r) => ({
            id: r.id,
            query: r.query,
            ticker: r.ticker,
            headline: r.headline,
            timestamp: new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            forecast: r.forecastJson || {
              probability: 55,
              direction: 'NEUTRAL',
              benchmark: 'Market Index',
              horizon: '4 weeks',
              summary: 'Educational scenario analysis',
            },
            debate: r.debateJson || {
              bullAnalyst: r.bullishAnalysis,
              bearAnalyst: r.bearishAnalysis,
              riskMacroAuditor: r.riskAssessmentText,
              judgeThesis: r.balancedConclusion,
            },
            report: {
              executiveSummary: r.executiveSummary,
              companyOverview: r.companyOverview,
              financialPerformance: r.financialPerformance,
              bullishAnalysis: r.bullishAnalysis,
              bearishAnalysis: r.bearishAnalysis,
              fundamentalAnalysis: r.fundamentalAnalysis,
              riskAssessment: r.riskAssessmentText,
              relevantNews: r.newsAnalysis,
              importantIndicators: r.indicatorsJson || [],
              missingInformation: r.missingInformation || [],
              researchLimitations: r.researchLimitations || [],
              balancedConclusion: r.balancedConclusion,
              furtherResearchSuggestions: r.furtherResearchSuggestions || [],
            },
            finalAnswer: r.finalAnswer,
            citedFilings: (r.citations || []).map((c) => ({
              id: c.id,
              citationIndex: c.citationIndex,
              docName: c.title,
              sourceType: c.sourceType,
              date: c.publishedDate,
              sourceUrl: c.sourceUrl,
              passage: c.excerpt,
            })),
            rejectedClaims: r.rejectedClaimsJson || [],
            disclaimerText: r.disclaimerText,
            isLiveGemini: true,
          })),
        }));
        setSessions((prev) => [...mapped, ...prev.filter((p) => p.isPreloaded)]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!openRequest) return;
    const match = sessions.find((s) => s.ticker === openRequest.ticker);
    if (match) {
      setActiveSessionId(match.id);
    } else {
      const created = {
        id: `session-${openRequest.ticker}-${openRequest.nonce}`,
        title: `${openRequest.ticker} Research`,
        category: 'Stock Outlooks',
        ticker: openRequest.ticker,
        updatedAt: 'Sample',
        isPreloaded: true,
        analyses: [buildPreloadedResearch(openRequest.ticker, `Analyze ${openRequest.ticker} for next 4 weeks`)],
      };
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
    }
    setErrorMsg(null);
    setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openRequest?.nonce]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(136, el.scrollHeight)}px`;
  }, [queryInput]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId]
  );

  const latestAnalysis = activeSession
    ? activeSession.analyses[activeSession.analyses.length - 1] ?? null
    : null;

  const activeFilingsForTicker = useMemo(() => {
    const targetTicker = activeSession?.ticker ?? selectedTicker;
    const matched = PRELOADED_FILINGS.filter((f) => f.ticker === targetTicker);
    return matched.length > 0 ? matched : PRELOADED_FILINGS.slice(0, 3);
  }, [activeSession?.ticker, selectedTicker]);

  const handleNewResearchChat = () => {
    setActiveSessionId(null);
    setQueryInput('');
    setAttachedImage(null);
    setAttachedDocs([]);
    setErrorMsg(null);
    setDrawerOpen(false);
    setMobileSidebarOpen(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    window.setTimeout(() => textareaRef.current?.focus(), 60);
  };

  const handleSelectSession = (session) => {
    setActiveSessionId(session.id);
    onSelectTicker(session.ticker);
    setErrorMsg(null);
    setDrawerOpen(false);
    setMobileSidebarOpen(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  };

  const handleCitationClick = (analysis, citationNum) => {
    const found =
      analysis.citedFilings.find((f) => f.citationIndex === citationNum) ??
      analysis.citedFilings[citationNum - 1] ??
      PRELOADED_FILINGS.find((f) => f.citationIndex === citationNum);

    if (found) {
      setHighlightedFilingId(found.id);
      setHighlightPulseKey((k) => k + 1);
      setDrawerOpen(true);
    }
  };

  const renderCitedText = (text, analysis) => {
    if (!text) return null;
    const parts = String(text).split(/(\[\d+\]|\[UNSOURCED(?:\s*-\s*REJECTED)?\])/g);
    return parts.map((part, idx) => {
      if (part.startsWith('[UNSOURCED')) {
        return (
          <span
            key={idx}
            className="inline-flex items-center mx-1 px-1.5 py-0.5 rounded bg-monochrome-hatch border border-dashed border-[#94A3B8] dark:border-[#38BDF8]/50 text-[#0F172A] dark:text-[#F1F5F9] font-pixel text-[9px]"
          >
            [UNSOURCED]
          </span>
        );
      }
      const match = part.match(/^\[(\d+)\]$/);
      if (match) {
        const num = Number(match[1]);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => handleCitationClick(analysis, num)}
            title={`View source [${num}]`}
            className="btn-bubble inline-flex items-center justify-center mx-0.5 px-1.5 py-0 bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] font-pixel text-[9px] align-super cursor-pointer"
          >
            [{num}]
          </button>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const renderBullets = (rawText, analysis) => {
    const lines = String(rawText || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return (
      <ul className="flex flex-col gap-1.5">
        {lines.map((line, i) => {
          const cleanLine = line.replace(/^[•\-*]\s*/, '');
          return (
            <li
              key={i}
              className="flex items-start gap-2 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed"
            >
              <span className="text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0">•</span>
              <span>{renderCitedText(cleanLine, analysis)}</span>
            </li>
          );
        })}
      </ul>
    );
  };

  const handleVoiceReadout = (analysis) => {
    if (!analysis) return;
    if (speakingId === analysis.id) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingId(null);
      return;
    }

    const cleanSpeechText = `${analysis.headline}. ${analysis.forecast?.summary || ''}. ${analysis.debate?.judgeThesis || ''}. ${analysis.finalAnswer}`
      .replace(/\[\d+\]/g, '')
      .replace(/\[UNSOURCED(?:\s*-\s*REJECTED)?\]/g, 'Unsourced claim.');

    setSpeakingId(analysis.id);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanSpeechText);
      utterance.lang = 'en-US';
      utterance.rate = 0.96;
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopVoiceTyping = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (voiceTimerRef.current) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setIsListening(false);
    setVoiceStatusNote(null);
  };

  const startSimulatedVoiceFallback = () => {
    setIsListening(true);
    setVoiceStatusNote('Listening...');
    const sample = VOICE_DEMO_SAMPLES[Math.floor(Math.random() * VOICE_DEMO_SAMPLES.length)];
    voiceTimerRef.current = window.setTimeout(() => {
      setQueryInput((prev) => (prev.trim() ? `${prev.trim()} ${sample}` : sample));
      setIsListening(false);
      setVoiceStatusNote(null);
      voiceTimerRef.current = null;
      textareaRef.current?.focus();
    }, 1900);
  };

  const handleToggleVoiceTyping = () => {
    if (isListening) {
      stopVoiceTyping();
      return;
    }
    const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      startSimulatedVoiceFallback();
      return;
    }
    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      let receivedTranscript = false;
      recognition.onresult = (event) => {
        receivedTranscript = true;
        const transcript = Array.from(event.results)
          .map((res) => res[0]?.transcript ?? '')
          .join(' ')
          .trim();
        if (transcript) setQueryInput(transcript);
      };
      recognition.onerror = () => {
        recognitionRef.current = null;
        if (!receivedTranscript) startSimulatedVoiceFallback();
        else {
          setIsListening(false);
          setVoiceStatusNote(null);
        }
      };
      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        setVoiceStatusNote(null);
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      setVoiceStatusNote('Listening...');
      recognition.start();
    } catch {
      startSimulatedVoiceFallback();
    }
  };

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setAttachedImage({
          dataUrl: result,
          mimeType: file.type || 'image/png',
          name: file.name || 'chart-snapshot.png',
        });
      }
    };
    reader.readAsDataURL(file);

    setUploadingAttachment(true);
    setUploadProgress(15);
    setErrorMsg(null);
    try {
      const res = await chatApi.uploadImage({
        file,
        kind: 'IMAGE',
        sessionId: activeSession && !activeSession.isPreloaded ? activeSession.id : undefined,
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      if (res?.attachment?.id) {
        setAttachedImage((prev) => ({
          ...(prev || {}),
          attachmentId: res.attachment.id,
          ocrUsed: res.attachment.extraction?.ocrUsed,
          extractedPreview: res.attachment.extraction?.extractedPreview || '',
          name: res.attachment.originalName || file.name,
          mimeType: res.attachment.mimeType || file.type || 'image/png',
        }));
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.error?.message || err.message || 'Image upload failed.');
    } finally {
      setUploadingAttachment(false);
      setUploadProgress(0);
    }
  };

  const handleCameraCaptured = async (capture) => {
    setAttachedImage(capture);
    setUploadingAttachment(true);
    setUploadProgress(20);
    setErrorMsg(null);
    try {
      const base64Only = capture.dataUrl.split(',')[1] || '';
      const res = await chatApi.uploadImage({
        imageBase64: base64Only,
        imageMimeType: capture.mimeType,
        fileName: capture.name,
        kind: 'CAMERA',
        sessionId: activeSession && !activeSession.isPreloaded ? activeSession.id : undefined,
      });
      if (res?.attachment?.id) {
        setAttachedImage((prev) => ({
          ...(prev || capture),
          attachmentId: res.attachment.id,
          ocrUsed: res.attachment.extraction?.ocrUsed,
          extractedPreview: res.attachment.extraction?.extractedPreview || '',
        }));
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.error?.message || err.message || 'Camera image upload failed.');
    } finally {
      setUploadingAttachment(false);
      setUploadProgress(0);
    }
  };

  const handleDocumentSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingAttachment(true);
    setUploadProgress(15);
    setErrorMsg(null);
    try {
      const res = await chatApi.uploadDocument({
        file,
        sessionId: activeSession && !activeSession.isPreloaded ? activeSession.id : undefined,
        onUploadProgress: (evt) => {
          if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        },
      });
      if (res?.attachment) {
        setAttachedDocs((prev) => [...prev, res.attachment]);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.error?.message || err.message || 'Document upload or extraction failed.');
    } finally {
      setUploadingAttachment(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async () => {
    const id = attachedImage?.attachmentId;
    setAttachedImage(null);
    if (id) {
      await chatApi.deleteAttachment(id).catch(() => {});
    }
  };

  const handleRemoveDoc = async (docId) => {
    setAttachedDocs((prev) => prev.filter((d) => d.id !== docId));
    await chatApi.deleteAttachment(docId).catch(() => {});
  };

  const detectCategory = (text, fallback) => {
    if (fallback) return fallback;
    const lower = text.toLowerCase();
    if (lower.includes('risk') || lower.includes('drop') || lower.includes('swing')) {
      return 'Risk & Sector Checks';
    }
    if (lower.includes('filing') || lower.includes('rumour') || lower.includes('verify')) {
      return 'Filing Checks';
    }
    return 'Stock Outlooks';
  };

  const handleDownloadReport = (analysis) => {
    if (!analysis) return;
    const r = analysis.report || {};
    const md = [
      `# EquityGrid Research Report — ${analysis.ticker}`,
      `**Headline:** ${analysis.headline}`,
      `**Query:** ${analysis.query}`,
      `**Generated:** ${analysis.timestamp}`,
      '',
      '## Executive Summary',
      r.executiveSummary || analysis.finalAnswer,
      '',
      '## Company Overview',
      r.companyOverview || 'N/A',
      '',
      '## Financial Performance',
      r.financialPerformance || 'N/A',
      '',
      '## Bullish Analysis',
      r.bullishAnalysis || analysis.debate?.bullAnalyst,
      '',
      '## Bearish Analysis',
      r.bearishAnalysis || analysis.debate?.bearAnalyst,
      '',
      '## Fundamental Analysis',
      r.fundamentalAnalysis || 'N/A',
      '',
      '## Risk Assessment',
      r.riskAssessment || analysis.debate?.riskMacroAuditor,
      '',
      '## Relevant News',
      r.relevantNews || 'N/A',
      '',
      '## Evidence and Citations',
      ...(analysis.citedFilings || []).map(
        (c) => `- [${c.citationIndex}] ${c.docName} (${c.sourceType}, ${c.date}): "${c.passage}"`
      ),
      '',
      '## Missing Information & Limitations',
      ...(r.missingInformation || []).map((m) => `- ${m}`),
      ...(r.researchLimitations || []).map((l) => `- ${l}`),
      '',
      '## Balanced Conclusion',
      r.balancedConclusion || analysis.debate?.judgeThesis,
      '',
      '---',
      analysis.disclaimerText ||
        'Educational research only. Not investment advice. Verify official filings.',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `equitygrid-${analysis.ticker.toLowerCase()}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runLiveResearch = async (promptText, options = {}) => {
    if (loading) return;
    if (isListening) stopVoiceTyping();

    const trimmed =
      promptText.trim() ||
      (attachedImage
        ? `Analyze uploaded chart or image (${attachedImage.name})`
        : attachedDocs.length > 0
          ? `Analyze uploaded financial document(s): ${attachedDocs.map((d) => d.originalName).join(', ')}`
          : '');

    if (!trimmed) return;

    const imageSnapshot = attachedImage;
    const docsSnapshot = attachedDocs;
    const attachmentIds = [
      ...(imageSnapshot?.attachmentId ? [imageSnapshot.attachmentId] : []),
      ...docsSnapshot.map((d) => d.id).filter(Boolean),
    ];
    const upper = trimmed.toUpperCase();
    const aliasMatch = QUERY_COMPANY_MAP.find(([rx]) => rx.test(trimmed))?.[1];
    const tickerRegexMatch = KNOWN_TICKERS.find((t) => new RegExp(`\\b${t}\\b`, 'i').test(upper));
    const dollarTicker = upper.match(/\$([A-Z]{1,6})\b/)?.[1];
    const isMarketWide =
      /\b(stock market|nifty|sensex|s&p|nasdaq|ups and downs|overall market|macro)\b/i.test(trimmed);

    const detectedTicker =
      options.explicitTicker !== undefined
        ? options.explicitTicker
        : tickerRegexMatch ||
          aliasMatch ||
          dollarTicker ||
          (!isMarketWide && activeSession?.ticker && activeSession.ticker !== 'MARKET'
            ? activeSession.ticker
            : '');

    if (detectedTicker && detectedTicker !== selectedTicker && KNOWN_TICKERS.includes(detectedTicker)) {
      onSelectTicker(detectedTicker);
    }

    const relevantFilings = detectedTicker
      ? PRELOADED_FILINGS.filter((f) => f.ticker === detectedTicker)
      : [];
    const contextFilings = relevantFilings.map((f, i) => ({
      ...f,
      citationIndex: i + 1,
    }));

    setLoading(true);
    setPendingQueryLabel(trimmed);
    setErrorMsg(null);
    setQueryInput('');
    setAttachedImage(null);
    setAttachedDocs([]);

    try {
      const imageBase64 = imageSnapshot ? imageSnapshot.dataUrl.split(',')[1] ?? '' : undefined;

      const data = await researchApi.run({
        query: trimmed,
        ticker: detectedTicker,
        sessionId: activeSession && !activeSession.isPreloaded ? activeSession.id : null,
        experienceLevel,
        contextFilings,
        attachmentIds,
        imageBase64,
        imageMimeType: imageSnapshot?.mimeType,
      });

      if (data.isOffTopic) {
        setErrorMsg(
          data.guardrailMessage ||
            'EquityGrid AI discusses strictly stock market research, companies, indices, and financial filings.'
        );
        setQueryInput(promptText);
        return;
      }

      if (data.needsClarification) {
        setErrorMsg(data.clarificationQuestion);
        setQueryInput(promptText);
        return;
      }

      const newAnalysis = {
        id: data.reportId || `live-${Date.now()}`,
        query: trimmed,
        ticker: data.ticker || detectedTicker,
        headline: data.headline || `${detectedTicker} Multi-Agent Research Report`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        forecast: data.forecast || {
          probability: 55,
          direction: 'NEUTRAL',
          benchmark: 'Market Index',
          horizon: '4 weeks',
          summary: 'Educational scenario analysis based on verified sources.',
        },
        debate: data.debate || {
          bullAnalyst: '',
          bearAnalyst: '',
          riskMacroAuditor: '',
          judgeThesis: '',
        },
        report: data.report || null,
        riskAssessment: data.riskAssessment || null,
        agentRuns: data.agentRuns || [],
        evaluation: data.evaluation || null,
        finalAnswer: data.finalAnswer || '',
        citedFilings: data.citedFilings?.length > 0 ? data.citedFilings : contextFilings,
        rejectedClaims: Array.isArray(data.rejectedClaims) ? data.rejectedClaims : [],
        disclaimerText: data.disclaimerText,
        entityResolution: data.entityResolution || null,
        backtestForecast: data.backtestForecast || null,
        attachmentsUsed: data.attachmentsUsed || (docsSnapshot.length > 0 ? docsSnapshot : undefined),
        isLiveGemini: true,
        attachedImage: imageSnapshot ?? undefined,
      };

      if (activeSession) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSession.id
              ? {
                  ...s,
                  id: data.sessionId || s.id,
                  isPreloaded: false,
                  updatedAt: 'Just now',
                  analyses: [...s.analyses, newAnalysis],
                }
              : s
          )
        );
        if (data.sessionId && activeSession.id !== data.sessionId) {
          setActiveSessionId(data.sessionId);
        }
      } else {
        const shortTitle = trimmed.length > 30 ? `${trimmed.slice(0, 28).trim()}…` : trimmed;
        const newSession = {
          id: data.sessionId || `chat-${Date.now()}`,
          title: shortTitle,
          category: detectCategory(trimmed, options.category),
          ticker: newAnalysis.ticker,
          updatedAt: 'Just now',
          isPreloaded: false,
          analyses: [newAnalysis],
        };
        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
      }

      window.setTimeout(() => {
        feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 120);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to reach AI research service.');
      setQueryInput(promptText);
      if (imageSnapshot) setAttachedImage(imageSnapshot);
      if (docsSnapshot.length > 0) setAttachedDocs(docsSnapshot);
    } finally {
      setLoading(false);
      setPendingQueryLabel(null);
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleNewResearchChat}
          className="btn-bubble btn-bubble-cyan flex-1 px-3.5 py-2.5 border text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>New Research Chat</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close chat history sidebar"
          className="lg:hidden btn-bubble p-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-5">
        {SIDEBAR_CATEGORIES.map((category) => {
          const items = sessions.filter((s) => s.category === category);
          if (items.length === 0) return null;
          return (
            <div key={category} className="flex flex-col gap-1.5">
              <div className="px-2 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                {category}
              </div>
              <div className="flex flex-col gap-1">
                {items.map((session) => {
                  const isActive = activeSessionId === session.id;
                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => handleSelectSession(session)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#E2E8F0]/75 dark:bg-[#111C33] border-[#0284C7] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9]'
                          : 'bg-transparent border-transparent hover:bg-[#F4F7FB] dark:hover:bg-[#111C33]/60 hover:border-[#CBD5E1] dark:hover:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{session.title}</div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5 flex items-center gap-1.5">
                        <span className="font-pixel text-[9px] text-[#0284C7] dark:text-[#38BDF8]">
                          {session.ticker}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{session.updatedAt}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-3 border-t border-[#CBD5E1] dark:border-[#1E2E4D] px-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
        7-Agent LangGraph Engine · Grounded in verified filings
      </div>
    </div>
  );

  const renderMultimodalInputBar = (centered) => (
    <div className={`w-full ${centered ? 'max-w-3xl mx-auto' : ''}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLiveResearch(queryInput);
        }}
        className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] focus-within:border-[#0284C7] dark:focus-within:border-[#38BDF8] rounded-[28px] px-3 sm:px-4 py-2.5 shadow-sm transition-colors flex flex-col gap-2"
      >
        <AnimatePresence>
          {attachedImage && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-2.5 py-2 self-start max-w-full"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={attachedImage.dataUrl}
                  alt={attachedImage.name}
                  className="w-9 h-9 rounded-lg object-cover border border-[#CBD5E1] dark:border-[#1E2E4D] shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate max-w-[180px] sm:max-w-[260px]">
                    {attachedImage.name}
                  </div>
                  <div className="text-[11px] text-[#0284C7] dark:text-[#38BDF8]">
                    {attachedImage.ocrUsed ? 'Image + OCR text extracted' : 'Chart / table snapshot ready'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveImage}
                aria-label="Remove attached image"
                className="btn-bubble p-1 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {attachedDocs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {attachedDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center gap-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-3 py-1.5 max-w-full"
              >
                <FileText className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate max-w-[180px] sm:max-w-[240px]">
                    {doc.originalName}
                  </div>
                  <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                    {doc.extraction?.extractionType || doc.mimeType}
                    {doc.extraction?.pageCount ? ` · ${doc.extraction.pageCount}p` : ''}
                    {doc.extraction?.sheetNames?.length ? ` · ${doc.extraction.sheetNames.length} sheet(s)` : ''}
                    {doc.extraction?.ocrUsed ? ' · OCR' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveDoc(doc.id)}
                  aria-label={`Remove ${doc.originalName}`}
                  className="btn-bubble p-1 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {uploadingAttachment && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F4F7FB] dark:bg-[#050914] border border-[#0284C7]/40 dark:border-[#38BDF8]/40 text-[11px] text-[#0284C7] dark:text-[#38BDF8]">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>Uploading &amp; extracting content ({uploadProgress || 50}%)…</span>
          </div>
        )}

        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-between gap-3 bg-[#F4F7FB] dark:bg-[#050914] border border-[#0284C7]/45 dark:border-[#38BDF8]/50 rounded-2xl px-3.5 py-2"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex items-end gap-1 h-4" aria-hidden="true">
                  {[0, 120, 240, 160, 80].map((delay, i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${delay}ms` }}
                      className="eg-voice-bar w-1 h-4 rounded-full bg-[#0284C7] dark:bg-[#38BDF8]"
                    />
                  ))}
                </div>
                <span className="text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {voiceStatusNote || 'Listening...'}
                </span>
              </div>
              <button
                type="button"
                onClick={stopVoiceTyping}
                className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                Stop
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="Upload chart or financial screenshot image"
          />
          <input
            ref={docInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,application/pdf,text/csv,text/plain"
            onChange={handleDocumentSelected}
            className="hidden"
            aria-label="Upload financial PDF, Word, Excel, CSV, or TXT document"
          />

          <textarea
            ref={textareaRef}
            rows={1}
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                runLiveResearch(queryInput);
              }
            }}
            placeholder="Ask EquityGrid AI about any company, filing, document, or chart..."
            aria-label="Ask EquityGrid AI about any company, filing, document, or chart"
            className="flex-1 bg-transparent px-2 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none resize-none max-h-[136px] leading-relaxed"
          />

          <div className="flex items-center gap-1.5 shrink-0 pb-0.5">
            <button
              type="button"
              onClick={handleToggleVoiceTyping}
              aria-label={isListening ? 'Stop voice typing' : 'Start voice typing'}
              title={isListening ? 'Stop voice typing' : 'Voice typing'}
              className={`btn-bubble w-9 h-9 border flex items-center justify-center cursor-pointer ${
                isListening
                  ? 'btn-bubble-active'
                  : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setCameraModalOpen(true)}
              aria-label="Open live camera to capture financial photo"
              title="Open live camera"
              className="btn-bubble w-9 h-9 border flex items-center justify-center cursor-pointer bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]"
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload JPG PNG WEBP financial image"
              title="Upload Image (JPG, PNG, WEBP)"
              className={`btn-bubble w-9 h-9 border flex items-center justify-center cursor-pointer ${
                attachedImage
                  ? 'btn-bubble-active'
                  : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => docInputRef.current?.click()}
              aria-label="Upload PDF DOCX XLSX CSV TXT document"
              title="Upload Document (PDF, DOCX, XLSX, CSV, TXT)"
              className={`btn-bubble w-9 h-9 border flex items-center justify-center cursor-pointer ${
                attachedDocs.length > 0
                  ? 'btn-bubble-active'
                  : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
              }`}
            >
              <FileUp className="w-4 h-4" />
            </button>

            <button
              type="submit"
              disabled={
                loading ||
                uploadingAttachment ||
                (!queryInput.trim() && !attachedImage && attachedDocs.length === 0)
              }
              aria-label="Send research query"
              className="btn-bubble btn-bubble-cyan h-9 px-4 border text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="hidden sm:inline">Analyzing</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Send</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {errorMsg && (
        <div className="mt-3 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#0284C7]/50 dark:border-[#38BDF8]/55 rounded-2xl px-4 py-2.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );

  return (
    <section aria-label="AI Stock Research Workspace" className="flex flex-col gap-4">
      <div className="eg-glass-card relative border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl overflow-hidden flex min-h-[680px]">
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              key="desktop-sidebar"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 268, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Research Chat History"
              className="hidden lg:flex flex-col shrink-0 bg-[#FFFFFF] dark:bg-[#0B1221] border-r border-[#CBD5E1] dark:border-[#1E2E4D] p-3.5 overflow-hidden"
            >
              <div className="w-[240px] h-full flex flex-col">{renderSidebarContent()}</div>
            </motion.aside>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {mobileSidebarOpen && (
            <>
              <motion.div
                key="mobile-sidebar-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileSidebarOpen(false)}
                className="lg:hidden fixed inset-0 z-40 bg-[#050914]/60 backdrop-blur-[1px]"
              />
              <motion.aside
                key="mobile-sidebar"
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                aria-label="Mobile Research Chat History"
                className="lg:hidden fixed inset-y-0 left-0 z-50 w-[272px] bg-[#FFFFFF] dark:bg-[#0B1221] border-r border-[#CBD5E1] dark:border-[#1E2E4D] p-4 shadow-xl"
              >
                {renderSidebarContent()}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="flex-1 min-w-0 flex flex-col bg-transparent">
          <div className="bg-[#FFFFFF]/90 dark:bg-[#0B1221]/90 border-b border-[#CBD5E1] dark:border-[#1E2E4D] px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label={sidebarOpen ? 'Collapse chat history sidebar' : 'Expand chat history sidebar'}
                className="hidden lg:inline-flex btn-bubble p-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer shrink-0"
              >
                {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open chat history"
                className="lg:hidden btn-bubble p-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>

              <div className="min-w-0 flex items-center gap-2 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate max-w-[160px] sm:max-w-[260px]">
                  {activeSession ? activeSession.title : 'New Research Chat'}
                </span>
                {activeSession && (
                  <>
                    <span className="text-[#475569] dark:text-[#94A3B8]" aria-hidden="true">·</span>
                    <span className="font-pixel text-[10px] text-[#0284C7] dark:text-[#38BDF8] shrink-0">
                      {activeSession.ticker}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Research explanation depth"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3 py-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="BEGINNER">Beginner Guide</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>

              <button
                type="button"
                onClick={() => setShowGuideDrawer((v) => !v)}
                className={`btn-bubble px-3 py-1.5 border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  showGuideDrawer
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Research Guide</span>
              </button>

              <button
                type="button"
                disabled={!latestAnalysis}
                onClick={() => handleVoiceReadout(latestAnalysis)}
                aria-label={latestAnalysis && speakingId === latestAnalysis.id ? 'Stop audio playback' : 'Listen to AI response'}
                className={`btn-bubble px-3 py-1.5 border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  latestAnalysis && speakingId === latestAnalysis.id
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                }`}
              >
                {latestAnalysis && speakingId === latestAnalysis.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{latestAnalysis && speakingId === latestAnalysis.id ? 'Stop' : 'Listen'}</span>
              </button>

              {latestAnalysis && (
                <button
                  type="button"
                  onClick={() => handleDownloadReport(latestAnalysis)}
                  aria-label="Download research report"
                  className="btn-bubble px-3 py-1.5 border text-xs font-medium bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              )}

              {activeSession && (
                <button
                  type="button"
                  onClick={() => setDrawerOpen((v) => !v)}
                  className={`btn-bubble px-3 py-1.5 border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    drawerOpen
                      ? 'btn-bubble-active'
                      : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                  }`}
                >
                  <BookOpenCheck className="w-3.5 h-3.5" />
                  <span>Filings ({latestAnalysis?.citedFilings.length ?? 0})</span>
                </button>
              )}
            </div>
          </div>

          {showGuideDrawer ? (
            <div className="p-4 sm:p-6 overflow-y-auto">
              <ResearcherGuidancePanel initialLevel={experienceLevel} />
            </div>
          ) : !activeSession ? (
            <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-10 sm:py-14">
              <motion.div
                key="welcome-hero"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="w-full max-w-3xl flex flex-col items-center text-center gap-7"
              >
                <EquityGridLogo variant="hero" showWordmark={true} />
                <div className="max-w-xl">
                  <h2 className="font-pixel text-lg sm:text-2xl text-[#0F172A] dark:text-[#F1F5F9] leading-snug text-balance">
                    Welcome to EquityGrid AI
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed mt-2.5">
                    7 specialized financial agents examine filings, fundamentals, risks, and news—synthesized by a neutral Judge with verified citations.
                  </p>
                </div>

                {renderMultimodalInputBar(true)}

                {loading && pendingQueryLabel && (
                  <div className="w-full bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex items-center justify-center gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Running 7-agent RAG research pipeline for “{pendingQueryLabel}”…</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {WELCOME_STARTER_PILLS.map((pill) => (
                    <button
                      key={pill.label}
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        runLiveResearch(pill.query, {
                          explicitTicker: pill.ticker,
                          category: pill.category,
                        })
                      }
                      className="btn-bubble px-4 py-2 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  <div className={`${drawerOpen ? 'xl:col-span-8' : 'xl:col-span-12'} flex flex-col gap-5`}>
                    {activeSession.analyses.map((analysis) => {
                      const currentTab = activeAgentTab[analysis.id] ?? 'all';
                      const isSpeaking = speakingId === analysis.id;
                      const agents = [
                        { id: 'bull', title: 'Agent 1 · Bullish Case', body: analysis.debate.bullAnalyst, delay: 0.06 },
                        { id: 'bear', title: 'Agent 2 · Bearish Case', body: analysis.debate.bearAnalyst, delay: 0.16 },
                        { id: 'risk', title: 'Agent 3 · Risk & Macro Strategist', body: analysis.debate.riskMacroAuditor, delay: 0.26 },
                      ];

                      return (
                        <motion.article
                          key={analysis.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                          className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#CBD5E1] dark:border-[#1E2E4D] pb-4">
                            <div className="flex flex-col gap-2">
                              <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                                <span className="font-pixel text-[10px] text-[#0284C7] dark:text-[#38BDF8] mr-1.5">
                                  {analysis.ticker}
                                </span>
                                · {analysis.query}
                              </div>
                              {analysis.attachedImage && (
                                <div className="flex items-center gap-2.5 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-2 self-start">
                                  <img
                                    src={analysis.attachedImage.dataUrl}
                                    alt={analysis.attachedImage.name}
                                    className="w-14 h-10 rounded-lg object-cover border border-[#CBD5E1] dark:border-[#1E2E4D]"
                                  />
                                  <span className="text-xs text-[#475569] dark:text-[#94A3B8] pr-1">
                                    {analysis.attachedImage.name}
                                  </span>
                                </div>
                              )}
                              {analysis.entityResolution?.resolutionNote && (
                                <div className="text-[11px] bg-[#F4F7FB] dark:bg-[#050914] border border-[#0284C7]/45 dark:border-[#38BDF8]/45 rounded-xl px-3 py-1.5 text-[#0F172A] dark:text-[#F1F5F9]">
                                  <strong>Parent Entity Resolved:</strong> {analysis.entityResolution.resolutionNote}
                                </div>
                              )}
                              {Array.isArray(analysis.attachmentsUsed) && analysis.attachmentsUsed.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {analysis.attachmentsUsed.map((att) => (
                                    <span
                                      key={att.id}
                                      className="text-[11px] px-2.5 py-1 rounded-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#0284C7] dark:text-[#38BDF8]"
                                    >
                                      {att.originalName}
                                      {att.ocrUsed ? ' (OCR)' : ''}
                                      {att.pageCount ? ` · ${att.pageCount}p` : ''}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                {analysis.headline}
                              </h3>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleVoiceReadout(analysis)}
                              className={`btn-bubble px-3.5 py-1.5 border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start cursor-pointer ${
                                isSpeaking
                                  ? 'btn-bubble-active'
                                  : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                              }`}
                            >
                              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                              <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                            </button>
                          </div>

                          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 py-3 flex flex-col gap-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <span className="font-pixel text-xs px-3 py-1.5 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] shrink-0">
                                  <AnimatedNumber value={analysis.forecast.probability} decimals={0} suffix="%" durationMs={420} />{' '}
                                  {analysis.forecast.direction}
                                </span>
                                <span className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                                  {analysis.forecast.summary}
                                </span>
                              </div>
                              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
                                vs {analysis.forecast.benchmark} · {analysis.forecast.horizon}
                              </span>
                            </div>
                            {analysis.forecast.uncertaintyNote && (
                              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                <strong>Scenario Basis:</strong> {analysis.forecast.methodology} (Data: {analysis.forecast.dataDate}). {analysis.forecast.uncertaintyNote}
                              </p>
                            )}
                            {(analysis.forecast.upsideScenario || analysis.forecast.downsideScenario) && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 mt-1 border-t border-[#CBD5E1]/70 dark:border-[#1E2E4D]/70 text-xs">
                                {analysis.forecast.upsideScenario && (
                                  <div className="bg-[#FFFFFF]/80 dark:bg-[#0B1221]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-2.5">
                                    <div className="font-semibold text-[#0284C7] dark:text-[#38BDF8] mb-0.5">
                                      Future Upside Case (Up Drivers)
                                    </div>
                                    <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                                      {analysis.forecast.upsideScenario}
                                    </p>
                                  </div>
                                )}
                                {analysis.forecast.downsideScenario && (
                                  <div className="bg-[#FFFFFF]/80 dark:bg-[#0B1221]/80 border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-2.5">
                                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-0.5">
                                      Future Downside Case (Down Triggers)
                                    </div>
                                    <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                                      {analysis.forecast.downsideScenario}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                            {analysis.forecast.expectedSwingProfile && (
                              <p className="text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                                <strong>Future Ups &amp; Downs Swing Profile:</strong> {analysis.forecast.expectedSwingProfile}
                              </p>
                            )}
                            {Array.isArray(analysis.forecast.keyTriggersToWatch) &&
                              analysis.forecast.keyTriggersToWatch.length > 0 && (
                                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                  <strong>Key Triggers to Watch:</strong>{' '}
                                  {analysis.forecast.keyTriggersToWatch.join(' · ')}
                                </p>
                              )}
                            {analysis.backtestForecast?.backtest?.available && (
                              <div className="mt-1 pt-2 border-t border-[#CBD5E1]/70 dark:border-[#1E2E4D]/70 flex flex-wrap items-center gap-3 text-[11px] text-[#334155] dark:text-[#CBD5E1]">
                                <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                                  Historical Backtest ({analysis.backtestForecast.backtest.sampleSize} sessions):
                                </span>
                                <span>MAE: {analysis.backtestForecast.backtest.mae}</span>
                                <span>RMSE: {analysis.backtestForecast.backtest.rmse}</span>
                                <span>
                                  Directional Accuracy: {analysis.backtestForecast.backtest.directionalAccuracyPct}%
                                </span>
                                <span>
                                  Ann. Volatility: {analysis.backtestForecast.backtest.annualizedVolatilityPct}%
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                                Multi-Agent Research Synthesis
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                  { id: 'all', label: 'All Agents' },
                                  { id: 'bull', label: 'Bull' },
                                  { id: 'bear', label: 'Bear' },
                                  { id: 'risk', label: 'Risk' },
                                  ...(analysis.report ? [{ id: 'full', label: 'Full Report' }] : []),
                                ].map((t) => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() =>
                                      setActiveAgentTab((prev) => ({
                                        ...prev,
                                        [analysis.id]: t.id,
                                      }))
                                    }
                                    className={`btn-bubble px-3 py-1 text-[11px] font-medium border cursor-pointer ${
                                      currentTab === t.id
                                        ? 'btn-bubble-active'
                                        : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#1E2E4D] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                                    }`}
                                  >
                                    {t.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {currentTab === 'full' && analysis.report ? (
                              <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-3 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
                                {[
                                  { title: 'Executive Summary', text: analysis.report.executiveSummary },
                                  { title: 'Company Overview', text: analysis.report.companyOverview },
                                  { title: 'Financial Performance', text: analysis.report.financialPerformance },
                                  { title: 'Fundamental Analysis', text: analysis.report.fundamentalAnalysis },
                                  { title: 'Risk Assessment', text: analysis.report.riskAssessment },
                                  { title: 'Relevant News', text: analysis.report.relevantNews },
                                  { title: 'Balanced Conclusion', text: analysis.report.balancedConclusion },
                                ].map(
                                  (sec) =>
                                    sec.text && (
                                      <div key={sec.title} className="border-b border-[#CBD5E1]/60 dark:border-[#1E2E4D]/60 pb-2.5 last:border-none">
                                        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">{sec.title}</div>
                                        <p>{renderCitedText(sec.text, analysis)}</p>
                                      </div>
                                    )
                                )}
                                {analysis.report.missingInformation?.length > 0 && (
                                  <div>
                                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">Missing Information &amp; Limitations</div>
                                    <ul className="list-disc pl-5 text-xs">
                                      {analysis.report.missingInformation.map((m, i) => (
                                        <li key={i}>{m}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {analysis.report.furtherResearchSuggestions?.length > 0 && (
                                  <div>
                                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">Further Research Suggestions</div>
                                    <ul className="list-disc pl-5 text-xs">
                                      {analysis.report.furtherResearchSuggestions.map((s, i) => (
                                        <li key={i}>{s}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            ) : currentTab === 'all' ? (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {agents.map((agent) => (
                                  <motion.div
                                    key={`${analysis.id}-${agent.id}`}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.24, delay: agent.delay, ease: [0.16, 1, 0.3, 1] }}
                                    className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-2"
                                  >
                                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{agent.title}</span>
                                    {renderBullets(agent.body, analysis)}
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4">
                                {agents
                                  .filter((a) => a.id === currentTab)
                                  .map((a) => (
                                    <div key={a.id} className="flex flex-col gap-2">
                                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{a.title}</span>
                                      {renderBullets(a.body, analysis)}
                                    </div>
                                  ))}
                              </div>
                            )}

                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.26, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                              className="bg-[#E2E8F0]/65 dark:bg-[#111C33] border border-[#0284C7]/45 dark:border-[#38BDF8]/50 rounded-2xl p-4 flex flex-col gap-1.5"
                            >
                              <span className="text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">Judge Thesis</span>
                              <p className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                                {renderCitedText(analysis.debate.judgeThesis, analysis)}
                              </p>
                            </motion.div>
                          </div>

                          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Plain-English Takeaway</span>
                              <span>Click [1], [2] to view source</span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                              {renderCitedText(analysis.finalAnswer, analysis)}
                            </p>
                          </div>

                          {analysis.rejectedClaims.length > 0 && (
                            <div className="bg-monochrome-hatch border border-dashed border-[#94A3B8] dark:border-[#38BDF8]/45 rounded-2xl px-4 py-3 flex flex-col gap-1">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                <ShieldAlert className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                                <span>Unverified Claim Rejected</span>
                              </div>
                              {analysis.rejectedClaims.map((claim, idx) => (
                                <p key={idx} className="text-xs text-[#334155] dark:text-[#CBD5E1]">
                                  {renderCitedText(claim, analysis)}
                                </p>
                              ))}
                            </div>
                          )}
                        </motion.article>
                      );
                    })}

                    {loading && pendingQueryLabel && (
                      <div className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex items-center gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                        <span>Running 7-agent RAG research pipeline for “{pendingQueryLabel}”…</span>
                      </div>
                    )}
                    <div ref={feedEndRef} />
                  </div>

                  <AnimatePresence>
                    {drawerOpen && (
                      <motion.aside
                        key="sources-card"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="eg-glass-card xl:col-span-4 border border-[#0284C7]/45 dark:border-[#38BDF8]/55 rounded-2xl p-5 flex flex-col gap-4 sticky top-4"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#CBD5E1] dark:border-[#1E2E4D] pb-3">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                              Verified Filing Sources
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDrawerOpen(false)}
                            aria-label="Close filing sources"
                            className="btn-bubble p-1.5 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-col gap-3 max-h-[520px] overflow-y-auto pr-1">
                          {(latestAnalysis && latestAnalysis.citedFilings.length > 0
                            ? latestAnalysis.citedFilings
                            : activeFilingsForTicker
                          ).map((filing) => {
                            const highlighted = highlightedFilingId === filing.id;
                            return (
                              <div
                                key={highlighted ? `${filing.id}-${highlightPulseKey}` : filing.id}
                                className={`rounded-2xl p-3.5 border transition-colors ${
                                  highlighted
                                    ? 'bg-[#E2E8F0]/70 dark:bg-[#111C33] border-[#0284C7] dark:border-[#38BDF8]'
                                    : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                  <span className="font-pixel text-[10px] px-2 py-0.5 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914]">
                                    [{filing.citationIndex}]
                                  </span>
                                  <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                                    {filing.sourceType} · {filing.date}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-2 mb-2">
                                  <h4 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                    {filing.docName}
                                  </h4>
                                  {filing.sourceUrl && (
                                    <a
                                      href={filing.sourceUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[#0284C7] dark:text-[#38BDF8] shrink-0"
                                      title="Open primary filing source"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                                <p
                                  className={`text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1] bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-2.5 ${
                                    highlighted ? 'eg-passage-highlight border-[#0284C7]/60 dark:border-[#38BDF8]/60' : ''
                                  }`}
                                >
                                  “{filing.passage}”
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </motion.aside>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] bg-[#FFFFFF]/85 dark:bg-[#0B1221]/85 px-4 sm:px-6 py-3.5">
                {renderMultimodalInputBar(false)}
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-[#475569] dark:text-[#94A3B8]">
        Educational research only. Not investment advice. Paper trades only.
      </p>

      <CameraCaptureModal
        open={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onCapture={handleCameraCaptured}
        onFallbackFile={() => fileInputRef.current?.click()}
      />
    </section>
  );
};
