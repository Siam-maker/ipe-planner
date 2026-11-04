import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Moon,
  Sun,
  ChevronDown,
  User,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  X,
  Layers,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import { Course, TabKey } from '../types';
import { AvatarGraphic } from '../data/avatars';
import ipeLogo from '../assets/ipe-logo.png';

interface TopHeaderProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  topicProgressPct: number;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  studentName: string;
  studentAvatar?: string;
  courses: Course[];
  level: number;
  term: number;
  onSelectLevel: (lvl: number) => void;
  onSelectTerm: (t: number) => void;
  onSelectCourse: (courseCode: string) => void;
  onResetTerm: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab: _activeTab,
  onSelectTab,
  topicProgressPct: _topicProgressPct,
  isDarkMode,
  onToggleDarkMode,
  studentName,
  studentAvatar = 'boy-adam',
  courses,
  level,
  term,
  onSelectLevel,
  onSelectTerm,
  onSelectCourse,
  onResetTerm,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isTermMenuOpen, setIsTermMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setIsSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (termRef.current && !termRef.current.contains(target)) {
        setIsTermMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const results: {
      type: 'course' | 'topic';
      title: string;
      subtitle: string;
      courseCode: string;
    }[] = [];

    courses.forEach((c) => {
      if (c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) {
        results.push({
          type: 'course',
          title: `${c.code} · ${c.name}`,
          subtitle: `${c.type === 'T' ? 'Theory' : 'Sessional'} · ${c.credits} Credits`,
          courseCode: c.code,
        });
      }

      c.topics.forEach((t) => {
        if (t.toLowerCase().includes(q)) {
          results.push({
            type: 'topic',
            title: t,
            subtitle: `${c.code} · ${c.name}`,
            courseCode: c.code,
          });
        }
      });
    });

    return results.slice(0, 5);
  }, [searchQuery, courses]);

  return (
    <>
      <header className="sticky top-0 z-30 h-14 sm:h-15 bg-[#F5F1EA]/95 dark:bg-[#181513]/95 backdrop-blur-md border-b border-[#E2DACF] dark:border-[#36302B] transition-colors">
        <div className="max-w-7xl mx-auto h-full px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3 min-w-0">
          {/* Left: Brand Wordmark & Department Badge */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="flex items-center gap-2.5 group cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#C65D3B] rounded-lg p-0.5 min-w-0"
              title="Return to Dashboard"
            >
              <div className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl bg-[#EBE4D8] dark:bg-[#24201D] p-1 flex items-center justify-center shrink-0 border border-[#DCD3C5] dark:border-[#38312B] group-hover:border-[#C65D3B]/40 transition-colors shadow-2xs">
                <img
                  src={ipeLogo}
                  alt="BUET IPE Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-sm sm:text-base text-[#2B2622] dark:text-[#EDE8E1] tracking-tight group-hover:text-[#C65D3B] dark:group-hover:text-[#D96D4B] transition-colors truncate">
                    IPE Study Planner
                  </span>
                  <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#EBE4D8] text-[#C65D3B] dark:bg-[#282420] dark:text-[#E8B04A] border border-[#DCD3C5] dark:border-[#3E3732] shrink-0 font-mono">
                    BUET
                  </span>
                </div>
                <p className="text-[11px] text-[#6E655F] dark:text-[#A8A199] font-medium leading-none mt-0.5 hidden md:block truncate">
                  Department of Industrial &amp; Production Engineering
                </p>
              </div>
            </button>
          </div>

          {/* Right Controls: Search + Term Picker + Theme Switch + Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop Search Input */}
            <div ref={searchRef} className="relative hidden lg:block w-44 xl:w-52">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8C827A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  placeholder="Search courses, topics..."
                  aria-label="Search curriculum courses or topics"
                  className="w-full bg-[#EBE4D8]/80 dark:bg-[#221E1B] text-[#2B2622] dark:text-[#EDE8E1] placeholder-[#8C827A] text-xs pl-8 pr-7 py-1.5 rounded-lg border border-transparent focus:border-[#C65D3B] focus:bg-[#FAF6F0] dark:focus:bg-[#201D1A] focus:outline-hidden transition-all shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#2B2622] dark:hover:text-white p-0.5 cursor-pointer"
                    aria-label="Clear search query"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Search Results Dropdown */}
              {isSearchFocused && searchQuery.trim() && (
                <div className="absolute top-full right-0 w-80 mt-1.5 bg-[#FAF6F0] dark:bg-[#201D1A] rounded-xl shadow-xl border border-[#E2DACF] dark:border-[#36302B] p-2 z-50 max-h-72 overflow-y-auto animate-view-fade">
                  {searchResults.length === 0 ? (
                    <div className="p-3 text-center text-xs text-[#8C827A]">
                      No matching courses or topics found
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {searchResults.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            onSelectCourse(item.courseCode);
                            setIsSearchFocused(false);
                            setSearchQuery('');
                          }}
                          className="w-full text-left p-2 rounded-lg hover:bg-[#EBE4D8] dark:hover:bg-[#282420] flex items-start gap-2.5 transition-colors cursor-pointer"
                        >
                          <div className="mt-0.5 text-[#C65D3B] dark:text-[#D96D4B] shrink-0">
                            {item.type === 'course' ? (
                              <BookOpen className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[#6E655F] dark:text-[#A8A199] truncate">
                              {item.subtitle}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Search Toggle for Mobile */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
              className="lg:hidden p-2 text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] hover:bg-[#EBE4D8] dark:hover:bg-[#24201D] rounded-lg cursor-pointer transition-colors"
              aria-label="Toggle mobile search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Term Switcher */}
            <div ref={termRef} className="relative">
              <button
                type="button"
                onClick={() => setIsTermMenuOpen(!isTermMenuOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EBE4D8] dark:bg-[#221E1B] hover:bg-[#E2D8C9] dark:hover:bg-[#2A2521] border border-[#DCD3C5] dark:border-[#36302B] text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] transition-colors cursor-pointer select-none shadow-2xs"
                aria-haspopup="true"
                aria-expanded={isTermMenuOpen}
              >
                <Layers className="w-3.5 h-3.5 text-[#C65D3B] dark:text-[#D96D4B] shrink-0" />
                <span className="hidden sm:inline text-[#6E655F] dark:text-[#A8A199] font-normal">Term:</span>
                <span className="font-bold font-mono">L{level}-T{term}</span>
                <ChevronDown className={`w-3 h-3 text-[#8C827A] transition-transform duration-150 ${isTermMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isTermMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-[#FAF6F0] dark:bg-[#201D1A] rounded-2xl shadow-xl border border-[#E2DACF] dark:border-[#36302B] p-3 z-50 animate-view-fade">
                  <div className="text-[11px] font-bold text-[#8C827A] mb-2 font-mono uppercase tracking-wider">
                    Academic Term
                  </div>

                  <div className="space-y-1 mb-2.5">
                    <span className="text-xs text-[#6E655F] dark:text-[#A8A199] font-medium">Select Level:</span>
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => onSelectLevel(l)}
                          className={`py-1.5 text-xs font-bold font-mono rounded-lg transition-colors cursor-pointer ${
                            level === l
                              ? 'bg-[#C65D3B] text-white shadow-xs'
                              : 'bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] hover:bg-[#E2D8C9] dark:hover:bg-[#332D28]'
                          }`}
                        >
                          L-{l}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-xs text-[#6E655F] dark:text-[#A8A199] font-medium">Select Term:</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[1, 2].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            onSelectTerm(t);
                            setIsTermMenuOpen(false);
                          }}
                          className={`py-1.5 text-xs font-bold font-mono rounded-lg transition-colors cursor-pointer ${
                            term === t
                              ? 'bg-[#C65D3B] text-white shadow-xs'
                              : 'bg-[#EBE4D8] dark:bg-[#282420] text-[#2B2622] dark:text-[#EDE8E1] hover:bg-[#E2D8C9] dark:hover:bg-[#332D28]'
                          }`}
                        >
                          {t === 1 ? 'Term I' : 'Term II'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] hover:bg-[#EBE4D8] dark:hover:bg-[#24201D] rounded-lg cursor-pointer transition-colors"
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-[#E8B04A]" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Student Profile Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center p-0.5 rounded-full hover:ring-2 hover:ring-[#C65D3B]/40 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C65D3B]"
                aria-label={`Student Profile: ${studentName}`}
                title={`${studentName} · Profile & Settings`}
              >
                <AvatarGraphic
                  avatarId={studentAvatar}
                  name={studentName}
                  size={32}
                  className="w-8 h-8 rounded-full ring-1 ring-[#DCD3C5] dark:ring-[#3E3832] shadow-2xs"
                />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#FAF6F0] dark:bg-[#201D1A] rounded-2xl shadow-xl border border-[#E2DACF] dark:border-[#36302B] p-3.5 z-50 animate-view-fade">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#E2DACF] dark:border-[#36302B]">
                    <AvatarGraphic
                      avatarId={studentAvatar}
                      name={studentName}
                      size={40}
                      className="w-10 h-10 rounded-full ring-1 ring-[#DCD3C5] dark:ring-[#3E3832] shadow-xs shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#2B2622] dark:text-[#EDE8E1] truncate">
                        {studentName}
                      </div>
                      <div className="text-xs text-[#6E655F] dark:text-[#A8A199]">
                        Level {level}, Term {term === 1 ? 'I' : 'II'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab('settings');
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-[#2B2622] dark:text-[#EDE8E1] hover:bg-[#EBE4D8] dark:hover:bg-[#282420] rounded-xl transition-colors cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5 text-[#C65D3B]" />
                      <span>Edit Name &amp; Avatar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectTab('settings');
                        setIsProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 text-xs text-[#6E655F] dark:text-[#A8A199] hover:text-[#2B2622] dark:hover:text-[#EDE8E1] hover:bg-[#EBE4D8] dark:hover:bg-[#282420] rounded-xl transition-colors cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Preferences &amp; Data</span>
                    </button>

                    <div className="pt-1 border-t border-[#E2DACF]/60 dark:border-[#36302B]">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileOpen(false);
                          setShowResetConfirm(true);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Current Term Data...</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Search Expand Bar */}
        {isMobileSearchOpen && (
          <div className="lg:hidden px-3.5 pb-2.5 pt-1 border-t border-[#E2DACF] dark:border-[#36302B] bg-[#F5F1EA] dark:bg-[#181513]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C827A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses or topics..."
                aria-label="Mobile course search"
                className="w-full bg-[#EBE4D8] dark:bg-[#221E1B] text-[#2B2622] dark:text-[#EDE8E1] placeholder-[#8C827A] text-xs pl-8 pr-7 py-2 rounded-lg border border-transparent focus:border-[#C65D3B] focus:outline-hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8C827A] hover:text-[#2B2622] dark:hover:text-white p-0.5"
                  aria-label="Clear mobile search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Confirmation Dialog for Header Reset Action (Section 8.1 & 17) */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2622]/60 backdrop-blur-xs animate-view-fade"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="bg-[#FAF6F0] dark:bg-[#201D1A] rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-[#E2DACF] dark:border-[#36302B] space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-900/50">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 id="reset-modal-title" className="text-base font-bold text-[#2B2622] dark:text-[#EDE8E1]">
                  Reset Term Progress?
                </h3>
                <p className="text-xs text-[#6E655F] dark:text-[#A8A199] mt-1 leading-relaxed">
                  This will reset your checklist progress, attendance records, CT marks, and GPA inputs for <strong>Level {level} Term {term === 1 ? 'I' : 'II'}</strong>. This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2DACF]/60 dark:border-[#36302B]">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 text-xs font-semibold text-[#6E655F] dark:text-[#A8A199] hover:bg-[#EBE4D8] dark:hover:bg-[#282420] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetTerm();
                  setShowResetConfirm(false);
                }}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-2xs transition-colors cursor-pointer"
              >
                Reset Term Data
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
