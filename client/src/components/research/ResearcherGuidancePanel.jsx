import React, { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ExternalLink, GraduationCap } from 'lucide-react';
import { researchApi } from '../../services/endpoints.js';

const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export const ResearcherGuidancePanel = ({ initialLevel = 'BEGINNER' }) => {
  const [level, setLevel] = useState(initialLevel);
  const [guidance, setGuidance] = useState(null);
  const [expandedStep, setExpandedStep] = useState(1);

  useEffect(() => {
    researchApi
      .getGuidance(level)
      .then((d) => setGuidance(d))
      .catch(() => {});
  }, [level]);

  return (
    <section className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#CBD5E1] dark:border-[#1E2E4D] pb-4">
        <div className="flex items-start gap-3">
          <GraduationCap className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              10-Step Independent Company Research Guide
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Learn HOW to evaluate businesses independently using official filings—not stock tips.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full p-1 self-start">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevel(lvl)}
              className={`btn-bubble px-3 py-1 font-pixel text-[10px] border cursor-pointer ${
                level === lvl
                  ? 'btn-bubble-active'
                  : 'bg-transparent text-[#475569] dark:text-[#94A3B8] border-transparent'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {guidance?.educationalNotice && (
        <div className="text-xs text-[#0284C7] dark:text-[#38BDF8] bg-[#0284C7]/10 dark:bg-[#38BDF8]/12 border border-[#0284C7]/30 rounded-2xl px-4 py-2.5">
          {guidance.educationalNotice}
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        {(guidance?.steps || []).map((item) => {
          const open = expandedStep === item.step;
          return (
            <div
              key={item.step}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedStep(open ? null : item.step)}
                className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="font-pixel text-xs px-2.5 py-0.5 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914]">
                    {String(item.step).padStart(2, '0')}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {item.title}
                  </span>
                </div>
                {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
              </button>

              {open && (
                <div className="px-4 pb-4 pt-1 border-t border-[#CBD5E1]/70 dark:border-[#1E2E4D]/70 flex flex-col gap-2.5 text-xs text-[#334155] dark:text-[#CBD5E1]">
                  <div className="bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#0284C7]/35 rounded-xl p-3">
                    <div className="font-semibold text-[#0284C7] dark:text-[#38BDF8] mb-1 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{level} Focus</span>
                    </div>
                    <p>{item.levelGuidance}</p>
                  </div>
                  <p><strong>What to examine:</strong> {item.whatToExamine}</p>
                  <p><strong>Why it matters:</strong> {item.whyItMatters}</p>
                  <p><strong>Where to find it:</strong> {item.whereToFind}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.indicators.map((ind) => (
                      <span key={ind} className="px-2.5 py-0.5 rounded-full bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] font-pixel text-[9px]">
                        {ind}
                      </span>
                    ))}
                  </div>
                  <div>
                    <strong>Questions to ask next:</strong>
                    <ul className="list-disc pl-5 mt-1 space-y-0.5">
                      {item.nextQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-1">
                    {item.officialSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0284C7] dark:text-[#38BDF8] inline-flex items-center gap-1 hover:underline"
                      >
                        <span>{src.label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
