import { useRef, useState } from 'react'
import { getRemoteKey, imeKeyCodes } from '../tv/keys'

/**
 * A text input that a D-pad can pass through. Tizen opens its on-screen keyboard as
 * soon as an editable input gains focus, so the field stays read-only while focus
 * merely lands on it; OK (or a click) starts editing, and the keyboard's Done/Cancel,
 * Back, or moving up/down ends it.
 *
 * `multiline` renders a textarea (for notes). The remote can't type a line break, so it
 * behaves the same way; the extra height is for reading back what was typed.
 */
export function RemoteTextField({
  id,
  value,
  maxLength,
  autoComplete,
  placeholder,
  className,
  required,
  multiline,
  navDefault,
  onChange,
}: {
  id: string
  value: string
  maxLength?: number
  autoComplete?: string
  placeholder?: string
  className?: string
  required?: boolean
  multiline?: boolean
  /** Receives focus first when its layer opens (`data-nav-default`). */
  navDefault?: boolean
  onChange: (value: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null)

  const startEditing = () => {
    const field = fieldRef.current
    if (!field || editing) return
    // Re-focus once writable so the platform keyboard opens for it.
    field.readOnly = false
    field.blur()
    field.focus({ preventScroll: true })
    setEditing(true)
  }

  const props = {
    id,
    ref: fieldRef,
    value,
    maxLength,
    placeholder,
    className,
    required,
    readOnly: !editing,
    'data-editing': editing || undefined,
    'data-nav-default': navDefault ? '' : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    onClick: startEditing,
    onBlur: () => setEditing(false),
    onKeyDown: (event: React.KeyboardEvent) => {
      const key = getRemoteKey(event)

      if (!editing) {
        if (key === 'enter') {
          event.preventDefault()
          startEditing()
        }
        return
      }

      if (key === 'enter' || key === 'back' || event.keyCode === imeKeyCodes.done || event.keyCode === imeKeyCodes.cancel) {
        event.preventDefault()
        event.stopPropagation()
        setEditing(false)
      } else if (key === 'left' || key === 'right') {
        // Moves the caret instead of focus.
        event.stopPropagation()
      } else if (key === 'up' || key === 'down') {
        setEditing(false)
      }
    },
  }

  return multiline ? <textarea {...props} rows={3} /> : <input {...props} type="text" autoComplete={autoComplete} />
}
