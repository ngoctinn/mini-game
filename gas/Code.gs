const MAX_ATTEMPTS = 2;
const SHEET_PLAYERS = 'Players';
const SHEET_ATTEMPTS = 'Attempts';
const LEADERBOARD_CACHE_KEY = 'pv_leaderboard_v2';
const LEADERBOARD_CACHE_TTL_SEC = 15;

function doGet() {
  return jsonResponse({ ok: true, service: 'phonvinh-memory-game', version: '2.0' });
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    const action = body.action;

    switch (action) {
      case 'checkPlayer':
        return jsonResponse(handleCheckPlayer(body));
      case 'startAttempt':
        return jsonResponse(handleStartAttempt(body));
      case 'finishAttempt':
        return jsonResponse(handleFinishAttempt(body));
      case 'getLeaderboard':
        return jsonResponse(handleGetLeaderboard(body));
      default:
        return jsonResponse({ ok: false, error: 'INVALID_ACTION', message: 'Hành động không hợp lệ.' });
    }
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'SERVER_ERROR',
      message: err && err.message ? err.message : 'Lỗi máy chủ.',
    });
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let players = ss.getSheetByName(SHEET_PLAYERS);
  if (!players) {
    players = ss.insertSheet(SHEET_PLAYERS);
    players.appendRow([
      'phone',
      'full_name',
      'company',
      'attempts_used',
      'best_time_ms',
      'best_flips',
      'updated_at',
    ]);
    players.getRange('A:A').setNumberFormat('@');
  }

  let attempts = ss.getSheetByName(SHEET_ATTEMPTS);
  if (!attempts) {
    attempts = ss.insertSheet(SHEET_ATTEMPTS);
    attempts.appendRow([
      'attempt_id',
      'phone',
      'attempt_no',
      'status',
      'started_at',
      'completed_at',
      'duration_ms',
      'flips',
      'session_token',
    ]);
    attempts.getRange('B:B').setNumberFormat('@');
  }

  return { players, attempts };
}

/**
 * Chuẩn hóa số điện thoại Việt Nam, đồng thời khôi phục số 0 ở đầu
 * nếu Google Sheets trước đó đã tự ép kiểu thành số (9 chữ số: 3/5/7/8/9xxxxxxxx).
 */
function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.indexOf('84') === 0 && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  } else if (digits.length === 9 && /^[35789]/.test(digits)) {
    digits = '0' + digits;
  }
  return digits;
}

/**
 * Thêm dấu nháy đơn để Google Sheets luôn lưu SĐT dạng Plain Text, không cắt số 0 đầu.
 */
function toSheetPhone(phone) {
  return "'" + normalizePhone(phone);
}

function maskPhone(phone) {
  const clean = normalizePhone(phone);
  if (clean.length < 3) return '***';
  return '*******' + clean.slice(-3);
}

/**
 * Tìm người chơi trong dữ liệu đã đọc sẵn (tránh gọi getDataRange nhiều lần).
 * Nếu dữ liệu cũ có nhiều dòng trùng SĐT (do lỗi mất số 0 trước đó), tự động cộng dồn attemptsUsed
 * và giữ dòng đầu tiên làm dòng chính.
 */
function findPlayerInValues(values, phone) {
  const target = normalizePhone(phone);
  let primaryRowIndex = -1;
  let primaryRow = null;
  let totalAttemptsUsed = 0;
  let bestTimeMs = null;
  let bestFlips = null;

  for (let i = 1; i < values.length; i++) {
    if (normalizePhone(values[i][0]) === target) {
      if (primaryRowIndex === -1) {
        primaryRowIndex = i + 1;
        primaryRow = values[i];
      }
      totalAttemptsUsed += Number(values[i][3]) || 0;
      const rowBestTime = values[i][4] ? Number(values[i][4]) : null;
      const rowBestFlips = values[i][5] ? Number(values[i][5]) : null;
      if (rowBestTime !== null && rowBestTime > 0) {
        if (
          bestTimeMs === null ||
          rowBestTime < bestTimeMs ||
          (rowBestTime === bestTimeMs && rowBestFlips !== null && (bestFlips === null || rowBestFlips < bestFlips))
        ) {
          bestTimeMs = rowBestTime;
          bestFlips = rowBestFlips;
        }
      }
    }
  }

  if (primaryRowIndex === -1) return null;

  return {
    rowIndex: primaryRowIndex,
    row: primaryRow,
    attemptsUsed: totalAttemptsUsed,
    bestTimeMs: bestTimeMs,
    bestFlips: bestFlips,
  };
}

function invalidateLeaderboardCache() {
  try {
    CacheService.getScriptCache().remove(LEADERBOARD_CACHE_KEY);
  } catch (e) {
    // Bỏ qua lỗi cache
  }
}

