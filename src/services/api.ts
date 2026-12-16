import type {
  CheckPlayerResponse,
  FinishAttemptResponse,
  LeaderboardEntry,
  LeaderboardResponse,
  StartAttemptResponse,
} from '../types/game';
import { maskPhone, normalizePhone } from '../utils/phone';

const GAS_URL = (import.meta.env.VITE_GAS_API_URL as string | undefined)?.trim() || '';
export const IS_DEMO_MODE = !GAS_URL;

const DEMO_STORAGE_KEY = 'pv_memory_demo_db_v1';
const LEADERBOARD_CACHE_KEY = 'pv_memory_leaderboard_cache_v1';
const MAX_ATTEMPTS = 2;
const REQUEST_TIMEOUT_MS = 15000;
const LEADERBOARD_CACHE_TTL_MS = 30000;

interface DemoPlayerRecord {
  phone: string;
  fullName: string;
  company: string;
  attemptsUsed: number;
  bestTimeMs: number | null;
  bestFlips: number | null;
  updatedAt: string;
}

interface DemoAttemptRecord {
  attemptId: string;
  phone: string;
  sessionToken: string;
  startedAt: string;
}

interface DemoDb {
  players: Record<string, DemoPlayerRecord>;
  attempts: Record<string, DemoAttemptRecord>;
}

let leaderboardCache: { entries: LeaderboardEntry[]; timestamp: number } | null = null;

