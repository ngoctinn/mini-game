export interface PlayerInfo {
  fullName: string;
  phone: string;
  company: string;
}

export interface CardItem {
  id: string;
  label: string;
  image: string;
}

export interface GameCard {
  uid: string;
  pairId: string;
  label: string;
  image: string;
  isFlipped: boolean;
  isMatched: boolean;
}

export interface ActiveSession {
  attemptId: string;
  attemptNo: number;
  sessionToken: string;
  startedAt: string;
  player: PlayerInfo;
  cards: GameCard[];
  flips: number;
}

export interface CheckPlayerResponse {
  ok: boolean;
  eligible: boolean;
  attemptsUsed: number;
  maxAttempts: number;
  bestTimeMs?: number | null;
  bestFlips?: number | null;
  message?: string;
}

export interface StartAttemptResponse {
  ok: boolean;
  attemptId?: string;
  attemptNo?: number;
  sessionToken?: string;
  startedAt?: string;
  attemptsUsed: number;
  maxAttempts: number;
  error?: string;
  message?: string;
}

export interface FinishAttemptResponse {
  ok: boolean;
  durationMs: number;
  flips: number;
  bestTimeMs: number;
  bestFlips: number;
  attemptsUsed: number;
  maxAttempts: number;
  rank: number | null;
  message?: string;
}

export interface LeaderboardEntry {
  rank: number;
  fullName: string;
  company: string;
  maskedPhone: string;
  bestTimeMs: number;
  bestFlips: number;
  attemptsUsed: number;
}

export interface LeaderboardResponse {
  ok: boolean;
  entries: LeaderboardEntry[];
  message?: string;
}
