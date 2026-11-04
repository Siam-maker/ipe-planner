import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSecureReportHeader,
  createSecureReportFooter,
  sanitizePdfFileName,
} from './pdfExport';
import {
  normalizeState,
  parseBackupJson,
  saveAppState,
  loadAppState,
  isLocalStorageAvailable,
  INITIAL_STATE,
} from './storage';

// JSDOM / synthetic DOM mocks for Node.js test environment if document is not defined
if (typeof document === 'undefined') {
  // Minimal DOM node mock to run node:test in Node environment
  class MockElement {
    tagName: string;
    style: Record<string, string> = {};
    children: MockElement[] = [];
    parentNode: MockElement | null = null;
    textContent = '';
    id = '';

    constructor(tagName: string) {
      this.tagName = tagName.toUpperCase();
    }

    appendChild(child: MockElement) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }

    replaceChild(newChild: MockElement, oldChild: MockElement) {
      const idx = this.children.indexOf(oldChild);
      if (idx !== -1) {
        this.children[idx] = newChild;
        newChild.parentNode = this;
        oldChild.parentNode = null;
      }
      return oldChild;
    }

    removeChild(child: MockElement) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }
  }

  (global as any).document = {
    createElement: (tag: string) => new MockElement(tag),
  };
}

test('XSS Protection: createSecureReportHeader sets textContent and does not execute or inject script tags', () => {
  const maliciousTitle = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
  const maliciousName = '<svg/onload=alert("pwned")><b>John Doe</b>';

  const header = createSecureReportHeader(maliciousTitle, maliciousName, 1, 1);
  assert.ok(header);

  // Helper to recursively find any element with textContent
  function findText(el: any, text: string): boolean {
    if (el.textContent === text) return true;
    for (const child of el.children || []) {
      if (findText(child, text)) return true;
    }
    return false;
  }

  // Ensure malicious inputs are preserved strictly as literal text, not HTML elements
  assert.equal(findText(header, maliciousTitle), true);
  assert.equal(findText(header, maliciousName), true);
  // Ensure no script or img elements were dynamically created
  function hasTag(el: any, tag: string): boolean {
    if (el.tagName === tag.toUpperCase()) return true;
    for (const child of el.children || []) {
      if (hasTag(child, tag)) return true;
    }
    return false;
  }
  assert.equal(hasTag(header, 'script'), false);
  assert.equal(hasTag(header, 'img'), false);
  assert.equal(hasTag(header, 'svg'), false);
});

test('XSS & Path Traversal Protection: sanitizePdfFileName prevents directory traversal and illegal characters', () => {
  const traversalPayload = '../../../../etc/passwd.pdf';
  const clean1 = sanitizePdfFileName(traversalPayload);
  assert.equal(clean1.includes('..'), false);
  assert.equal(clean1.includes('/'), false);
  assert.equal(clean1.includes('\\'), false);

  const xssPayload = '<script>alert(1)</script>.pdf';
  const clean2 = sanitizePdfFileName(xssPayload);
  assert.equal(clean2.includes('<'), false);
  assert.equal(clean2.includes('>'), false);

  const standardName = 'BUET_IPE_GPA_Report_L1T1_Adam.pdf';
  assert.equal(sanitizePdfFileName(standardName), 'BUET_IPE_GPA_Report_L1T1_Adam.pdf');
});

test('Prototype Pollution Protection: normalizeState and parseBackupJson reject __proto__ injection', () => {
  const maliciousPayload = JSON.parse(
    '{"__proto__":{"polluted":"yes"},"level":2,"term":1,"notes":{"__proto__":{"admin":true},"C1":"clean"}}'
  );

  const state = normalizeState(maliciousPayload);
  assert.equal((Object.prototype as any).polluted, undefined);
  assert.equal((Object.prototype as any).admin, undefined);
  assert.equal(state.level, 2);
  assert.equal(state.notes?.['C1'], 'clean');
  assert.equal(state.notes?.['__proto__'], undefined);

  // Test via parseBackupJson reviver
  const jsonString = '{"__proto__":{"polluted":true},"level":3,"term":2}';
  const parsed = parseBackupJson(jsonString);
  assert.ok(parsed);
  assert.equal((Object.prototype as any).polluted, undefined);
  assert.equal(parsed.level, 3);
  assert.equal(parsed.term, 2);
});

test('Storage Validation: normalizeState clamps out-of-range academic bounds', () => {
  const extremeState = normalizeState({
    level: 999, // out of range
    term: -5, // out of range
    targetGpa: 15.5, // out of range
    activeTab: 'malicious_tab_exploit', // invalid tab
    studentName: 'A'.repeat(500), // oversized
    studentAvatar: 'nonexistent_hacker_avatar',
  });

  assert.equal(extremeState.level, 1); // clamped/defaulted to 1
  assert.equal(extremeState.term, 1); // defaulted to 1
  assert.equal(extremeState.targetGpa, 3.85); // defaulted
  assert.equal(extremeState.activeTab, 'dashboard'); // defaulted
  assert.ok(extremeState.studentName && extremeState.studentName.length <= 60);
  assert.equal(extremeState.studentAvatar, 'boy-adam'); // defaulted to valid avatar
});

test('Storage Security: parseBackupJson rejects oversized payload (>2MB) to prevent DoS', () => {
  const oversized = 'a'.repeat(3 * 1024 * 1024);
  const result = parseBackupJson(oversized);
  assert.equal(result, null);
});

test('Storage Compatibility: Handles null, corrupt, and legacy values gracefully', () => {
  assert.deepEqual(normalizeState(null), INITIAL_STATE);
  assert.deepEqual(normalizeState([]), INITIAL_STATE);
  assert.deepEqual(normalizeState('corrupt string'), INITIAL_STATE);
  assert.deepEqual(normalizeState(12345), INITIAL_STATE);
});
