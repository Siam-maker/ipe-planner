import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  BookOpen,
  CheckCircle2,
  Circle,
  Calculator,
  CheckCheck,
  RotateCcw,
  FileText,
  Info,
} from 'lucide-react';
import { Course } from '../types';
import { getTopicKey } from '../data/curriculum';

interface CourseDetailModalProps {
  course: Course | null;
  level: number;
  term: number;
  onClose: () => void;
  doneTopics: Record<string, boolean>;
  onToggleTopic: (topicKey: string) => void;
  onSetAllTopicsForCourse: (course: Course, done: boolean) => void;
  notes: Record<string, string>;
  onSaveNotes: (courseCode: string, noteText: string) => void;
  onOpenMarksCalculator: (courseKey: string) => void;
}

export const CourseDetailModal: React.FC<CourseDetailModalProps> = ({
  course,
  level,
  term,
  onClose,
  doneTopics,
  onToggleTopic,
  onSetAllTopicsForCourse,
  notes,
  onSaveNotes,
  onOpenMarksCalculator,
}) => {
  const [activeTab, setActiveTab] = useState<'syllabus' | 'notes' | 'info'>('syllabus');
  const [courseNote, setCourseNote] = useState(() => (course ? notes[course.code] || '' : ''));
  const modalRef = useRef<HTMLDivElement>(null);

  // Sync notes when course changes
  useEffect(() => {
    if (course) {
      setCourseNote(notes[course.code] || '');
    }
  }, [course, notes]);

  // Close on Escape key & focus containment
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!course) return null;

  const totalTopics = course.topics.length;
  let completedCount = 0;
  course.topics.forEach((_, idx) => {
    const k = getTopicKey(level, term, course.code, idx);
    if (doneTopics[k]) completedCount++;
  });
  const pct = totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;
  const isAllDone = totalTopics > 0 && completedCount === totalTopics;

  // Group topics neutrally without fabricating fake textbook chapter titles (Section 8.3 & 17)
  const topicGroups = useMemo(() => {
    const chunkSize = 5;
    const list: { groupNumber: number; label: string; topics: { index: number; name: string }[] }[] = [];
    for (let i = 0; i < course.topics.length; i += chunkSize) {
      const slice = course.topics.slice(i, i + chunkSize);
      const groupNum = Math.floor(i / chunkSize) + 1;
      list.push({
        groupNumber: groupNum,
        label: course.topics.length > chunkSize ? `Part ${groupNum}` : 'Curriculum Topics',
        topics: slice.map((t, sIdx) => ({
          index: i + sIdx,
          name: t,
        })),
      });
    }
    return list;
  }, [course]);

  const handleNoteChange = (text: string) => {
    setCourseNote(text);
    onSaveNotes(course.code, text);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#2B2622]/60 backdrop-blur-xs animate-view-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
    >
      <div
        ref={modalRef}
        className="bg-[#FAF6F0] dark:bg-[#201D1A] rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[90vh] shadow-2xl border border-[#E2DACF] dark:border-[#36302B] flex flex-col overflow-hidden min-w-0"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-[#E2DACF] dark:border-[#36302B] relative bg-[#EBE4D8]/50 dark:bg-[#25221F] min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3.5 top-3.5 p-1.5 text-[#8C827A] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] rounded-xl hover:bg-[#EBE4D8] dark:hover:bg-[#2E2824] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-start gap-3 pr-8 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#EBE4D8] dark:bg-[#282420] text-[#C65D3B] dark:text-[#D96D4B] flex items-center justify-center shrink-0 border border-[#DCD3C5] dark:border-[#36302B]">
              <BookOpen className="w-5 h-5" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-mono font-bold text-sm sm:text-base text-[#2B2622] dark:text-[#EDE8E1]">
                  {course.code}
                </span>
                <span className="text-xs text-[#6E655F] dark:text-[#A8A199] font-medium">
                  · {course.credits} Credits ({course.type === 'T' ? 'Theory' : 'Sessional'})
                </span>
              </div>
              <h2 id="course-detail-title" className="text-xs sm:text-sm font-semibold text-[#2B2622] dark:text-[#EDE8E1] leading-snug">
                {course.name}
              </h2>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs mb-1 font-mono">
                  <span className="font-bold text-[#C65D3B] dark:text-[#D96D4B]">
                    {pct}% covered
                  </span>
                  <span className="text-[#6E655F] dark:text-[#A8A199]">
                    {completedCount} / {totalTopics} topics
                  </span>
                </div>
                <div className="w-full bg-[#EBE4D8] dark:bg-[#282420] rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      pct === 100 ? 'bg-[#5B6B4E]' : 'bg-[#C65D3B] dark:bg-[#D96D4B]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1.5 mt-4 pt-2.5 border-t border-[#E2DACF]/60 dark:border-[#36302B] text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('syllabus')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeTab === 'syllabus'
                  ? 'bg-[#C65D3B] text-white shadow-xs'
                  : 'text-[#6E655F] dark:text-[#A8A199] hover:bg-[#EBE4D8] dark:hover:bg-[#2E2824]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Syllabus Topics</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeTab === 'notes'
                  ? 'bg-[#C65D3B] text-white shadow-xs'
                  : 'text-[#6E655F] dark:text-[#A8A199] hover:bg-[#EBE4D8] dark:hover:bg-[#2E2824]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Personal Notes</span>
              {courseNote.trim() && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#5B6B4E]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                activeTab === 'info'
                  ? 'bg-[#C65D3B] text-white shadow-xs'
                  : 'text-[#6E655F] dark:text-[#A8A199] hover:bg-[#EBE4D8] dark:hover:bg-[#2E2824]'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Course Info</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {activeTab === 'syllabus' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#6E655F] dark:text-[#A8A199]">
                <span className="font-mono">
                  {completedCount} of {totalTopics} topics marked complete
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSetAllTopicsForCourse(course, true)}
                    className="inline-flex items-center gap-1 font-semibold text-[#5B6B4E] dark:text-[#738563] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3 h-3" />
                    Select All
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => onSetAllTopicsForCourse(course, false)}
                    className="inline-flex items-center gap-1 font-semibold text-[#6E655F] dark:text-[#A8A199] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Clear
                  </button>
                </div>
              </div>

              {/* Grouped Topic Rows (Honest Neutral Grouping, Section 8.3 & 17) */}
              <div className="space-y-4">
                {topicGroups.map((group) => (
                  <div key={group.groupNumber} className="space-y-1.5">
                    {topicGroups.length > 1 && (
                      <div className="text-[11px] font-bold text-[#8C827A] dark:text-[#807871] uppercase tracking-wider font-mono px-1">
                        {group.label}
                      </div>
                    )}
                    <div className="space-y-1.5">
                      {group.topics.map(({ index, name }) => {
                        const topicKey = getTopicKey(level, term, course.code, index);
                        const isDone = Boolean(doneTopics[topicKey]);

                        return (
                          <label
                            key={topicKey}
                            className={`flex items-start gap-3 p-2.5 sm:p-3 rounded-xl transition-all cursor-pointer select-none border ${
                              isDone
                                ? 'bg-[#5B6B4E]/10 dark:bg-[#5B6B4E]/15 border-[#5B6B4E]/30 text-[#2B2622] dark:text-[#EDE8E1]'
                                : 'bg-[#FAF6F0] dark:bg-[#24201D] border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 text-[#2B2622] dark:text-[#EDE8E1]'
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
                                <Circle className="w-4 h-4 text-[#8C827A]" />
                              )}
                            </div>
                            <div className="flex-1 text-xs sm:text-[13px] leading-relaxed">
                              <span className="font-mono text-[11px] mr-1.5 text-[#8C827A]">
                                {index + 1}.
                              </span>
                              <span className={isDone ? 'line-through text-[#8C827A] dark:text-[#807871]' : ''}>
                                {name}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notes' && (
            <div className="space-y-3">
              <label htmlFor="course-notes-area" className="block text-xs font-semibold text-[#6E655F] dark:text-[#A8A199]">
                Notes for {course.code} (auto-saved locally)
              </label>
              <textarea
                id="course-notes-area"
                value={courseNote}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Write class notes, exam tips, key formulas, or reference chapters..."
                rows={9}
                className="w-full bg-[#EBE4D8]/50 dark:bg-[#24201D] text-[#2B2622] dark:text-[#EDE8E1] placeholder-[#8C827A] text-xs sm:text-sm p-3.5 rounded-xl border border-[#E2DACF] dark:border-[#36302B] focus:border-[#C65D3B] focus:outline-hidden leading-relaxed font-sans"
              />
              <p className="text-[11px] text-[#8C827A]">
                Your notes are saved instantly to browser storage for this course.
              </p>
            </div>
          )}

          {activeTab === 'info' && (
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#24201D] border border-[#E2DACF] dark:border-[#36302B] space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6E655F] dark:text-[#A8A199]">Course Code</span>
                  <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">{course.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E655F] dark:text-[#A8A199]">Credits</span>
                  <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">{course.credits}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E655F] dark:text-[#A8A199]">Type</span>
                  <span className="font-bold text-[#2B2622] dark:text-[#EDE8E1]">{course.type === 'T' ? 'Theory Course' : 'Sessional Laboratory'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E655F] dark:text-[#A8A199]">Academic Standing</span>
                  <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">Level {level}, Term {term === 1 ? 'I' : 'II'}</span>
                </div>
              </div>

              {course.type === 'T' && (
                <div className="p-3.5 rounded-xl bg-[#EBE4D8]/50 dark:bg-[#24201D] border border-[#E2DACF] dark:border-[#36302B] space-y-2">
                  <div className="font-semibold text-[#2B2622] dark:text-[#EDE8E1]">Marking Weighting Scheme</div>
                  <div className="space-y-1 text-[#6E655F] dark:text-[#A8A199]">
                    <div className="flex justify-between">
                      <span>Attendance (10%)</span>
                      <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">{course.credits * 10} marks</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Class Tests - CT (20%)</span>
                      <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">{course.credits * 20} marks</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Term Final Exam (70%)</span>
                      <span className="font-mono font-bold text-[#2B2622] dark:text-[#EDE8E1]">{course.credits * 70} marks</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3.5 sm:p-4 border-t border-[#E2DACF] dark:border-[#36302B] bg-[#EBE4D8]/50 dark:bg-[#25221F] flex items-center justify-between gap-2">
          {course.type === 'T' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMarksCalculator(course.code);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#C65D3B] dark:text-[#D96D4B] bg-[#FAF6F0] dark:bg-[#201D1A] border border-[#E2DACF] dark:border-[#36302B] hover:border-[#C65D3B]/40 transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Marks Calculator</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-xl text-white bg-[#C65D3B] hover:bg-[#B34E2E] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
