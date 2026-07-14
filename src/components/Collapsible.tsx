import { useState, type ReactNode } from 'react'

interface CollapsibleProps {
  title: string
  defaultOpen?: boolean
  children: ReactNode
  darkMode: boolean
  accent?: string
}

export function Collapsible({ title, defaultOpen = false, children, darkMode, accent = 'blue' }: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen)
  const accentText = accent === 'red' ? 'text-red-500' : accent === 'amber' ? 'text-amber-500' : accent === 'emerald' ? 'text-emerald-500' : 'text-blue-500'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'

  return (
    <div className={`rounded-xl overflow-hidden ${darkMode ? 'bg-gray-800/50' : 'bg-white shadow-sm'}`}>
      <button
        onClick={() => setOpen(!open)}
        className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors ${darkMode ? 'hover:bg-gray-700/50' : 'hover:bg-gray-50'}`}
      >
        <span className={`text-sm font-bold ${accentText}`}>{title}</span>
        <svg
          className={`h-4 w-4 flex-none transition-transform duration-200 ${open ? 'rotate-180' : ''} ${muted}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className={`px-4 pb-3 ${darkMode ? 'bg-gray-900/30' : 'bg-gray-50/50'} animate-fadeIn`}>
          {children}
        </div>
      )}
    </div>
  )
}
