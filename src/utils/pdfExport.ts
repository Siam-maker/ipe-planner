import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

export interface ExportPdfOptions {
  element: HTMLElement;
  fileName: string;
  reportTitle: string;
  studentName: string;
  level: number;
  term: number;
  watermark?: string;
}

/**
 * Creates the formal academic report header using secure DOM methods.
 * Prevents XSS injection from studentName or reportTitle.
 */
export function createSecureReportHeader(
  reportTitle: string,
  studentName: string,
  level: number,
  term: number
): HTMLElement {
  const header = document.createElement('div');
  header.style.borderBottom = '2px solid #C65D3B';
  header.style.paddingBottom = '16px';
  header.style.marginBottom = '24px';
  header.style.display = 'flex';
  header.style.alignItems = 'center';
  header.style.justifyContent = 'space-between';

  // Left column: Branding and Title
  const leftCol = document.createElement('div');

  const titleRow = document.createElement('div');
  titleRow.style.display = 'flex';
  titleRow.style.alignItems = 'center';
  titleRow.style.gap = '8px';

  const brandTitle = document.createElement('span');
  brandTitle.style.fontSize = '20px';
  brandTitle.style.fontWeight = '800';
  brandTitle.style.color = '#2B2622';
  brandTitle.style.letterSpacing = '-0.5px';
  brandTitle.textContent = 'IPE Study Planner';

  const badge = document.createElement('span');
  badge.style.backgroundColor = '#EBE4D8';
  badge.style.color = '#C65D3B';
  badge.style.fontWeight = '700';
  badge.style.fontSize = '11px';
  badge.style.padding = '2px 8px';
  badge.style.borderRadius = '4px';
  badge.style.border = '1px solid #DCD3C5';
  badge.style.fontFamily = 'monospace';
  badge.textContent = 'BUET';

  titleRow.appendChild(brandTitle);
  titleRow.appendChild(badge);

  const dept = document.createElement('p');
  dept.style.margin = '4px 0 0 0';
  dept.style.fontSize = '12px';
  dept.style.color = '#6E655F';
  dept.style.fontWeight = '500';
  dept.textContent = 'Department of Industrial & Production Engineering · BUET';

  const h1 = document.createElement('h1');
  h1.style.margin = '8px 0 0 0';
  h1.style.fontSize = '18px';
  h1.style.fontWeight = '700';
  h1.style.color = '#C65D3B';
  h1.textContent = reportTitle;

  leftCol.appendChild(titleRow);
  leftCol.appendChild(dept);
  leftCol.appendChild(h1);

  // Right column: Student Metadata
  const rightCol = document.createElement('div');
  rightCol.style.textAlign = 'right';
  rightCol.style.fontSize = '11px';
  rightCol.style.color = '#6E655F';
  rightCol.style.lineHeight = '1.5';

  const studentDiv = document.createElement('div');
  const studentLabel = document.createElement('strong');
  studentLabel.textContent = 'Student: ';
  const studentVal = document.createElement('span');
  studentVal.style.color = '#2B2622';
  studentVal.style.fontWeight = '600';
  studentVal.textContent = studentName || 'Adam';
  studentDiv.appendChild(studentLabel);
  studentDiv.appendChild(studentVal);

  const termDiv = document.createElement('div');
  const termLabel = document.createElement('strong');
  termLabel.textContent = 'Academic Term: ';
  const termVal = document.createElement('span');
  termVal.style.color = '#2B2622';
  termVal.style.fontWeight = '600';
  termVal.textContent = `Level ${level}, Term ${term === 1 ? 'I' : 'II'}`;
  termDiv.appendChild(termLabel);
  termDiv.appendChild(termVal);

  const genDiv = document.createElement('div');
  const genLabel = document.createElement('strong');
  genLabel.textContent = 'Generated: ';
  const genVal = document.createElement('span');
  genVal.textContent = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  genDiv.appendChild(genLabel);
  genDiv.appendChild(genVal);

  rightCol.appendChild(studentDiv);
  rightCol.appendChild(termDiv);
  rightCol.appendChild(genDiv);

  header.appendChild(leftCol);
  header.appendChild(rightCol);

  return header;
}

/**
 * Creates the formal academic report footer using secure DOM methods.
 */
