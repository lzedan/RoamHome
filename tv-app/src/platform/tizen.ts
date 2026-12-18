import type { DeviceApp, DeviceInput, FileEntry, Platform, Rect, StorageVolume } from './index'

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

/** "Connected" means a device is switched on: a console plugged in but off is disconnected. */
type VideoSources = {
  connected: VideoSource[]
  disconnected?: VideoSource[]
}

const allSources = ({ connected, disconnected = [] }: VideoSources) => [...Array.from(connected), ...Array.from(disconnected)]

const isPort = (input: DeviceInput) => ({ type, number }: VideoSource) => type === 'HDMI' && number === input.number

type FileSystemStorage = {
  /** A virtual root such as "removable_sda1", usable as the start of a path. */
  label: string
  type: 'INTERNAL' | 'EXTERNAL'
  state: 'MOUNTED' | 'REMOVED' | 'UNMOUNTABLE'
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
      onSuccess: (sources: VideoSources) => void,
      onError?: (error: Error) => void,
    ): void
    addPropertyValueChangeListener(property: 'VIDEOSOURCE', onSuccess: (sources: VideoSources) => void): number
    removePropertyValueChangeListener(id: number): void
  }
  /**
   * Needs http://tizen.org/privilege/filesystem.read (and externalstorage for USB drives).
   * `listDirectory` and `isDirectory` are the Tizen 5.0 API; the older `resolve`/`File`
   * one is deprecated. Not yet exercised on a TV.
   */
  filesystem?: {
    listStorages(onSuccess: (storages: FileSystemStorage[]) => void, onError?: (error: Error) => void): void
    addStorageStateChangeListener(onSuccess: (storage: FileSystemStorage) => void, onError?: (error: Error) => void): number
    removeStorageStateChangeListener(id: number): void
    /** Calls back with the entries' names, not their paths. */
    listDirectory(path: string, onSuccess: (names: string[]) => void, onError?: (error: Error) => void): void
    /** Throws when nothing exists at the path. */
    isDirectory(path: string): boolean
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

function toVolumes(storages: FileSystemStorage[]): StorageVolume[] {
  const mounted = Array.from(storages).filter(({ type, state }) => type === 'EXTERNAL' && state === 'MOUNTED')
  return mounted.map(({ label }, index) => ({
    id: label,
    name: mounted.length > 1 ? `USB drive ${index + 1}` : 'USB drive',
    path: label,
  }))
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
        // Any port, on or off: the set accepts a port whose device is off, and shows its
        // picture once the device comes on.
        tizen.systeminfo.getPropertyValue(
          'VIDEOSOURCE',
          (sources) => resolve(allSources(sources).find(isPort(input))),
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

    listInputs() {
      return new Promise<DeviceInput[]>((resolve) => {
        if (!tizen.tvwindow) return resolve([])
        try {
          tizen.systeminfo.getPropertyValue(
            'VIDEOSOURCE',
            (sources) => resolve(toInputs(allSources(sources))),
            (error) => {
              console.warn(`[platform] VIDEOSOURCE failed: ${error.message}`)
              resolve([])
            },
          )
        } catch (error) {
          console.warn(`[platform] VIDEOSOURCE unavailable: ${String(error)}`)
          resolve([])
        }
      })
    },

    watchInputSignal(input, listener) {
      let stopped = false
      let listenerId: number | undefined
      const report = ({ connected }: VideoSources) => {
        if (!stopped) listener(Array.from(connected).some(isPort(input)))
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

    watchStorages(listener) {
      const filesystem = tizen.filesystem
      if (!filesystem) return () => {}

      let stopped = false
      let listenerId: number | undefined
      // A change event describes one storage, so the whole list is read again each time.
      const refresh = () => {
        try {
          filesystem.listStorages(
            (storages) => {
              if (!stopped) listener(toVolumes(storages))
            },
            (error) => console.warn(`[platform] listStorages failed: ${error.message}`),
          )
        } catch (error) {
          console.warn(`[platform] listStorages unavailable: ${String(error)}`)
        }
      }

      refresh()
      try {
        listenerId = filesystem.addStorageStateChangeListener(refresh)
      } catch (error) {
        console.warn(`[platform] storage changes unavailable: ${String(error)}`)
      }

      return () => {
        stopped = true
        try {
          if (listenerId !== undefined) filesystem.removeStorageStateChangeListener(listenerId)
        } catch {
          // Already gone.
        }
      }
    },

    listDirectory(path) {
      return new Promise<FileEntry[]>((resolve) => {
        const filesystem = tizen.filesystem
        if (!filesystem) return resolve([])

        try {
          filesystem.listDirectory(
            path,
            (names) => {
              resolve(
                Array.from(names).map((name) => {
                  const entryPath = `${path}/${name}`
                  let isDirectory = false
                  try {
                    isDirectory = filesystem.isDirectory(entryPath)
                  } catch {
                    // Unreadable: listed as a file, which the UI won't try to open.
                  }
                  return { name, path: entryPath, isDirectory }
                }),
              )
            },
            (error) => {
              console.warn(`[platform] listDirectory ${path} failed: ${error.message}`)
              resolve([])
            },
          )
        } catch (error) {
          console.warn(`[platform] listDirectory ${path} threw: ${String(error)}`)
          resolve([])
        }
      })
    },
  }
}
