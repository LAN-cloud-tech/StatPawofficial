import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTheme } from '~/lib/theme'
import { setManualReminder, disableReminder } from '~/lib/db'

interface Props { petId: string; activity: string; currentInterval: number; onClose: () => void; label?: string }

const INTERVALS = [
  { h: 1, label: '1 hour' }, { h: 2, label: '2 hours' }, { h: 4, label: '4 hours' },
  { h: 6, label: '6 hours' }, { h: 8, label: '8 hours' }, { h: 12, label: '12 hours' },
  { h: 24, label: '24 hours' }, { h: 48, label: '2 days' }, { h: 72, label: '3 days' },
  { h: 168, label: '1 week' }, { h: 336, label: '2 weeks' }, { h: 720, label: '1 month' },
]

export function TimerModal({ petId, activity, currentInterval, onClose, label }: Props) {
  const { darkMode } = useTheme()
  const queryClient = useQueryClient()
  const setReminderMut = useMutation({
    mutationFn: (args: { petId: string; activity: string; intervalHours: number; label?: string }) => setManualReminder(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders', petId] })
    },
  })
  const disableReminderMut = useMutation({
    mutationFn: (args: { petId: string; activity: string }) => disableReminder(args.petId, args.activity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders', petId] })
    },
  })
  const [hours, setHours] = useState(currentInterval)
  const [customLabel, setCustomLabel] = useState(label ?? '')
  const [saving, setSaving] = useState(false)

  const bg = darkMode ? 'bg-gray-900' : 'bg-white'
  const text = darkMode ? 'text-gray-100' : 'text-gray-900'
  const muted = darkMode ? 'text-gray-400' : 'text-gray-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className={`relative w-full max-w-sm rounded-2xl p-6 shadow-xl animate-slideUp ${bg} ${text}`} onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-1 text-lg font-bold">⏰ Set Timer</h3>
        <p className={`mb-4 text-sm capitalize ${muted}`}>{activity.replace(/_/g, ' ')} reminder</p>

        <div className="mb-4 grid grid-cols-3 gap-2">
          {INTERVALS.map((i) => (
            <button key={i.h} onClick={() => setHours(i.h)}
              className={`rounded-xl border py-2.5 text-sm font-medium transition-colors ${hours === i.h ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : darkMode ? 'border-gray-700 hover:bg-gray-800' : 'border-gray-200 hover:bg-gray-50'}`}
            >{i.label}</button>
          ))}
        </div>

        <div className="mb-4">
          <label className={`mb-1 block text-xs font-medium ${muted}`}>Custom label (optional)</label>
          <input value={customLabel} onChange={(e) => setCustomLabel(e.target.value)}
            className={`w-full rounded-xl border px-3 py-2 text-sm ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            placeholder="e.g. Morning feeding" />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className={`flex-1 rounded-xl py-2.5 text-sm font-medium ${darkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Cancel</button>
          <button onClick={async () => { setSaving(true); await setReminderMut.mutateAsync({ petId, activity, intervalHours: hours, label: customLabel || undefined }); setSaving(false); onClose(); }}
            className="flex-1 rounded-xl bg-blue-500 py-2.5 text-sm font-bold text-white hover:bg-blue-600">{saving ? 'Saving...' : 'Set Timer'}</button>
          <button onClick={async () => { await disableReminderMut.mutateAsync({ petId, activity }); onClose(); }}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium ${darkMode ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}>Off</button>
        </div>
      </div>
    </div>
  )
}
