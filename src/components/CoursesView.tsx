import React, { useState, useMemo } from 'react';
import {
  Search,
  BookOpen,
  FlaskConical,
  Calculator,
  GraduationCap,
  X,
  ArrowRight,
} from 'lucide-react';
import { Course, TabKey } from '../types';
import { getCourseKey, getTopicKey } from '../data/curriculum';

interface CoursesViewProps {
  level: number;
  term: number;
  courses: Course[];
  doneTopics: Record<string, boolean>;
  onSelectCourse: (courseCode: string) => void;
  onOpenMarksForCourse: (courseKey: string) => void;
  onSelectTab: (tab: TabKey) => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({
  level,
  term,
  courses,
  doneTopics,
  onSelectCourse,
  onOpenMarksForCourse,
  onSelectTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'theory' | 'sessional'>('all');

  const courseList = useMemo(() => {
    return courses.map((course) => {
      const total = course.topics.length;
      let completed = 0;
      course.topics.forEach((_, idx) => {
        const k = getTopicKey(level, term, course.code, idx);
        if (doneTopics[k]) completed++;
      });
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return {
        course,
        total,
        completed,
        pct,
      };
    });
  }, [courses, level, term, doneTopics]);

  const filtered = useMemo(() => {
    return courseList.filter(({ course }) => {
      if (filterType === 'theory' && course.type !== 'T') return false;
      if (filterType === 'sessional' && course.type !== 'S') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          course.code.toLowerCase().includes(q) ||
          course.name.toLowerCase().includes(q) ||
          course.topics.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [courseList, filterType, searchQuery]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-[#C65D3B]" />
            <span>Enrolled Courses</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199] mt-0.5">
            Level {level}, Term {term === 1 ? 'I' : 'II'} curriculum · {courses.length} courses total
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('syllabus')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-[#C65D3B] hover:bg-[#B34E2E] active:scale-[0.98] text-white shadow-2xs transition-all cursor-pointer font-mono shrink-0 self-start sm:self-auto"
        >
          <span>Syllabus Tracker</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search and Segmented Filter Bar */}
      <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-3.5 shadow-2xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8C827A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search courses by code, title, or topic..."
            aria-label="Filter course list"
            className="w-full pl-9 pr-8 py-2 bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] placeholder-[#8C827A] rounded-xl text-xs sm:text-sm border border-transparent focus:border-[#C65D3B] focus:outline-hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] p-0.5 cursor-pointer"
              aria-label="Clear filter query"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Clean Segmented Filter Controls */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
          {[
            { id: 'all', label: `All Courses (${courses.length})` },
            { id: 'theory', label: `Theory (${courses.filter((c) => c.type === 'T').length})` },
            { id: 'sessional', label: `Sessional (${courses.filter((c) => c.type === 'S').length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id as typeof filterType)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap select-none cursor-pointer ${
                filterType === tab.id
                  ? 'bg-[#C65D3B] text-white shadow-xs'
                  : 'bg-[#EBE4D8] dark:bg-[#282420] text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Courses Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(({ course, total, completed, pct }) => {
          const courseKey = getCourseKey(level, term, course.code);

          return (
            <div
              key={course.code}
              className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs hover:border-[#C65D3B]/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        course.type === 'T'
                          ? 'bg-[#EBE4D8] dark:bg-[#28221D] text-[#C65D3B] dark:text-[#D96D4B] border-[#DCD3C5] dark:border-[#382E28]'
                          : 'bg-[#EBE4D8] dark:bg-[#22272E] text-[#3D5A80] dark:text-[#88A9CB] border-[#DCD3C5] dark:border-[#323B47]'
                      }`}
                    >
                      {course.type === 'T' ? <BookOpen className="w-4 h-4" /> : <FlaskConical className="w-4 h-4" />}
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                        {course.code}
                      </h2>
                      <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199]">
                        {course.credits} Credits · {course.type === 'T' ? 'Theory' : 'Sessional'}
                      </div>
                    </div>
                  </div>

                  <span className="text-xs font-bold font-mono text-[#C65D3B] dark:text-[#D96D4B]">
                    {pct}%
                  </span>
                </div>

                <h3 className="text-xs sm:text-[13px] font-semibold text-[#2B2622] dark:text-[#EDE8E1] line-clamp-2 leading-relaxed mb-4">
                  {course.name}
                </h3>

                {/* Progress bar */}
                <div className="space-y-1 mb-4">
                  <div className="flex items-center justify-between text-[11px] text-[#6E655F] dark:text-[#A8A199] font-mono">
                    <span>Curriculum coverage</span>
                    <span>{completed} / {total} topics</span>
                  </div>
                  <div className="w-full bg-[#EBE4D8] dark:bg-[#282420] rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300 bg-[#C65D3B] dark:bg-[#D96D4B]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="pt-3 border-t border-[#E2DACF]/60 dark:border-[#36302B] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCourse(course.code)}
                  className="flex-1 py-2 px-3 text-xs font-bold text-[#C65D3B] dark:text-[#D96D4B] bg-[#EBE4D8] dark:bg-[#282420] hover:bg-[#E2D8C9] dark:hover:bg-[#312B26] rounded-xl transition-colors text-center cursor-pointer font-mono"
                >
                  View Details &amp; Notes
                </button>

                {course.type === 'T' && (
                  <button
                    type="button"
                    onClick={() => onOpenMarksForCourse(courseKey)}
                    title="Calculate CT & Final Exam"
                    aria-label={`Open marks calculator for ${course.code}`}
                    className="p-2 text-[#6E655F] hover:text-[#C65D3B] dark:text-[#A8A199] dark:hover:text-[#D96D4B] bg-[#EBE4D8] dark:bg-[#282420] hover:bg-[#E2D8C9] dark:hover:bg-[#312B26] rounded-xl transition-colors cursor-pointer"
                  >
                    <Calculator className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