export function createSecureReportFooter(): HTMLElement {
  const footer = document.createElement('div');
  footer.style.marginTop = '32px';
  footer.style.paddingTop = '14px';
  footer.style.borderTop = '1px solid #E2DACF';
  footer.style.display = 'flex';
  footer.style.justifyContent = 'space-between';
  footer.style.alignItems = 'center';
  footer.style.fontSize = '10px';
  footer.style.color = '#8C827A';

  const left = document.createElement('span');
  left.textContent = 'BUET Department of Industrial & Production Engineering · IPE Study Planner';

  const right = document.createElement('span');
  right.textContent = 'Official Student Record Export';

  footer.appendChild(left);
  footer.appendChild(right);

  return footer;
}

/**
 * Sanitizes an exported filename to prevent path traversal or filesystem issues.
 */
export function sanitizePdfFileName(fileName: string): string {
  const cleaned = (fileName || 'buet_ipe_export.pdf')
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/\.{2,}/g, '_')
    .trim();
  return cleaned.endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

/**
 * Captures an HTML element and exports it as a clean, high-resolution A4 PDF document.
 * Safely reads live user inputs and replaces interactive controls with formal academic print representations.
 * Strictly uses safe DOM construction (no innerHTML) to prevent XSS.
 */
export async function exportElementToPdf({
  element,
  fileName,
  reportTitle,
  studentName,
  level,
  term,
}: ExportPdfOptions): Promise<void> {
  // Query all live form controls from the original DOM to preserve user inputs
  const origFormElements = Array.from(element.querySelectorAll<HTMLElement>('input, select, textarea'));

  // Clone the container DOM tree
  const clone = element.cloneNode(true) as HTMLElement;
  const cloneFormElements = Array.from(clone.querySelectorAll<HTMLElement>('input, select, textarea'));

  // 1. Convert all form controls into clean, permanent text/badges using secure DOM creation
  origFormElements.forEach((orig, idx) => {
    const cln = cloneFormElements[idx];
    if (!cln) return;

    if (orig instanceof HTMLSelectElement) {
      const selectedIndex = orig.selectedIndex;
      const selectedOption = selectedIndex >= 0 ? orig.options[selectedIndex] : null;
      const selectedValue = orig.value;
      const selectedText = selectedOption ? selectedOption.text.trim() : '';

      const replacement = document.createElement('div');
      replacement.style.display = 'inline-block';

      if (
        !selectedValue ||
        selectedText.toLowerCase().includes('select grade') ||
        selectedValue === ''
      ) {
        const badge = document.createElement('span');
        badge.style.display = 'inline-flex';
        badge.style.alignItems = 'center';
        badge.style.padding = '4px 10px';
        badge.style.borderRadius = '8px';
        badge.style.fontSize = '11px';
        badge.style.fontWeight = '600';
        badge.style.fontFamily = 'monospace';
        badge.style.backgroundColor = '#EBE4D8';
        badge.style.color = '#8C827A';
        badge.style.border = '1px solid #DCD3C5';
        badge.textContent = 'Not Graded';
        replacement.appendChild(badge);
      } else {
        const badge = document.createElement('span');
        badge.style.display = 'inline-flex';
        badge.style.alignItems = 'center';
        badge.style.gap = '6px';
        badge.style.padding = '4px 12px';
        badge.style.borderRadius = '8px';
        badge.style.fontSize = '12px';
        badge.style.fontWeight = '800';
        badge.style.fontFamily = 'monospace';
        badge.style.backgroundColor = '#F8ECE8';
        badge.style.color = '#A64525';
        badge.style.border = '1.5px solid #C65D3B';

        const dot = document.createElement('span');
        dot.style.display = 'inline-block';
        dot.style.width = '6px';
        dot.style.height = '6px';
        dot.style.borderRadius = '50%';
        dot.style.backgroundColor = '#C65D3B';
        badge.appendChild(dot);

        const textWrapper = document.createElement('span');
        textWrapper.textContent = 'Grade: ';
        const strong = document.createElement('strong');
        strong.textContent = selectedText;
        textWrapper.appendChild(strong);
        badge.appendChild(textWrapper);

        replacement.appendChild(badge);
      }

      cln.parentNode?.replaceChild(replacement, cln);
    } else if (orig instanceof HTMLInputElement) {
      if (orig.type === 'checkbox') {
        const isChecked = orig.checked;
        const replacement = document.createElement('span');
        replacement.style.display = 'inline-flex';
        replacement.style.alignItems = 'center';
        replacement.style.gap = '4px';
        replacement.style.fontSize = '11px';

        const icon = document.createElement('span');
        const label = document.createElement('span');

        if (isChecked) {
          replacement.style.color = '#5B6B4E';
          replacement.style.fontWeight = '700';
          icon.style.fontWeight = '900';
          icon.textContent = '✓';
          label.textContent = ' Completed';
        } else {
          replacement.style.color = '#8C827A';
          replacement.style.fontWeight = '500';
          icon.textContent = '○';
          label.textContent = ' Pending';
        }
        replacement.appendChild(icon);
        replacement.appendChild(label);
        cln.parentNode?.replaceChild(replacement, cln);
      } else {
        // Text / Number input (CT marks, attendance %, target GPA)
        const val = orig.value.trim();
        const replacement = document.createElement('span');
        replacement.style.display = 'inline-block';
        replacement.style.fontFamily = 'monospace';

        if (val) {
          replacement.style.fontWeight = '800';
          replacement.style.fontSize = '13px';
          replacement.style.color = '#2B2622';
          replacement.style.backgroundColor = '#F2EEE6';
          replacement.style.padding = '2px 8px';
          replacement.style.borderRadius = '6px';
          replacement.style.border = '1px solid #DCD3C5';
          replacement.textContent = val;
        } else {
          replacement.style.fontSize = '12px';
          replacement.style.color = '#8C827A';
          replacement.textContent = '—';
        }
        cln.parentNode?.replaceChild(replacement, cln);
      }
    } else if (orig instanceof HTMLTextAreaElement) {
      const val = orig.value.trim();
      const replacement = document.createElement('div');
      replacement.style.fontFamily = 'monospace';
      replacement.style.fontSize = '12px';
      replacement.style.color = '#2B2622';
      replacement.textContent = val || '—';
      cln.parentNode?.replaceChild(replacement, cln);
    }
  });

  // 2. Make print badges visible in the exported document
  clone.querySelectorAll('.print-badge').forEach((el) => {
    (el as HTMLElement).style.display = 'inline-flex';
  });

  // 3. Remove non-printable elements and interactive buttons
  const elementsToRemove = clone.querySelectorAll('button:not(.keep-in-print), .no-print');
  elementsToRemove.forEach((el) => el.remove());

  // 4. Create temporary container attached to document for html2canvas rendering
  const printWrapper = document.createElement('div');
  printWrapper.id = 'pdf-render-temp-container';
  printWrapper.style.position = 'fixed';
  printWrapper.style.top = '-99999px';
  printWrapper.style.left = '-99999px';
  printWrapper.style.width = '880px'; // optimal desktop rendering width for A4
  printWrapper.style.backgroundColor = '#FAF6F0';
  printWrapper.style.color = '#2B2622';
  printWrapper.style.padding = '36px 36px 48px 36px';
  printWrapper.style.fontFamily = 'Plus Jakarta Sans, sans-serif';
  printWrapper.style.boxSizing = 'border-box';
  printWrapper.style.zIndex = '-9999';

  // Securely construct header and footer DOM nodes
  const headerEl = createSecureReportHeader(reportTitle, studentName, level, term);
  const footerEl = createSecureReportFooter();

  printWrapper.appendChild(headerEl);
  printWrapper.appendChild(clone);
  printWrapper.appendChild(footerEl);

  document.body.appendChild(printWrapper);

  try {
    const canvas = await html2canvas(printWrapper, {
      scale: 2, // 2x DPI for crisp text
      useCORS: true,
      logging: false,
      backgroundColor: '#FAF6F0',
      windowWidth: 1000,
    });

    const imgData = canvas.toDataURL('image/png');

    // A4 Dimensions in mm: 210 x 297
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 10;
    const contentWidth = pageWidth - margin * 2; // 190mm
    const contentHeight = (canvas.height * contentWidth) / canvas.width;

    // Handle single or multi-page PDF output
    let heightLeft = contentHeight;
    let position = 0;
    const pagePrintHeight = pageHeight - margin * 2;

    pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, contentHeight, '', 'FAST');
    heightLeft -= pagePrintHeight;

    while (heightLeft > 0) {
      position -= pagePrintHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', margin, margin + position, contentWidth, contentHeight, '', 'FAST');
      heightLeft -= pagePrintHeight;
    }

    // Trigger download with sanitized filename
    const safeName = sanitizePdfFileName(fileName);
    pdf.save(safeName);
  } finally {
    // Clean up temporary DOM element
    if (document.body.contains(printWrapper)) {
      document.body.removeChild(printWrapper);
    }
  }
}