function readPersistedLeaderboard(): { entries: LeaderboardEntry[]; timestamp: number } | null {
  try {
    const raw = localStorage.getItem(LEADERBOARD_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { entries: LeaderboardEntry[]; timestamp: number };
      if (Array.isArray(parsed.entries)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writePersistedLeaderboard(entries: LeaderboardEntry[], timestamp: number): void {
  try {
    localStorage.setItem(LEADERBOARD_CACHE_KEY, JSON.stringify({ entries, timestamp }));
  } catch {
    // ignore storage errors
  }
}

export function getCachedLeaderboard(): LeaderboardEntry[] | null {
  if (leaderboardCache) return leaderboardCache.entries;
  const persisted = readPersistedLeaderboard();
  if (persisted) {
    leaderboardCache = persisted;
    return persisted.entries;
  }
  return null;
}

export function invalidateLeaderboardCache(): void {
  leaderboardCache = null;
  try {
    localStorage.removeItem(LEADERBOARD_CACHE_KEY);
  } catch {
    // ignore
  }
}

export function prefetchLeaderboard(limit = 50): void {
  void getLeaderboard(limit).catch(() => {
    // ignore background prefetch errors
  });
}

function readDemoDb(): DemoDb {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch {
    // ignore storage errors
  }
  return { players: {}, attempts: {} };
}

function writeDemoDb(db: DemoDb): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

async function postToGas<T>(payload: Record<string, unknown>): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(GAS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function checkPlayer(phone: string): Promise<CheckPlayerResponse> {
  const cleanPhone = normalizePhone(phone);

  if (!IS_DEMO_MODE) {
    return postToGas<CheckPlayerResponse>({ action: 'checkPlayer', phone: cleanPhone });
  }

  const db = readDemoDb();
  const existing = db.players[cleanPhone];
  if (!existing) {
    return {
      ok: true,
      eligible: true,
      attemptsUsed: 0,
      maxAttempts: MAX_ATTEMPTS,
      bestTimeMs: null,
      bestFlips: null,
    };
  }

  const eligible = existing.attemptsUsed < MAX_ATTEMPTS;
  return {
    ok: true,
    eligible,
    attemptsUsed: existing.attemptsUsed,
    maxAttempts: MAX_ATTEMPTS,
    bestTimeMs: existing.bestTimeMs,
    bestFlips: existing.bestFlips,
    message: eligible ? undefined : 'Bạn đã hết lượt chơi.',
  };
}

export async function startAttempt(
  phone: string,
  fullName: string,
  company: string
): Promise<StartAttemptResponse> {
  const cleanPhone = normalizePhone(phone);

  if (!IS_DEMO_MODE) {
    return postToGas<StartAttemptResponse>({
      action: 'startAttempt',
      phone: cleanPhone,
      fullName: fullName.trim(),
      company: company.trim(),
    });
  }

  const db = readDemoDb();
  const existing = db.players[cleanPhone];
  const currentUsed = existing ? existing.attemptsUsed : 0;

  if (currentUsed >= MAX_ATTEMPTS) {
    return {
      ok: false,
      error: 'OUT_OF_TURNS',
      attemptsUsed: currentUsed,
      maxAttempts: MAX_ATTEMPTS,
      message: 'Bạn đã hết lượt chơi.',
    };
  }

  const nextUsed = currentUsed + 1;
  const nowIso = new Date().toISOString();

  db.players[cleanPhone] = {
    phone: cleanPhone,
    fullName: fullName.trim(),
    company: company.trim(),
    attemptsUsed: nextUsed,
    bestTimeMs: existing ? existing.bestTimeMs : null,
    bestFlips: existing ? existing.bestFlips : null,
    updatedAt: nowIso,
  };

  const attemptId = crypto.randomUUID ? crypto.randomUUID() : `att_${Date.now()}`;
  const sessionToken = crypto.randomUUID ? crypto.randomUUID() : `tok_${Math.random().toString(36).slice(2)}`;

  db.attempts[attemptId] = {
    attemptId,
    phone: cleanPhone,
    sessionToken,
    startedAt: nowIso,
  };

  writeDemoDb(db);

  return {
    ok: true,
    attemptId,
    attemptNo: nextUsed,
    sessionToken,
    startedAt: nowIso,
    attemptsUsed: nextUsed,
    maxAttempts: MAX_ATTEMPTS,
  };
}

export async function finishAttempt(
  attemptId: string,
  sessionToken: string,
  flips: number
): Promise<FinishAttemptResponse> {
  invalidateLeaderboardCache();

  if (!IS_DEMO_MODE) {
    return postToGas<FinishAttemptResponse>({
      action: 'finishAttempt',
      attemptId,
      sessionToken,
      flips,
    });
  }

  const db = readDemoDb();
  const attempt = db.attempts[attemptId];
  if (!attempt || attempt.sessionToken !== sessionToken) {
    throw new Error('Không tìm thấy lượt chơi.');
  }

  const durationMs = Math.max(1000, Date.now() - new Date(attempt.startedAt).getTime());
  const player = db.players[attempt.phone];
  const nowIso = new Date().toISOString();

  if (
    player.bestTimeMs === null ||
    durationMs < player.bestTimeMs ||
    (durationMs === player.bestTimeMs && (player.bestFlips === null || flips < player.bestFlips))
  ) {
    player.bestTimeMs = durationMs;
    player.bestFlips = flips;
  }
  player.updatedAt = nowIso;
  writeDemoDb(db);

  const board = buildDemoLeaderboard(db);
  const masked = maskPhone(attempt.phone);
  const foundRank = board.find((e) => e.maskedPhone === masked)?.rank ?? null;

  return {
    ok: true,
    durationMs,
    flips,
    bestTimeMs: player.bestTimeMs ?? durationMs,
    bestFlips: player.bestFlips ?? flips,
    attemptsUsed: player.attemptsUsed,
    maxAttempts: MAX_ATTEMPTS,
    rank: foundRank,
  };
}

export async function getLeaderboard(
  limit = 50,
  options?: { force?: boolean }
): Promise<LeaderboardResponse> {
  const now = Date.now();
  if (
    !options?.force &&
    leaderboardCache &&
    now - leaderboardCache.timestamp < LEADERBOARD_CACHE_TTL_MS
  ) {
    return {
      ok: true,
      entries: leaderboardCache.entries.slice(0, limit),
    };
  }

  if (!IS_DEMO_MODE) {
    const res = await postToGas<LeaderboardResponse>({ action: 'getLeaderboard', limit });
    if (res.ok && res.entries) {
      const ts = Date.now();
      leaderboardCache = { entries: res.entries, timestamp: ts };
      writePersistedLeaderboard(res.entries, ts);
    }
    return res;
  }

  const db = readDemoDb();
  const entries = buildDemoLeaderboard(db);
  leaderboardCache = { entries, timestamp: Date.now() };
  return {
    ok: true,
    entries: entries.slice(0, limit),
  };
}

function buildDemoLeaderboard(db: DemoDb): LeaderboardEntry[] {
  return Object.values(db.players)
    .filter((p) => p.bestTimeMs !== null && p.bestTimeMs > 0)
    .sort((a, b) => {
      const timeDiff = (a.bestTimeMs ?? 0) - (b.bestTimeMs ?? 0);
      if (timeDiff !== 0) return timeDiff;
      const flipDiff = (a.bestFlips ?? 0) - (b.bestFlips ?? 0);
      if (flipDiff !== 0) return flipDiff;
      return a.updatedAt.localeCompare(b.updatedAt);
    })
    .map((p, idx) => ({
      rank: idx + 1,
      fullName: p.fullName,
      company: p.company,
      maskedPhone: maskPhone(p.phone),
      bestTimeMs: p.bestTimeMs ?? 0,
      bestFlips: p.bestFlips ?? 0,
      attemptsUsed: p.attemptsUsed,
    }));
}
