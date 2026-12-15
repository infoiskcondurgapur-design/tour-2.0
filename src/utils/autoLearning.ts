import { PassengerRegistration, SeatType } from '../types';
import { detectGenderFromName } from './genderDetector';

const STORAGE_KEY = 'tour2_auto_learning_v1';

const SKIP_PREFIXES = new Set([
  'smt', 'srimati', 'shrimati', 'mrs', 'ms', 'miss', 'mr',
  'shri', 'sri', 'hg', 'hh', 'dr', 'prof', 'late',
]);

export interface GenderCounts {
  male: number;
  female: number;
}

export interface GroupDefaults {
  boardingStation?: string;
  address?: string;
  seatType?: SeatType;
}

interface AutoLearningStore {
  genderCorrections: Record<string, GenderCounts>;
  leaderDefaults: Record<string, GroupDefaults>;
}

export interface SmartGenderResult {
  gender: 'Male' | 'Female';
  source: 'learned' | 'database' | 'builtin';
}

function safeLoadStore(): AutoLearningStore {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { genderCorrections: {}, leaderDefaults: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { genderCorrections: {}, leaderDefaults: {} };
    const parsed = JSON.parse(raw);
    return {
      genderCorrections: parsed.genderCorrections || {},
      leaderDefaults: parsed.leaderDefaults || {},
    };
  } catch {
    return { genderCorrections: {}, leaderDefaults: {} };
  }
}

function safeSaveStore(store: AutoLearningStore): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function extractPrimaryNameToken(fullName: string): string | null {
  const cleaned = (fullName || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .trim();
  if (!cleaned) return null;

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  for (const t of tokens) {
    if (!SKIP_PREFIXES.has(t) && t.length >= 2) {
      return t;
    }
  }
  return tokens[0] || null;
}

function normalizeLeaderKey(leaderName: string): string {
  return (leaderName || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Records a user's confirmed/corrected gender for a devotee's primary name token
 * so future registrations with the same name auto-detect accurately.
 */
export function recordGenderCorrection(
  fullName: string,
  chosenGender: 'Male' | 'Female' | 'Other' | undefined
): void {
  if (chosenGender !== 'Male' && chosenGender !== 'Female') return;
  const token = extractPrimaryNameToken(fullName);
  if (!token) return;

  const store = safeLoadStore();
  const prev = store.genderCorrections[token] || { male: 0, female: 0 };
  // Give explicit user correction strong weight so a manual override wins immediately
  if (chosenGender === 'Male') {
    store.genderCorrections[token] = {
      male: Math.max(prev.male + 2, prev.female + 1),
      female: prev.female,
    };
  } else {
    store.genderCorrections[token] = {
      male: prev.male,
      female: Math.max(prev.female + 2, prev.male + 1),
    };
  }
  safeSaveStore(store);
}

/**
 * Computes live first-name -> gender frequency counts from existing database registrations.
 */
export function learnGenderFromRegistrations(
  registrations: PassengerRegistration[]
): Record<string, GenderCounts> {
  const map: Record<string, GenderCounts> = {};
  for (const r of registrations) {
    if (r.gender !== 'Male' && r.gender !== 'Female') continue;
    const token = extractPrimaryNameToken(r.fullName);
    if (!token) continue;
    if (!map[token]) map[token] = { male: 0, female: 0 };
    if (r.gender === 'Male') map[token].male += 1;
    else map[token].female += 1;
  }
  return map;
}

/**
 * Smart 3-tier gender detection:
 * 1. Explicit learned user corrections in localStorage
 * 2. Historical frequency from existing database registrations
 * 3. Built-in ISKCON / Bengali dictionary & suffix heuristics
 */
export function detectGenderSmart(
  fullName: string,
  registrations: PassengerRegistration[]
): SmartGenderResult | null {
  const token = extractPrimaryNameToken(fullName);

  // Tier 1: Learned user corrections
  if (token) {
    const store = safeLoadStore();
    const learned = store.genderCorrections[token];
    if (learned && learned.male !== learned.female) {
      return {
        gender: learned.female > learned.male ? 'Female' : 'Male',
        source: 'learned',
      };
    }

    // Tier 2: Database registration history
    const dbCounts = learnGenderFromRegistrations(registrations)[token];
    if (dbCounts && dbCounts.male !== dbCounts.female) {
      return {
        gender: dbCounts.female > dbCounts.male ? 'Female' : 'Male',
        source: 'database',
      };
    }
  }

  // Tier 3: Built-in dictionary & suffix rules
  const builtin = detectGenderFromName(fullName);
  if (builtin) {
    return {
      gender: builtin,
      source: 'builtin',
    };
  }

  return null;
}

/**
 * Learns a Group Leader's typical Boarding Station, City/Address, and Seat Type.
 */
export function learnGroupDefaults(reg: PassengerRegistration): void {
  const key = normalizeLeaderKey(reg.leaderName || '');
  if (!key) return;

  const store = safeLoadStore();
  const prev = store.leaderDefaults[key] || {};
  store.leaderDefaults[key] = {
    boardingStation: reg.boardingStation?.trim() || prev.boardingStation,
    address: reg.address?.trim() || prev.address,
    seatType: reg.seatType && reg.seatType !== 'None' ? reg.seatType : prev.seatType,
  };
  safeSaveStore(store);
}

/**
 * Resolves learned or historical group defaults for a Group Leader.
 */
export function getGroupDefaults(
  leaderName: string,
  registrations: PassengerRegistration[]
): GroupDefaults | null {
  const key = normalizeLeaderKey(leaderName);
  if (!key) return null;

  const store = safeLoadStore();
  const learned = store.leaderDefaults[key];
  if (learned && (learned.boardingStation || learned.address || learned.seatType)) {
    return learned;
  }

  // Fallback to most recent matching leader record in DB registrations
  const match = registrations.find(
    r => normalizeLeaderKey(r.leaderName || '') === key
  );
  if (!match) return null;

  return {
    boardingStation: match.boardingStation || undefined,
    address: match.address || undefined,
    seatType: match.seatType && match.seatType !== 'None' ? match.seatType : undefined,
  };
}