function handleCheckPlayer(body) {
  const phone = normalizePhone(body.phone);
  if (!phone) {
    return { ok: false, error: 'INVALID_PHONE', message: 'Số điện thoại không hợp lệ.' };
  }

  const { players } = getOrCreateSheets();
  const values = players.getDataRange().getValues();
  const found = findPlayerInValues(values, phone);

  if (!found) {
    return {
      ok: true,
      eligible: true,
      attemptsUsed: 0,
      maxAttempts: MAX_ATTEMPTS,
      bestTimeMs: null,
      bestFlips: null,
    };
  }

  if (found.attemptsUsed >= MAX_ATTEMPTS) {
    return {
      ok: true,
      eligible: false,
      attemptsUsed: found.attemptsUsed,
      maxAttempts: MAX_ATTEMPTS,
      bestTimeMs: found.bestTimeMs,
      bestFlips: found.bestFlips,
      message: 'Bạn đã hết lượt chơi.',
    };
  }

  return {
    ok: true,
    eligible: true,
    attemptsUsed: found.attemptsUsed,
    maxAttempts: MAX_ATTEMPTS,
    bestTimeMs: found.bestTimeMs,
    bestFlips: found.bestFlips,
  };
}

function handleStartAttempt(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const phone = normalizePhone(body.phone);
    const fullName = String(body.fullName || '').trim();
    const company = String(body.company || '').trim();

    if (!phone || !fullName || !company) {
      return { ok: false, error: 'MISSING_FIELDS', message: 'Vui lòng nhập đầy đủ thông tin.' };
    }

    const { players, attempts } = getOrCreateSheets();
    const nowIso = new Date().toISOString();
    const playerValues = players.getDataRange().getValues();
    const found = findPlayerInValues(playerValues, phone);

    let attemptsUsed = 0;
    if (found) {
      if (found.attemptsUsed >= MAX_ATTEMPTS) {
        return {
          ok: false,
          error: 'OUT_OF_TURNS',
          attemptsUsed: found.attemptsUsed,
          maxAttempts: MAX_ATTEMPTS,
          message: 'Bạn đã hết lượt chơi.',
        };
      }
      attemptsUsed = found.attemptsUsed + 1;
      // Ghi gộp 1 lần duy nhất cho cả dòng để giảm số lần gọi API Sheets
      players.getRange(found.rowIndex, 1, 1, 7).setValues([
        [
          toSheetPhone(phone),
          fullName,
          company,
          attemptsUsed,
          found.bestTimeMs !== null ? found.bestTimeMs : '',
          found.bestFlips !== null ? found.bestFlips : '',
          nowIso,
        ],
      ]);
    } else {
      attemptsUsed = 1;
      players.appendRow([toSheetPhone(phone), fullName, company, attemptsUsed, '', '', nowIso]);
    }

    const attemptId = Utilities.getUuid();
    const sessionToken = Utilities.getUuid();

    attempts.appendRow([
      attemptId,
      toSheetPhone(phone),
      attemptsUsed,
      'IN_PROGRESS',
      nowIso,
      '',
      '',
      0,
      sessionToken,
    ]);

    return {
      ok: true,
      attemptId: attemptId,
      attemptNo: attemptsUsed,
      sessionToken: sessionToken,
      startedAt: nowIso,
      attemptsUsed: attemptsUsed,
      maxAttempts: MAX_ATTEMPTS,
    };
  } finally {
    lock.releaseLock();
  }
}

