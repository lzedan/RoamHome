import { useState } from 'react'
import type { LaunchableApp } from '../apps'
import { AppLogo } from './icons'

/**
 * The device's own icon fills the tile edge to edge and the tile's rounded corners mask
 * it. Not every app exposes one that loads (Prime Video and Internet fail on this set,
 * YouTube only reports a placeholder), so a failed load falls back to our drawn logo, then
 * to the app's name set as a wordmark (a single letter in the small launcher icon).
 */
export function AppIcon({ app }: { app: LaunchableApp }) {
  const [iconFailed, setIconFailed] = useState(false)
  const showDeviceIcon = Boolean(app.iconPath) && !iconFailed

  return (
    <span className={`app-icon ${app.color}`} aria-hidden="true">
      {showDeviceIcon ? (
        <img className="app-icon-image" src={app.iconPath} alt="" onError={() => setIconFailed(true)} />
      ) : app.logo ? (
        <AppLogo name={app.logo} number={app.input?.number} />
      ) : (
        <>
          <span className="app-glyph">{app.glyph}</span>
          <span className="app-wordmark">{app.name}</span>
        </>
      )}
    </span>
  )
}
