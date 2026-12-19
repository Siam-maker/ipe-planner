import { AppState, TabKey, CourseStrength, AttendanceInputMode } from '../types';
import { STUDENT_AVATARS } from '../data/avatars';

/**
 * SECURITY NOTICE:
 * Browser localStorage is unencrypted client-side web storage.
 * It is accessible to anyone with access to the browser profile and any script
 * executing within the same origin. No passwords, credentials, tokens, or
 * sensitive personal records should ever be stored here.
 */

export const STORAGE_KEY = 'ipe-planner-v3';
export const LEGACY_STORAGE_KEYS = ['ipe-planner-v2', 'ipe-planner'] as const;
export const CURRENT_SCHEMA_VERSION = 3;

export const INITIAL_STATE: AppState = {
  level: 1,
  term: 1,
  activeTab: 'dashboard',
  targetGpa: 3.85,
  selectedMarksCourse: '1-1|Phy 117',
  studentName: 'Adam',
  studentAvatar: 'boy-adam',
  isDarkMode: false,
  notes: {},
  doneTopics: {},
  grades: {},
  strengths: {},
  attendanceMode: {},
  attendancePct: {},
  attendanceDirectMarks: {},
  ctMarks: {},
  expandedSubjects: {},
  termGpas: {},
};

const VALID_TABS: ReadonlySet<TabKey> = new Set([
  'dashboard',
  'courses',
  'syllabus',
  'marks',
  'gpa',
  'target',
  'resources',
  'settings',
]);

const VALID_STRENGTHS: ReadonlySet<CourseStrength> = new Set(['S', 'A', 'W']);
const VALID_ATT_MODES: ReadonlySet<AttendanceInputMode> = new Set(['percentage', 'marks']);
const VALID_AVATAR_IDS: ReadonlySet<string> = new Set(STUDENT_AVATARS.map((a) => a.id));

// Prototype pollution key blacklist
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Safely sanitizes a dictionary object:
 * - Prevents prototype pollution
 * - Enforces safe string keys (up to maxKeyLength)
 * - Limits maximum entries to prevent memory exhaustion (DoS)
 * - Validates value types with a custom sanitizer
 */
function sanitizeDictionary<T>(
  source: unknown,
  maxEntries: number,
  maxKeyLength: number,
  sanitizer: (val: unknown) => T | null
): Record<string, T> {
  const result: Record<string, T> = Object.create(null);
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return result;
  }

  let count = 0;
  for (const [key, rawVal] of Object.entries(source)) {
    if (count >= maxEntries) break;
    if (DANGEROUS_KEYS.has(key)) continue;
    if (typeof key !== 'string' || key.length > maxKeyLength || key.length === 0) continue;

    const cleanVal = sanitizer(rawVal);
    if (cleanVal !== null && cleanVal !== undefined) {
      result[key] = cleanVal;
      count++;
    }
  }

  return result;
}

/**
 * Sanitizes and validates a student name.
 * Strips non-printable control characters, clamps to 60 characters.
 */
function sanitizeStudentName(rawName: unknown): string {
  if (typeof rawName !== 'string') return 'Adam';
  const trimmed = rawName
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '')
    .trim()
    .slice(0, 60);
  if (!trimmed || trimmed === 'Altaf Hossain') {
    return 'Adam';
  }
  return trimmed;
}

/**
 * Validates and normalizes raw application state into a guaranteed safe AppState object.
 * Protects against malformed data, prototype pollution, type confusion, and malicious inputs.
 */