function handleFinishAttempt(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const attemptId = String(body.attemptId || '');
    const sessionToken = String(body.sessionToken || '');
    const flips = Math.max(1, Number(body.flips) || 0);

    const { players, attempts } = getOrCreateSheets();
    const attemptValues = attempts.getDataRange().getValues();

    let targetRow = -1;
    let phone = '';
    let startedAtMs = 0;
    let startedAtRaw = '';

    // Duyệt ngược từ cuối lên vì lượt chơi hiện tại luôn nằm gần cuối bảng
    for (let i = attemptValues.length - 1; i >= 1; i--) {
      if (String(attemptValues[i][0]) === attemptId && String(attemptValues[i][8]) === sessionToken) {
        targetRow = i + 1;
        phone = normalizePhone(attemptValues[i][1]);
        startedAtRaw = attemptValues[i][4];
        startedAtMs = new Date(startedAtRaw).getTime();
        break;
      }
    }

    if (targetRow === -1) {
      return { ok: false, error: 'ATTEMPT_NOT_FOUND', message: 'Không tìm thấy lượt chơi.' };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const serverDurationMs = Math.max(1000, now.getTime() - startedAtMs);

    attempts.getRange(targetRow, 4, 1, 5).setValues([
      ['COMPLETED', startedAtRaw, nowIso, serverDurationMs, flips],
    ]);

    // Đọc sheet Players 1 lần duy nhất rồi vừa cập nhật vừa tính bảng xếp hạng trên bộ nhớ
    const playerValues = players.getDataRange().getValues();
    const playerFound = findPlayerInValues(playerValues, phone);
    let bestTimeMs = serverDurationMs;
    let bestFlips = flips;
    let attemptsUsed = 1;

    if (playerFound) {
      attemptsUsed = playerFound.attemptsUsed || 1;
      const prevBestTime = playerFound.bestTimeMs;
      const prevBestFlips = playerFound.bestFlips;

      if (
        prevBestTime === null ||
        serverDurationMs < prevBestTime ||
        (serverDurationMs === prevBestTime && prevBestFlips !== null && flips < prevBestFlips)
      ) {
        players.getRange(playerFound.rowIndex, 5, 1, 3).setValues([[serverDurationMs, flips, nowIso]]);
        // Đồng bộ mảng trong RAM để tính rank chính xác mà không cần đọc lại Sheet
        playerValues[playerFound.rowIndex - 1][4] = serverDurationMs;
        playerValues[playerFound.rowIndex - 1][5] = flips;
        playerValues[playerFound.rowIndex - 1][6] = nowIso;
      } else {
        bestTimeMs = prevBestTime;
        bestFlips = prevBestFlips !== null ? prevBestFlips : flips;
        players.getRange(playerFound.rowIndex, 7).setValue(nowIso);
        playerValues[playerFound.rowIndex - 1][6] = nowIso;
      }
    }

    invalidateLeaderboardCache();

    // Tính rank chính xác theo phone gốc (không bị nhầm khi trùng 3 số cuối)
    const ranked = buildRankedListFromValues(playerValues);
    let rank = null;
    for (let j = 0; j < ranked.length; j++) {
      if (ranked[j].phone === phone) {
        rank = j + 1;
        break;
      }
    }

    return {
      ok: true,
      durationMs: serverDurationMs,
      flips: flips,
      bestTimeMs: bestTimeMs,
      bestFlips: bestFlips,
      attemptsUsed: attemptsUsed,
      maxAttempts: MAX_ATTEMPTS,
      rank: rank,
    };
  } finally {
    lock.releaseLock();
  }
}

function handleGetLeaderboard(body) {
  const limit = Math.min(100, Math.max(1, Number(body.limit) || 50));
  const cache = CacheService.getScriptCache();

  try {
    const cached = cache.get(LEADERBOARD_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      return {
        ok: true,
        entries: parsed.slice(0, limit),
        cached: true,
      };
    }
  } catch (e) {
    // Bỏ qua lỗi cache
  }

  const { players } = getOrCreateSheets();
  const values = players.getDataRange().getValues();
  const ranked = buildRankedListFromValues(values);

  const entries = ranked.slice(0, 100).map(function (item, idx) {
    return {
      rank: idx + 1,
      fullName: item.fullName,
      company: item.company,
      maskedPhone: maskPhone(item.phone),
      bestTimeMs: item.bestTimeMs,
      bestFlips: item.bestFlips,
      attemptsUsed: item.attemptsUsed,
    };
  });

  try {
    cache.put(LEADERBOARD_CACHE_KEY, JSON.stringify(entries), LEADERBOARD_CACHE_TTL_SEC);
  } catch (e) {
    // Bỏ qua nếu vượt giới hạn cache
  }

  return {
    ok: true,
    entries: entries.slice(0, limit),
  };
}

/**
 * Xây dựng danh sách xếp hạng từ mảng dữ liệu Players (gộp các dòng trùng SĐT nếu có từ dữ liệu cũ).
 */
function buildRankedListFromValues(values) {
  const byPhone = {};

  for (let i = 1; i < values.length; i++) {
    const phone = normalizePhone(values[i][0]);
    if (!phone) continue;

    const bestTime = values[i][4] ? Number(values[i][4]) : null;
    if (bestTime === null || bestTime <= 0) continue;

    const bestFlips = Number(values[i][5]) || 0;
    const updatedAt = String(values[i][6] || '');
    const existing = byPhone[phone];

    if (
      !existing ||
      bestTime < existing.bestTimeMs ||
      (bestTime === existing.bestTimeMs && bestFlips < existing.bestFlips)
    ) {
      byPhone[phone] = {
        phone: phone,
        fullName: String(values[i][1]),
        company: String(values[i][2]),
        attemptsUsed: Number(values[i][3]) || 1,
        bestTimeMs: bestTime,
        bestFlips: bestFlips,
        updatedAt: updatedAt,
      };
    }
  }

  const list = Object.keys(byPhone).map(function (k) {
    return byPhone[k];
  });

  list.sort(function (a, b) {
    if (a.bestTimeMs !== b.bestTimeMs) return a.bestTimeMs - b.bestTimeMs;
    if (a.bestFlips !== b.bestFlips) return a.bestFlips - b.bestFlips;
    return a.updatedAt.localeCompare(b.updatedAt);
  });

  return list;
}
