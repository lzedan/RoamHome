import { Monitor } from 'lucide-react'

export type AppLogoName = 'youtube' | 'disney' | 'netflix' | 'spotify' | 'hdmi'

/** `number` is drawn on the HDMI logo's screen. */
export function AppLogo({ name, number }: { name: AppLogoName; number?: number }) {
  if (name === 'youtube') {
    return (
      <svg className="brand-app-logo" viewBox="0 0 48 48" aria-hidden="true">
        <rect x="3" y="10" width="42" height="28" rx="9" fill="#ff0033" />
        <path d="m20 17 12 7-12 7V17Z" fill="white" />
      </svg>
    )
  }

  if (name === 'disney') {
    return (
      <svg className="brand-app-logo brand-app-logo-disney" viewBox="0 0 64 48" aria-hidden="true">
        <path d="M8 17C20 5 42 4 56 15" fill="none" stroke="#8ed7ff" strokeLinecap="round" strokeWidth="2.4" />
        <text x="7" y="32" fill="white" fontFamily="Georgia, serif" fontSize="17" fontStyle="italic" fontWeight="700">Disney</text>
        <path d="M53 21v10M48 26h10" stroke="white" strokeLinecap="round" strokeWidth="2" />
      </svg>
    )
  }

  if (name === 'netflix') {
    return (
      <svg className="brand-app-logo" viewBox="0 0 48 48" aria-hidden="true">
        <path d="M13 7h8v34h-8zM27 7h8v34h-8z" fill="#b20710" />
        <path d="m21 7 14 34h-8L13 7h8Z" fill="#f6121d" />
      </svg>
    )
  }

  if (name === 'spotify') {
    return (
      <svg className="brand-app-logo" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#1ed760" />
        <path d="M13 19c8-2.4 18.2-1.6 25 2" fill="none" stroke="#10241b" strokeLinecap="round" strokeWidth="3.2" />
        <path d="M15 25c7-1.8 15.7-1.1 21.5 1.8" fill="none" stroke="#10241b" strokeLinecap="round" strokeWidth="2.8" />
        <path d="M17 31c5.2-1.2 11.7-.7 16 1.5" fill="none" stroke="#10241b" strokeLinecap="round" strokeWidth="2.5" />
      </svg>
    )
  }

  // Lucide's Monitor, with the input's number drawn in the middle of its screen.
  return (
    <Monitor className="brand-app-logo" aria-hidden="true" strokeWidth={1.5}>
      <text x="12" y="12.6" fill="currentColor" stroke="none" fontFamily="Manrope, sans-serif" fontSize="7.5" fontWeight="700" textAnchor="middle">{number}</text>
    </Monitor>
  )
}
