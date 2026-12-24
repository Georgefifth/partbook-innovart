export function scoreAssignment(
  roles,
  readerCount,
  wordCounts,
  assignment,
  lines,
) {
  const readerTotals = new Array(readerCount).fill(0);
  for (const role of roles) {
    const r = assignment[role];
    if (r >= 0 && r < readerCount) {
      readerTotals[r] += wordCounts[role] || 0;
    }
  }
  const imbalance = Math.max(...readerTotals) - Math.min(...readerTotals);

  let conflicts = 0;
  const spoken = lines.filter((l) => l.type === 'line');
  for (let i = 0; i < spoken.length - 1; i++) {
    const a = spoken[i];
    const b = spoken[i + 1];
    if (a.role !== b.role && assignment[a.role] === assignment[b.role]) {
      conflicts += 1;
    }
  }

  return { conflicts, imbalance, readerTotals };
}

export function findBestAssignment(
  roles,
  readerCount,
  wordCounts,
  pins,
  baseAssignment,
  lines,
) {
  const freeRoles = roles.filter((r) => !pins.has(r));

  const assignment = {};
  for (const r of roles) {
    if (pins.has(r)) {
      assignment[r] = baseAssignment[r];
    } else {
      assignment[r] = 0;
    }
  }

  const n = freeRoles.length;
  const total = Math.pow(readerCount, n);
  if (total > 20000) {
    for (let iteration = 0; iteration < 5; iteration++) {
      for (const role of freeRoles) {
        let min = Infinity,
          choice = 0;
        for (let i = 0; i < readerCount; i++) {
          assignment[role] = i;
          const score = scoreAssignment(
            roles,
            readerCount,
            wordCounts,
            assignment,
            lines,
          );
          const value =
            score.conflicts + score.imbalance / (1 + score.imbalance);
          if (value < min) {
            min = value;
            choice = i;
          }
        }
        assignment[role] = choice;
      }
    }
    return assignment;
  }
  let best = null;
  let bestScore = null;
  let bestVector = null;

  for (let i = 0; i < total; i++) {
    const current = { ...assignment };
    let x = i;
    for (let k = 0; k < n; k++) {
      current[freeRoles[k]] = x % readerCount;
      x = Math.floor(x / readerCount);
    }

    const score = scoreAssignment(
      roles,
      readerCount,
      wordCounts,
      current,
      lines,
    );
    const vector = freeRoles.map((r) => current[r]);

    if (
      bestScore === null ||
      score.conflicts < bestScore.conflicts ||
      (score.conflicts === bestScore.conflicts &&
        (score.imbalance < bestScore.imbalance ||
          (score.imbalance === bestScore.imbalance &&
            (!bestVector || vector < bestVector))))
    ) {
      bestScore = score;
      best = current;
      bestVector = vector;
    }
  }

  return best;
}

export function getConflicts(lines, assignment) {
  const conflicts = [];
  const spoken = lines.filter((l) => l.type === 'line');
  for (let i = 0; i < spoken.length - 1; i++) {
    const a = spoken[i];
    const b = spoken[i + 1];
    if (a.role !== b.role && assignment[a.role] === assignment[b.role]) {
      conflicts.push({ left: a, right: b });
    }
  }
  return conflicts;
}
