import type { DeviceApp, DeviceInput, Platform, Rect } from './index'

// The slice of the Tizen Web Device API this app uses. The global only exists inside
// an installed widget, never in a desktop browser.
type ApplicationInformation = {
  id: string
  name: string
  iconPath: string
  /** False for services and other packages that don't belong in a launcher. */
  show: boolean
}

type VideoSource = {
  type: string
  number: number
}

type TizenGlobal = {
  application: {
    getCurrentApplication(): {
      appInfo: ApplicationInformation
      exit(): void
      hide(): void
    }
    /** Needs http://tizen.org/privilege/application.info. */
    getAppsInfo(
      onSuccess: (apps: ApplicationInformation[]) => void,
      onError?: (error: Error) => void,
    ): void
    /** Needs http://tizen.org/privilege/application.launch. */
    launch(id: string, onSuccess?: () => void, onError?: (error: Error) => void): void
  }
  systeminfo: {
    getPropertyValue(
      property: 'VIDEOSOURCE',
      onSuccess: (sources: { connected: VideoSource[] }) => void,
      onError?: (error: Error) => void,
    ): void
    addPropertyValueChangeListener(
      property: 'VIDEOSOURCE',
      onSuccess: (sources: { connected: VideoSource[] }) => void,
    ): number
    removePropertyValueChangeListener(id: number): void
  }
  /** Needs http://tizen.org/privilege/tv.window. */
  tvwindow?: {
    /** Only takes source objects that came from VIDEOSOURCE. */
    setSource(source: VideoSource, onSuccess: () => void, onError?: (error: Error) => void, type?: 'MAIN'): void
    show(
      onSuccess: () => void,
      onError?: (error: Error) => void,
      rectangle?: string[],
      type?: 'MAIN',
      zPosition?: 'FRONT' | 'BEHIND',
    ): void
    hide(onSuccess: () => void, onError?: (error: Error) => void, type?: 'MAIN'): void
  }
}

declare global {
  interface Window {
    tizen?: TizenGlobal
  }
}

function toInputs(sources: VideoSource[]): DeviceInput[] {
  return Array.from(sources)
    .filter((source) => source.type === 'HDMI')
    .sort((a, b) => a.number - b.number)
    .map(({ number }) => ({ key: `hdmi-${number}`, name: `HDMI ${number}`, number }))
}

/** True once the call reports success, false if it fails or throws. */
function succeeds(label: string, start: (onSuccess: () => void, onError: (error: Error) => void) => void) {
  return new Promise<boolean>((resolve) => {
    try {
      start(
        () => resolve(true),
        (error) => {
          console.warn(`[platform] ${label} failed: ${error.message}`)
          resolve(false)
        },
      )
    } catch (error) {
      console.warn(`[platform] ${label} threw: ${String(error)}`)
      resolve(false)
    }
  })
}

export function createTizenPlatform(): Platform | null {
  const tizen = window.tizen
  if (!tizen) return null

  // Opening an input takes a few calls, and the viewer can close it, or open another,
  // before they finish. Each call to showInput or hideInput makes older requests stale.
  let inputRequest = 0
  let inputWanted = false

  const findSource = (input: DeviceInput) =>
    new Promise<VideoSource | undefined>((resolve) => {
      try {
        tizen.systeminfo.getPropertyValue(
          'VIDEOSOURCE',
          ({ connected }) =>
            resolve(Array.from(connected).find(({ type, number }) => type === 'HDMI' && number === input.number)),
          () => resolve(undefined),
        )
      } catch {
        resolve(undefined)
      }
    })

  const hideWindow = () => succeeds('tvwindow.hide', (ok, fail) => tizen.tvwindow?.hide(ok, fail, 'MAIN'))

  // Behind the page, so roam can draw over the picture.
  const placeWindow = async (rect: Rect) => {
    const tvwindow = tizen.tvwindow
    if (!tvwindow) return false
    const rectangle = [rect.x, rect.y, rect.width, rect.height].map((value) => `${Math.round(value)}px`)
    const placed = await succeeds('tvwindow.show', (ok, fail) => tvwindow.show(ok, fail, rectangle, 'MAIN', 'BEHIND'))
    // Closed while the set was still placing it.
    if (!inputWanted) hideWindow()
    return placed
  }

  return {
    name: 'tizen',
    effects: 'lite',
    exit() {
      // Samsung's guidelines expect Return on an app's first screen to exit it.
      tizen.application.getCurrentApplication().exit()
    },

    listApps() {
      return new Promise<DeviceApp[]>((resolve) => {
        // A locked-down set can throw outright instead of calling onError, so the
        // whole call is guarded and an unavailable list is reported as empty.
        try {
          const selfId = tizen.application.getCurrentApplication().appInfo.id

          tizen.application.getAppsInfo(
            (apps) => {
              resolve(
                apps
                  .filter((app) => app.show && app.id !== selfId)
                  .map((app) => ({
                    id: app.id,
                    name: app.name,
                    iconPath: app.iconPath || undefined,
                  })),
              )
            },
            (error) => {
              console.warn(`[platform] getAppsInfo failed: ${error.message}`)
              resolve([])
            },
          )
        } catch (error) {
          console.warn(`[platform] getAppsInfo unavailable: ${String(error)}`)
          resolve([])
        }
      })
    },

    launchApp(id) {
      return new Promise<boolean>((resolve) => {
        try {
          tizen.application.launch(
            id,
            () => resolve(true),
            (error) => {
              // Seen in practice as "launch service failed" for some packages.
              console.warn(`[platform] launch ${id} failed: ${error.message}`)
              resolve(false)
            },
          )
        } catch (error) {
          console.warn(`[platform] launch ${id} threw: ${String(error)}`)
          resolve(false)
        }
      })
    },

    watchInputs(listener) {
      if (!tizen.tvwindow) return () => {}

      let stopped = false
      let listenerId: number | undefined
      const report = ({ connected }: { connected: VideoSource[] }) => {
        if (!stopped) listener(toInputs(connected))
      }

      try {
        tizen.systeminfo.getPropertyValue('VIDEOSOURCE', report, (error) => {
          console.warn(`[platform] VIDEOSOURCE failed: ${error.message}`)
        })
        listenerId = tizen.systeminfo.addPropertyValueChangeListener('VIDEOSOURCE', report)
      } catch (error) {
        console.warn(`[platform] VIDEOSOURCE unavailable: ${String(error)}`)
      }

      return () => {
        stopped = true
        if (listenerId !== undefined) tizen.systeminfo.removePropertyValueChangeListener(listenerId)
      }
    },

    async showInput(input, rect: Rect) {
      const tvwindow = tizen.tvwindow
      if (!tvwindow) return false

      const request = ++inputRequest
      const overtaken = () => request !== inputRequest
      inputWanted = true

      const source = await findSource(input)
      if (overtaken()) return true
      if (!source) return false

      const selected = await succeeds('tvwindow.setSource', (ok, fail) => tvwindow.setSource(source, ok, fail, 'MAIN'))
      if (overtaken()) return true
      if (!selected) return false

      const shown = await placeWindow(rect)
      return overtaken() || shown
    },

    moveInput(rect) {
      return inputWanted ? placeWindow(rect) : Promise.resolve(false)
    },

    hideInput() {
      inputRequest++
      inputWanted = false
      if (tizen.tvwindow) hideWindow()
    },
  }
}
