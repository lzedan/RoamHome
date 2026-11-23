import { useCallback, useEffect, useMemo, useState } from 'react'
import { toLaunchableApps, type LaunchableApp } from '../apps'
import { recordLaunch } from '../launchHistory'
import { platform, type DeviceApp, type DeviceInput } from '../platform'

/**
 * The device's launchable apps and connected inputs, curated and ranked for the carousel.
 * `null` while the device is still answering; empty on a set that won't list them.
 *
 * The app list is read once: the installed set doesn't change while the home screen is
 * up, and a set that refuses once refuses every time. Inputs come and go as things are
 * plugged in, so those are watched. The ranking is redone whenever roam
 * comes back into view, so the app just watched moves up after the viewer returns.
 */
export function useDeviceApps() {
  const [deviceApps, setDeviceApps] = useState<DeviceApp[] | null>(null)
  const [inputs, setInputs] = useState<DeviceInput[]>([])
  const [shownAt, setShownAt] = useState(() => Date.now())

  useEffect(() => platform.watchInputs(setInputs), [])

  useEffect(() => {
    let active = true

    platform.listApps().then(
      (apps) => {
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

  const apps = useMemo(
    () => (deviceApps ? toLaunchableApps(deviceApps, inputs, shownAt) : null),
    [deviceApps, inputs, shownAt],
  )

  const launch = useCallback(async (app: LaunchableApp) => {
    for (const id of app.launchIds) {
      if (await platform.launchApp(id)) {
        recordLaunch(app.key)
        return
      }
    }
    // A refusal leaves focus where it is. Surfacing it to the viewer is still an open
    // design question (see ROADMAP.md, Candidate 1).
    console.warn(`[apps] ${app.name} would not launch`)
  }, [])

  return { apps, launch }
}
