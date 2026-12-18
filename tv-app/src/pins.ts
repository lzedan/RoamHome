/**
 * The apps pinned to the home bar, in bar order, kept between launches. Until admin
 * controls exist, the default lineup below is the property's choice.
 *
 * A pin is an app's key: a catalog key such as `netflix`, `device:<id>` for another store
 * app, or an HDMI port's key such as `hdmi-3`. Pins for apps that aren't installed are kept
 * but not shown, and don't take a slot.
 */
const storageKey = 'roam.pins'

/** The home bar's slots; "More apps" follows them. */
export const pinLimit = 5

/** An earlier build's pin for "the most-used input"; dropped when pins are read. */
const legacyAnyInput = '@input'

/**
 * The demo lineup: YouTube, then the most popular services whose own TV icons load and fill
 * the bar's wide tile without cropping their logo (checked on a UN55CU7000DXZA, 2026-12-18:
 * Peacock, GeForce NOW and Instagram crop badly; Prime Video's icon doesn't load), then
 * HDMI 1, to show an input on the bar.
 */
export const defaultPins = ['youtube', 'netflix', 'disney-plus', 'hulu', 'hdmi-1']

export function loadPins(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null')
    if (Array.isArray(stored) && stored.every((pin) => typeof pin === 'string')) {
      return stored.filter((pin) => pin !== legacyAnyInput)
    }
  } catch {
    // Unreadable: the default lineup.
  }
  return defaultPins
}

export function savePins(pins: string[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(pins))
  } catch {
    // Not persisted; the pins still apply until roam closes.
  }
}
