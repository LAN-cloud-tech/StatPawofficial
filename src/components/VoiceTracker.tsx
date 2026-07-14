import { useState } from 'react'
import { useTheme } from '~/lib/theme'

export function TextSizeControl() {
  const { darkMode, textSize, setTextSize } = useTheme()
  const [expanded, setExpanded] = useState(false)

  const sizes = [
    { value: 'sm' as const, label: 'T', desc: 'Small', iconClass: 'text-[10px]' },
    { value: 'md' as const, label: 'T', desc: 'Medium', iconClass: 'text-[12px]' },
    { value: 'lg' as const, label: 'T', desc: 'Large', iconClass: 'text-[14px]' },
  ]

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className={`rounded-lg px-2 py-1 text-[12px] font-bold transition-all ${darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        title="Text size"
      >
        T
      </button>
    )
  }

  return (
    <div className="flex items-center gap-0.5 rounded-lg p-0.5 transition-all">
      {sizes.map((s) => (
        <button
          key={s.value}
          onClick={() => { setTextSize(s.value); setExpanded(false) }}
          className={`rounded-md px-1.5 py-1 font-bold transition-all ${s.iconClass} ${
            textSize === s.value
              ? 'bg-blue-500 text-white shadow-sm scale-110'
              : darkMode
                ? 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
          title={s.desc}
        >
          {s.label}
        </button>
      ))}
      <button
        onClick={() => setExpanded(false)}
        className={`ml-0.5 rounded-md px-1.5 py-1 text-[10px] font-bold transition-all ${darkMode ? 'bg-gray-800 text-gray-400 hover:bg-gray-700' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
        title="Collapse"
      >
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  )
}
