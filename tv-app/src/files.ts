import {
  File,
  FileImage,
  FileMusic,
  FileSpreadsheet,
  FileText,
  FileVideoCamera,
  Presentation,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { platform, type StorageVolume } from './platform'

/**
 * What the Files tab can browse. A retail Samsung doesn't let a web app see the TV's own
 * storage or Gallery; it can read its own bundled files and plugged-in USB drives. So the
 * "guest screen" file browser has two kinds of place: roam's photos, and a guest's drive.
 */
export type Place = {
  id: string
  name: string
  kind: 'roam' | 'usb'
  path: string
}

export type FolderEntry = {
  name: string
  path: string
  isDirectory: boolean
  /** Shown under the name instead of the file type, e.g. a photo's credit. */
  description?: string
}

/** One step of the breadcrumb: a place, then each folder opened inside it. */
export type Crumb = { name: string; path: string }

const roamRoot = 'roam'

const roamPlace: Place = { id: 'roam', name: 'Roam photos', kind: 'roam', path: roamRoot }

// The photos bundled with roam (src/assets): the background and the event pictures.
const roamPhotos: FolderEntry[] = [
  ['point-reyes.jpg', 'Point Reyes photo by Daniel J. Schwarz'],
  ['golden-gate.jpg', 'The Golden Gate Bridge on a clear California day'],
  ['green-landscape.jpg', 'A green California landscape in soft morning light'],
  ['redwoods.jpg', 'Tall redwood trees in a California forest'],
  ['sf-across-water.jpg', 'San Francisco skyline across the water'],
  ['sf-skyline-day.jpg', 'San Francisco buildings beneath a clear blue sky'],
  ['sf-streetcar.jpg', 'A San Francisco streetcar moving through the city'],
  ['sf-sunset.jpg', 'San Francisco skyline silhouetted at sunset'],
  ['stern-grove.jpg', 'People relaxing together beneath tall California trees'],
].map(([name, description]) => ({ name, path: `${roamRoot}/${name}`, isDirectory: false, description }))

/** Housekeeping that Mac and Windows leave on a drive. */
function isHidden(name: string) {
  return name.charAt(0) === '.' || name === 'System Volume Information' || name === '$RECYCLE.BIN'
}

const byFoldersThenName = (a: FolderEntry, b: FolderEntry) =>
  Number(b.isDirectory) - Number(a.isDirectory) || a.name.localeCompare(b.name, 'en', { numeric: true })

/** A folder's visible entries, folders first. */
export async function listFolder(path: string): Promise<FolderEntry[]> {
  if (path === roamRoot) return roamPhotos
  const entries = await platform.listDirectory(path)
  return entries.filter((entry) => !isHidden(entry.name)).sort(byFoldersThenName)
}

type FileKind = { icon: LucideIcon; label: string }

const kinds: Array<[string[], LucideIcon, string]> = [
  [['jpg', 'jpeg'], FileImage, 'JPEG image'],
  [['png', 'gif', 'webp', 'heic', 'heif', 'bmp', 'tif', 'tiff'], FileImage, 'image'],
  [['mp4', 'mov', 'm4v', 'mkv', 'avi', 'webm', 'ts'], FileVideoCamera, 'video'],
  [['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg'], FileMusic, 'audio'],
  [['pdf'], FileText, 'PDF document'],
  [['doc', 'docx'], FileText, 'Word document'],
  [['txt', 'rtf', 'md'], FileText, 'Text document'],
  [['pages'], FileText, 'Pages document'],
  [['xls', 'xlsx'], FileSpreadsheet, 'Excel spreadsheet'],
  [['csv', 'numbers'], FileSpreadsheet, 'spreadsheet'],
  [['ppt', 'pptx'], Presentation, 'PowerPoint presentation'],
  [['key'], Presentation, 'Keynote presentation'],
]

/** An icon and a short type label ("PNG image", "MP4 video") from the extension alone. */
export function fileKind(name: string): FileKind {
  const dot = name.lastIndexOf('.')
  const extension = dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
  const match = kinds.find(([extensions]) => extensions.indexOf(extension) !== -1)
  if (!match) return { icon: File, label: extension ? `${extension.toUpperCase()} file` : 'File' }

  const [, icon, label] = match
  // Generic labels take the format's name in front: "PNG image", "MOV video".
  return { icon, label: /^[a-z]/.test(label) ? `${extension.toUpperCase()} ${label}` : label }
}

export type IndexedEntry = FolderEntry & {
  /** The folders leading to this entry, from its place down, for the breadcrumb. */
  trail: Crumb[]
}

// A guest's drive can hold thousands of files; search only needs to be useful, not total.
const indexLimit = 1000
const indexDepth = 4

/**
 * Every entry under the places, breadth first, for search. Stops after `indexLimit`
 * entries or `indexDepth` folders down, and says so, so the UI can admit it.
 */
export async function indexPlaces(places: Place[]) {
  const entries: IndexedEntry[] = []
  const queue: Array<{ path: string; trail: Crumb[] }> = places.map((place) => ({
    path: place.path,
    trail: [{ name: place.name, path: place.path }],
  }))
  let truncated = false

  while (queue.length > 0) {
    const folder = queue.shift()!
    for (const entry of await listFolder(folder.path)) {
      if (entries.length >= indexLimit) {
        truncated = true
        return { entries, truncated }
      }
      entries.push({ ...entry, trail: folder.trail })
      if (entry.isDirectory && folder.trail.length < indexDepth) {
        queue.push({ path: entry.path, trail: [...folder.trail, { name: entry.name, path: entry.path }] })
      } else if (entry.isDirectory) {
        truncated = true
      }
    }
  }

  return { entries, truncated }
}

/** Roam's photos, plus each USB drive while it's plugged in. */
export function useFilePlaces(): Place[] {
  const [volumes, setVolumes] = useState<StorageVolume[]>([])

  useEffect(() => platform.watchStorages(setVolumes), [])

  return useMemo(
    () => [roamPlace, ...volumes.map((volume) => ({ id: volume.id, name: volume.name, kind: 'usb' as const, path: volume.path }))],
    [volumes],
  )
}
