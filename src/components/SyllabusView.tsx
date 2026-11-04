import React, { useMemo, useState, useRef } from 'react';
import {
  ChevronDown,
  BookOpen,
  FlaskConical,
  CheckCircle2,
  Circle,
  Search,
  BookOpenCheck,
  CheckCheck,
  RotateCcw,
  X,
} from 'lucide-react';
import { Course } from '../types';
import { getCourseKey, getTopicKey } from '../data/curriculum';
import { exportElementToPdf } from '../utils/pdfExport';
import { DownloadPdfButton } from './DownloadPdfButton';

interface SyllabusViewProps {
  level: number;
  term: number;
  courses: Course[];
  doneTopics: Record<string, boolean>;
  expandedSubjects: Record<string, boolean>;
  onToggleTopic: (topicKey: string) => void;
  onToggleSubjectExpand: (subjectKey: string) => void;
  onSetAllTopicsForCourse: (course: Course, done: boolean) => void;
  studentName?: string;
}

export const SyllabusView: React.FC<SyllabusViewProps> = ({
  level,
  term,
  courses,
  doneTopics,
  expandedSubjects,
  onToggleTopic,
  onToggleSubjectExpand,
  onSetAllTopicsForCourse,
  studentName = 'Adam',
}) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'theory' | 'sessional' | 'in-progress' | 'completed'>('all');

  // Overall statistics for current term
  const termStats = useMemo(() => {
    let totalTopics = 0;
    let completedTopics = 0;
    let completedSubjects = 0;

    courses.forEach((c) => {
      const topicCount = c.topics.length;
      if (topicCount > 0) {
        totalTopics += topicCount;
        let cDone = 0;
        c.topics.forEach((_, idx) => {
          const k = getTopicKey(level, term, c.code, idx);
          if (doneTopics[k]) cDone++;
        });
        completedTopics += cDone;
        if (cDone === topicCount) completedSubjects++;
      }
    });

    const percentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    return {
      totalTopics,
      completedTopics,
      completedSubjects,
      percentage,
    };
  }, [courses, level, term, doneTopics]);

  // Map courses with completion statistics
  const coursesWithStats = useMemo(() => {
    return courses.map((course) => {
      const key = getCourseKey(level, term, course.code);
      const isExpanded = expandedSubjects[key] ?? true;
      const total = course.topics.length;
      let done = 0;

      course.topics.forEach((_, idx) => {
        const k = getTopicKey(level, term, course.code, idx);
        if (doneTopics[k]) done++;
      });

      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const isComplete = total > 0 && done === total;
      const isInProgress = done > 0 && done < total;
      const isNotStarted = done === 0;

      let matchesSearch = true;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const codeMatch = course.code.toLowerCase().includes(q);
        const nameMatch = course.name.toLowerCase().includes(q);
        const topicMatch = course.topics.some((t) => t.toLowerCase().includes(q));
        matchesSearch = codeMatch || nameMatch || topicMatch;
      }

      let matchesFilter = true;
      if (filterType === 'theory') matchesFilter = course.type === 'T';
      else if (filterType === 'sessional') matchesFilter = course.type === 'S';
      else if (filterType === 'completed') matchesFilter = isComplete;
      else if (filterType === 'in-progress') matchesFilter = isInProgress;

      return {
        course,
        key,
        isExpanded,
        total,
        done,
        pct,
        isComplete,
        isInProgress,
        isNotStarted,
        matches: matchesSearch && matchesFilter,
      };
    });
  }, [courses, level, term, doneTopics, expandedSubjects, searchQuery, filterType]);

  const visibleCourses = coursesWithStats.filter((c) => c.matches);

  const handleDownloadPdf = async () => {
    if (!reportRef.current) return;
    await exportElementToPdf({
      element: reportRef.current,
      fileName: `BUET_IPE_Syllabus_L${level}T${term}_${studentName.replace(/\s+/g, '_')}.pdf`,
      reportTitle: `Syllabus Progress Report · Level ${level} Term ${term === 1 ? 'I' : 'II'}`,
      studentName,
      level,
      term,
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2.5">
            <BookOpenCheck className="w-6 h-6 text-[#C65D3B]" />
            <span>Syllabus Progress Tracker</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199] mt-0.5">
            Track official syllabus modules and topics covered for Level {level} Term {term === 1 ? 'I' : 'II'}.
          </p>
        </div>

        <DownloadPdfButton onDownload={handleDownloadPdf} label="Download Syllabus PDF" />
      </div>

      <div ref={reportRef} className="space-y-6">
        {/* Term Progress Module (Refined editorial aesthetic matching application palette) */}
        <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-5 sm:p-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-[#8C827A] dark:text-[#807871] font-mono mb-1">
                Curriculum Coverage
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] font-mono tabular-nums">
                  {termStats.percentage}%
                </span>
                <span className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199]">
                  {termStats.completedTopics} of {termStats.totalTopics} topics completed · {termStats.completedSubjects} of {courses.length} courses finished
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 font-mono text-xs">
              <span className="px-3 py-1.5 rounded-xl bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] font-bold border border-[#DCD3C5] dark:border-[#36302B]">
                {termStats.completedSubjects} / {courses.length} Courses
              </span>
            </div>
          </div>

          {/* Clean slim progress track */}
          <div className="mt-4 w-full bg-[#EBE4D8] dark:bg-[#282420] rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-[#C65D3B] dark:bg-[#D96D4B]"
              style={{ width: `${termStats.percentage}%` }}
            />
          </div>
        </div>

        {/* Search & Segmented Filter Controls */}
        <div className="no-print bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-3.5 shadow-2xs space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topic or course code (e.g. thermodynamics, matrix, calculus)..."
              aria-label="Filter topics or courses"
              className="w-full pl-9 pr-8 py-2 bg-[#EBE4D8] dark:bg-[#282420] border border-transparent focus:border-[#C65D3B] rounded-xl text-xs sm:text-sm text-[#2B2622] dark:text-[#EDE8E1] placeholder-[#8C827A] focus:outline-hidden transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8C827A] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] p-0.5 cursor-pointer"
                aria-label="Clear topic search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Clean Segmented Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
            {[
              { id: 'all', label: `All (${courses.length})` },
              { id: 'theory', label: `Theory (${courses.filter((c) => c.type === 'T').length})` },
              { id: 'sessional', label: `Sessional (${courses.filter((c) => c.type === 'S').length})` },
              { id: 'in-progress', label: `In Progress (${coursesWithStats.filter((c) => c.isInProgress).length})` },
              { id: 'completed', label: `Completed (${coursesWithStats.filter((c) => c.isComplete).length})` },
            ].map((tab) => {
              const isActive = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id as typeof filterType)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap select-none cursor-pointer ${
                    isActive
                      ? 'bg-[#C65D3B] text-white shadow-xs'
                      : 'bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Subjects & Accordion Topic List */}
        <div className="space-y-4">
          {visibleCourses.length === 0 ? (
            <div className="p-8 text-center bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl text-xs sm:text-sm text-[#8C827A]">
              No courses or topics found matching &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            visibleCourses.map(({ course, key, isExpanded, total, done, pct, isComplete }) => {
              return (
                <div
                  key={key}
                  className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl overflow-hidden shadow-2xs transition-all"
                >
                  {/* Subject Header Row */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onToggleSubjectExpand(key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggleSubjectExpand(key);
                      }
                    }}
                    className="p-4 sm:p-5 cursor-pointer hover:bg-[#EBE4D8]/40 dark:hover:bg-[#282420] transition-colors select-none"
                    aria-expanded={isExpanded}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#2B2622] dark:text-[#EDE8E1] text-sm sm:text-base font-mono">
                            {course.code}
                          </span>
                          <span className="text-xs text-[#6E655F] dark:text-[#A8A199] font-medium">
                            · {course.credits} Credits · {course.type === 'T' ? 'Theory' : 'Sessional'}
                          </span>
                        </div>

                        <h2 className="text-xs sm:text-sm font-semibold text-[#2B2622] dark:text-[#EDE8E1] leading-snug">
                          {course.name}
                        </h2>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-xs font-bold font-mono text-[#C65D3B] dark:text-[#D96D4B]">
                            {pct}%
                          </div>
                          <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199] font-mono">
                            {done}/{total} done
                          </div>
                        </div>

                        <div
                          className={`w-7 h-7 rounded-lg bg-[#EBE4D8] dark:bg-[#282420] flex items-center justify-center text-[#6E655F] dark:text-[#A8A199] transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        >
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 w-full bg-[#EBE4D8] dark:bg-[#282420] rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isComplete ? 'bg-[#5B6B4E]' : 'bg-[#C65D3B] dark:bg-[#D96D4B]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Topics Section */}
                  {isExpanded && (
                    <div className="border-t border-[#E2DACF] dark:border-[#36302B] bg-[#F5F1EA]/60 dark:bg-[#1C1916]/60 px-4 py-3.5 sm:px-5">
                      {/* Topic Actions */}
                      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#E2DACF]/60 dark:border-[#36302B] text-xs text-[#6E655F] dark:text-[#A8A199]">
                        <span className="font-mono text-[11px]">
                          Topics ({done} of {total} completed)
                        </span>
                        <div className="no-print flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetAllTopicsForCourse(course, true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#5B6B4E] dark:text-[#738563] hover:bg-[#5B6B4E]/10 transition-colors cursor-pointer"
                          >
                            <CheckCheck className="w-3 h-3" />
                            Select All
                          </button>
                          <span className="text-[#8C827A]">·</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSetAllTopicsForCourse(course, false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-[#6E655F] dark:text-[#A8A199] hover:bg-[#EBE4D8] dark:hover:bg-[#282420] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Clear
                          </button>
                        </div>
                      </div>

                      {/* Topic Items */}
                      <div className="space-y-1.5">
                        {course.topics.map((topic, idx) => {
                          const topicKey = getTopicKey(level, term, course.code, idx);
                          const isDone = Boolean(doneTopics[topicKey]);

                          return (
                            <label
                              key={topicKey}
                              className={`group flex items-start gap-3 p-2.5 sm:p-3 rounded-xl transition-all cursor-pointer select-none border ${
                                isDone
                                  ? 'bg-[#5B6B4E]/10 dark:bg-[#5B6B4E]/15 border-[#5B6B4E]/30 text-[#2B2622] dark:text-[#EDE8E1]'
                                  : 'bg-[#FAF6F0] dark:bg-[#201D1A] border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 text-[#2B2622] dark:text-[#EDE8E1]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => onToggleTopic(topicKey)}
                                className="sr-only"
                              />
                              <div className="mt-0.5 shrink-0">
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#5B6B4E] dark:text-[#738563]" />
                                ) : (
                                  <Circle className="w-4 h-4 text-[#8C827A] group-hover:text-[#C65D3B] transition-colors" />
                                )}
                              </div>
                              <div className="flex-1 text-xs sm:text-[13px] leading-relaxed">
                                <span className="font-mono text-[11px] mr-1.5 text-[#8C827A]">
                                  {idx + 1}.
                                </span>
                                <span className={isDone ? 'line-through text-[#8C827A] dark:text-[#807871]' : ''}>
                                  {topic}
                                </span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
