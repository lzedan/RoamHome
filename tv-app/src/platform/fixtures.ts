import type { DeviceApp, DeviceInput } from './index'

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
]

/** What the same set reports with a device on HDMI 3. */
export const fixtureInputs: DeviceInput[] = [{ key: 'hdmi-3', name: 'HDMI 3', number: 3 }]
