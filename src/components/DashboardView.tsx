import React, { useMemo } from 'react';
import {
  ChevronRight,
  BookOpen,
  Calculator,
  Percent,
  Flame,
  Droplets,
  Cog,
  Binary,
  Compass,
  Atom,
  FlaskConical,
  Target,
  ArrowRight,
} from 'lucide-react';
import { Course, TabKey } from '../types';
import { getTopicKey } from '../data/curriculum';
import { AvatarGraphic } from '../data/avatars';
import { Footer } from './Footer';

interface DashboardViewProps {
  level: number;
  term: number;
  courses: Course[];
  doneTopics: Record<string, boolean>;
  onSelectTab: (tab: TabKey) => void;
  onSelectCourse: (courseCode: string) => void;
  studentName: string;
  studentAvatar?: string;
}

// Icon mapper for courses with cohesive earthy editorial color grading
function getCourseIcon(code: string, name: string) {
  const text = `${code} ${name}`.toLowerCase();
  if (text.includes('thermo') || text.includes('heat')) {
    return { Icon: Flame, color: 'text-[#C65D3B] bg-[#EBE4D8] dark:bg-[#28221D] border-[#DCD3C5] dark:border-[#382E28]' };
  }
  if (text.includes('fluid')) {
    return { Icon: Droplets, color: 'text-[#3D5A80] bg-[#EBE4D8] dark:bg-[#22272E] border-[#DCD3C5] dark:border-[#323B47]' };
  }
  if (text.includes('mechanic') || text.includes('machine') || text.includes('shop')) {
    return { Icon: Cog, color: 'text-[#5B6B4E] bg-[#EBE4D8] dark:bg-[#232720] border-[#DCD3C5] dark:border-[#333B2F]' };
  }
  if (text.includes('math') || text.includes('calculus')) {
    return { Icon: Compass, color: 'text-[#C65D3B] bg-[#EBE4D8] dark:bg-[#28221D] border-[#DCD3C5] dark:border-[#382E28]' };
  }
  if (text.includes('physics') || text.includes('matter')) {
    return { Icon: Atom, color: 'text-[#3D5A80] bg-[#EBE4D8] dark:bg-[#22272E] border-[#DCD3C5] dark:border-[#323B47]' };
  }
  if (text.includes('chem')) {
    return { Icon: FlaskConical, color: 'text-[#C4821E] dark:text-[#E8B04A] bg-[#EBE4D8] dark:bg-[#2A251B] border-[#DCD3C5] dark:border-[#3D3524]' };
  }
  if (text.includes('program') || text.includes('computer')) {
    return { Icon: Binary, color: 'text-[#5B6B4E] bg-[#EBE4D8] dark:bg-[#232720] border-[#DCD3C5] dark:border-[#333B2F]' };
  }
  return { Icon: BookOpen, color: 'text-[#C65D3B] bg-[#EBE4D8] dark:bg-[#28221D] border-[#DCD3C5] dark:border-[#382E28]' };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  level,
  term,
  courses,
  doneTopics,
  onSelectTab,
  onSelectCourse,
  studentName,
  studentAvatar = 'boy-adam',
}) => {
  // Time-aware greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  // Compute curriculum stats
  const { totalTopics, completedTopics, remainingTopics, percentage } = useMemo(() => {
    let total = 0;
    let completed = 0;
    courses.forEach((c) => {
      total += c.topics.length;
      c.topics.forEach((_, idx) => {
        const key = getTopicKey(level, term, c.code, idx);
        if (doneTopics[key]) completed++;
      });
    });
    return {
      totalTopics: total,
      completedTopics: completed,
      remainingTopics: Math.max(0, total - completed),
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [courses, level, term, doneTopics]);

  // Total credits and breakdown
  const { totalCredits, theoryCount, sessionalCount } = useMemo(() => {
    const cr = Math.round(courses.reduce((sum, c) => sum + c.credits, 0) * 100) / 100;
    const th = courses.filter((c) => c.type === 'T').length;
    const ses = courses.filter((c) => c.type === 'S').length;
    return { totalCredits: cr, theoryCount: th, sessionalCount: ses };
  }, [courses]);

  // Course progress data
  const coursesData = useMemo(() => {
    return courses.map((course) => {
      const total = course.topics.length;
      let completed = 0;
      course.topics.forEach((_, idx) => {
        const k = getTopicKey(level, term, course.code, idx);
        if (doneTopics[k]) completed++;
      });
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      const { Icon, color } = getCourseIcon(course.code, course.name);
      return {
        course,
        total,
        completed,
        pct,
        Icon,
        color,
      };
    });
  }, [courses, level, term, doneTopics]);

  // Donut SVG circumference calculation
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // Factual status description based on actual computation (Section 7.1)
  const statusLabel = useMemo(() => {
    if (percentage === 0) return 'Not started';
    if (percentage === 100) return 'All topics completed';
    return `${percentage}% completed`;
  }, [percentage]);

  const displayedCourses = coursesData.slice(0, 4);

  return (
    <div className="space-y-6 min-w-0">
      {/* Top Greeting Header with Restrained Typography */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 pb-1">
        <div className="flex items-center gap-3.5 min-w-0">
          <AvatarGraphic
            avatarId={studentAvatar}
            name={studentName}
            size={48}
            className="w-12 h-12 rounded-full ring-1 ring-[#DCD3C5] dark:ring-[#36302B] shadow-2xs shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B2622] dark:text-[#EDE8E1] truncate">
              {greeting}, {studentName.split(' ')[0]}
            </h1>
            <p className="text-xs sm:text-sm text-[#6E655F] dark:text-[#A8A199] mt-0.5">
              Level {level}, Term {term === 1 ? 'I' : 'II'} curriculum and academic progress.
            </p>
          </div>
        </div>

        <div className="self-start sm:self-auto shrink-0">
          <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-[#EBE4D8] dark:bg-[#201D1A] text-[#C65D3B] dark:text-[#E8B04A] border border-[#DCD3C5] dark:border-[#36302B] font-mono shadow-2xs">
            Level {level} · Term {term === 1 ? 'I' : 'II'}
          </span>
        </div>
      </div>

      {/* PRIMARY CURRICULUM PROGRESS MODULE (Unified, clean editorial layout) */}
      <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Donut Chart & Progress Status */}
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="relative w-20 h-20 sm:w-22 sm:h-22 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 90 90">
                <circle
                  cx="45"
                  cy="45"
                  r={radius}
                  className="stroke-[#EBE4D8] dark:stroke-[#282420]"
                  strokeWidth="7"
                  fill="transparent"
                />
                <circle
                  cx="45"
                  cy="45"
                  r={radius}
                  className="stroke-[#C65D3B] dark:stroke-[#D96D4B] transition-all duration-700 ease-out"
                  strokeWidth="7"
                  strokeLinecap="round"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base sm:text-lg font-bold font-mono text-[#2B2622] dark:text-[#EDE8E1] tabular-nums leading-none">
                  {percentage}%
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-1">
              <div className="text-[11px] font-bold text-[#8C827A] dark:text-[#807871] uppercase tracking-wider font-mono">
                Syllabus Progress
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#2B2622] dark:text-[#EDE8E1] tracking-tight">
                {statusLabel}
              </h2>
              <p className="text-xs text-[#6E655F] dark:text-[#A8A199]">
                <strong className="font-mono text-[#2B2622] dark:text-[#EDE8E1]">{completedTopics}</strong> of {totalTopics} curriculum topics completed
              </p>
            </div>
          </div>

          {/* Right: Integrated Metric Counter Strip & Direct Syllabus Action */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 lg:gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#E2DACF]/60 dark:border-[#36302B]">
            <div className="grid grid-cols-3 gap-3 sm:gap-5 text-center sm:text-left">
              <div className="p-2 sm:p-2.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#25221F] border border-[#E2DACF]/50 dark:border-[#36302B]">
                <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199] font-medium">Completed</div>
                <div className="text-base sm:text-lg font-bold font-mono text-[#5B6B4E] dark:text-[#738563] tabular-nums mt-0.5">
                  {completedTopics}
                </div>
              </div>

              <div className="p-2 sm:p-2.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#25221F] border border-[#E2DACF]/50 dark:border-[#36302B]">
                <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199] font-medium">Remaining</div>
                <div className="text-base sm:text-lg font-bold font-mono text-[#C4821E] dark:text-[#E8B04A] tabular-nums mt-0.5">
                  {remainingTopics}
                </div>
              </div>

              <div className="p-2 sm:p-2.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#25221F] border border-[#E2DACF]/50 dark:border-[#36302B]">
                <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199] font-medium">Total</div>
                <div className="text-base sm:text-lg font-bold font-mono text-[#2B2622] dark:text-[#EDE8E1] tabular-nums mt-0.5">
                  {totalTopics}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab('syllabus')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#C65D3B] hover:bg-[#B34E2E] active:scale-[0.98] transition-all cursor-pointer shadow-2xs shrink-0 self-stretch sm:self-auto font-mono"
            >
              <span>View Syllabus</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* MULTI-COLUMN SECTION: Courses Grid (8 Cols) + Academic Breakdown & Calculators (4 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        {/* Left Column: Enrolled Courses */}
        <div className="lg:col-span-8 space-y-3.5 min-w-0">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#2B2622] dark:text-[#EDE8E1]">
                Enrolled Courses ({courses.length})
              </h2>
              <p className="text-xs text-[#6E655F] dark:text-[#A8A199]">
                Click any course to inspect topics, lecture syllabus, and save personal notes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('courses')}
              className="text-xs font-semibold text-[#C65D3B] dark:text-[#D96D4B] hover:underline flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              <span>All Courses</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Grid of Course Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {displayedCourses.map(({ course, completed, total, pct, Icon, color }) => (
              <button
                key={course.code}
                type="button"
                onClick={() => onSelectCourse(course.code)}
                className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 text-left shadow-2xs hover:border-[#C65D3B]/50 transition-all duration-150 flex flex-col justify-between group cursor-pointer min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#2B2622] dark:text-[#EDE8E1] tracking-tight font-mono">
                          {course.code}
                        </div>
                        <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199]">
                          {course.credits} cr · {course.type === 'T' ? 'Theory' : 'Sessional'}
                        </div>
                      </div>
                    </div>

                    <span className="text-xs font-bold font-mono text-[#C65D3B] dark:text-[#D96D4B]">
                      {pct}%
                    </span>
                  </div>

                  <h3 className="text-xs sm:text-[13px] font-semibold text-[#2B2622] dark:text-[#EDE8E1] line-clamp-2 leading-snug">
                    {course.name}
                  </h3>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#E2DACF]/60 dark:border-[#36302B] w-full">
                  <div className="flex items-center justify-between text-[11px] text-[#6E655F] dark:text-[#A8A199] mb-1 font-mono">
                    <span>Coverage</span>
                    <span>{completed}/{total} topics</span>
                  </div>
                  <div className="w-full bg-[#EBE4D8] dark:bg-[#282420] rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-[#C65D3B] dark:bg-[#D96D4B] h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Course Count Indicator accurately matching displayed courses (Section 17, item 16) */}
          {coursesData.length > 4 && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] text-xs text-[#6E655F] dark:text-[#A8A199]">
              <span>
                Showing <strong>{displayedCourses.length}</strong> of <strong>{coursesData.length}</strong> enrolled courses for this term.
              </span>
              <button
                type="button"
                onClick={() => onSelectTab('courses')}
                className="font-bold text-[#C65D3B] dark:text-[#D96D4B] hover:underline shrink-0 ml-2 cursor-pointer font-mono"
              >
                View All {coursesData.length} &rarr;
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Academic Breakdown & Calculators */}
        <div className="lg:col-span-4 space-y-4 min-w-0">
          {/* Term Overview Card */}
          <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2DACF]/60 dark:border-[#36302B]">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#2B2622] dark:text-[#EDE8E1] font-mono">
                Term Breakdown
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EBE4D8] dark:bg-[#24201D] text-[#C65D3B] dark:text-[#E8B04A] font-mono">
                BUET IPE
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="p-2.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#24201D] flex items-center justify-between">
                <span className="text-[#6E655F] dark:text-[#A8A199]">Total Registered Credits</span>
                <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">{totalCredits} cr</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#24201D] flex items-center justify-between">
                <span className="text-[#6E655F] dark:text-[#A8A199]">Theory Courses</span>
                <span className="font-mono font-bold text-[#C65D3B] dark:text-[#D96D4B]">{theoryCount} subjects</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#24201D] flex items-center justify-between">
                <span className="text-[#6E655F] dark:text-[#A8A199]">Sessional Laboratories</span>
                <span className="font-mono font-bold text-[#5B6B4E] dark:text-[#738563]">{sessionalCount} labs</span>
              </div>
            </div>
          </div>

          {/* Calculators & Strategic Planners */}
          <div className="bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#2B2622] dark:text-[#EDE8E1] pb-1 border-b border-[#E2DACF]/60 dark:border-[#36302B] font-mono">
              Academic Utilities
            </h2>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => onSelectTab('syllabus')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 hover:bg-[#EBE4D8]/40 dark:hover:bg-[#24201D] text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-[#C65D3B] shrink-0" />
                  <span>Syllabus Progress Tracker</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#8C827A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('marks')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 hover:bg-[#EBE4D8]/40 dark:hover:bg-[#24201D] text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Calculator className="w-4 h-4 text-[#C65D3B] shrink-0" />
                  <span>Marks &amp; Finals Calculator</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#8C827A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('gpa')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 hover:bg-[#EBE4D8]/40 dark:hover:bg-[#24201D] text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Percent className="w-4 h-4 text-[#C65D3B] shrink-0" />
                  <span>GPA &amp; Grade Sheet Calculator</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#8C827A] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('target')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 hover:bg-[#EBE4D8]/40 dark:hover:bg-[#24201D] text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Target className="w-4 h-4 text-[#C65D3B] shrink-0" />
                  <span>Target GPA Strategy Planner</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-[#8C827A] shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Discreet Attributed Academic Footer */}
      <Footer />
    </div>
  );
};
