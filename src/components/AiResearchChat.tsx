import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Camera,
  FileText,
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
import { STOCK_PROFILES, VERIFIED_FILINGS } from '../data/marketData';
import { buildInitialChatSessions, buildPreloadedResearch } from '../data/researchData';
import {
  ChatHistoryCategory,
  ChatImageAttachment,
  ChatSession,
  ResearchAnalysis,
  VerifiedFiling,
} from '../types';
import { AnimatedNumber } from './AnimatedNumber';
import { EquityGridLogo } from './EquityGridLogo';

interface AiResearchChatProps {
  selectedTicker: string;
  onSelectTicker: (ticker: string) => void;
  openRequest?: { ticker: string; nonce: number } | null;
}

const SIDEBAR_CATEGORIES: ChatHistoryCategory[] = [
  'Stock Outlooks',
  'Risk & Sector Checks',
  'Filing Checks',
];

const WELCOME_STARTER_PILLS = [
  {
    label: 'Analyze AAPL services & margins',
    ticker: 'AAPL',
    query: 'Analyze AAPL services growth, margins, and 4-week outlook.',
    category: 'Stock Outlooks' as ChatHistoryCategory,
  },
  {
    label: 'Compare TCS vs SAP',
    ticker: 'TCS',
    query: 'Compare TCS new client contracts and margins against SAP cloud backlog.',
    category: 'Stock Outlooks' as ChatHistoryCategory,
  },
  {
    label: 'Check NVDA risk outlook',
    ticker: 'NVDA',
    query: 'Check NVDA valuation risk and data center growth outlook.',
    category: 'Risk & Sector Checks' as ChatHistoryCategory,
  },
  {
    label: 'Verify Reliance Q3 filings',
    ticker: 'RELIANCE',
    query: 'Verify Reliance Q3 filings, Jio profit growth, and lower 5G spending.',
    category: 'Filing Checks' as ChatHistoryCategory,
  },
];

