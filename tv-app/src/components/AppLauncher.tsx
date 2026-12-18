import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Pin, PinOff, X } from 'lucide-react'
import type { LaunchableApp } from '../apps'
import { getRemoteKey } from '../tv/keys'
import { focusElement } from '../tv/spatial'
import { AppIcon } from './AppIcon'
import { Modal } from './Modal'

/** How long OK has to be held on a tile to open its options instead of launching it. */
const holdMs = 600

/**
 * Whether this TV has sent OK's release (keyup) yet. A short press always ends in one where
 * keyups are delivered, so once one has been seen, OK still down after `holdMs` is a hold.
 * Until then, OK still down with no repeats could equally be a TV that never sends keyups,
 * and is treated as a press so that launching can never break.
 */
let releaseSeen = false

type Options = {
  app: LaunchableApp
  pinned: boolean
  /** Where the flyout sits on the canvas, in canvas pixels. */
  position: { left: number; top?: number; bottom?: number }
  /**
   * What the drawer's overlay covers, where the flyout's goes too. Inside the drawer it
   * would be positioned against the dialog, which is transformed, and clipped by it.
   */
  canvas: HTMLElement
}

/**
 * The app drawer: the home bar's pinned apps stay put at the top while every other app
 * scrolls beneath them. Holding OK on a tile (or right-clicking it) opens a flyout to pin
 * it to the home bar or unpin it.
 */
