import { blob } from 'hub:blob'
import {
  defaultTtsSettings,
  parseTtsSettings,
  ttsModels,
  ttsPauses,
  type TtsSettings
} from '~/utils/ttsSettings'
import { exercisesTable } from '~~/server/db/schema'
import { hashString } from '~~/server/utils/hashString'

interface SynthesizeRequest {
  text: string
  // Help text, spoken after the configured pause
  additionalText?: string
  // Uses the speech settings of this exercise
  exerciseId?: string
  // Explicit settings for previews, teachers only
  tts?: unknown
}

// Brackets would be read as markup tags
const stripMarkup = (text: string) => text.replace(/[[\]]/g, '')

export default defineEventHandler(async (event) => {
  const user = await requireUserSession(event)

  const body = await readBody<SynthesizeRequest>(event)

  const cleanedText = body?.text?.trim()
  const additionalText = body?.additionalText?.trim() || undefined

  if (!cleanedText) {
    setResponseStatus(event, 400)
    return {
      error: 'Missing text'
    }
  }

  if (cleanedText.length + (additionalText?.length ?? 0) > 500) {
    setResponseStatus(event, 400)
    return {
      error: 'Text is too long'
    }
  }

  let settings: TtsSettings = defaultTtsSettings

  if (body.tts != null) {
    if (user.role !== 'teacher') {
      throw createError({ statusCode: 403, message: 'Forbidden' })
    }
    const previewSettings = parseTtsSettings(body.tts)
    if (!previewSettings) {
      throw createError({ statusCode: 400, message: 'Invalid speech settings' })
    }
    settings = previewSettings
  } else if (body.exerciseId) {
    const exercise = await useDrizzle().query.exercisesTable.findFirst({
      where: eq(exercisesTable.id, body.exerciseId)
    })
    if (exercise) {
      settings = ttsSettingsFromRow(exercise)
    }
  }

  // The pause only matters with a help text, so other texts share their audio
  const pause = additionalText ? settings.pause : 'none'

  const textHash = await hashString(
    JSON.stringify([
      settings.model,
      settings.speakingRate,
      pause,
      cleanedText,
      additionalText ?? null
    ])
  )
  const fileName = `${textHash}.mp3`

  const existingFile = await blob.get(fileName)

  if (existingFile) {
    return blob.serve(event, fileName)
  }

  // Nitro doesn't populate process.env on Cloudflare, secrets live on the request env
  const apiKey: string | undefined =
    event.context.cloudflare?.env?.GOOGLE_API_KEY ?? process.env.GOOGLE_API_KEY

  // Only generating new audio costs money, cached audio isn't limited
  await enforceRateLimit(event, rateLimitRules.ttsGenerationsPerUser, user.id)

  if (!apiKey) {
    setResponseStatus(event, 500)
    return {
      error: 'Google API key is not set'
    }
  }

  const model = ttsModels[settings.model]
  const pauseTag = ttsPauses[pause].tag

  const input = !additionalText
    ? { text: cleanedText }
    : pauseTag
      ? {
          markup: `${stripMarkup(cleanedText)} ${pauseTag} ${stripMarkup(additionalText)}`
        }
      : { text: `${cleanedText}; ${additionalText}` }

  // The REST API works in Workers, unlike the gRPC based Google Cloud SDK
  const audioResponse = await $fetch<{ audioContent?: string }>(
    'https://texttospeech.googleapis.com/v1/text:synthesize',
    {
      method: 'POST',
      headers: {
        'X-Goog-Api-Key': apiKey
      },
      body: {
        input,
        voice: {
          languageCode: model.languageCode,
          name: model.voiceName
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate: settings.speakingRate
        }
      }
    }
  ).catch((error) => {
    console.error('Speech synthesis failed with status', error?.statusCode)
    return null
  })

  if (!audioResponse?.audioContent) {
    setResponseStatus(event, 500)
    return {
      error: 'Audio content is empty'
    }
  }

  const audioBlob = new Blob([
    Buffer.from(audioResponse.audioContent, 'base64')
  ])

  const uploadedAudio = await blob.put(fileName, audioBlob, {
    customMetadata: {
      originalText: additionalText
        ? `${cleanedText} / ${additionalText}`
        : cleanedText
    }
  })

  if (!uploadedAudio) {
    setResponseStatus(event, 500)
    return {
      error: 'Failed to store audio'
    }
  }

  return blob.serve(event, fileName)
})
