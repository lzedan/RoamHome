import { accentOptions, type AccentId } from './data'

/**
 * The Display Settings, kept between launches. Storage can be unavailable or wiped
 * (installing a new build to the TV clears it), and an older build may have saved
 * something this one doesn't recognise, so each value falls back to its default on its own.
 */
export type Settings = {
  showPinnedApps: boolean
  userName: string
  accentId: AccentId
  use24Hour: boolean
}

const storageKey = 'roam.settings'

const defaults: Settings = {
  showPinnedApps: true,
  userName: 'ALEX',
  accentId: 'honey',
  use24Hour: true,
}

export function loadSettings(): Settings {
  let stored: Record<string, unknown> = {}
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey) ?? '{}')
    if (parsed && typeof parsed === 'object') stored = parsed
  } catch {
    // Unreadable: defaults.
  }

  const { showPinnedApps, userName, accentId, use24Hour } = stored
  return {
    showPinnedApps: typeof showPinnedApps === 'boolean' ? showPinnedApps : defaults.showPinnedApps,
    userName: typeof userName === 'string' ? userName.slice(0, 30) : defaults.userName,
    accentId: accentOptions.some((option) => option.id === accentId) ? (accentId as AccentId) : defaults.accentId,
    use24Hour: typeof use24Hour === 'boolean' ? use24Hour : defaults.use24Hour,
  }
}

export function saveSettings(settings: Settings) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings))
  } catch {
    // Not persisted; the settings still apply until roam closes.
  }
}
