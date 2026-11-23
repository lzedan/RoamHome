import disneyPlusIcon from '../assets/demo/disney-plus.jpg'
import netflixIcon from '../assets/demo/netflix.jpg'
import spotifyIcon from '../assets/demo/spotify.jpg'
import type { DeviceApp, DeviceInput } from './index'

/**
 * `?demo` on a desktop: a fixed lineup with real icons, for recording a walkthrough. The
 * tizen build compiles the code out (see index.ts).
 *
 * With `demoInputs`, the home screen shows YouTube, Netflix, Disney+, Spotify, HDMI 1; the
 * rest only fill out "More apps".
 */
export const demoApps: DeviceApp[] = [
  { id: '9Ur5IzDKqV.TizenYouTube', name: 'YouTube' },
  { id: 'org.tizen.netflix-app', name: 'Netflix', iconPath: netflixIcon },
  { id: 'MCmYXNxgcu.DisneyPlus', name: 'Disney+', iconPath: disneyPlusIcon },
  { id: 'rJeHak5zRg.Spotify', name: 'Spotify - Music and Podcasts', iconPath: spotifyIcon },
  { id: 'XtU8fQk2gN.ESPN', name: 'ESPN' },
  { id: 'ZmmGjO6VKO.slingtv', name: 'Sling TV' },
  { id: 'w0wZu3xkQq.GeForceNOW', name: 'GeForce NOW' },
  { id: 'org.tizen.browser', name: 'Internet' },
]

export const demoInputs: DeviceInput[] = [{ key: 'hdmi-1', name: 'HDMI 1', number: 1 }]

/**
 * An app's web TV interface standing in for a launch. youtube.com/tv only serves its TV
 * interface to a TV user agent, and it refuses to be framed, so the browser must report
 * one and the whole tab navigates away. Browser Back returns to roam.
 */
export const demoUrls: Record<string, string> = {
  '9Ur5IzDKqV.TizenYouTube': 'https://www.youtube.com/tv',
}
