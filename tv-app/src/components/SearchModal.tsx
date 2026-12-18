import { ArrowRight, ChevronRight, CornerLeftUp, Folder, HardDrive, Images, Search, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { LaunchableApp } from '../apps'
import type { Event, EventMonth } from '../data'
import { fileKind, indexPlaces, listFolder, useFilePlaces, type Crumb, type FolderEntry, type IndexedEntry } from '../files'
import { pushBackHandler } from '../tv/backStack'
import { getRemoteKey } from '../tv/keys'
import { focusElement } from '../tv/spatial'
import { AppIcon } from './AppIcon'
import { Modal } from './Modal'
import { RemoteTextField } from './RemoteTextField'

type TabId = 'events' | 'apps' | 'files'

const allTabs: Array<{ id: TabId; label: string; placeholder: string; one: string; many: string }> = [
  { id: 'events', label: 'Events', placeholder: 'Search events…', one: 'event', many: 'events' },
  { id: 'apps', label: 'Apps', placeholder: 'Search apps…', one: 'app', many: 'apps' },
  { id: 'files', label: 'Files', placeholder: 'Search files…', one: 'file', many: 'files' },
]

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function ResultText({ title, description }: { title: string; description: string }) {
  return (
    <span className="search-row-text">
      <strong>{title}</strong>
      <span>{description}</span>
    </span>
  )
}

/**
 * One search over what roam knows about: events, apps (including installed ones the
 * curated drawer leaves out) and files. The Apps tab only exists while app shortcuts are
 * on in Display Settings, and is then where search opens.
 */
export function SearchModal({
  apps,
  months,
  showPinnedApps,
  clock,
  onClose,
  onLaunch,
  onSelectEvent,
}: {
  apps: LaunchableApp[] | null
  months: EventMonth[]
  showPinnedApps: boolean
  clock?: ReactNode
  onClose: () => void
  onLaunch: (app: LaunchableApp) => void
  onSelectEvent: (event: Event) => void
}) {
  const tabs = showPinnedApps ? allTabs : allTabs.filter(({ id }) => id !== 'apps')
  const [tab, setTab] = useState<TabId>(showPinnedApps ? 'apps' : 'events')
  const [query, setQuery] = useState('')
  const tabListRef = useRef<HTMLDivElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const current = allTabs.find(({ id }) => id === tab) ?? allTabs[0]

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const matches = (...fields: string[]) => {
    const text = fields.join(' ').toLowerCase()
    return terms.every((term) => text.indexOf(term) !== -1)
  }

  // Apps: matched on the name and on every package id behind the row.
  const appResults = (apps ?? []).filter((app) => matches(app.name, ...app.launchIds))

  // How long the dialog takes to open with every app row drawn, for judging the
  // uncurated list on a TV. Logged once, after the first frame paints.
  const openedAt = useRef(performance.now())
  const appRowCount = useRef(appResults.length)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setTimeout(() => {
        console.info(`[search] opened with ${appRowCount.current} app rows in ${Math.round(performance.now() - openedAt.current)} ms`)
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const eventResults = months
    .flatMap((month) =>
      month.events.map((event) => ({ event, date: `${month.name} ${Number(event.date)}, ${month.year}` })),
    )
    .filter(({ event, date }) => matches(event.title, event.place, event.label, event.description, date))

  // Files: browsed one folder at a time. An empty trail is the list of places.
  const places = useFilePlaces()
  const [trail, setTrail] = useState<Crumb[]>([])
  const [folder, setFolder] = useState<{ path: string; entries: FolderEntry[] } | null>(null)
  const [index, setIndex] = useState<{ entries: IndexedEntry[]; truncated: boolean } | null>(null)
  // Where focus should land once a folder's entries are on screen.
  const pendingFocus = useRef<string | null>(null)
  const openFolder = trail.length > 0 ? trail[trail.length - 1] : null
  const searchingFiles = tab === 'files' && terms.length > 0

  useEffect(() => {
    if (!openFolder) return
    let active = true
    listFolder(openFolder.path).then((entries) => {
      if (active) setFolder({ path: openFolder.path, entries })
    })
    return () => {
      active = false
    }
  }, [openFolder])

  // The search index is built the first time the Files tab is searched, and again only if
  // a drive comes or goes.
  useEffect(() => {
    if (!searchingFiles) return
    let active = true
    indexPlaces(places).then((built) => {
      if (active) setIndex(built)
    })
    return () => {
      active = false
    }
  }, [searchingFiles, places])

  // A drive pulled out while it was open.
  useEffect(() => {
    if (trail.length > 0 && !places.some((place) => place.path === trail[0].path)) {
      if (resultsRef.current?.contains(document.activeElement)) pendingFocus.current = 'first'
      setTrail([])
    }
  }, [places, trail])

  const loadedEntries = openFolder && folder?.path === openFolder.path ? folder.entries : null
  const fileResults = searchingFiles && index ? index.entries.filter((entry) => matches(entry.name, entry.description ?? '')) : []

  // Back steps out of a folder before it closes search.
  const browsingFolder = tab === 'files' && trail.length > 0 && terms.length === 0
  useEffect(() => {
    if (!browsingFolder) return
    // goUp reads only `trail`, which is listed.
    return pushBackHandler(() => goUp())
  }, [browsingFolder, trail])

  const goInto = (next: Crumb[]) => {
    pendingFocus.current = 'first'
    setTrail(next)
  }

  const goUp = () => {
    // Back out to the row of the folder just left, so the way back retraces the way in.
    pendingFocus.current = trail[trail.length - 1]?.path ?? 'first'
    setTrail(trail.slice(0, -1))
  }

  // The row that had focus is gone once the list changes, so place it again.
  useEffect(() => {
    const target = pendingFocus.current
    const list = resultsRef.current
    if (!target || !list) return
    if (trail.length > 0 && !loadedEntries) return
    pendingFocus.current = null
    const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-row]'))
    const row = rows.find((element) => element.dataset.row === target) ?? rows[0]
    if (row) focusElement(row)
  }, [trail, loadedEntries])

  const resultCount =
    tab === 'apps'
      ? appResults.length
      : tab === 'events'
        ? eventResults.length
        : searchingFiles
          ? fileResults.length
          : openFolder
            ? (loadedEntries ?? []).length
            : places.length

  const selectTab = (id: TabId) => {
    setTab(id)
    if (resultsRef.current) resultsRef.current.scrollTop = 0
  }

  const statusLine = () => {
    if (tab !== 'files') return count(resultCount, current.one, current.many)
    if (searchingFiles) {
      if (!index) return 'Searching…'
      return `${count(resultCount, 'file', 'files')}${index.truncated ? ' · searched the first 1,000 items, 4 folders deep' : ''}`
    }
    if (!openFolder) return count(resultCount, 'place', 'places')
    return `${trail.map(({ name }) => name).join(' › ')} · ${loadedEntries ? count(resultCount, 'item', 'items') : 'Loading…'}`
  }

  const emptyState = (title: string, hint: string) => (
    <div className="search-empty">
      <p>{title}</p>
      <p>{hint}</p>
    </div>
  )

  const renderFileRow = (entry: FolderEntry, description: string, crumbs: Crumb[]) => {
    if (entry.isDirectory) {
      return (
        <li key={entry.path}>
          <button
            className="search-row"
            type="button"
            data-row={entry.path}
            onClick={() => {
              setQuery('')
              goInto([...crumbs, { name: entry.name, path: entry.path }])
            }}
          >
            <span className="search-row-badge" aria-hidden="true"><Folder size={28} /></span>
            <ResultText title={entry.name} description={description} />
            <ChevronRight className="search-row-arrow" aria-hidden="true" size={26} />
          </button>
        </li>
      )
    }

    const { icon: Icon } = fileKind(entry.name)
    // Opening files is out of scope: the row is focusable only so the list can scroll.
    return (
      <li key={entry.path}>
        <div className="search-row is-static" tabIndex={0} data-row={entry.path}>
          <span className="search-row-badge" aria-hidden="true"><Icon size={28} /></span>
          <ResultText title={entry.name} description={description} />
        </div>
      </li>
    )
  }

  const renderFiles = () => {
    if (searchingFiles) {
      if (!index) return null
      if (fileResults.length === 0) return emptyState('No matching files', 'Try a different search term.')
      return (
        <ul className="search-list">
          {fileResults.map((entry) =>
            renderFileRow(entry, entry.trail.map(({ name }) => name).join(' › '), entry.trail),
          )}
        </ul>
      )
    }

    if (!openFolder) {
      return (
        <ul className="search-list">
          {places.map((place) => (
            <li key={place.id}>
              <button
                className="search-row"
                type="button"
                data-row={place.path}
                onClick={() => goInto([{ name: place.name, path: place.path }])}
              >
                <span className="search-row-badge" aria-hidden="true">
                  {place.kind === 'roam' ? <Images size={28} /> : <HardDrive size={28} />}
                </span>
                <ResultText
                  title={place.name}
                  description={place.kind === 'roam' ? 'Photos that come with roam' : 'Plugged in to this TV'}
                />
                <ChevronRight className="search-row-arrow" aria-hidden="true" size={26} />
              </button>
            </li>
          ))}
        </ul>
      )
    }

    if (!loadedEntries) return null
    if (loadedEntries.length === 0) return emptyState('This folder is empty', 'Press Back to go up a level.')
    return (
      <ul className="search-list">
        {loadedEntries.map((entry) =>
          renderFileRow(entry, entry.isDirectory ? 'Folder' : entry.description ?? fileKind(entry.name).label, trail),
        )}
      </ul>
    )
  }

  return (
    <Modal className="search-modal" labelledBy="search-title" clock={clock} onClose={onClose}>
      <div className="modal-heading">
        <h2 id="search-title">Search</h2>
        <button className="close-button" type="button" onClick={onClose} aria-label="Close search">
          <X aria-hidden="true" size={26} />
        </button>
      </div>

      <div className="search-field">
        <Search className="search-field-icon" aria-hidden="true" size={28} />
        <label className="sr-only" htmlFor="search-input">Search {current.many}</label>
        <RemoteTextField
          id="search-input"
          value={query}
          maxLength={80}
          placeholder={current.placeholder}
          navDefault
          onChange={setQuery}
        />
        {query && (
          <button
            className="search-clear"
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              // The button is about to disappear; keep focus in the field.
              const input = document.getElementById('search-input')
              if (input) focusElement(input)
            }}
          >
            <X aria-hidden="true" size={28} />
          </button>
        )}
      </div>

      <div
        className={`search-tabs is-${tabs.length}`}
        role="tablist"
        aria-label="Search categories"
        ref={tabListRef}
        onKeyDown={(event) => {
          const key = getRemoteKey(event)
          if (key !== 'left' && key !== 'right') return
          // Left/Right move along the tabs and select as they go; the ends stop there.
          event.preventDefault()
          event.stopPropagation()
          const position = tabs.findIndex(({ id }) => id === tab) + (key === 'right' ? 1 : -1)
          const next = tabs[position]
          if (!next) return
          selectTab(next.id)
          const button = tabListRef.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)
          if (button) focusElement(button)
        }}
      >
        {tabs.map(({ id, label }) => (
          <button
            className="search-tab"
            type="button"
            role="tab"
            id={`search-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="search-panel"
            tabIndex={tab === id ? 0 : -1}
            data-tab={id}
            key={id}
            onClick={() => selectTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="search-status">
        {tab === 'files' && openFolder && !searchingFiles && (
          <button className="search-up" type="button" onClick={goUp}>
            <CornerLeftUp aria-hidden="true" size={20} /> Up
          </button>
        )}
        <p role="status">{statusLine()}</p>
      </div>

      <div className="search-results" id="search-panel" role="tabpanel" aria-labelledby={`search-tab-${tab}`} ref={resultsRef}>
        {tab === 'apps' &&
          (appResults.length === 0 ? (
            emptyState('No matching apps', 'Try a different search term.')
          ) : (
            <ul className="search-list">
              {appResults.map((app) => (
                <li key={app.key}>
                  <button className="search-row" type="button" data-row={app.key} onClick={() => onLaunch(app)}>
                    <AppIcon app={app} />
                    <ResultText title={app.name} description={app.launchIds[0]} />
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'events' &&
          (eventResults.length === 0 ? (
            emptyState('No matching events', 'Try a different search term.')
          ) : (
            <ul className="search-list">
              {eventResults.map(({ event, date }) => (
                <li key={event.id ?? event.title}>
                  <button className="search-row" type="button" onClick={() => onSelectEvent(event)}>
                    <span className="search-row-badge search-date" aria-hidden="true">
                      <strong>{Number(event.date)}</strong>
                      <span>{event.month}</span>
                    </span>
                    <ResultText title={event.title} description={`${date} · ${event.place}`} />
                    <ArrowRight className="search-row-arrow" aria-hidden="true" size={26} />
                  </button>
                </li>
              ))}
            </ul>
          ))}

        {tab === 'files' && renderFiles()}
      </div>
    </Modal>
  )
}
