import type { AppLogoName } from './components/icons'
import { launchScore } from './launchHistory'
import { pinLimit } from './pins'
import type { DeviceApp, DeviceInput } from './platform'

type CatalogEntry = {
  /** Stable key for launch history, independent of which id this set uses. */
  key: string
  name: string
  /**
   * Ids seen on real sets, preferred launch target first. Sets often carry more than one
   * package per app (a stub, a "-dummy", a Cobalt build); all of them collapse into one
   * tile, and the later ones are tried if the first refuses to launch.
   */
  ids: string[]
  /**
   * Lower-cased device names to match when none of the ids are installed, ignoring any
   * " - tagline" the store adds. Ids differ by model and region, names much less, so an
   * app this catalog has never seen an id for can still be recognised.
   */
  names?: string[]
  /** Tile colour behind a drawn logo or wordmark, when the device icon is missing. */
  color: string
  logo?: AppLogoName
  /** The device reports Tizen's default pinwheel rather than the app's real icon. */
  placeholderIcon?: boolean
}

/**
 * The apps the drawer shows, listed in rough order of US reach (the drawer itself sorts by
 * name). A TV reports ~250 "visible" packages, almost all of them system services, test
 * tools and preloaded promotions, and nothing on the device says which ones the viewer
 * cares about (`getAppsUsageInfo` throws NotSupportedError on the TV profile). So an app
 * has to be in this list to appear in the drawer, unless it's a store app the viewer has
 * launched from search.
 *
 * Ids marked "seen" come from a UN55CU7000DXZA (US, Tizen 9). Entries without ids rely
 * on `names` until they turn up on a real set.
 */
const catalog: CatalogEntry[] = [
  // Seen: both packages, neither with a real icon.
  { key: 'youtube', name: 'YouTube', ids: ['9Ur5IzDKqV.TizenYouTube', 'com.samsung.tv.cobalt-yt'], names: ['youtube'], color: 'app-youtube', logo: 'youtube', placeholderIcon: true },
  { key: 'netflix', name: 'Netflix', ids: ['org.tizen.netflix-app'], names: ['netflix'], color: 'app-netflix', logo: 'netflix' },
  // Seen: the real package's icon fails to load, and the "-dummy" has none.
  { key: 'prime-video', name: 'Prime Video', ids: ['org.tizen.primevideo', 'org.tizen.primevideo-dummy'], names: ['prime video', 'amazon prime video'], color: 'app-prime' },
  { key: 'disney-plus', name: 'Disney+', ids: ['MCmYXNxgcu.DisneyPlus'], names: ['disney+'], color: 'app-disney', logo: 'disney' },
  { key: 'hulu', name: 'Hulu', ids: ['LBUAQX1exg.Hulu'], names: ['hulu'], color: 'app-netflix' },
  { key: 'max', name: 'Max', ids: [], names: ['max', 'hbo max'], color: 'app-blue' },
  { key: 'peacock', name: 'Peacock', ids: ['gzcc4LRFBF.Peacock'], names: ['peacock', 'peacock tv'], color: 'app-netflix' },
  { key: 'paramount-plus', name: 'Paramount+', ids: [], names: ['paramount+'], color: 'app-blue' },
  { key: 'apple-tv', name: 'Apple TV', ids: ['com.samsung.tv.aria-video', 'com.samsung.tv.aria-dummy'], names: ['apple tv'], color: 'app-netflix' },
  // Seen: both packages report the pinwheel.
  { key: 'youtube-tv', name: 'YouTube TV', ids: ['PvWgqxV3Xa.YouTubeTV', 'com.samsung.tv.cobalt-yttv'], names: ['youtube tv'], color: 'app-youtube-dark', placeholderIcon: true },
  { key: 'tubi', name: 'Tubi', ids: ['3KA0pm7a7V.TubiTV'], names: ['tubi'], color: 'app-tubi' },
  { key: 'pluto-tv', name: 'Pluto TV', ids: [], names: ['pluto tv'], color: 'app-netflix' },
  { key: 'samsung-tv-plus', name: 'Samsung TV Plus', ids: [], names: ['samsung tv plus'], color: 'app-blue' },
  { key: 'spotify', name: 'Spotify', ids: ['rJeHak5zRg.Spotify'], names: ['spotify'], color: 'app-spotify', logo: 'spotify' },
  { key: 'espn', name: 'ESPN', ids: ['XtU8fQk2gN.ESPN'], names: ['espn'], color: 'app-coral' },
  { key: 'sling-tv', name: 'Sling TV', ids: ['ZmmGjO6VKO.slingtv'], names: ['sling tv'], color: 'app-netflix' },
  { key: 'plex', name: 'Plex', ids: [], names: ['plex'], color: 'app-gold' },
  { key: 'youtube-kids', name: 'YouTube Kids', ids: ['com.samsung.tv.cobalt-ytkids'], names: ['youtube kids'], color: 'app-youtube-red' },
  { key: 'xbox', name: 'Xbox', ids: ['GHI3a0zMSx.XboxGamePass'], names: ['xbox'], color: 'app-spotify' },
  { key: 'geforce-now', name: 'GeForce NOW', ids: ['w0wZu3xkQq.GeForceNOW'], names: ['geforce now'], color: 'app-spotify' },
  { key: 'amazon-luna', name: 'Amazon Luna', ids: ['CmeyUlnhYY.LunaWebApp'], names: ['amazon luna'], color: 'app-slate' },
  { key: 'twitch', name: 'Twitch', ids: [], names: ['twitch'], color: 'app-slate' },
  { key: 'apple-music', name: 'Apple Music', ids: [], names: ['apple music'], color: 'app-coral' },
  { key: 'amazon-music', name: 'Amazon Music', ids: [], names: ['amazon music'], color: 'app-prime' },
  { key: 'pandora', name: 'Pandora', ids: [], names: ['pandora'], color: 'app-blue' },
  { key: 'crunchyroll', name: 'Crunchyroll', ids: [], names: ['crunchyroll'], color: 'app-coral' },
  { key: 'fubo', name: 'Fubo', ids: [], names: ['fubo', 'fubotv'], color: 'app-coral' },
  { key: 'philo', name: 'Philo', ids: [], names: ['philo'], color: 'app-slate' },
  { key: 'amc-plus', name: 'AMC+', ids: ['Ob3XhAVMu6.amcplus'], names: ['amc+'], color: 'app-netflix' },
  { key: 'starz', name: 'Starz', ids: [], names: ['starz'], color: 'app-netflix' },
  { key: 'pbs-kids', name: 'PBS KIDS', ids: ['Rk72oKFsRS.OtterKidsProd'], names: ['pbs kids video', 'pbs kids'], color: 'app-gold' },
  { key: 'xumo-play', name: 'Xumo Play', ids: ['2t99A4Aa7Z.XUMO'], names: ['xumo play'], color: 'app-slate' },
  // Seen: its icon fails to load.
  { key: 'internet', name: 'Internet', ids: ['org.tizen.browser'], names: ['internet'], color: 'app-internet' },
]

