import { useCallback, useEffect, useMemo, useState } from 'react'
import { arrangeApps, toSearchApps, type LaunchableApp } from '../apps'
import { recordLaunch } from '../launchHistory'
import { loadPins, pinLimit, savePins } from '../pins'
import { platform, type DeviceApp, type DeviceInput } from '../platform'

/**
 * The device's launchable apps and HDMI ports: `pinned` for the home bar, in pin
 * order, and `others` for the rest of the drawer, plus `searchApps`, the broader list only
 * search shows (every store app, and a few system utilities). The lists are `null` while
 * the device is still answering, and empty on a set that won't list its apps.
 *
 * The app list and the HDMI ports are read once: neither changes while the home screen is
 * up, and a set that refuses once refuses every time. The drawer is rebuilt whenever roam comes back into
 * view, so a store app just launched from search has joined it when the viewer returns.
 */
export function useDeviceApps() {
  const [deviceApps, setDeviceApps] = useState<DeviceApp[] | null>(null)
  const [inputs, setInputs] = useState<DeviceInput[]>([])
  const [pins, setPins] = useState(loadPins)
  const [shownAt, setShownAt] = useState(() => Date.now())

  // Every port, read once: whether anything on it is switched on doesn't matter here.
  useEffect(() => {
    let active = true
    platform.listInputs().then((ports) => {
      if (active) setInputs(ports)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    const startedAt = performance.now()
    platform.listApps().then(
      (apps) => {
        console.info(`[apps] the device listed ${apps.length} apps in ${Math.round(performance.now() - startedAt)} ms`)
        if (active) setDeviceApps(apps)
      },
      () => {
        if (active) setDeviceApps([])
      },
    )

    const onVisibility = () => {
      if (document.visibilityState === 'visible') setShownAt(Date.now())
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const arranged = useMemo(
    () => (deviceApps ? arrangeApps(deviceApps, inputs, pins, shownAt) : null),
    [deviceApps, inputs, pins, shownAt],
  )

  // The broader list, for search only.
  const searchApps = useMemo(() => (deviceApps ? toSearchApps(deviceApps) : null), [deviceApps])

  const updatePins = useCallback((update: (pins: string[]) => string[]) => {
    setPins((current) => {
      const next = update(current)
      savePins(next)
      return next
    })
  }, [])

  const pinsFull = (arranged?.pinned.length ?? 0) >= pinLimit

  /** Adds the app to the end of the home bar, if there's a free slot. */
  const pin = useCallback(
    (app: LaunchableApp) => {
      if (!pinsFull) updatePins((current) => (current.includes(app.key) ? current : [...current, app.key]))
    },
    [pinsFull, updatePins],
  )

  /** Takes the app off the home bar. */
  const unpin = useCallback(
    (app: LaunchableApp) => updatePins((current) => current.filter((key) => key !== app.key)),
    [updatePins],
  )

  const launch = useCallback(async (app: LaunchableApp) => {
    for (const id of app.launchIds) {
      if (await platform.launchApp(id)) {
        if (!app.searchOnly) recordLaunch(app.key)
        return
      }
    }
    // A refusal leaves focus where it is. Surfacing it to the viewer is still an open
    // design question (see ROADMAP.md, Candidate 1).
    console.warn(`[apps] ${app.name} would not launch`)
  }, [])

  return {
    pinned: arranged?.pinned ?? null,
    others: arranged?.others ?? null,
    pinsFull,
    searchApps,
    launch,
    pin,
    unpin,
  }
}
