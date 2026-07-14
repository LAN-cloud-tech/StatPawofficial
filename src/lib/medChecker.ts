export interface InteractionCheck {
  severity: 'safe' | 'caution' | 'danger'
  message: string
  details?: string
}

const KNOWN_INTERACTIONS: Record<string, { interacts: string[]; severity: 'caution' | 'danger'; reason: string }[]> = {
  'metformin': [{ interacts: ['nsaids', 'ibuprofen', 'carprofen', 'meloxicam'], severity: 'caution', reason: 'NSAIDs may reduce renal clearance of metformin, increasing risk of lactic acidosis.' }],
  'furosemide': [{ interacts: ['nsaids', 'ibuprofen', 'carprofen'], severity: 'caution', reason: 'NSAIDs may reduce diuretic effectiveness and increase dehydration risk.' }],
  'phenobarbital': [{ interacts: ['griseofulvin'], severity: 'caution', reason: 'May reduce anticonvulsant effectiveness.' }],
  'prednisone': [{ interacts: ['nsaids', 'ibuprofen', 'carprofen', 'meloxicam'], severity: 'danger', reason: 'Combining corticosteroids with NSAIDs significantly increases risk of GI ulcers and bleeding.' }],
  'prednisolone': [{ interacts: ['nsaids', 'ibuprofen', 'carprofen', 'meloxicam'], severity: 'danger', reason: 'Combining corticosteroids with NSAIDs significantly increases risk of GI ulcers and bleeding.' }],
  'amoxicillin': [{ interacts: ['doxycycline'], severity: 'caution', reason: 'May have antagonistic effects when used together.' }],
  'enrofloxacin': [{ interacts: ['doxycycline', 'sucralfate', 'antacids'], severity: 'caution', reason: 'Divalent cations and sucralfate reduce absorption. Space doses 2 hours apart.' }],
  'methimazole': [{ interacts: ['nsaids'], severity: 'caution', reason: 'May affect thyroid hormone levels and NSAID metabolism.' }],
  'gabapentin': [{ interacts: ['tramadol', 'opioids'], severity: 'caution', reason: 'May increase sedation. Monitor for excessive drowsiness.' }],
  'tramadol': [{ interacts: ['selegiline', 'maoi'], severity: 'danger', reason: 'Risk of serotonin syndrome with MAOIs.' }],
  'apoquel': [{ interacts: ['cyclosporine'], severity: 'caution', reason: 'Immunomodulators combined may increase infection risk.' }],
  'clavamox': [{ interacts: ['doxycycline'], severity: 'caution', reason: 'May have antagonistic effects.' }],
}

export function checkInteractions(currentMeds: string[], newMed: string): InteractionCheck {
  const newMedLower = newMed.toLowerCase().trim()
  if (!newMedLower) return { severity: 'safe', message: 'Enter a medication name to check.' }

  const currentLower = currentMeds.map(m => m.toLowerCase().trim())
  const interactions = KNOWN_INTERACTIONS[newMedLower]

  if (!interactions) {
    const known = Object.keys(KNOWN_INTERACTIONS)
    const partialMatch = known.find(k => newMedLower.includes(k) || k.includes(newMedLower))
    if (partialMatch) {
      const partialInteractions = KNOWN_INTERACTIONS[partialMatch]
      for (const inter of partialInteractions) {
        const conflict = currentLower.find(c => inter.interacts.some(i => c.includes(i) || i.includes(c)))
        if (conflict) {
          return {
            severity: inter.severity,
            message: `${newMed} may interact with one of your current medications.`,
            details: `${inter.reason}\n\nConflicting medication detected. Consult your vet before administering.`,
          }
        }
      }
    }
    return {
      severity: 'safe',
      message: `No known interactions found between ${newMed} and your pet's current medications.`,
      details: 'Note: This checker covers common veterinary medications. Always consult your vet before starting new medications.',
    }
  }

  for (const inter of interactions) {
    const conflict = currentLower.find(c => inter.interacts.some(i => c.includes(i) || i.includes(c)))
    if (conflict) {
      return {
        severity: inter.severity,
        message: inter.severity === 'danger'
          ? `DANGER: ${newMed} has a serious interaction with a current medication!`
          : `CAUTION: ${newMed} may interact with a current medication.`,
        details: `${inter.reason}\n\nConsult your veterinarian before administering ${newMed}.`,
      }
    }
  }

  return {
    severity: 'safe',
    message: `No known interactions found between ${newMed} and your pet's current medications.`,
    details: 'Note: This checker covers common veterinary medications. Always consult your vet before starting new medications.',
  }
}
