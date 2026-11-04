import React, { useMemo, useRef } from 'react';
import { Award, GraduationCap, CheckCircle2 } from 'lucide-react';
import { Course } from '../types';
import { GRADES, getCourseKey } from '../data/curriculum';
import { calculateGpa } from '../utils/calculator';
import { exportElementToPdf } from '../utils/pdfExport';
import { DownloadPdfButton } from './DownloadPdfButton';
import { Footer } from './Footer';

interface GpaCalculatorViewProps {
  level: number;
  term: number;
  courses: Course[];
  grades: Record<string, string>;
  onSetGrade: (courseKey: string, gradePoint: string) => void;
  onSetAllGrades: (gradePoint: string) => void;
  studentName?: string;
}

export const GpaCalculatorView: React.FC<GpaCalculatorViewProps> = ({
  level,
  term,
  courses,
  grades,
  onSetGrade,
  onSetAllGrades,
  studentName = 'Adam',
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const gpaResult = useMemo(() => {
    return calculateGpa(courses, grades, (code) => getCourseKey(level, term, code));
  }, [courses, grades, level, term]);

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    await exportElementToPdf({
      element: reportRef.current,
      fileName: `BUET_IPE_GPA_Report_L${level}T${term}_${studentName.replace(/\s+/g, '_')}.pdf`,
      reportTitle: `Semester GPA & Grade Sheet · Level ${level} Term ${term === 1 ? 'I' : 'II'}`,
      studentName,
      level,
      term,
    });
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-[#C65D3B]" />
            <span>GPA &amp; Grade Sheet Calculator</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199] mt-0.5">
            Official BUET credit-weighted Grade Point Average calculation for Level {level} Term {term === 1 ? 'I' : 'II'}.
          </p>
        </div>

        <DownloadPdfButton onDownload={handleDownloadPdf} label="Download GPA Sheet PDF" />
      </div>

      <div ref={reportRef} className="space-y-6">
        {/* GPA Summary Card */}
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
              <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">{gpaResult.gradedCredits}</strong> of{' '}
              <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">{gpaResult.totalCredits}</strong> graded credits entered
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
          <span className="font-semibold text-[#6E655F] dark:text-[#A8A199]">Batch Presets:</span>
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
                <div key={key} className="p-3.5 sm:p-4 flex items-center justify-between gap-3 bg-[#EBE4D8]/30 dark:bg-[#181513]/40">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1] text-sm">{course.code}</span>
                      <span className="text-xs text-[#6E655F] dark:text-[#A8A199]">· {course.credits} cr</span>
                    </div>
                    <div className="text-xs text-[#6E655F] dark:text-[#A8A199]">{course.name}</div>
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
                    <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1] text-sm">{course.code}</span>
                    <span className="text-xs text-[#6E655F] dark:text-[#A8A199]">· {course.credits} credits</span>
                    <span className="text-[11px] text-[#6E655F] dark:text-[#A8A199]">
                      · {course.type === 'T' ? 'Theory' : 'Sessional'}
                    </span>
                  </div>
                  <div className="text-xs text-[#6E655F] dark:text-[#A8A199] truncate">{course.name}</div>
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
      </div>

      <Footer />
    </div>
  );
};
