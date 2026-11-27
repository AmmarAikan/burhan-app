// Demo safeguard only: process-local counters are not shared across serverless instances.
export function createLimiter({
  windowMs = 60_000,
  perClient = 8,
  globalLimit = 40,
  globalWindowMs = 3_600_000,
} = {}) {
  const clients = new Map<string, { count: number; until: number }>();
  let global = { count: 0, until: 0 };
  return function allow(key: string, now = Date.now()) {
    if (now >= global.until) global = { count: 0, until: now + globalWindowMs };
    for (const [id, entry] of clients)
      if (now >= entry.until) clients.delete(id);
    if (!clients.has(key) && clients.size >= 1024) return false;
    const client = clients.get(key) ?? { count: 0, until: now + windowMs };
    if (client.count >= perClient || global.count >= globalLimit) return false;
    client.count++;
    global.count++;
    clients.set(key, client);
    return true;
  };
}