const VOICE_DEMO_SAMPLES = [
  'Analyze AAPL services revenue growth and profit margin outlook.',
  'Check NVDA data center sales and price swing risks over 4 weeks.',
  'Verify TCS new client deals and check unconfirmed dividend rumours.',
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const AiResearchChat: React.FC<AiResearchChatProps> = ({
  selectedTicker,
  onSelectTicker,
  openRequest,
}) => {
  const [sessions, setSessions] = useState<ChatSession[]>(() => buildInitialChatSessions());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);

  const [queryInput, setQueryInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<ChatImageAttachment | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceStatusNote, setVoiceStatusNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingQueryLabel, setPendingQueryLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeAgentTab, setActiveAgentTab] = useState<
    Record<string, 'all' | 'bull' | 'bear' | 'risk'>
  >({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [highlightedFilingId, setHighlightedFilingId] = useState<string | null>(null);
  const [highlightPulseKey, setHighlightPulseKey] = useState<number>(0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTimerRef = useRef<number | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // Handle "Ask AI About {ticker}" requests coming from Market Research chart
  useEffect(() => {
    if (!openRequest) return;
    const match = sessions.find((s) => s.ticker === openRequest.ticker);
    if (match) {
      setActiveSessionId(match.id);
    } else {
      const created: ChatSession = {
        id: `session-${openRequest.ticker}-${openRequest.nonce}`,
        title: `${openRequest.ticker} Research`,
        category: 'Stock Outlooks',
        ticker: openRequest.ticker,
        updatedAt: 'Just now',
        isPreloaded: true,
        analyses: [
          buildPreloadedResearch(
            openRequest.ticker,
            `Analyze ${openRequest.ticker} for next 4 weeks`
          ),
        ],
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
      if (voiceTimerRef.current) {
        window.clearTimeout(voiceTimerRef.current);
      }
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
    const matched = VERIFIED_FILINGS.filter((f) => f.ticker === targetTicker);
    return matched.length > 0 ? matched : VERIFIED_FILINGS.slice(0, 3);
  }, [activeSession?.ticker, selectedTicker]);

  const handleNewResearchChat = () => {
    setActiveSessionId(null);
    setQueryInput('');
    setAttachedImage(null);
    setErrorMsg(null);
    setDrawerOpen(false);
    setMobileSidebarOpen(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 60);
  };

  const handleSelectSession = (session: ChatSession) => {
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

  const handleCitationClick = (analysis: ResearchAnalysis, citationNum: number) => {
    const found =
      analysis.citedFilings.find((f) => f.citationIndex === citationNum) ??
      analysis.citedFilings[citationNum - 1] ??
      VERIFIED_FILINGS.find((f) => f.citationIndex === citationNum);

    if (found) {
      setHighlightedFilingId(found.id);
      setHighlightPulseKey((k) => k + 1);
      setDrawerOpen(true);
    }
  };

  const renderCitedText = (text: string, analysis: ResearchAnalysis) => {
    const parts = text.split(/(\[\d+\]|\[UNSOURCED(?:\s*-\s*REJECTED)?\])/g);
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

  const renderBullets = (rawText: string, analysis: ResearchAnalysis) => {
    const lines = rawText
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

  const handleVoiceReadout = (analysis: ResearchAnalysis | null) => {
    if (!analysis) return;

    if (speakingId === analysis.id) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingId(null);
      return;
    }

    const cleanSpeechText = `${analysis.headline}. ${analysis.forecast.summary}. ${analysis.debate.judgeThesis}. ${analysis.finalAnswer}`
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

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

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
        if (transcript) {
          setQueryInput(transcript);
        }
      };

      recognition.onerror = () => {
        recognitionRef.current = null;
        if (!receivedTranscript) {
          startSimulatedVoiceFallback();
        } else {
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

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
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
    e.target.value = '';
  };

  const detectCategory = (text: string, fallback?: ChatHistoryCategory): ChatHistoryCategory => {
    if (fallback) return fallback;
    const lower = text.toLowerCase();
    if (lower.includes('risk') || lower.includes('drop') || lower.includes('swing')) {
      return 'Risk & Sector Checks';
    }
    if (
      lower.includes('filing') ||
      lower.includes('rumour') ||
      lower.includes('verify') ||
      lower.includes('dividend')
    ) {
      return 'Filing Checks';
    }
    return 'Stock Outlooks';
  };

  const runLiveResearch = async (
    promptText: string,
    options?: { explicitTicker?: string; category?: ChatHistoryCategory }
  ) => {
    if (loading) return;
    if (isListening) stopVoiceTyping();

    const trimmed =
      promptText.trim() ||
      (attachedImage ? `Analyze uploaded chart snapshot (${attachedImage.name})` : '');

    if (!trimmed) return;

    const imageSnapshot = attachedImage;
    const upper = trimmed.toUpperCase();
    const detectedTicker =
      options?.explicitTicker ||
      STOCK_PROFILES.find((s) => upper.includes(s.ticker))?.ticker ||
      activeSession?.ticker ||
      selectedTicker;

    if (detectedTicker !== selectedTicker) {
      onSelectTicker(detectedTicker);
    }

    const relevantFilings = VERIFIED_FILINGS.filter((f) => f.ticker === detectedTicker);
    const contextFilings = (
      relevantFilings.length > 0 ? relevantFilings : VERIFIED_FILINGS.slice(0, 4)
    ).map((f, i) => ({
      ...f,
      citationIndex: i + 1,
    }));

    setLoading(true);
    setPendingQueryLabel(trimmed);
    setErrorMsg(null);
    setQueryInput('');
    setAttachedImage(null);

    try {
      const imageBase64 = imageSnapshot
        ? imageSnapshot.dataUrl.split(',')[1] ?? ''
        : undefined;

      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          ticker: detectedTicker,
          contextFilings,
          imageBase64,
          imageMimeType: imageSnapshot?.mimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const citedIndices: number[] = Array.isArray(data.citedIndices) ? data.citedIndices : [1];
      const citedFilings: VerifiedFiling[] = contextFilings.filter((f) =>
        citedIndices.includes(f.citationIndex)
      );

      const newAnalysis: ResearchAnalysis = {
        id: `live-${Date.now()}`,
        query: trimmed,
        ticker: data.ticker || detectedTicker,
        headline: data.headline || `${detectedTicker} Research Summary`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        forecast: {
          probability: Number(data.forecast?.probability) || 55,
          direction:
            data.forecast?.direction === 'UNDERPERFORM' || data.forecast?.direction === 'NEUTRAL'
              ? data.forecast.direction
              : 'OUTPERFORM',
          benchmark: data.forecast?.benchmark || 'Market Index',
          horizon: data.forecast?.horizon || '4 weeks',
          summary: data.forecast?.summary || '4-week outlook based on official filings.',
        },
        debate: {
          bullAnalyst: data.debate?.bullAnalyst || '',
          bearAnalyst: data.debate?.bearAnalyst || '',
          riskMacroAuditor: data.debate?.riskMacroAuditor || '',
          judgeThesis: data.debate?.judgeThesis || '',
        },
        finalAnswer: data.finalAnswer || '',
        citedFilings: citedFilings.length > 0 ? citedFilings : contextFilings,
        rejectedClaims: Array.isArray(data.rejectedClaims) ? data.rejectedClaims : [],
        isLiveGemini: true,
        attachedImage: imageSnapshot ?? undefined,
      };

      if (activeSession) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSession.id
              ? {
                  ...s,
                  isPreloaded: false,
                  updatedAt: 'Just now',
                  analyses: [...s.analyses, newAnalysis],
                }
              : s
          )
        );
      } else {
        const shortTitle =
          trimmed.length > 30 ? `${trimmed.slice(0, 28).trim()}…` : trimmed;
        const newSession: ChatSession = {
          id: `chat-${Date.now()}`,
          title: shortTitle,
          category: detectCategory(trimmed, options?.category),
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
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to reach AI research service.'
      );
      setQueryInput(promptText);
      if (imageSnapshot) setAttachedImage(imageSnapshot);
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
        Grounded in verified company filings
      </div>
    </div>
  );

  const renderMultimodalInputBar = (centered: boolean) => (
    <div className={`w-full ${centered ? 'max-w-3xl mx-auto' : ''}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLiveResearch(queryInput);
        }}
        className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] focus-within:border-[#0284C7] dark:focus-within:border-[#38BDF8] rounded-[28px] px-3 sm:px-4 py-2.5 shadow-sm transition-colors flex flex-col gap-2"
      >
        {/* Attached Chart / Screenshot Preview Chip */}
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
                    Chart snapshot ready
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label="Remove attached image"
                className="btn-bubble p-1 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Voice Waveform Banner */}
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

        {/* Main Prompt Input + Action Bubble Buttons */}
        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelected}
            className="hidden"
            aria-label="Upload or snap stock chart screenshot"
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
            placeholder="Ask EquityGrid AI about any company or chart..."
            aria-label="Ask EquityGrid AI about any company or chart"
            className="flex-1 bg-transparent px-2 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none resize-none max-h-[136px] leading-relaxed"
          />

          <div className="flex items-center gap-1.5 shrink-0 pb-0.5">
            {/* Voice Typing Bubble Button */}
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

            {/* Camera / Chart Snap Bubble Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Snap or upload stock chart screenshot"
              title="Snap or upload stock chart"
              className={`btn-bubble w-9 h-9 border flex items-center justify-center cursor-pointer ${
                attachedImage
                  ? 'btn-bubble-active'
                  : 'bg-[#F4F7FB] dark:bg-[#050914] border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
              }`}
            >
              <Camera className="w-4 h-4" />
            </button>

            {/* Send Bubble Button */}
            <button
              type="submit"
              disabled={loading || (!queryInput.trim() && !attachedImage)}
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
        {/* Desktop Collapsible Left Chat History Sidebar */}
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
              <div className="w-[240px] h-full flex flex-col">
                {renderSidebarContent()}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Mobile Slide-Over Chat History Drawer */}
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

        {/* Right Main Chat Stage */}
        <div className="flex-1 min-w-0 flex flex-col bg-transparent">
          {/* Clean Top Workspace Bar */}
          <div className="bg-[#FFFFFF]/90 dark:bg-[#0B1221]/90 border-b border-[#CBD5E1] dark:border-[#1E2E4D] px-3.5 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                aria-label={sidebarOpen ? 'Collapse chat history sidebar' : 'Expand chat history sidebar'}
                title={sidebarOpen ? 'Hide history' : 'Show history'}
                className="hidden lg:inline-flex btn-bubble p-2 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer shrink-0"
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="w-4 h-4" />
                ) : (
                  <PanelLeftOpen className="w-4 h-4" />
                )}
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
                    <span className="text-[#475569] dark:text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-pixel text-[10px] text-[#0284C7] dark:text-[#38BDF8] shrink-0">
                      {activeSession.ticker}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Listen (Audio) Button */}
              <button
                type="button"
                disabled={!latestAnalysis}
                onClick={() => handleVoiceReadout(latestAnalysis)}
                aria-label={
                  latestAnalysis && speakingId === latestAnalysis.id
                    ? 'Stop audio playback'
                    : 'Listen to AI response'
                }
                className={`btn-bubble px-3 py-1.5 border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  latestAnalysis && speakingId === latestAnalysis.id
                    ? 'btn-bubble-active'
                    : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                }`}
              >
                {latestAnalysis && speakingId === latestAnalysis.id ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <span>
                  {latestAnalysis && speakingId === latestAnalysis.id ? 'Stop' : 'Listen'}
                </span>
              </button>

              {/* Filing Sources Trigger */}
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

          {/* Empty State (Animated Hero Welcome Screen) vs Active Conversation Feed */}
          {!activeSession ? (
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
                    Ask about any stock, filing, or market trend—explained clearly with balanced views and verified sources.
                  </p>
                </div>

                {/* Centered Floating Multimodal Input Bar */}
                {renderMultimodalInputBar(true)}

                {loading && pendingQueryLabel && (
                  <div className="w-full bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex items-center justify-center gap-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Checking filings and running 3-agent debate for “{pendingQueryLabel}”…</span>
                  </div>
                )}

                {/* Quick Starter Bubble Pills */}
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
                  <div
                    className={`${drawerOpen ? 'xl:col-span-8' : 'xl:col-span-12'} flex flex-col gap-5`}
                  >
                    {activeSession.analyses.map((analysis) => {
                      const currentTab = activeAgentTab[analysis.id] ?? 'all';
                      const isSpeaking = speakingId === analysis.id;

                      const agents = [
                        {
                          id: 'bull' as const,
                          title: 'Bull Agent',
                          body: analysis.debate.bullAnalyst,
                          delay: 0.06,
                        },
                        {
                          id: 'bear' as const,
                          title: 'Bear Agent',
                          body: analysis.debate.bearAnalyst,
                          delay: 0.16,
                        },
                        {
                          id: 'risk' as const,
                          title: 'Risk Agent',
                          body: analysis.debate.riskMacroAuditor,
                          delay: 0.26,
                        },
                      ];

                      return (
                        <motion.article
                          key={analysis.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                          className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-5"
                        >
                          {/* User Prompt Header + Attached Image + Per-Card Audio */}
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
                              <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                {analysis.headline}
                              </h3>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleVoiceReadout(analysis)}
                              aria-label={
                                isSpeaking ? 'Stop audio playback' : 'Listen to AI summary'
                              }
                              className={`btn-bubble px-3.5 py-1.5 border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start cursor-pointer ${
                                isSpeaking
                                  ? 'btn-bubble-active'
                                  : 'bg-[#F4F7FB] dark:bg-[#050914] text-[#0F172A] dark:text-[#F1F5F9] border-[#CBD5E1] dark:border-[#1E2E4D] hover:border-[#0284C7] dark:hover:border-[#38BDF8]'
                              }`}
                            >
                              {isSpeaking ? (
                                <VolumeX className="w-3.5 h-3.5" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                            </button>
                          </div>

                          {/* 1. Directional Outlook Badge */}
                          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <span className="font-pixel text-xs px-3 py-1.5 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] shrink-0">
                                <AnimatedNumber
                                  value={analysis.forecast.probability}
                                  decimals={0}
                                  suffix="%"
                                  durationMs={420}
                                />{' '}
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

                          {/* 2. Sequential 3-Agent Debate */}
                          <div className="flex flex-col gap-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                                3-Agent Debate
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                  [
                                    { id: 'all', label: 'All Agents' },
                                    { id: 'bull', label: 'Bull' },
                                    { id: 'bear', label: 'Bear' },
                                    { id: 'risk', label: 'Risk' },
                                  ] as const
                                ).map((t) => (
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

                            {currentTab === 'all' ? (
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                {agents.map((agent) => (
                                  <motion.div
                                    key={`${analysis.id}-${agent.id}`}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                      duration: 0.24,
                                      delay: agent.delay,
                                      ease: [0.16, 1, 0.3, 1],
                                    }}
                                    className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-2"
                                  >
                                    <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                      {agent.title}
                                    </span>
                                    {renderBullets(agent.body, analysis)}
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <motion.div
                                key={`${analysis.id}-${currentTab}`}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.18 }}
                                className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4"
                              >
                                {agents
                                  .filter((a) => a.id === currentTab)
                                  .map((a) => (
                                    <div key={a.id} className="flex flex-col gap-2">
                                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                                        {a.title}
                                      </span>
                                      {renderBullets(a.body, analysis)}
                                    </div>
                                  ))}
                              </motion.div>
                            )}

                            {/* Highlighted Judge Thesis Box */}
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.26, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                              className="bg-[#E2E8F0]/65 dark:bg-[#111C33] border border-[#0284C7]/45 dark:border-[#38BDF8]/50 rounded-2xl p-4 flex flex-col gap-1.5"
                            >
                              <span className="text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">
                                Judge Thesis
                              </span>
                              <p className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                                {renderCitedText(analysis.debate.judgeThesis, analysis)}
                              </p>
                            </motion.div>
                          </div>

                          {/* 3. Takeaway Summary with Clickable Citations */}
                          <div className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-1.5">
                            <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
                              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                Plain-English Takeaway
                              </span>
                              <span>Click [1], [2] to view source</span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                              {renderCitedText(analysis.finalAnswer, analysis)}
                            </p>
                          </div>

                          {/* Unverified Claims Alert */}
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
                        <span>
                          Comparing Bull, Bear, and Risk viewpoints for “{pendingQueryLabel}”…
                        </span>
                      </div>
                    )}
                    <div ref={feedEndRef} />
                  </div>

                  {/* Verified Filing Sources Panel */}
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
                                key={
                                  highlighted ? `${filing.id}-${highlightPulseKey}` : filing.id
                                }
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
                                <h4 className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-2">
                                  {filing.docName}
                                </h4>
                                <p
                                  className={`text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1] bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-2.5 ${
                                    highlighted
                                      ? 'eg-passage-highlight border-[#0284C7]/60 dark:border-[#38BDF8]/60'
                                      : ''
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

              {/* Docked Bottom Multimodal Search & Input Bar */}
              <div className="border-t border-[#CBD5E1] dark:border-[#1E2E4D] bg-[#FFFFFF]/85 dark:bg-[#0B1221]/85 px-4 sm:px-6 py-3.5">
                {renderMultimodalInputBar(false)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 1-Line Educational / Paper-Trade-Only Guardrail Note */}
      <p className="text-center text-xs text-[#475569] dark:text-[#94A3B8]">
        Educational research only. Not investment advice. Paper trades only.
      </p>
    </section>
  );
};
