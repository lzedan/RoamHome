/**
 * How much the viewer has used each app lately, counted from launches made through roam.
 * The TV keeps its own usage history but won't share it (`getAppsUsageInfo` is not
 * supported on the TV profile), and roam is meant to be the home screen, so its own
 * launches are the usage that matters.
 *
 * Each launch adds 1 to an app's score and the score halves every two weeks, so a burst of
 * use a month ago doesn't outrank what's watched now. Storage can be unavailable or wiped;
 * then every score is 0 and the catalog order stands.
 */
const storageKey = 'roam.launches'
const halfLifeMs = 14 * 24 * 60 * 60 * 1000

type Entry = { score: number; at: number }

function read(): Record<string, Entry> {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}')
    return stored && typeof stored === 'object' ? stored : {}
  } catch {
    return {}
  }
}

function decayed(entry: Entry, now: number) {
  return entry.score * Math.pow(0.5, Math.max(0, now - entry.at) / halfLifeMs)
}

export function launchScore(key: string, now: number) {
  const entry = read()[key]
  return entry ? decayed(entry, now) : 0
}

export function recordLaunch(key: string, now = Date.now()) {
  const history = read()
  const entry = history[key]
  history[key] = { score: (entry ? decayed(entry, now) : 0) + 1, at: now }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(history))
  } catch {
    // Not persisted; the ranking just won't learn from this launch.
  }
}
