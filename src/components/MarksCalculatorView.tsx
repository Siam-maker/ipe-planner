import React, { useMemo, useRef } from 'react';
import {
  Calculator,
  Percent,
  CheckCircle,
  HelpCircle,
  Award,
} from 'lucide-react';
import { Course, AttendanceInputMode } from '../types';
import { getCourseKey, GRADES } from '../data/curriculum';
import {
  calculateAttendance,
  calculateCTMarks,
  calculateFinalNeeded,
} from '../utils/calculator';
import { exportElementToPdf } from '../utils/pdfExport';
import { DownloadPdfButton } from './DownloadPdfButton';
import { Footer } from './Footer';

interface MarksCalculatorViewProps {
  level: number;
  term: number;
  courses: Course[];
  selectedCourseKey: string;
  onSelectCourseKey: (key: string) => void;
  attendanceMode: Record<string, AttendanceInputMode>;
  onSetAttendanceMode: (courseKey: string, mode: AttendanceInputMode) => void;
  attendancePct: Record<string, string>;
  onSetAttendancePct: (courseKey: string, val: string) => void;
  attendanceDirectMarks: Record<string, string>;
  onSetAttendanceDirectMarks: (courseKey: string, val: string) => void;
  ctMarks: Record<string, string>;
  onSetCtMark: (ctKey: string, val: string) => void;
  studentName?: string;
}

