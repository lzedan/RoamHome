import type { AppLogoName } from './components/icons'
import { launchScore } from './launchHistory'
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
 * The apps roam will show, in rough order of US reach, which is also the carousel order
 * until launch history takes over. A TV reports ~250 "visible" packages, almost all of
 * them system services, test tools and preloaded promotions, and nothing on the device
 * says which ones the viewer cares about (`getAppsUsageInfo` throws NotSupportedError on
 * the TV profile). So an app has to be in this list to appear.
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

/** Tiles on the home screen; the rest live behind "More apps". */
export const featuredLimit = 5

/** The launcher is a short list of what matters, not an inventory of the set. */
export const launcherLimit = 20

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

/**
 * Narrows the device's list to catalog apps, one tile each, ordered by how often roam has
 * launched them recently and then by the catalog's popularity order.
 *
 * The connected input used most takes the last spot on the home screen, whatever the apps'
 * ranking, and any others come straight after it. With none connected the apps close up.
 */
export function toLaunchableApps(apps: DeviceApp[], inputs: DeviceInput[], now = Date.now()): LaunchableApp[] {
  const byId = new Map(apps.map((app) => [app.id, app]))
  const byName = new Map(apps.map((app) => [app.name.split(' - ')[0].trim().toLowerCase(), app]))
  const found: { app: LaunchableApp; rank: number; score: number }[] = []

  catalog.forEach((entry, rank) => {
    const matches = entry.ids.map((id) => byId.get(id)).filter((app): app is DeviceApp => Boolean(app))
    if (matches.length === 0) {
      const named = (entry.names ?? []).map((name) => byName.get(name)).find(Boolean)
      if (named) matches.push(named)
    }
    if (matches.length === 0) return

    const iconPath = entry.placeholderIcon ? undefined : matches.map((app) => app.iconPath).find(Boolean)
    found.push({
      app: {
        key: entry.key,
        name: entry.name,
        launchIds: matches.map((app) => app.id),
        color: entry.color,
        logo: entry.logo,
        iconPath,
        glyph: entry.name.charAt(0).toUpperCase(),
      },
      rank,
      score: launchScore(entry.key, now),
    })
  })

  const ranked = found.sort((a, b) => b.score - a.score || a.rank - b.rank).map(({ app }) => app)
  const inputTiles = [...inputs]
    .sort((a, b) => launchScore(b.key, now) - launchScore(a.key, now) || a.number - b.number)
    .map(toInputTile)

  return [...ranked.slice(0, featuredLimit - 1), ...inputTiles, ...ranked.slice(featuredLimit - 1)].slice(
    0,
    launcherLimit,
  )
}
