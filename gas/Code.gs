const MAX_ATTEMPTS = 2;
const SHEET_PLAYERS = 'Players';
const SHEET_ATTEMPTS = 'Attempts';

function doGet() {
  return jsonResponse({ ok: true, service: 'phonvinh-memory-game' });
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
  }

  return { players, attempts };
}

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.indexOf('84') === 0 && digits.length >= 11) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

function maskPhone(phone) {
  const clean = normalizePhone(phone);
  if (clean.length < 7) return clean;
  return clean.slice(0, 4) + '***' + clean.slice(-3);
}

function findPlayerRow(playersSheet, phone) {
  const data = playersSheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === phone) {
      return { rowIndex: i + 1, row: data[i] };
    }
  }
  return null;
}

function handleCheckPlayer(body) {
  const phone = normalizePhone(body.phone);
  if (!phone) {
    return { ok: false, error: 'INVALID_PHONE', message: 'Số điện thoại không hợp lệ.' };
  }

  const { players } = getOrCreateSheets();
  const found = findPlayerRow(players, phone);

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

  const attemptsUsed = Number(found.row[3]) || 0;
  const bestTimeMs = found.row[4] ? Number(found.row[4]) : null;
  const bestFlips = found.row[5] ? Number(found.row[5]) : null;

  if (attemptsUsed >= MAX_ATTEMPTS) {
    return {
      ok: true,
      eligible: false,
      attemptsUsed: attemptsUsed,
      maxAttempts: MAX_ATTEMPTS,
      bestTimeMs: bestTimeMs,
      bestFlips: bestFlips,
      message: 'Bạn đã hết lượt chơi.',
    };
  }

  return {
    ok: true,
    eligible: true,
    attemptsUsed: attemptsUsed,
    maxAttempts: MAX_ATTEMPTS,
    bestTimeMs: bestTimeMs,
    bestFlips: bestFlips,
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
    const found = findPlayerRow(players, phone);

    let attemptsUsed = 0;
    if (found) {
      attemptsUsed = Number(found.row[3]) || 0;
      if (attemptsUsed >= MAX_ATTEMPTS) {
        return {
          ok: false,
          error: 'OUT_OF_TURNS',
          attemptsUsed: attemptsUsed,
          maxAttempts: MAX_ATTEMPTS,
          message: 'Bạn đã hết lượt chơi.',
        };
      }
      attemptsUsed += 1;
      players.getRange(found.rowIndex, 2, 1, 3).setValues([[fullName, company, attemptsUsed]]);
      players.getRange(found.rowIndex, 7).setValue(nowIso);
    } else {
      attemptsUsed = 1;
      players.appendRow([phone, fullName, company, attemptsUsed, '', '', nowIso]);
    }

    // Đánh dấu các lượt IN_PROGRESS cũ (nếu có) thành ABANDONED
    const attemptRows = attempts.getDataRange().getValues();
    for (let i = 1; i < attemptRows.length; i++) {
      if (String(attemptRows[i][1]) === phone && String(attemptRows[i][3]) === 'IN_PROGRESS') {
        attempts.getRange(i + 1, 4).setValue('ABANDONED');
      }
    }

    const attemptId = Utilities.getUuid();
    const sessionToken = Utilities.getUuid();

    attempts.appendRow([
      attemptId,
      phone,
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
    const data = attempts.getDataRange().getValues();

    let targetRow = -1;
    let phone = '';
    let startedAtMs = 0;

    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === attemptId && String(data[i][8]) === sessionToken) {
        targetRow = i + 1;
        phone = String(data[i][1]);
        startedAtMs = new Date(data[i][4]).getTime();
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
      ['COMPLETED', data[targetRow - 1][4], nowIso, serverDurationMs, flips],
    ]);

    const playerFound = findPlayerRow(players, phone);
    let bestTimeMs = serverDurationMs;
    let bestFlips = flips;
    let attemptsUsed = 1;

    if (playerFound) {
      attemptsUsed = Number(playerFound.row[3]) || 1;
      const prevBestTime = playerFound.row[4] ? Number(playerFound.row[4]) : null;
      const prevBestFlips = playerFound.row[5] ? Number(playerFound.row[5]) : null;

      if (
        prevBestTime === null ||
        serverDurationMs < prevBestTime ||
        (serverDurationMs === prevBestTime && prevBestFlips !== null && flips < prevBestFlips)
      ) {
        players.getRange(playerFound.rowIndex, 5, 1, 3).setValues([[serverDurationMs, flips, nowIso]]);
      } else {
        bestTimeMs = prevBestTime;
        bestFlips = prevBestFlips !== null ? prevBestFlips : flips;
        players.getRange(playerFound.rowIndex, 7).setValue(nowIso);
      }
    }

    const leaderboard = buildLeaderboard(players, 200);
    let rank = null;
    const masked = maskPhone(phone);
    for (let j = 0; j < leaderboard.length; j++) {
      if (leaderboard[j].maskedPhone === masked && leaderboard[j].bestTimeMs === bestTimeMs) {
        rank = leaderboard[j].rank;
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
  const { players } = getOrCreateSheets();
  return {
    ok: true,
    entries: buildLeaderboard(players, limit),
  };
}

function buildLeaderboard(playersSheet, limit) {
  const data = playersSheet.getDataRange().getValues();
  const list = [];

  for (let i = 1; i < data.length; i++) {
    const bestTime = data[i][4] ? Number(data[i][4]) : null;
    if (bestTime === null || bestTime <= 0) continue;

    list.push({
      phone: String(data[i][0]),
      fullName: String(data[i][1]),
      company: String(data[i][2]),
      attemptsUsed: Number(data[i][3]) || 1,
      bestTimeMs: bestTime,
      bestFlips: Number(data[i][5]) || 0,
      updatedAt: String(data[i][6] || ''),
    });
  }

  list.sort(function (a, b) {
    if (a.bestTimeMs !== b.bestTimeMs) return a.bestTimeMs - b.bestTimeMs;
    if (a.bestFlips !== b.bestFlips) return a.bestFlips - b.bestFlips;
    return a.updatedAt.localeCompare(b.updatedAt);
  });

  return list.slice(0, limit).map(function (item, idx) {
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
}