export const MarksCalculatorView: React.FC<MarksCalculatorViewProps> = ({
  level,
  term,
  courses,
  selectedCourseKey,
  onSelectCourseKey,
  attendanceMode,
  onSetAttendanceMode,
  attendancePct,
  onSetAttendancePct,
  attendanceDirectMarks,
  onSetAttendanceDirectMarks,
  ctMarks,
  onSetCtMark,
  studentName = 'Adam',
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  // Only Theory courses have CT + Attendance + Final written exams
  const theoryCourses = useMemo(() => courses.filter((c) => c.type === 'T'), [courses]);

  // Find active course or default to first theory course
  const currentCourse = useMemo(() => {
    const found = theoryCourses.find((c) => getCourseKey(level, term, c.code) === selectedCourseKey);
    return found || theoryCourses[0] || courses[0];
  }, [theoryCourses, courses, level, term, selectedCourseKey]);

  const courseKey = currentCourse ? getCourseKey(level, term, currentCourse.code) : '';
  const credits = currentCourse ? currentCourse.credits : 3;

  // Active attendance mode: 'percentage' or 'marks'
  const activeMode: AttendanceInputMode = (courseKey && attendanceMode[courseKey]) || 'percentage';

  const currentPctVal = (courseKey && attendancePct[courseKey]) ?? '';
  const currentDirectVal = (courseKey && attendanceDirectMarks[courseKey]) ?? '';

  // Calculate attendance points
  const attResult = useMemo(() => {
    return calculateAttendance(
      credits,
      activeMode,
      currentPctVal,
      currentDirectVal
    );
  }, [credits, activeMode, currentPctVal, currentDirectVal]);

  // Calculate Class Test marks
  const ctRecord = useMemo(() => {
    const rec: Record<number, string | number | undefined> = {};
    for (let i = 0; i < credits + 1; i++) {
      rec[i] = ctMarks[`${courseKey}#${i}`];
    }
    return rec;
  }, [credits, courseKey, ctMarks]);

  const ctResult = useMemo(() => {
    return calculateCTMarks(credits, ctRecord);
  }, [credits, ctRecord]);

  // Continuous assessment total (out of 30 marks per credit: 10 attendance + 20 CT)
  const continuousTotal = attResult.marks + ctResult.totalMarks;
  const maxContinuous = credits * 30;
  const maxFinal = credits * 70;
  const maxCourseTotal = credits * 100;

  // Target marks needed in Term Final Exam (70% component)
  const finalNeededTable = useMemo(() => {
    return calculateFinalNeeded(credits, attResult.marks, ctResult.totalMarks);
  }, [credits, attResult.marks, ctResult.totalMarks]);

  const handleDownloadPdf = async () => {
    if (!reportRef.current || !currentCourse) return;
    await exportElementToPdf({
      element: reportRef.current,
      fileName: `BUET_IPE_Marks_Finals_${currentCourse.code}_${studentName.replace(/\s+/g, '_')}.pdf`,
      reportTitle: `Marks & Finals Calculation · ${currentCourse.code} (${currentCourse.credits} cr)`,
      studentName,
      level,
      term,
    });
  };

  if (!currentCourse) {
    return (
      <div className="p-8 text-center bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl text-xs sm:text-sm text-[#8C827A]">
        No theory courses available for Level {level} Term {term === 1 ? 'I' : 'II'}.
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2.5">
            <Calculator className="w-6 h-6 text-[#C65D3B]" />
            <span>Marks &amp; Finals Calculator</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199] mt-0.5">
            Calculate continuous assessment (Attendance + CTs) and target marks needed in BUET Term Finals.
          </p>
        </div>

        <DownloadPdfButton onDownload={handleDownloadPdf} label="Download Marks Sheet PDF" />
      </div>

      <div ref={reportRef} className="space-y-6">
        {/* Course Selector & Marking Scheme Summary */}
        <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <label
              htmlFor="course-select"
              className="text-xs font-bold text-[#8C827A] dark:text-[#807871] uppercase tracking-wider font-mono"
            >
              Select Theory Course
            </label>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="font-semibold px-2.5 py-1 rounded-lg bg-[#EBE4D8] dark:bg-[#282420] text-[#C65D3B] dark:text-[#E8B04A] border border-[#DCD3C5] dark:border-[#36302B] whitespace-nowrap">
                Course Total: {maxCourseTotal} marks
              </span>
              <span className="font-semibold px-2.5 py-1 rounded-lg bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] border border-[#DCD3C5] dark:border-[#36302B] whitespace-nowrap">
                Term Final: {maxFinal} marks
              </span>
            </div>
          </div>

          <select
            id="course-select"
            value={courseKey}
            onChange={(e) => onSelectCourseKey(e.target.value)}
            aria-label="Select theory course for marks calculation"
            className="w-full bg-[#EBE4D8] dark:bg-[#24201D] border border-transparent focus:border-[#C65D3B] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#2B2622] dark:text-[#EDE8E1] focus:outline-hidden transition-all cursor-pointer font-mono"
          >
            {theoryCourses.map((c) => {
              const k = getCourseKey(level, term, c.code);
              return (
                <option key={k} value={k}>
                  {c.code} · {c.name} ({c.credits} cr)
                </option>
              );
            })}
          </select>

          {/* Scheme Breakdown */}
          <div className="pt-2 border-t border-[#E2DACF]/60 dark:border-[#36302B] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E655F] dark:text-[#A8A199]">
            <span>Attendance: <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">{credits * 10}</strong> marks</span>
            <span>·</span>
            <span>Class Tests: <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">{credits * 20}</strong> marks ({credits + 1} CTs of 20, best {credits} count)</span>
            <span>·</span>
            <span>Final Written: <strong className="text-[#2B2622] dark:text-[#EDE8E1] font-mono">{credits * 70}</strong> marks</span>
          </div>
        </div>

        {/* 1. ATTENDANCE SECTION */}
        <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C65D3B]" />
                Class Attendance (10% Component)
              </h2>
              <p className="text-xs text-[#6E655F] dark:text-[#A8A199] mt-0.5">
                Calculates attendance marks out of {credits * 10} based on BUET ordinance formula.
              </p>
            </div>

            {/* Attendance Mode Selector */}
            <div className="flex items-center gap-2">
              <div className="no-print flex items-center bg-[#EBE4D8] dark:bg-[#282420] p-1 rounded-xl self-start sm:self-auto border border-[#DCD3C5] dark:border-[#36302B]">
                <button
                  type="button"
                  onClick={() => onSetAttendanceMode(courseKey, 'percentage')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all select-none cursor-pointer ${
                    activeMode === 'percentage'
                      ? 'bg-[#C65D3B] text-white shadow-xs'
                      : 'text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
                  }`}
                >
                  <Percent className="w-3.5 h-3.5" />
                  <span>Percentage (%)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSetAttendanceMode(courseKey, 'marks')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all select-none cursor-pointer ${
                    activeMode === 'marks'
                      ? 'bg-[#C65D3B] text-white shadow-xs'
                      : 'text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Direct Marks</span>
                </button>
              </div>
              <span className="hidden print-badge font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EBE4D8] text-[#2B2622] border border-[#DCD3C5]">
                Method: {activeMode === 'percentage' ? 'Attendance %' : 'Direct Marks'}
              </span>
            </div>
          </div>

          {/* Attendance Input Row */}
          {activeMode === 'percentage' ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-full sm:w-60">
                  <label
                    htmlFor="att-pct-input"
                    className="block text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] mb-1"
                  >
                    Attendance Percentage:
                  </label>
                  <div className="relative">
                    <input
                      id="att-pct-input"
                      type="number"
                      min="0"
                      max="100"
                      placeholder="e.g. 85"
                      value={currentPctVal}
                      onChange={(e) => onSetAttendancePct(courseKey, e.target.value)}
                      aria-label="Attendance percentage"
                      className="w-full bg-[#EBE4D8] dark:bg-[#282420] border border-transparent focus:border-[#C65D3B] rounded-xl px-3.5 py-2 text-sm font-bold font-mono text-[#2B2622] dark:text-[#EDE8E1] focus:outline-hidden"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#8C827A] font-mono">
                      %
                    </span>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="no-print flex flex-wrap items-center gap-1.5">
                  {[60, 70, 75, 80, 85, 90, 95, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onSetAttendancePct(courseKey, String(preset))}
                      className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] hover:bg-[#E2D8C9] border border-[#DCD3C5] dark:border-[#36302B] transition-colors cursor-pointer font-mono"
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>

              {attResult.isBelowSixty && (
                <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">
                  Attendance is below 60%. Under BUET ordinance, attendance below 60% requires non-collegiate approval.
                </p>
              )}
            </div>
          ) : (
            <div className="w-full sm:w-60">
              <label
                htmlFor="att-direct-input"
                className="block text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] mb-1"
              >
                Attendance Marks (0 to {credits * 10}):
              </label>
              <input
                id="att-direct-input"
                type="number"
                min="0"
                max={credits * 10}
                step="0.5"
                placeholder={`0 – ${credits * 10}`}
                value={currentDirectVal}
                onChange={(e) => onSetAttendanceDirectMarks(courseKey, e.target.value)}
                aria-label="Direct attendance marks"
                className="w-full bg-[#EBE4D8] dark:bg-[#282420] border border-transparent focus:border-[#C65D3B] rounded-xl px-3.5 py-2 text-sm font-bold font-mono text-[#2B2622] dark:text-[#EDE8E1] focus:outline-hidden"
              />
            </div>
          )}

          {/* Attendance Calculated Result */}
          <div className="p-3 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#24201D] border border-[#E2DACF]/60 dark:border-[#36302B] flex items-center justify-between text-xs">
            <span className="text-[#6E655F] dark:text-[#A8A199]">Awarded Attendance Marks:</span>
            <span className="font-mono font-bold text-sm text-[#C65D3B] dark:text-[#D96D4B] tabular-nums">
              {attResult.marks} / {credits * 10}
            </span>
          </div>
        </div>

        {/* 2. CLASS TESTS (CT) SECTION */}
        <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C65D3B]" />
                Class Tests ({credits + 1} CTs total, best {credits} count)
              </h2>
              <p className="text-xs text-[#6E655F] dark:text-[#A8A199] mt-0.5">
                Each CT is out of 20 marks. The lowest score is automatically dropped.
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-[#6E655F] dark:text-[#A8A199] mr-1.5">Best {credits} CTs:</span>
              <span className="text-base font-bold font-mono text-[#C65D3B] dark:text-[#D96D4B] tabular-nums">
                {ctResult.totalMarks} / {ctResult.maxMarks}
              </span>
            </div>
          </div>

          {/* CT Input Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {ctResult.items.map((item) => {
              const ctKey = `${courseKey}#${item.index}`;
              const rawVal = ctMarks[ctKey] ?? '';

              return (
                <div
                  key={item.index}
                  className={`p-3 rounded-xl border transition-all ${
                    item.isCounted
                      ? 'bg-[#5B6B4E]/10 dark:bg-[#5B6B4E]/15 border-[#5B6B4E]/40'
                      : item.value !== null
                      ? 'bg-[#EBE4D8]/50 dark:bg-[#282420] border-[#DCD3C5] dark:border-[#36302B] opacity-75'
                      : 'bg-[#FAF6F0] dark:bg-[#24201D] border-[#E2DACF] dark:border-[#36302B]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                      CT {item.index + 1}
                    </span>
                    {item.isCounted ? (
                      <span className="text-[10px] font-bold text-[#5B6B4E] dark:text-[#738563] bg-[#5B6B4E]/15 px-1.5 py-0.5 rounded-md flex items-center gap-0.5 font-mono">
                        <CheckCircle className="w-2.5 h-2.5" /> Best
                      </span>
                    ) : item.value !== null ? (
                      <span className="text-[10px] font-semibold text-[#8C827A] bg-[#EBE4D8] dark:bg-[#282420] px-1.5 py-0.5 rounded-md font-mono">
                        Dropped
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#8C827A] font-mono">/ 20</span>
                    )}
                  </div>

                  <input
                    type="number"
                    min="0"
                    max="20"
                    step="0.5"
                    placeholder="— / 20"
                    value={rawVal}
                    onChange={(e) => onSetCtMark(ctKey, e.target.value)}
                    aria-label={`Class test ${item.index + 1} score out of 20`}
                    className="w-full bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#DCD3C5] dark:border-[#36302B] focus:border-[#C65D3B] rounded-lg px-2.5 py-1.5 text-xs font-bold font-mono text-[#2B2622] dark:text-[#EDE8E1] focus:outline-hidden"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. CONTINUOUS ASSESSMENT TOTAL CARD */}
        <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold text-[#8C827A] uppercase tracking-wider font-mono">
              Continuous Assessment Total
            </div>
            <div className="text-xs text-[#6E655F] dark:text-[#A8A199] mt-0.5">
              Attendance ({attResult.marks}) + Best {credits} CTs ({ctResult.totalMarks})
            </div>
          </div>

          <div className="text-right">
            <span className="text-2xl font-bold font-mono text-[#2B2622] dark:text-[#EDE8E1] tabular-nums">
              {continuousTotal}
            </span>
            <span className="text-xs font-semibold text-[#6E655F] dark:text-[#A8A199] font-mono ml-1">
              / {maxContinuous} marks
            </span>
          </div>
        </div>

        {/* 4. TERM FINAL WRITTEN EXAM CUTOFFS TABLE */}
        <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#2B2622] dark:text-[#EDE8E1]">
                Term Final Exam Target Requirements
              </h2>
              <p className="text-xs text-[#6E655F] dark:text-[#A8A199] mt-0.5">
                Minimum marks required in the 3-hour written examination (out of {maxFinal}) to achieve each letter grade.
              </p>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] border border-[#DCD3C5] dark:border-[#36302B] font-mono">
              Exam: {maxFinal} Marks
            </span>
          </div>

          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E2DACF] dark:border-[#36302B] text-[#6E655F] dark:text-[#A8A199] text-xs font-semibold">
                  <th className="py-2.5 px-3">Grade</th>
                  <th className="py-2.5 px-3">Grade Point</th>
                  <th className="py-2.5 px-3">Total Needed</th>
                  <th className="py-2.5 px-3">Final Exam Score Needed</th>
                  <th className="py-2.5 px-3">Feasibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DACF]/60 dark:divide-[#36302B] font-mono">
                {finalNeededTable.map((row) => (
                  <tr key={row.gradeLetter} className="hover:bg-[#EBE4D8]/30 dark:hover:bg-[#25221F] transition-colors">
                    <td className="py-2.5 px-3 font-bold text-[#2B2622] dark:text-[#EDE8E1]">
                      {row.gradeLetter}
                    </td>
                    <td className="py-2.5 px-3 text-[#C65D3B] dark:text-[#D96D4B] font-bold">
                      {row.gradePoint.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-[#6E655F] dark:text-[#A8A199]">
                      {row.minTotalRequired} / {maxCourseTotal}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#2B2622] dark:text-[#EDE8E1]">
                      {row.status === 'unreachable' ? (
                        <span className="text-rose-600 dark:text-rose-400">Exceeds {maxFinal}</span>
                      ) : (
                        <span>{row.marksNeededInFinal.toFixed(1)} / {maxFinal}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      {row.status === 'unreachable' ? (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                          Unreachable
                        </span>
                      ) : row.marksNeededInFinal <= 0 ? (
                        <span className="text-[11px] font-semibold text-[#5B6B4E] dark:text-[#738563]">
                          Already Secured
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#6E655F] dark:text-[#A8A199]">
                          Needs {((row.marksNeededInFinal / maxFinal) * 100).toFixed(0)}% in exam
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};
