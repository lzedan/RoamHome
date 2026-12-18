import type { DeviceApp, DeviceInput, FileEntry, StorageVolume } from './index'

/**
 * Stands in for the device app list in a desktop browser, so `npm run dev` exercises
 * the same code path as the TV.
 *
 * A slice of what a UN55CU7000DXZA (US, Tizen 9) reported with `show: true`, captured
 * 2026-11-02. It keeps some of the set's junk and its duplicate packages, so the
 * catalog's filtering and de-duplication are exercised too, and names as the store writes
 * them ("Spotify - Music and Podcasts").
 *
 * No `iconPath`: a browser has no device icons, which means dev always renders the
 * drawn-logo and wordmark fallbacks. The real `<img>` path can only be exercised on a TV.
 */
export const fixtureApps: DeviceApp[] = [
  { id: 'org.tizen.channel-list', name: 'Channel-list' },
  { id: 'org.volt.apps', name: 'Apps' },
  { id: 'org.tizen.primevideo-dummy', name: 'Prime Video' },
  { id: '4j8Nf2XKwh.basic', name: 'Angel Studios' },
  { id: 'w0wZu3xkQq.GeForceNOW', name: 'GeForce NOW' },
  { id: 'ZmmGjO6VKO.slingtv', name: 'Sling TV' },
  { id: 'org.tizen.netflix-app', name: 'Netflix' },
  { id: 'com.samsung.tv.cobalt-yttv', name: 'YoutubeTV' },
  { id: 'com.samsung.tv.cobalt-app-9224', name: 'App' },
  { id: 'gzcc4LRFBF.Peacock', name: 'Peacock TV' },
  { id: 'XtU8fQk2gN.ESPN', name: 'ESPN' },
  { id: 'HupEmjIB4I.Glance', name: 'Glance' },
  { id: 'org.tizen.primevideo', name: 'Prime Video' },
  { id: 'com.samsung.tv.gallery', name: 'Gallery' },
  { id: 'com.samsung.tv.aria-video', name: 'Apple TV' },
  { id: 'org.tizen.browser', name: 'Internet' },
  { id: '9Ur5IzDKqV.TizenYouTube', name: 'YouTube' },
  { id: 'LBUAQX1exg.Hulu', name: 'Hulu' },
  { id: 'rJeHak5zRg.Spotify', name: 'Spotify - Music and Podcasts' },
  { id: 'MCmYXNxgcu.DisneyPlus', name: 'Disney+' },
  { id: 'com.samsung.tv.cobalt-yt', name: 'Youtube' },
  { id: 'PvWgqxV3Xa.YouTubeTV', name: 'YouTube TV' },
  { id: '3KA0pm7a7V.TubiTV', name: 'Tubi - Free Movies ＆ TV' },
  // From the same set's full list (docs/app-curation-and-icons.md): "The Six", under its
  // package name. A store app outside the catalog, like Angel Studios and Glance above.
  { id: 'jAfAs7yVDX.TheSix', name: 'Samsung GameBreaks' },
]

/** The same set's three HDMI ports. */
export const fixtureInputs: DeviceInput[] = [1, 2, 3].map((number) => ({ key: `hdmi-${number}`, name: `HDMI ${number}`, number }))

/** Ports with a device switched on, as the set reported once with HDMI 3 in use. */
export const fixtureLiveInputs = [3]

/**
 * A guest's USB stick, so the Files tab has something to browse in a desktop browser.
 * Unlike the lists above this is invented, not captured: no drive has been read on the
 * TV yet. The hidden entries are what Mac- and Windows-formatted drives carry, and are
 * there to exercise the filter that drops them.
 */
export const fixtureVolumes: StorageVolume[] = [{ id: 'removable_sda1', name: 'USB drive', path: 'removable_sda1' }]

const usb = 'removable_sda1'
const entry = (folder: string, name: string, isDirectory = false): FileEntry => ({
  name,
  path: `${folder}/${name}`,
  isDirectory,
})

export const fixtureFiles: Record<string, FileEntry[]> = {
  [usb]: [
    entry(usb, '.Trashes', true),
    entry(usb, 'System Volume Information', true),
    entry(usb, 'Photos', true),
    entry(usb, 'Documents', true),
    entry(usb, 'Music', true),
    entry(usb, 'Videos', true),
    entry(usb, 'trip-slides.pptx'),
    entry(usb, '._trip-slides.pptx'),
  ],
  [`${usb}/Photos`]: [
    entry(`${usb}/Photos`, 'Big Sur 2026', true),
    entry(`${usb}/Photos`, 'family-dinner.jpg'),
    entry(`${usb}/Photos`, 'garden-panorama.png'),
    entry(`${usb}/Photos`, 'IMG_2041.HEIC'),
  ],
  [`${usb}/Photos/Big Sur 2026`]: [
    entry(`${usb}/Photos/Big Sur 2026`, 'bixby-bridge.jpg'),
    entry(`${usb}/Photos/Big Sur 2026`, 'mcway-falls.jpg'),
    entry(`${usb}/Photos/Big Sur 2026`, 'pfeiffer-beach.jpg'),
    entry(`${usb}/Photos/Big Sur 2026`, 'sunset-drive.mp4'),
  ],
  [`${usb}/Documents`]: [
    entry(`${usb}/Documents`, 'itinerary.pdf'),
    entry(`${usb}/Documents`, 'packing-list.docx'),
    entry(`${usb}/Documents`, 'restaurant-shortlist.xlsx'),
    entry(`${usb}/Documents`, 'notes.txt'),
  ],
  [`${usb}/Music`]: [
    entry(`${usb}/Music`, 'road-trip-mix.mp3'),
    entry(`${usb}/Music`, 'quiet-morning.m4a'),
  ],
  [`${usb}/Videos`]: [entry(`${usb}/Videos`, 'drone-coastline.mp4')],
}
