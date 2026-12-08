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
const MAX_ATTEMPTS = 2;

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
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
}

async function postToGas<T>(payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(GAS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as T;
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

export async function getLeaderboard(limit = 50): Promise<LeaderboardResponse> {
  if (!IS_DEMO_MODE) {
    return postToGas<LeaderboardResponse>({ action: 'getLeaderboard', limit });
  }

  const db = readDemoDb();
  return {
    ok: true,
    entries: buildDemoLeaderboard(db).slice(0, limit),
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
