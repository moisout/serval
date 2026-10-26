import {
  defaultTtsSettings,
  parseTtsSettings,
  type TtsSettings
} from '~/utils/ttsSettings'

interface TtsColumns {
  ttsModel: string | null
  ttsSpeakingRate: number | null
  ttsPause: string | null
}

// Missing or no longer supported values fall back to the default
export const ttsSettingsFromRow = (row: TtsColumns): TtsSettings =>
  parseTtsSettings({
    model: row.ttsModel ?? defaultTtsSettings.model,
    speakingRate: row.ttsSpeakingRate ?? defaultTtsSettings.speakingRate,
    pause: row.ttsPause ?? defaultTtsSettings.pause
  }) ?? defaultTtsSettings

export const ttsSettingsToRow = (settings: TtsSettings) => ({
  ttsModel: settings.model,
  ttsSpeakingRate: settings.speakingRate,
  ttsPause: settings.pause
})
