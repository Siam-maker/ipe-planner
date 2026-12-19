import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  GraduationCap,
  CheckCircle2,
  SlidersHorizontal,
  Layers,
  X,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Course } from '../types';
import { GRADES, getCourseKey, getCoursesForTerm } from '../data/curriculum';
import {
  ALL_TERM_DEFS,
  CgpaWeightMode,
  calculateCumulativeCgpa,
  calculateGpa,
} from '../utils/calculator';
import { exportElementToPdf } from '../utils/pdfExport';
import { DownloadPdfButton } from './DownloadPdfButton';

interface GpaCalculatorViewProps {
  level: number;
  term: number;
  courses: Course[];
  grades: Record<string, string>;
  onSetGrade: (courseKey: string, gradePoint: string) => void;
  onSetAllGrades: (gradePoint: string) => void;
  termGpas: Record<string, string>;
  onSetTermGpa: (termKey: string, gpa: string) => void;
  onSetAllTermGpas: (next: Record<string, string>) => void;
  studentName?: string;
}

type GpaViewMode = 'term' | 'cumulative';

export const GpaCalculatorView: React.FC<GpaCalculatorViewProps> = ({
  level,
  term,
  courses,
  grades,
  onSetGrade,
  onSetAllGrades,
  termGpas,
  onSetTermGpa,
  onSetAllTermGpas,
  studentName = 'Adam',
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = useState<GpaViewMode>('term');
  const [weightMode, setWeightMode] = useState<CgpaWeightMode>('weighted');
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});

  // Single term GPA result (current Level & Term)
  const gpaResult = useMemo(() => {
    return calculateGpa(courses, grades, (code) => getCourseKey(level, term, code));
  }, [courses, grades, level, term]);

  // 8-Term Cumulative CGPA result
  const cgpaResult = useMemo(() => {
    return calculateCumulativeCgpa(termGpas, weightMode);
  }, [termGpas, weightMode]);

  // Map of termKey -> calculated GPA from course-by-course grades if any exist
  const termSheetGpas = useMemo(() => {
    const map: Record<string, number> = {};
    ALL_TERM_DEFS.forEach((def) => {
      const termCourses = getCoursesForTerm(def.level, def.term);
      const res = calculateGpa(termCourses, grades, (code) =>
        getCourseKey(def.level, def.term, code)
      );
      if (res.gpa !== null && res.gradedCredits > 0) {
        map[def.key] = res.gpa;
      }
    });
    return map;
  }, [grades]);

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    if (viewMode === 'cumulative') {
      await exportElementToPdf({
        element: reportRef.current,
        fileName: `BUET_IPE_8Term_CGPA_Estimate_${studentName.replace(/\s+/g, '_')}.pdf`,
        reportTitle: `8-Term Cumulative CGPA Estimate (${
          weightMode === 'weighted' ? 'Credit-Weighted' : 'Equal Weight'
        })`,
        studentName,
        level,
        term,
      });
      return;
    }

    await exportElementToPdf({
      element: reportRef.current,
      fileName: `BUET_IPE_GPA_Report_L${level}T${term}_${studentName.replace(/\s+/g, '_')}.pdf`,
      reportTitle: `Semester GPA & Grade Sheet · Level ${level} Term ${term === 1 ? 'I' : 'II'}`,
      studentName,
      level,
      term,
    });
  };

  // Direct text/number input handlers (smooth typing without fighting decimals)
  const handleTermInputChange = (termKey: string, rawVal: string) => {
    // Allow clearing
    if (rawVal.trim() === '') {
      setDraftInputs((prev) => ({ ...prev, [termKey]: '' }));
      onSetTermGpa(termKey, '');
      return;
    }

    // Permit valid partial numeric strings like "3", "3.", "3.75"
    if (!/^\d{0,1}(\.\d{0,2})?$/.test(rawVal)) return;

    const num = Number(rawVal);
    if (!isNaN(num) && num > 4) {
      setDraftInputs((prev) => ({ ...prev, [termKey]: '4.00' }));
      onSetTermGpa(termKey, '4.00');
      return;
    }

    setDraftInputs((prev) => ({ ...prev, [termKey]: rawVal }));
    if (!isNaN(num) && isFinite(num) && num >= 0 && num <= 4) {
      onSetTermGpa(termKey, (Math.round(num * 100) / 100).toFixed(2));
    }
  };

  const handleTermInputBlur = (termKey: string) => {
    setDraftInputs((prev) => {
      const next = { ...prev };
      delete next[termKey];
      return next;
    });
  };

  // Range slider change (immediately updates both value and display)
  const handleSliderChange = (termKey: string, rawVal: string) => {
    setDraftInputs((prev) => {
      if (!(termKey in prev)) return prev;
      const next = { ...prev };
      delete next[termKey];
      return next;
    });
    const num = Number(rawVal);
    if (!isNaN(num) && isFinite(num)) {
      const clamped = Math.max(0, Math.min(4, Math.round(num * 100) / 100));
      onSetTermGpa(termKey, clamped.toFixed(2));
    }
  };

  const handleClearSingleTerm = (termKey: string) => {
    setDraftInputs((prev) => {
      const next = { ...prev };
      delete next[termKey];
      return next;
    });
    onSetTermGpa(termKey, '');
  };

  const handlePresetAll = (val: string) => {
    setDraftInputs({});
    const next: Record<string, string> = {};
    ALL_TERM_DEFS.forEach((d) => {
      next[d.key] = val;
    });
    onSetAllTermGpas(next);
  };

  const handleFillRemaining = (val: string) => {
    setDraftInputs({});
    const next: Record<string, string> = { ...termGpas };
    ALL_TERM_DEFS.forEach((d) => {
      if (!next[d.key] || next[d.key].trim() === '') {
        next[d.key] = val;
      }
    });
    onSetAllTermGpas(next);
  };

  const handleClearAllTerms = () => {
    setDraftInputs({});
    onSetAllTermGpas({});
  };

  const handleUseAllTermSheets = () => {
    setDraftInputs({});
    const next: Record<string, string> = { ...termGpas };
    Object.entries(termSheetGpas).forEach(([k, val]) => {
      next[k] = val.toFixed(2);
    });
    onSetAllTermGpas(next);
  };

  const availableTermSheetCount = Object.keys(termSheetGpas).length;

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-[#C65D3B]" />
            <span>
              {viewMode === 'cumulative'
                ? '8-Term CGPA Estimator'
                : 'GPA & Grade Sheet Calculator'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199] mt-0.5">
            {viewMode === 'cumulative'
              ? 'Enter each term GPA directly or adjust with sliders to estimate your overall BUET IPE CGPA.'
              : `Official BUET credit-weighted Grade Point Average calculation for Level ${level} Term ${
                  term === 1 ? 'I' : 'II'
                }.`}
          </p>
        </div>

        <DownloadPdfButton
          onDownload={handleDownloadPdf}
          label={viewMode === 'cumulative' ? 'Download CGPA PDF' : 'Download GPA Sheet PDF'}
        />
      </div>

      {/* Mode Switcher: Term GPA vs 8-Term CGPA Estimator */}
      <div className="no-print bg-[#EBE4D8] dark:bg-[#221E1B] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-1.5 inline-flex items-center gap-1 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setViewMode('term')}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer select-none ${
            viewMode === 'term'
              ? 'bg-[#FAF6F0] dark:bg-[#2E2925] text-[#C65D3B] dark:text-[#D96D4B] shadow-xs border border-[#DCD3C5] dark:border-[#3E3732]'
              : 'text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Term GPA (L{level}-T{term})</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('cumulative')}
          className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer select-none ${
            viewMode === 'cumulative'
              ? 'bg-[#C65D3B] text-white shadow-xs'
              : 'text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>8-Term CGPA Estimator</span>
          {cgpaResult.cgpa !== null && (
            <span
              className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                viewMode === 'cumulative'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#FAF6F0] dark:bg-[#282420] text-[#C65D3B] dark:text-[#D96D4B] border border-[#DCD3C5] dark:border-[#36302B]'
              }`}
            >
              {cgpaResult.cgpa.toFixed(2)}
            </span>
          )}
        </button>
      </div>

      {/* Printable Report Region */}
      <div ref={reportRef} className="space-y-6">
        {viewMode === 'term' ? (
          <>
            {/* Single Term GPA Summary Card */}
            <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-6 text-center shadow-2xs space-y-3">
              <div className="text-[11px] font-bold text-[#8C827A] dark:text-[#807871] uppercase tracking-wider font-mono">
                Estimated Term GPA
              </div>

              <div className="flex items-baseline justify-center gap-2">
                <span className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-[#2B2622] dark:text-[#EDE8E1] tabular-nums">
                  {gpaResult.gpa !== null ? gpaResult.gpa.toFixed(2) : '—'}
                </span>
                <span className="text-sm font-semibold text-[#6E655F] dark:text-[#A8A199] font-mono">
                  / 4.00
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-[#E2DACF]/60 dark:border-[#36302B] text-xs text-[#6E655F] dark:text-[#A8A199]">
                <span>
                  <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                    {gpaResult.gradedCredits}
                  </strong>{' '}
                  of{' '}
                  <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                    {gpaResult.totalCredits}
                  </strong>{' '}
                  graded credits entered
                </span>
                {gpaResult.honorsEligible && (
                  <span className="inline-flex items-center gap-1 bg-[#5B6B4E]/15 text-[#5B6B4E] dark:text-[#738563] border border-[#5B6B4E]/30 px-2.5 py-0.5 rounded-full font-semibold">
                    <Award className="w-3.5 h-3.5" /> First Class with Honors Eligible
                  </span>
                )}
              </div>
            </div>

            {/* Quick Batch Actions (Excluded from printed PDF) */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-3 sm:p-4 shadow-2xs text-xs">
              <span className="font-semibold text-[#6E655F] dark:text-[#A8A199]">
                Batch Presets:
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSetAllGrades('4.00')}
                  className="px-3 py-1.5 rounded-xl bg-[#5B6B4E]/15 text-[#5B6B4E] dark:text-[#738563] font-bold border border-[#5B6B4E]/30 hover:bg-[#5B6B4E]/25 transition-colors cursor-pointer font-mono"
                >
                  All A+ (4.00)
                </button>
                <button
                  type="button"
                  onClick={() => onSetAllGrades('3.75')}
                  className="px-3 py-1.5 rounded-xl bg-[#C65D3B]/10 text-[#C65D3B] dark:text-[#D96D4B] font-bold border border-[#C65D3B]/30 hover:bg-[#C65D3B]/20 transition-colors cursor-pointer font-mono"
                >
                  All A (3.75)
                </button>
                <button
                  type="button"
                  onClick={() => onSetAllGrades('')}
                  className="px-3 py-1.5 rounded-xl bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] font-semibold hover:bg-[#E2D8C9] transition-colors cursor-pointer"
                >
                  Clear All
                </button>
              </div>
            </div>

            {/* Course List with Grade Pickers */}
            <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl overflow-hidden shadow-2xs divide-y divide-[#E2DACF]/60 dark:divide-[#36302B]">
              {courses.map((course) => {
                const key = getCourseKey(level, term, course.code);
                const currentVal = grades[key] ?? '';

                if (course.notGraded) {
                  return (
                    <div
                      key={key}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-[#EBE4D8]/30 dark:bg-[#181513]/40"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1] text-sm">
                            {course.code}
                          </span>
                          <span className="text-xs text-[#6E655F] dark:text-[#A8A199]">
                            · {course.credits} cr
                          </span>
                        </div>
                        <div className="text-xs text-[#6E655F] dark:text-[#A8A199]">
                          {course.name}
                        </div>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] border border-[#DCD3C5] dark:border-[#36302B]">
                        Non-GPA Credit
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={key}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EBE4D8]/30 dark:hover:bg-[#25221F] transition-colors"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1] text-sm">
                          {course.code}
                        </span>
                        <span className="text-xs text-[#6E655F] dark:text-[#A8A199]">
                          · {course.credits} credits
                        </span>
                        <span className="text-[11px] text-[#6E655F] dark:text-[#A8A199]">
                          · {course.type === 'T' ? 'Theory' : 'Sessional'}
                        </span>
                      </div>
                      <div className="text-xs text-[#6E655F] dark:text-[#A8A199] truncate">
                        {course.name}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
                      <select
                        value={currentVal}
                        onChange={(e) => onSetGrade(key, e.target.value)}
                        aria-label={`Letter grade for ${course.code}`}
                        className={`border rounded-xl px-3 py-2 text-xs font-bold transition-all cursor-pointer font-mono ${
                          currentVal
                            ? 'bg-[#FAF6F0] dark:bg-[#282420] border-[#C65D3B] text-[#C65D3B] dark:text-[#D96D4B] shadow-2xs'
                            : 'bg-[#EBE4D8] dark:bg-[#24201D] border-transparent text-[#2B2622] dark:text-[#EDE8E1]'
                        }`}
                      >
                        <option value="">Select Grade</option>
                        {GRADES.map(([letter, pt]) => (
                          <option key={letter} value={pt.toFixed(2)}>
                            {letter} · {pt.toFixed(2)}
                          </option>
                        ))}
                      </select>

                      {currentVal && (
                        <span className="text-xs font-bold font-mono text-[#5B6B4E] dark:text-[#738563] flex items-center">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* --------------------------------------------------------------- */
          /* 8-TERM CUMULATIVE CGPA ESTIMATOR                                */
          /* --------------------------------------------------------------- */
          <>
            {/* Estimated CGPA Hero Card */}
            <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-5 sm:p-6 shadow-2xs space-y-4">
              <div className="text-center space-y-2.5">
                <div className="text-[11px] font-bold text-[#8C827A] dark:text-[#807871] uppercase tracking-wider font-mono">
                  Estimated Overall CGPA (8 Terms)
                </div>

                <div className="flex items-baseline justify-center gap-2">
                  <span className="text-4xl sm:text-5xl font-extrabold font-mono tracking-tight text-[#2B2622] dark:text-[#EDE8E1] tabular-nums">
                    {cgpaResult.cgpa !== null ? cgpaResult.cgpa.toFixed(2) : '—'}
                  </span>
                  <span className="text-sm font-semibold text-[#6E655F] dark:text-[#A8A199] font-mono">
                    / 4.00
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-[#E2DACF]/60 dark:border-[#36302B] text-xs text-[#6E655F] dark:text-[#A8A199]">
                  <span>
                    <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                      {cgpaResult.includedTermsCount}
                    </strong>{' '}
                    of <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">8</strong>{' '}
                    terms included
                  </span>
                  <span className="text-[#DCD3C5] dark:text-[#3E3732]">·</span>
                  <span>
                    <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                      {cgpaResult.includedCredits}
                    </strong>{' '}
                    / {cgpaResult.totalProgramCredits} credits
                  </span>
                  {cgpaResult.cgpa !== null && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold border ${
                        cgpaResult.honorsEligible
                          ? 'bg-[#5B6B4E]/15 text-[#5B6B4E] dark:text-[#8FA67C] border-[#5B6B4E]/30'
                          : cgpaResult.cgpa >= 3.0
                          ? 'bg-[#C65D3B]/10 text-[#C65D3B] dark:text-[#D96D4B] border-[#C65D3B]/30'
                          : 'bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] border-[#DCD3C5] dark:border-[#36302B]'
                      }`}
                    >
                      <Award className="w-3.5 h-3.5" />
                      {cgpaResult.standing}
                    </span>
                  )}
                </div>
              </div>

              {/* Weighting Mode Switch */}
              <div className="no-print flex flex-wrap items-center justify-center gap-2 pt-1">
                <div className="inline-flex items-center bg-[#EBE4D8] dark:bg-[#282420] p-1 rounded-xl border border-[#DCD3C5] dark:border-[#36302B] text-xs">
                  <button
                    type="button"
                    onClick={() => setWeightMode('weighted')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      weightMode === 'weighted'
                        ? 'bg-[#C65D3B] text-white shadow-2xs'
                        : 'text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
                    }`}
                  >
                    Credit-Weighted (BUET)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeightMode('equal')}
                    className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      weightMode === 'equal'
                        ? 'bg-[#C65D3B] text-white shadow-2xs'
                        : 'text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
                    }`}
                  >
                    Equal Average
                  </button>
                </div>
              </div>

              {/* 8-Term Visual Trajectory Bar Chart */}
              <div className="pt-3 border-t border-[#E2DACF]/60 dark:border-[#36302B]">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#8C827A] mb-2">
                  <span>8-Term GPA Overview</span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block w-3 h-0 border-t border-dashed border-[#5B6B4E] dark:border-[#8FA67C]" />
                    Honors (3.75)
                  </span>
                </div>
                <div className="relative h-24 sm:h-28 flex items-end gap-1.5 sm:gap-2.5 px-1 pt-2">
                  {/* Dashed 3.75 honors reference line */}
                  <div
                    aria-hidden="true"
                    style={{ bottom: `${(3.75 / 4) * 100}%` }}
                    className="absolute left-0 right-0 border-t border-dashed border-[#5B6B4E]/55 dark:border-[#8FA67C]/50 pointer-events-none"
                  />
                  {cgpaResult.rows.map((row) => {
                    const heightPct = row.gpa !== null ? Math.max(4, (row.gpa / 4) * 100) : 0;
                    const barColor =
                      row.gpa === null
                        ? 'bg-[#EBE4D8] dark:bg-[#282420]'
                        : row.gpa >= 3.75
                        ? 'bg-[#5B6B4E] dark:bg-[#738563]'
                        : row.gpa >= 3.0
                        ? 'bg-[#C65D3B] dark:bg-[#D96D4B]'
                        : 'bg-[#C4821E] dark:bg-[#E8B04A]';

                    return (
                      <div
                        key={row.key}
                        className="flex-1 h-full flex flex-col items-center justify-end gap-1 min-w-0"
                        title={`${row.label}: ${row.gpa !== null ? row.gpa.toFixed(2) : 'Not set'}`}
                      >
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold text-[#6E655F] dark:text-[#A8A199] leading-none">
                          {row.gpa !== null ? row.gpa.toFixed(2) : '—'}
                        </span>
                        <div className="w-full flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-md transition-all duration-200 ${barColor}`}
                            style={{
                              height: row.gpa !== null ? `${heightPct}%` : '4px',
                            }}
                          />
                        </div>
                        <span className="text-[9px] sm:text-[10px] font-mono font-semibold text-[#8C827A] truncate leading-none pt-0.5">
                          {row.shortLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Presets (Excluded from PDF) */}
            <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-3 sm:p-4 shadow-2xs text-xs">
              <span className="font-semibold text-[#6E655F] dark:text-[#A8A199]">
                Quick Fill:
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handlePresetAll('3.75')}
                  className="px-2.5 py-1.5 rounded-xl bg-[#5B6B4E]/15 text-[#5B6B4E] dark:text-[#8FA67C] font-bold border border-[#5B6B4E]/30 hover:bg-[#5B6B4E]/25 transition-colors cursor-pointer font-mono"
                >
                  All 3.75
                </button>
                <button
                  type="button"
                  onClick={() => handlePresetAll('3.50')}
                  className="px-2.5 py-1.5 rounded-xl bg-[#C65D3B]/10 text-[#C65D3B] dark:text-[#D96D4B] font-bold border border-[#C65D3B]/30 hover:bg-[#C65D3B]/20 transition-colors cursor-pointer font-mono"
                >
                  All 3.50
                </button>
                <button
                  type="button"
                  onClick={() => handleFillRemaining('3.80')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] font-semibold border border-[#DCD3C5] dark:border-[#36302B] hover:bg-[#E2D8C9] dark:hover:bg-[#332D28] transition-colors cursor-pointer font-mono"
                  title="Fill only empty/upcoming terms with 3.80"
                >
                  <Sparkles className="w-3 h-3 text-[#C65D3B]" />
                  Fill Empty: 3.80
                </button>
                {availableTermSheetCount > 0 && (
                  <button
                    type="button"
                    onClick={handleUseAllTermSheets}
                    className="px-2.5 py-1.5 rounded-xl bg-[#3D5A80]/15 text-[#3D5A80] dark:text-[#7DA0C7] font-semibold border border-[#3D5A80]/30 hover:bg-[#3D5A80]/25 transition-colors cursor-pointer"
                  >
                    Import Term Sheets ({availableTermSheetCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClearAllTerms}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] font-semibold hover:bg-[#E2D8C9] dark:hover:bg-[#332D28] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear All
                </button>
              </div>
            </div>

            {/* 8-Term Input & Slider Rows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {cgpaResult.rows.map((row) => {
                const storedStr = termGpas[row.key] ?? '';
                const displayInputVal =
                  row.key in draftInputs ? draftInputs[row.key] : storedStr;
                const sliderNum = row.gpa !== null ? row.gpa : 0;
                const fillPct = (sliderNum / 4) * 100;
                const sheetGpa = termSheetGpas[row.key];
                const isActive = row.gpa !== null;
                const isCurrentTerm = row.level === level && row.term === term;

                return (
                  <div
                    key={row.key}
                    className={`bg-[#FAF6F0] dark:bg-[#201D1A] border rounded-2xl p-4 shadow-2xs space-y-3 transition-colors ${
                      isActive
                        ? 'border-[#C65D3B]/45 dark:border-[#D96D4B]/45'
                        : 'border-[#E2DACF] dark:border-[#36302B]'
                    }`}
                  >
                    {/* Top Row: Term label + credits + direct numeric input */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-sm text-[#2B2622] dark:text-[#EDE8E1]">
                            {row.shortLabel}
                          </span>
                          <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] border border-[#DCD3C5] dark:border-[#36302B]">
                            {row.gradedCredits} cr
                          </span>
                          {isCurrentTerm && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#C65D3B]/10 text-[#C65D3B] dark:text-[#D96D4B] font-mono">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#6E655F] dark:text-[#A8A199] mt-0.5">
                          {row.label}
                        </div>
                      </div>

                      {/* Direct GPA Input Box */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={displayInputVal}
                          onChange={(e) => handleTermInputChange(row.key, e.target.value)}
                          onBlur={() => handleTermInputBlur(row.key)}
                          placeholder="0.00"
                          aria-label={`GPA for ${row.label}`}
                          className={`w-20 text-center font-mono text-sm font-bold px-2.5 py-1.5 rounded-xl border focus:outline-hidden focus:border-[#C65D3B] transition-all tabular-nums ${
                            isActive
                              ? 'bg-[#FFFFFF] dark:bg-[#282420] border-[#C65D3B] text-[#C65D3B] dark:text-[#D96D4B]'
                              : 'bg-[#EBE4D8] dark:bg-[#24201D] border-transparent text-[#2B2622] dark:text-[#EDE8E1] placeholder-[#8C827A]'
                          }`}
                        />
                        {isActive && (
                          <button
                            type="button"
                            onClick={() => handleClearSingleTerm(row.key)}
                            className="no-print p-1.5 rounded-lg text-[#8C827A] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] hover:bg-[#EBE4D8] dark:hover:bg-[#282420] transition-colors cursor-pointer"
                            aria-label={`Clear GPA for ${row.label}`}
                            title="Exclude this term"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Left–Right Range Slider */}
                    <div className="no-print space-y-1.5">
                      <input
                        type="range"
                        min="0"
                        max="4"
                        step="0.01"
                        value={sliderNum}
                        onChange={(e) => handleSliderChange(row.key, e.target.value)}
                        aria-label={`Slide to set GPA for ${row.label}`}
                        className="cgpa-slider"
                        style={{
                          background: isActive
                            ? `linear-gradient(to right, #C65D3B 0%, #C65D3B ${fillPct}%, rgba(140, 130, 122, 0.25) ${fillPct}%, rgba(140, 130, 122, 0.25) 100%)`
                            : 'rgba(140, 130, 122, 0.25)',
                        }}
                      />
                      <div className="flex items-center justify-between text-[10px] font-mono text-[#8C827A]">
                        <span>0.00</span>
                        <span>2.00</span>
                        <span>3.00</span>
                        <span className="text-[#5B6B4E] dark:text-[#8FA67C] font-semibold">
                          3.75
                        </span>
                        <span>4.00</span>
                      </div>
                    </div>

                    {/* Bottom Meta / Optional Term Sheet Sync */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2DACF]/60 dark:border-[#36302B] text-[11px]">
                      <span className="text-[#8C827A] font-mono">
                        {isActive ? (
                          weightMode === 'weighted' ? (
                            <>
                              Points:{' '}
                              <strong className="text-[#2B2622] dark:text-[#EDE8E1]">
                                {row.qualityPoints.toFixed(2)}
                              </strong>
                            </>
                          ) : (
                            'Included (Equal Wt.)'
                          )
                        ) : (
                          'Not included yet'
                        )}
                      </span>

                      {sheetGpa !== undefined && (
                        <button
                          type="button"
                          onClick={() => {
                            setDraftInputs((prev) => {
                              const next = { ...prev };
                              delete next[row.key];
                              return next;
                            });
                            onSetTermGpa(row.key, sheetGpa.toFixed(2));
                          }}
                          className="no-print text-[11px] font-semibold font-mono text-[#C65D3B] dark:text-[#D96D4B] hover:underline cursor-pointer"
                        >
                          Use Sheet ({sheetGpa.toFixed(2)})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
