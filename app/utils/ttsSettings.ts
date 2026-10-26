// Speech output settings, shared by the client and the server

export const ttsModels = {
  'chirp3-hd-leda': {
    label: 'Leda (Frauenstimme)',
    languageCode: 'de-DE',
    voiceName: 'de-DE-Chirp3-HD-Leda'
  }
}

// Pause between a question and its help text, as Google markup tags
export const ttsPauses = {
  none: { label: 'Keine', tag: null },
  short: { label: 'Kurz', tag: '[pause short]' },
  medium: { label: 'Mittel', tag: '[pause]' },
  long: { label: 'Lang', tag: '[pause long]' }
}

export type TtsModel = keyof typeof ttsModels
export type TtsPause = keyof typeof ttsPauses

export interface TtsSettings {
  model: TtsModel
  speakingRate: number
  pause: TtsPause
}

export const ttsSpeakingRateRange = { min: 0.25, max: 2, step: 0.05 }

export const defaultTtsSettings: TtsSettings = {
  model: 'chirp3-hd-leda',
  speakingRate: 0.85,
  pause: 'medium'
}

// Returns null for anything that isn't a complete, valid settings object
export const parseTtsSettings = (input: unknown): TtsSettings | null => {
  if (!input || typeof input !== 'object') {
    return null
  }
  const { model, speakingRate, pause } = input as Record<string, unknown>

  if (
    typeof model !== 'string' ||
    !Object.hasOwn(ttsModels, model) ||
    typeof pause !== 'string' ||
    !Object.hasOwn(ttsPauses, pause) ||
    typeof speakingRate !== 'number' ||
    !Number.isFinite(speakingRate) ||
    speakingRate < ttsSpeakingRateRange.min ||
    speakingRate > ttsSpeakingRateRange.max
  ) {
    return null
  }

  return {
    model: model as TtsModel,
    speakingRate: Math.round(speakingRate * 100) / 100,
    pause: pause as TtsPause
  }
}