/**
 * Icons supplied with roam, for apps whose own TV icon is missing or wrong. A file in
 * `assets/app-icons/` named after a catalog key (`youtube.png`) replaces the device icon.
 */
const bundledIcons: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('./assets/app-icons/*.{png,jpg,jpeg,webp,svg}', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, url]) => [path.replace(/^.*\/|\.[^.]+$/g, ''), url]),
)

export type LaunchableApp = {
  key: string
  name: string
  /** Installed ids for this app, tried in order until one launches. Empty for an input. */
  launchIds: string[]
  /** Set when this is a TV input, which opens in a window instead of launching. */
  input?: DeviceInput
  color: string
  logo?: AppLogoName
  iconPath?: string
  /** Drawn in the small launcher icon when there is no device icon or logo. */
  glyph: string
  /** A system utility search offers but the drawer never takes, so its launches aren't recorded. */
  searchOnly?: boolean
}

function toInputTile(input: DeviceInput): LaunchableApp {
  return {
    key: input.key,
    name: input.name,
    launchIds: [],
    input,
    color: 'app-hdmi',
    logo: 'hdmi',
    glyph: String(input.number),
  }
}

type CatalogMatch = { entry: CatalogEntry; matches: DeviceApp[] }

/** The catalog entries installed on this set, each with the packages that matched it. */
function matchCatalog(apps: DeviceApp[]): CatalogMatch[] {
  const byId = new Map(apps.map((app) => [app.id, app]))
  const byName = new Map(apps.map((app) => [displayName(app).toLowerCase(), app]))
  const found: CatalogMatch[] = []

  catalog.forEach((entry) => {
    const matches = entry.ids.map((id) => byId.get(id)).filter((app): app is DeviceApp => Boolean(app))
    if (matches.length === 0) {
      const named = (entry.names ?? []).map((name) => byName.get(name)).find(Boolean)
      if (named) matches.push(named)
    }
    if (matches.length > 0) found.push({ entry, matches })
  })

  return found
}

/** The device's name without the " - tagline" the store adds ("Spotify - Music and Podcasts"). */
function displayName(app: DeviceApp) {
  return app.name.split(' - ')[0].trim()
}

/** Launch-history key for a package the catalog doesn't cover. */
function deviceKey(id: string) {
  return `device:${id}`
}