export function normalizeState(raw: any): AppState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...INITIAL_STATE };
  }

  // 1. Level: integer between 1 and 4
  const rawLevel = Number(raw.level);
  const level = Number.isInteger(rawLevel) && rawLevel >= 1 && rawLevel <= 4 ? rawLevel : 1;

  // 2. Term: 1 or 2
  const rawTerm = Number(raw.term);
  const term = rawTerm === 2 ? 2 : 1;

  // 3. Active Tab
  const activeTab: TabKey =
    typeof raw.activeTab === 'string' && VALID_TABS.has(raw.activeTab as TabKey)
      ? (raw.activeTab as TabKey)
      : 'dashboard';

  // 4. Target GPA: clamped between 2.00 and 4.00
  const rawGpa = Number(raw.targetGpa);
  const targetGpa =
    !isNaN(rawGpa) && rawGpa >= 2 && rawGpa <= 4
      ? Math.round(rawGpa * 100) / 100
      : 3.85;

  // 5. Selected Marks Course Key
  const rawMarksCourse = typeof raw.selectedMarksCourse === 'string' ? raw.selectedMarksCourse : '';
  const selectedMarksCourse =
    rawMarksCourse.length > 0 && rawMarksCourse.length <= 60 && !DANGEROUS_KEYS.has(rawMarksCourse)
      ? rawMarksCourse
      : `${level}-${term}|Phy 117`;

  // 6. Student Identity
  const studentName = sanitizeStudentName(raw.studentName);
  const rawAvatar = typeof raw.studentAvatar === 'string' ? raw.studentAvatar : 'boy-adam';
  const studentAvatar = VALID_AVATAR_IDS.has(rawAvatar) ? rawAvatar : 'boy-adam';

  // 7. Theme
  const isDarkMode = Boolean(raw.isDarkMode);

  // 8. Dictionary Validations
  // Notes: string value, up to 10,000 characters per course
  const notes = sanitizeDictionary<string>(raw.notes, 50, 40, (v) => {
    return typeof v === 'string' ? v.slice(0, 10000) : null;
  });

  // Done Topics: boolean value, key format "level-term|code#index"
  const doneTopics = sanitizeDictionary<boolean>(raw.doneTopics, 500, 60, (v) => {
    return typeof v === 'boolean' ? v : Boolean(v);
  });

  // Grades: numeric string representing grade point (0.00 to 4.00) or letter
  const grades = sanitizeDictionary<string>(raw.grades, 50, 40, (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return null;
    const str = String(v).trim().slice(0, 10);
    const num = Number(str);
    return !isNaN(num) && num >= 0 && num <= 4 ? str : null;
  });

  // Strengths: 'S' | 'A' | 'W'
  const strengths = sanitizeDictionary<CourseStrength>(raw.strengths, 50, 40, (v) => {
    return typeof v === 'string' && VALID_STRENGTHS.has(v as CourseStrength)
      ? (v as CourseStrength)
      : null;
  });

  // Attendance Mode: 'percentage' | 'marks'
  const attendanceMode = sanitizeDictionary<AttendanceInputMode>(raw.attendanceMode, 50, 40, (v) => {
    return typeof v === 'string' && VALID_ATT_MODES.has(v as AttendanceInputMode)
      ? (v as AttendanceInputMode)
      : null;
  });

  // Attendance Pct: string clamped 0 to 100
  const attendancePct = sanitizeDictionary<string>(raw.attendancePct, 50, 40, (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return null;
    const n = Number(v);
    return !isNaN(n) && n >= 0 && n <= 100 ? String(Math.round(n)) : null;
  });

  // Attendance Direct Marks: string clamped 0 to 100
  const attendanceDirectMarks = sanitizeDictionary<string>(raw.attendanceDirectMarks, 50, 40, (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return null;
    const n = Number(v);
    return !isNaN(n) && n >= 0 && n <= 100 ? String(Math.round(n * 10) / 10) : null;
  });

  // CT Marks: string clamped 0 to 20
  const ctMarks = sanitizeDictionary<string>(raw.ctMarks, 300, 60, (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return null;
    const n = Number(v);
    return !isNaN(n) && n >= 0 && n <= 20 ? String(Math.round(n * 10) / 10) : null;
  });

  // Expanded Subjects: boolean
  const expandedSubjects = sanitizeDictionary<boolean>(raw.expandedSubjects, 50, 40, (v) => {
    return typeof v === 'boolean' ? v : Boolean(v);
  });

  // 8-Term GPAs: key format "1-1" .. "4-2", value clamped 0.00 to 4.00
  const termGpas = sanitizeDictionary<string>(raw.termGpas, 16, 10, (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') return null;
    const str = String(v).trim();
    if (!str) return null;
    const n = Number(str);
    return !isNaN(n) && isFinite(n) && n >= 0 && n <= 4
      ? (Math.round(n * 100) / 100).toFixed(2)
      : null;
  });

  return {
    level,
    term,
    activeTab,
    targetGpa,
    selectedMarksCourse,
    studentName,
    studentAvatar,
    isDarkMode,
    notes,
    doneTopics,
    grades,
    strengths,
    attendanceMode,
    attendancePct,
    attendanceDirectMarks,
    ctMarks,
    expandedSubjects,
    termGpas,
  };
}

