import { featuredLimit, type LaunchableApp } from '../apps'
import { AppIcon } from './AppIcon'
import { Modal } from './Modal'
import { PinIcon } from './icons'

export function AppLauncher({
  apps,
  onClose,
  onLaunch,
}: {
  apps: LaunchableApp[] | null
  onClose: () => void
  onLaunch: (app: LaunchableApp) => void
}) {
  const featured = apps ? apps.slice(0, featuredLimit) : []
  const rest = apps ? apps.slice(featuredLimit) : []

  return (
    <Modal className="launcher" labelledBy="launcher-title" onClose={onClose}>
        <div className="modal-heading">
          <div>
            <span className="eyebrow">YOUR DEVICE</span>
            <h2 id="launcher-title">Apps</h2>
          </div>
          <button className="close-button" type="button" onClick={onClose} aria-label="Close apps">
            <span aria-hidden="true">×</span>
          </button>
        </div>
        {apps && apps.length === 0 && (
          <p className="app-empty">None of the apps roam knows about are installed on this TV.</p>
        )}
        {featured.length > 0 && (
          <div className="app-grid pinned-app-grid">
            {featured.map((app, index) => (
              <button
                className="app-tile is-pinned"
                data-nav-default={index === 0 ? '' : undefined}
                key={app.key}
                onClick={() => onLaunch(app)}
                type="button"
              >
                <span className="pin-indicator" title="Pinned">
                  <PinIcon size={14} />
                </span>
                <AppIcon app={app} />
                <span>{app.name}</span>
              </button>
            ))}
          </div>
        )}
        {rest.length > 0 && (
          <>
            <div className="app-divider"><span>All apps</span></div>
            <div className="app-grid">
              {rest.map((app) => (
                <button className="app-tile" key={app.key} onClick={() => onLaunch(app)} type="button">
                  <AppIcon app={app} />
                  <span>{app.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
    </Modal>
  )
}