/**
 * The drawer's apps, split into the home bar's pinned apps (in pin order) and the rest
 * (by name). The rest are the catalog apps installed on this set, every HDMI port, and
 * any other store app the viewer has launched through search, since a launch shows it's
 * an app they want. Only store apps are taken from search: stale history for system
 * packages, from an earlier unfiltered search, is ignored. Ports are tiles like any app,
 * on the home bar only when pinned.
 *
 * Nothing is ranked by use, so tiles stay where the viewer last saw them. Launch history
 * only decides which store apps have earned a place.
 */
export function arrangeApps(
  apps: DeviceApp[],
  inputs: DeviceInput[],
  pins: string[],
  now = Date.now(),
): { pinned: LaunchableApp[]; others: LaunchableApp[] } {
  const matched = matchCatalog(apps)
  const claimed = new Set(matched.flatMap(({ matches }) => matches.map((app) => app.id)))
  const tiles = [
    ...matched.map(toCatalogTile),
    ...storeApps(apps, claimed).filter((app) => pins.includes(app.key) || launchScore(app.key, now) > 0),
    ...inputs.map(toInputTile),
  ]
  const byKey = new Map(tiles.map((tile) => [tile.key, tile]))

  const pinned: LaunchableApp[] = []
  for (const pin of pins) {
    if (pinned.length === pinLimit) break
    const tile = byKey.get(pin)
    if (tile && !pinned.includes(tile)) pinned.push(tile)
  }

  const others = tiles.filter((tile) => !pinned.includes(tile)).sort((a, b) => a.name.localeCompare(b.name, 'en'))
  return { pinned, others }
}

function toCatalogTile({ entry, matches }: CatalogMatch): LaunchableApp {
  return {
    key: entry.key,
    name: entry.name,
    launchIds: matches.map((app) => app.id),
    color: entry.color,
    logo: entry.logo,
    iconPath:
      bundledIcons[entry.key] ??
      (entry.placeholderIcon ? undefined : matches.map((app) => app.iconPath).find(Boolean)),
    glyph: entry.name.charAt(0).toUpperCase(),
  }
}

function toDeviceTile(app: DeviceApp, searchOnly?: boolean, label?: string): LaunchableApp {
  const name = label ?? displayName(app)
  return {
    key: deviceKey(app.id),
    name,
    launchIds: [app.id],
    color: 'app-slate',
    iconPath: app.iconPath,
    glyph: name.charAt(0).toUpperCase(),
    searchOnly,
  }
}

/**
 * Store apps have ids of the form `<10-character package id>.<Name>`, e.g. `LBUAQX1exg.Hulu`
 * (see docs/app-curation-and-icons.md, "Store-style ids"). System services, overlays and
 * test tools don't, so this is the one cheap filter that holds on any set and in any region.
 * Samsung's own builds of big apps fail it too (Netflix, Prime Video, Apple TV); the catalog
 * covers those.
 */
const storeIdPattern = /^[A-Za-z0-9]{10}\.[\w-]+$/

/** A developer package that passes the store-id test but isn't an app for a viewer. */
const excludedNames = ['tizensandbox']

/**
 * The store apps the catalog doesn't claim, one per name: a set can install one app under
 * several store ids (Workspace does), and the first one listed stands for the rest.
 */
function storeApps(apps: DeviceApp[], claimed: Set<string>): LaunchableApp[] {
  const seen = new Set<string>()
  const found: LaunchableApp[] = []
  for (const app of apps) {
    const name = displayName(app).toLowerCase()
    if (claimed.has(app.id) || !storeIdPattern.test(app.id)) continue
    if (excludedNames.includes(name) || seen.has(name)) continue
    seen.add(name)
    found.push(toDeviceTile(app))
  }
  return found
}

/**
 * System utilities worth finding in search, chosen by the user, with a name to show where
 * the TV's own reads badly. Launching one isn't recorded, so none of them ever moves into
 * the drawer.
 */
const searchOnlyApps: { id: string; label?: string }[] = [
  { id: 'org.tizen.request-support', label: 'Request Support' }, // the TV says "RequestSupport"
  { id: 'com.samsung.tv.knox-browser' }, // Workspace Browser
]

/**
 * Search's app list, broader than the drawer's: every catalog app installed (one row each,
 * whatever the drawer's cap), every other store app, and the search-only utilities. The
 * rest of what the TV reports (overlays, settings panels, test tools) is left out. Sorted
 * by name.
 */
export function toSearchApps(apps: DeviceApp[]): LaunchableApp[] {
  const matched = matchCatalog(apps)
  const claimed = new Set(matched.flatMap(({ matches }) => matches.map((app) => app.id)))
  const utilities = searchOnlyApps.flatMap(({ id, label }) => {
    const app = apps.find((candidate) => candidate.id === id)
    return app ? [toDeviceTile(app, true, label)] : []
  })

  return [...matched.map(toCatalogTile), ...storeApps(apps, claimed), ...utilities].sort((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  )
}
