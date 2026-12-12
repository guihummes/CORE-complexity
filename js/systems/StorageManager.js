const PROGRESS_STORAGE_KEY = 'core_platform_progress_v1';

export class StorageManager {
  #cache = null;

  getSectorProgress(sectorId) {
    const all = this.#readAll();
    return all[sectorId] ? { ...all[sectorId] } : null;
  }

  saveSectorResult(sectorId, result = {}) {
    const all = this.#readAll();
    const prev = all[sectorId] || {
      bestScore: 0,
      bestAccuracy: 0,
      bestStreak: 0,
      wins: 0,
      plays: 0,
      lastPlayedAt: null
    };

    const next = {
      bestScore: Math.max(prev.bestScore, Number(result.score) || 0),
      bestAccuracy: Math.max(prev.bestAccuracy, Number(result.accuracy) || 0),
      bestStreak: Math.max(prev.bestStreak, Number(result.bestStreak) || 0),
      wins: prev.wins + (result.isVictory ? 1 : 0),
      plays: prev.plays + 1,
      lastPlayedAt: new Date().toISOString()
    };

    all[sectorId] = next;
    this.#writeAll(all);
    return { ...next };
  }

  createFacade() {
    return Object.freeze({
      getSectorProgress: (sectorId) => this.getSectorProgress(sectorId),
      saveSectorResult: (sectorId, result) => this.saveSectorResult(sectorId, result)
    });
  }

  #readAll() {
    if (this.#cache) return this.#cache;
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      this.#cache = raw ? JSON.parse(raw) : {};
    } catch {
      this.#cache = {};
    }
    return this.#cache;
  }

  #writeAll(data) {
    this.#cache = data;
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore restricted storage environments
    }
  }
}
