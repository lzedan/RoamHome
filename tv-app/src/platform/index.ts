import { demoApps, demoInputs, demoUrls } from './demo'
import { fixtureApps, fixtureInputs } from './fixtures'
import { createTizenPlatform } from './tizen'

/** An app installed on the device, as the platform reports it. */
export type DeviceApp = {
  /** Tizen application id, e.g. 'org.tizen.netflix-app'. Varies by set and region. */
  id: string
  name: string
  /** Path to the app's own icon on the device. Not every app exposes a readable one. */
  iconPath?: string
}

/** An input with something plugged in, e.g. HDMI 3. Sets don't report the device's name. */
export type DeviceInput = {
  /** Stable key for launch history, e.g. 'hdmi-3'. */
  key: string
  name: string
  number: number
}

/** A rectangle in window pixels. */
export type Rect = { x: number; y: number; width: number; height: number }

/**
 * Everything device-specific goes through here, so the UI stays platform-neutral.
 * A webOS port would add a sibling adapter; the browser fallback keeps `npm run dev`
 * usable on a desktop.
 */
export type Platform = {
  name: 'tizen' | 'browser'
  /**
   * 'lite' replaces live `backdrop-filter` blurs with precomputed ones (see the end of
   * index.css). TV GPUs can't redraw those blurs at frame rate.
   */
  effects: 'full' | 'lite'
  /** Back was pressed on the home screen with nothing left to close. */
  exit(): void
  /** Launchable apps on the device. Resolves empty on a set that won't list them. */
  listApps(): Promise<DeviceApp[]>
  /** Resolves false when the device refused the launch, rather than rejecting. */
  launchApp(id: string): Promise<boolean>
  /**
   * Reports the connected inputs now and whenever one is plugged in or unplugged. Returns
   * a function that stops it. Never reports on a set that can't show an input in a window.
   */
  watchInputs(listener: (inputs: DeviceInput[]) => void): () => void
  /**
   * Shows an input's live picture behind the page, which must be transparent there.
   * Resolves false only when the device refused, not when `hideInput` or another
   * `showInput` overtook it.
   */
  showInput(input: DeviceInput, rect: Rect): Promise<boolean>
  /** Moves the open input's picture. A TV takes ~90 ms per call, so it can't animate smoothly. */
  moveInput(rect: Rect): Promise<boolean>
  hideInput(): void
}

const params = new URLSearchParams(window.location.search)
// The mode check is static, so the tizen build drops the demo code (its three icons still
// ship as unused files, ~70 KB).
const demo = import.meta.env.MODE !== 'tizen' && params.has('demo')

const browserPlatform: Platform = {
  name: 'browser',
  // `?effects=lite` previews the TV rendering on a desktop.
  effects: params.get('effects') === 'lite' ? 'lite' : 'full',
  exit() {},
  listApps() {
    return Promise.resolve(demo ? demoApps : fixtureApps)
  },
  launchApp(id) {
    const demoUrl = demo ? demoUrls[id] : undefined
    if (demoUrl) {
      window.location.assign(demoUrl)
    } else {
      console.info(`[platform] would launch ${id}`)
    }
    return Promise.resolve(true)
  },
  watchInputs(listener) {
    listener(demo ? demoInputs : fixtureInputs)
    return () => {}
  },
  showInput(input, rect) {
    console.info(`[platform] would show ${input.name} at`, rect)
    return Promise.resolve(true)
  },
  moveInput() {
    return Promise.resolve(true)
  },
  hideInput() {},
}

export const platform: Platform = createTizenPlatform() ?? browserPlatform