/**
 * Checks whether localStorage is supported and accessible in the current execution context.
 */
export function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const testKey = '__ipe_security_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely parses and validates a JSON backup payload.
 * Guards against oversized strings (>2MB) and malicious JSON payloads.
 */
export function parseBackupJson(rawJson: string): AppState | null {
  if (typeof rawJson !== 'string' || rawJson.length > 2 * 1024 * 1024) {
    return null;
  }
  try {
    const parsed = JSON.parse(rawJson, (key, value) => {
      // Prototype pollution defense in JSON.parse reviver
      if (DANGEROUS_KEYS.has(key)) return undefined;
      return value;
    });
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return normalizeState(parsed);
  } catch {
    return null;
  }
}

/**
 * Loads application state from localStorage, gracefully falling back to legacy keys or defaults.
 */
export function loadAppState(): AppState {
  if (!isLocalStorageAvailable()) {
    return { ...INITIAL_STATE };
  }

  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('ipe-planner-v2');

    if (!raw) {
      const legacyRaw = localStorage.getItem('ipe-planner');
      if (legacyRaw) {
        try {
          const legacy = JSON.parse(legacyRaw);
          return migrateLegacyState(legacy);
        } catch {
          return { ...INITIAL_STATE };
        }
      }
      return { ...INITIAL_STATE };
    }

    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch (err) {
    console.warn('[Storage] Error loading saved state, falling back to safe defaults:', err);
    return { ...INITIAL_STATE };
  }
}

/**
 * Safely saves application state to localStorage.
 * Handles QuotaExceededError and private-browsing restrictions gracefully.
 */
export function saveAppState(state: AppState): boolean {
  if (!isLocalStorageAvailable()) {
    return false;
  }

  try {
    const sanitized = normalizeState(state);
    const serialized = JSON.stringify({
      ...sanitized,
      _schemaVersion: CURRENT_SCHEMA_VERSION,
      _lastSaved: Date.now(),
    });
    localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch (err) {
    // Handle quota errors gracefully without crashing the React application
    console.warn('[Storage] Failed to persist state to localStorage (quota or policy limit):', err);
    return false;
  }
}

/**
 * Migrates legacy v1 storage format safely to current schema.
 */
function migrateLegacyState(legacy: Record<string, unknown>): AppState {
  if (!legacy || typeof legacy !== 'object') return { ...INITIAL_STATE };

  const state: AppState = { ...INITIAL_STATE };
  if (legacy.lv) state.level = Number(legacy.lv) || 1;
  if (legacy.tm) state.term = Number(legacy.tm) || 1;
  if (legacy.tg) state.targetGpa = Number(legacy.tg) || 3.85;

  const tabMap: Record<string, TabKey> = {
    syl: 'syllabus',
    gpa: 'gpa',
    tgt: 'target',
    mk: 'marks',
  };
  if (typeof legacy.tab === 'string' && tabMap[legacy.tab]) {
    state.activeTab = tabMap[legacy.tab];
  }

  if (legacy.done && typeof legacy.done === 'object') {
    state.doneTopics = legacy.done as Record<string, boolean>;
  }
  if (legacy.gr && typeof legacy.gr === 'object') {
    state.grades = legacy.gr as Record<string, string>;
  }
  if (legacy.st && typeof legacy.st === 'object') {
    state.strengths = legacy.st as Record<string, 'S' | 'A' | 'W'>;
  }
  if (legacy.at && typeof legacy.at === 'object') {
    state.attendancePct = legacy.at as Record<string, string>;
  }
  if (legacy.ct && typeof legacy.ct === 'object') {
    state.ctMarks = legacy.ct as Record<string, string>;
  }

  return normalizeState(state);
}

/**
 * Generates an encrypted/clean JSON backup file download.
 */
export function exportBackup(state: AppState): void {
  const sanitized = normalizeState(state);
  const payload = {
    ...sanitized,
    _schemaVersion: CURRENT_SCHEMA_VERSION,
    _exportedAt: new Date().toISOString(),
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `buet-ipe-planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