export function AppLauncher({
  pinned,
  others,
  pinsFull,
  onClose,
  onLaunch,
  onPin,
  onUnpin,
}: {
  pinned: LaunchableApp[] | null
  others: LaunchableApp[] | null
  pinsFull: boolean
  onClose: () => void
  onLaunch: (app: LaunchableApp) => void
  onPin: (app: LaunchableApp) => void
  onUnpin: (app: LaunchableApp) => void
}) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const press = useRef<{ key: string; timer: number; repeated: boolean; handled: boolean } | null>(null)
  const [options, setOptions] = useState<Options | null>(null)
  // The tile to focus once the flyout closes. Pinning moves it between sections, which
  // remounts it, so it's found again by key rather than kept as an element.
  const returnTo = useRef<string | null>(null)

  useEffect(() => () => window.clearTimeout(press.current?.timer), [])

  useEffect(() => {
    if (options || !returnTo.current) return
    const tile = bodyRef.current?.querySelector<HTMLElement>(`[data-app-key="${CSS.escape(returnTo.current)}"]`)
    returnTo.current = null
    if (tile) focusElement(tile)
  }, [options, pinned, others])

  const openOptions = (app: LaunchableApp, isPinned: boolean, tile: HTMLElement, how: string) => {
    // The drawer's overlay covers the canvas, as the flyout's will.
    const overlay = tile.closest<HTMLElement>('.modal-overlay')
    const canvas = overlay?.parentElement
    if (!overlay || !canvas) return
    console.info(`[apps] options for ${app.name}, opened by ${how}`)

    // Measured in canvas pixels: the Stage scales the whole page to the screen.
    const canvasBox = overlay.getBoundingClientRect()
    const tileBox = tile.getBoundingClientRect()
    const scale = canvasBox.width / overlay.offsetWidth || 1
    const flyoutWidth = 352
    const flyoutHeight = 260
    const left = Math.min((tileBox.left - canvasBox.left) / scale, overlay.offsetWidth - flyoutWidth - 24)
    const below = (tileBox.bottom - canvasBox.top) / scale + 10
    const position =
      below + flyoutHeight <= overlay.offsetHeight - 24
        ? { left, top: below }
        : { left, bottom: overlay.offsetHeight - (tileBox.top - canvasBox.top) / scale + 10 }

    returnTo.current = app.key
    setOptions({ app, pinned: isPinned, position, canvas })
  }

  const tileProps = (app: LaunchableApp, isPinned: boolean) => ({
    'data-app-key': app.key,
    onClick: () => onLaunch(app),
    onContextMenu: (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault()
      openOptions(app, isPinned, event.currentTarget, 'right-click')
    },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (getRemoteKey(event) !== 'enter') return
      // OK no longer clicks on the way down: a short press launches on release instead,
      // and a hold opens the options.
      event.preventDefault()
      if (event.repeat) {
        if (press.current?.key === app.key) press.current.repeated = true
        return
      }
      window.clearTimeout(press.current?.timer)
      const tile = event.currentTarget
      const current = { key: app.key, repeated: false, handled: false, timer: 0 }
      current.timer = window.setTimeout(() => {
        if (current.handled) return
        current.handled = true
        if (current.repeated || releaseSeen) {
          openOptions(app, isPinned, tile, current.repeated ? 'holding OK (repeats)' : 'holding OK (no release yet)')
        } else {
          onLaunch(app)
        }
      }, holdMs)
      press.current = current
    },
    onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (getRemoteKey(event) !== 'enter') return
      releaseSeen = true
      const current = press.current
      press.current = null
      if (!current || current.key !== app.key || current.handled) return
      current.handled = true
      window.clearTimeout(current.timer)
      onLaunch(app)
    },
  })

  const isEmpty = pinned !== null && others !== null && pinned.length === 0 && others.length === 0

  return (
    <Modal className="launcher" labelledBy="launcher-title" onClose={onClose}>
      <div className="modal-heading">
        <div>
          <span className="eyebrow">YOUR DEVICE</span>
          <h2 id="launcher-title">Apps</h2>
        </div>
        <button className="close-button" type="button" onClick={onClose} aria-label="Close apps">
          <X aria-hidden="true" size={26} />
        </button>
      </div>

      <div className="launcher-body" ref={bodyRef}>
        {isEmpty ? (
          <p className="app-empty">None of the apps roam knows about are installed on this TV.</p>
        ) : (
          <p className="launcher-hint">Hold OK on an app to pin it to your home bar.</p>
        )}

        {pinned && pinned.length > 0 && (
          <>
            <div className="app-divider"><span>On your home bar</span></div>
            <div className="app-grid pinned-app-grid">
              {pinned.map((app, index) => (
                <button
                  className="app-tile is-pinned"
                  data-nav-default={index === 0 ? '' : undefined}
                  key={app.key}
                  type="button"
                  {...tileProps(app, true)}
                >
                  <span className="pin-indicator" title="Pinned">
                    <Pin aria-hidden="true" size={21} strokeWidth={2.5} />
                  </span>
                  <AppIcon app={app} />
                  <span>{app.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {others && others.length > 0 && (
          <>
            <div className="app-divider"><span>All apps</span></div>
            <div className="launcher-scroll">
              <div className="app-grid">
                {others.map((app) => (
                  <button className="app-tile" key={app.key} type="button" {...tileProps(app, false)}>
                    <AppIcon app={app} />
                    <span>{app.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {options &&
          createPortal(
            <AppOptions
              options={options}
              pinsFull={pinsFull}
              onClose={() => setOptions(null)}
              onPin={() => {
                onPin(options.app)
                setOptions(null)
              }}
              onUnpin={() => {
                onUnpin(options.app)
                setOptions(null)
              }}
            />,
            options.canvas,
          )}
      </div>
    </Modal>
  )
}

/** The flyout under a held tile. Back or "Go back" closes it. */
function AppOptions({
  options: { app, pinned, position },
  pinsFull,
  onClose,
  onPin,
  onUnpin,
}: {
  options: Options
  pinsFull: boolean
  onClose: () => void
  onPin: () => void
  onUnpin: () => void
}) {
  return (
    <Modal
      className="app-options"
      layerClassName="app-options-overlay"
      label={`${app.name} options`}
      surfaceStyle={position}
      onClose={onClose}
    >
      <div className="app-options-title">
        <AppIcon app={app} />
        <strong>{app.name}</strong>
      </div>
      {pinned ? (
        <button className="app-option" type="button" data-nav-default="" onClick={onUnpin}>
          <PinOff aria-hidden="true" size={26} /> Unpin from home bar
        </button>
      ) : pinsFull ? (
        <p className="app-options-note">Your home bar is full. Unpin an app to make room.</p>
      ) : (
        <button className="app-option" type="button" data-nav-default="" onClick={onPin}>
          <Pin aria-hidden="true" size={26} /> Pin to home bar
        </button>
      )}
      <button className="app-option" type="button" onClick={onClose}>
        <ArrowLeft aria-hidden="true" size={26} /> Go back
      </button>
    </Modal>
  )
}
