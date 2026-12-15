import Tesseract from 'tesseract.js';

export interface ParsedIdCardData {
  idType: 'Aadhaar Card' | 'PAN Card' | 'Voter ID' | 'ID Card';
  fullName?: string;
  dateOfBirth?: string; // YYYY-MM-DD
  age?: number;
  gender?: 'Male' | 'Female';
  phoneNumber?: string;
  address?: string;
  rawText: string;
}

const NOISE_LINE_PATTERNS = [
  /government\s+of\s+india/i,
  /unique\s+identification/i,
  /uidai/i,
  /aadhaar/i,
  /income\s+tax/i,
  /permanent\s+account/i,
  /election\s+commission/i,
  /elector/i,
  /identity\s+card/i,
  /republic\s+of\s+india/i,
  /male|female|transgender/i,
  /dob|year\s+of\s+birth|yob|birth/i,
  /address|pin\s*code|mobile|phone/i,
  /father|husband|mother/i,
  /signature|verified|download/i,
];

function isNoiseLine(line: string): boolean {
  const clean = line.trim();
  if (clean.length < 3) return true;
  if (/^\d[\d\s\-/]+$/.test(clean)) return true; // mostly digits
  return NOISE_LINE_PATTERNS.some(rx => rx.test(clean));
}

function cleanPersonName(raw: string): string {
  return raw
    .replace(/^(name|naam|shri|smt|mr|mrs|ms)\s*[:.-]?\s*/i, '')
    .replace(/[^a-zA-Z\s.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(w => w.length > 0)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function computeAgeFromYear(year: number): number | undefined {
  const currentYear = new Date().getFullYear();
  const age = currentYear - year;
  if (age >= 1 && age <= 120) return age;
  return undefined;
}

function computeAgeFromDob(isoDob: string): number | undefined {
  const birth = new Date(isoDob);
  if (isNaN(birth.getTime())) return undefined;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 1 && age <= 120 ? age : undefined;
}

/**
 * Parses OCR text from Indian ID cards (Aadhaar, Voter ID, PAN) into structured registration fields.
 */
export function parseIndianIdText(rawText: string): ParsedIdCardData {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);

  // Detect ID Type
  let idType: ParsedIdCardData['idType'] = 'ID Card';
  if (/aadhaar|uidai|unique\s+identification|\b\d{4}\s+\d{4}\s+\d{4}\b/i.test(rawText)) {
    idType = 'Aadhaar Card';
  } else if (/income\s+tax|permanent\s+account|\b[A-Z]{5}\d{4}[A-Z]\b/.test(rawText)) {
    idType = 'PAN Card';
  } else if (/election\s+commission|elector|\b[A-Z]{3}\d{7}\b/i.test(rawText)) {
    idType = 'Voter ID';
  }

  // 1. Gender extraction
  let gender: 'Male' | 'Female' | undefined;
  if (/\bfemale\b/i.test(rawText)) {
    gender = 'Female';
  } else if (/\bmale\b/i.test(rawText)) {
    gender = 'Male';
  }

  // 2. DOB / Year of Birth extraction
  let dateOfBirth: string | undefined;
  let age: number | undefined;
  let dobLineIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dobMatch = line.match(/\b(\d{2})[/\-.\s](\d{2})[/\-.\s]((?:19|20)\d{2})\b/);
    if (dobMatch) {
      const dd = Number(dobMatch[1]);
      const mm = Number(dobMatch[2]);
      const yyyy = Number(dobMatch[3]);
      if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) {
        dateOfBirth = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
        age = computeAgeFromDob(dateOfBirth);
        dobLineIdx = i;
        break;
      }
    }
    const yobMatch = line.match(/(?:year\s*of\s*birth|yob|birth)\s*[:\-]?\s*((?:19|20)\d{2})/i);
    if (yobMatch) {
      age = computeAgeFromYear(Number(yobMatch[1]));
      dobLineIdx = i;
      break;
    }
  }

  // 3. Name extraction
  let fullName: string | undefined;

  // Explicit "Name:" label
  for (const line of lines) {
    const nameLabelMatch = line.match(/^(?:name|elector'?s?\s*name)\s*[:\-]\s*(.+)$/i);
    if (nameLabelMatch && nameLabelMatch[1]) {
      const candidate = cleanPersonName(nameLabelMatch[1]);
      if (candidate.length >= 3 && !isNoiseLine(candidate)) {
        fullName = candidate;
        break;
      }
    }
  }

  // Aadhaar heuristic: clean alpha line right above DOB/YOB or above S/O, W/O, D/O, C/O
  if (!fullName && dobLineIdx > 0) {
    for (let i = dobLineIdx - 1; i >= Math.max(0, dobLineIdx - 3); i--) {
      const candidateRaw = lines[i];
      if (/^(?:s\/o|w\/o|d\/o|c\/o|father|husband)/i.test(candidateRaw)) continue;
      if (!isNoiseLine(candidateRaw) && /[a-zA-Z]{2,}/.test(candidateRaw)) {
        const candidate = cleanPersonName(candidateRaw);
        if (candidate.length >= 3) {
          fullName = candidate;
          break;
        }
      }
    }
  }

  // Fallback: first clean multi-word alphabetic line
  if (!fullName) {
    for (const line of lines) {
      if (/^(?:s\/o|w\/o|d\/o|c\/o|address)/i.test(line)) continue;
      if (!isNoiseLine(line) && /^[a-zA-Z\s.]{4,45}$/.test(line)) {
        const candidate = cleanPersonName(line);
        if (candidate.split(' ').length >= 2) {
          fullName = candidate;
          break;
        }
      }
    }
  }

  // 4. Phone number extraction (10-digit Indian mobile, avoiding 12-digit Aadhaar)
  let phoneNumber: string | undefined;
  const cleanedForPhone = rawText.replace(/\b\d{4}\s+\d{4}\s+\d{4}\b/g, ' ');
  const phoneMatch = cleanedForPhone.match(/(?:\+91[\s-]*)?\b([6-9]\d{9})\b/);
  if (phoneMatch && phoneMatch[1]) {
    phoneNumber = phoneMatch[1];
  }

  // 5. Address extraction (if Address: or PIN code is present)
  let address: string | undefined;
  const addrIdx = lines.findIndex(l => /^address\s*[:\-]?/i.test(l));
  if (addrIdx !== -1) {
    const addrLines = lines
      .slice(addrIdx, Math.min(lines.length, addrIdx + 4))
      .map(l => l.replace(/^address\s*[:\-]?\s*/i, '').trim())
      .filter(l => l.length > 2 && !/^\d{4}\s+\d{4}\s+\d{4}$/.test(l));
    if (addrLines.length > 0) {
      address = addrLines.join(', ');
    }
  } else {
    const pinLineIdx = lines.findIndex(l => /\b[1-8]\d{5}\b/.test(l));
    if (pinLineIdx !== -1) {
      const start = Math.max(0, pinLineIdx - 1);
      const snippet = lines
        .slice(start, pinLineIdx + 1)
        .filter(l => !isNoiseLine(l))
        .join(', ');
      if (snippet.length >= 6) {
        address = snippet;
      }
    }
  }

  return {
    idType,
    fullName,
    dateOfBirth,
    age,
    gender,
    phoneNumber,
    address,
    rawText,
  };
}

/**
 * Upscales & converts an image file/DataURL to high-contrast grayscale for sharper OCR.
 */
export async function preprocessIdImage(fileOrDataUrl: File | string): Promise<string> {
  const srcUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : URL.createObjectURL(fileOrDataUrl);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const targetMinWidth = 1400;
      const scale = img.width < targetMinWidth ? targetMinWidth / img.width : 1;
      const w = Math.min(2400, Math.round(img.width * scale));
      const h = Math.round(img.height * (w / img.width));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (typeof fileOrDataUrl !== 'string') URL.revokeObjectURL(srcUrl);
        resolve(srcUrl);
        return;
      }

      ctx.filter = 'grayscale(100%) contrast(135%) brightness(105%)';
      ctx.drawImage(img, 0, 0, w, h);

      if (typeof fileOrDataUrl !== 'string') {
        URL.revokeObjectURL(srcUrl);
      }
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (err) => {
      if (typeof fileOrDataUrl !== 'string') URL.revokeObjectURL(srcUrl);
      reject(err);
    };
    img.src = srcUrl;
  });
}

export async function scanIdCardImage(
  imageInput: File | string,
  onProgress?: (pct: number) => void
): Promise<ParsedIdCardData> {
  const processedDataUrl = await preprocessIdImage(imageInput);
  const result = await Tesseract.recognize(processedDataUrl, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });
  return parseIndianIdText(result.data.text || '');
}
