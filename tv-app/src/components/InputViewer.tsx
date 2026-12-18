import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { platform, type DeviceInput, type Rect } from '../platform'
import { getRemoteKey } from '../tv/keys'
import { Modal } from './Modal'

/**
 * The viewer recedes while the input is watched: framed beside an opaque bar, then full
 * screen under a 55% bar, then with the bar gone. Arrows, OK or Back bring the frame back
 * from that last stage without doing anything else.
 */
type Stage = 'framed' | 'full' | 'clear'

// Time spent in each stage before the next one.
const stageMs = 10_000
// The picture's move, and the bar's and edges' CSS transitions.
const moveMs = 700


function between(from: Rect, to: Rect, t: number): Rect {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    width: from.width + (to.width - from.width) * t,
    height: from.height + (to.height - from.height) * t,
  }
}

function toRect(element: HTMLElement): Rect {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left, y: top, width, height }
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

/**
 * A TV input's live picture. The TV draws it behind the page, so the rest of roam goes
 * transparent while this is open (`data-input-open`), and only the bar draws over it.
 */
export function InputViewer({ input, onClose }: { input: DeviceInput; onClose: () => void }) {
  const viewerRef = useRef<HTMLDivElement>(null)
  const pictureRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const [shown, setShown] = useState(false)
  // Whether the port's device is on. Unknown until the set answers, and only shown as off
  // once it has said so, so a working input doesn't flash the message.
  const [live, setLive] = useState<boolean | null>(null)
  const [stage, setStage] = useState<Stage>('framed')
  const stageRef = useRef(stage)
  stageRef.current = stage
  // Where the picture is now, and the move in progress (a newer move abandons an older one).
  const placed = useRef<Rect | null>(null)
  const move = useRef(0)

  useEffect(() => {
    const picture = pictureRef.current
    if (!picture) return
    let active = true
    const root = document.documentElement
    root.dataset.inputOpen = ''

    const show = async () => {
      const rect = placed.current ?? toRect(picture)
      placed.current = rect
      const result = await platform.showInput(input, rect)
      if (!active) return
      // Refused, so there is nothing to look at.
      if (!result) onCloseRef.current()
      else setShown(true)
    }

    // Another app can take the screen while the input is open, e.g. from the Home button.
    const onVisibility = () => {
      if (document.visibilityState === 'visible') show()
      else platform.hideInput()
    }

    show()
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      active = false
      move.current++
      document.removeEventListener('visibilitychange', onVisibility)
      platform.hideInput()
      delete root.dataset.inputOpen
    }
  }, [input])

  useEffect(() => platform.watchInputSignal(input, setLive), [input])

  // A device switched off mid-watch brings the frame and bar back, with the message.
  useEffect(() => {
    if (live === false) setStage('framed')
  }, [live])

  // Each stage hands over to the next after a while; the last one waits for a key. With
  // the device off there's nothing to recede for, so the bar and its message stay.
  useEffect(() => {
    if (!shown || stage === 'clear' || live === false) return
    const timer = window.setTimeout(() => setStage(stage === 'framed' ? 'full' : 'clear'), stageMs)
    return () => window.clearTimeout(timer)
  }, [shown, stage, live])

  // Framed or full screen. The set takes 100–200 ms to place the picture, so the move is
  // a handful of steps. Each aims for where the move should be when that call lands, and
  // the steps are linear, because easing would bunch most of the distance into one.
  const isFramed = stage === 'framed'
  useEffect(() => {
    const viewer = viewerRef.current
    const picture = pictureRef.current
    if (!shown || !viewer || !picture || !placed.current) return

    const from = placed.current
    const to = toRect(isFramed ? picture : viewer)
    const current = ++move.current
    if (from.x === to.x && from.y === to.y && from.width === to.width && from.height === to.height) return
    const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let callMs = 120

    const step = async () => {
      for (;;) {
        const sent = performance.now()
        const t = instant ? 1 : Math.min(1, (sent - start + callMs) / moveMs)
        const rect = between(from, to, t)
        placed.current = rect
        // At least a frame per step, in case the platform answers at once.
        await Promise.all([platform.moveInput(rect), nextFrame()])
        callMs = performance.now() - sent
        if (current !== move.current || t === 1) return
      }
    }
    step()
  }, [shown, isFramed])

  // Once the bar has gone, the first press only brings it back. Repeats of that press
  // are swallowed too, so holding Back can't wake the viewer and then close it.
  useEffect(() => {
    let wakingKey: string | null = null

    const onKey = (event: KeyboardEvent) => {
      if (!getRemoteKey(event)) return
      const waking = stageRef.current === 'clear' && event.type === 'keydown' && !event.repeat
      if (waking) wakingKey = event.key
      else if (event.key !== wakingKey) return

      event.preventDefault()
      event.stopImmediatePropagation()
      if (waking) setStage('framed')
      if (event.type === 'keyup') wakingKey = null
    }

    window.addEventListener('keydown', onKey, true)
    window.addEventListener('keyup', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('keyup', onKey, true)
    }
  }, [])

  return (
    <Modal
      className={`input-viewer is-${stage}`}
      layerClassName="input-layer"
      labelledBy="input-viewer-title"
      onClose={onClose}
    >
      <div className="input-stage" ref={viewerRef}>
        {platform.name === 'browser' && <div className="input-stand-in" aria-hidden="true" />}
        <div className="input-picture" ref={pictureRef} />
        {live === false && (
          <div className="input-waiting" role="status">
            <p className="input-waiting-title">Waiting for {input.name}</p>
            <p>If a device is plugged in, turn it on and its picture will appear.</p>
          </div>
        )}
        <div className="input-bar">
          <button
            className="close-button"
            data-nav-default=""
            type="button"
            onClick={onClose}
            aria-label={`Close ${input.name}`}
          >
            <X aria-hidden="true" size={26} />
          </button>
          <h2 className="input-name" id="input-viewer-title">{input.name}</h2>
        </div>
      </div>
    </Modal>
  )
}
