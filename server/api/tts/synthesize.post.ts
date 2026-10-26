import { blob } from 'hub:blob'
import { hashString } from '~~/server/utils/hashString'

export default defineEventHandler(async (event) => {
  const user = await requireUserSession(event)

  const { text } = await readBody<{ text: string }>(event)

  const query = getQuery(event)

  const cleanedText = text?.trim()

  if (!cleanedText) {
    setResponseStatus(event, 400)
    return {
      error: 'Missing text'
    }
  }

  if (cleanedText.length > 500) {
    setResponseStatus(event, 400)
    return {
      error: 'Text is too long'
    }
  }

  const textHash = await hashString(cleanedText)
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

  // The REST API works in Workers, unlike the gRPC based Google Cloud SDK
  const audioResponse = await $fetch<{ audioContent?: string }>(
    'https://texttospeech.googleapis.com/v1/text:synthesize',
    {
      method: 'POST',
      headers: {
        'X-Goog-Api-Key': apiKey
      },
      body: {
        input: {
          text: cleanedText
        },
        voice: {
          languageCode: query.lang?.toString() || 'de-DE',
          name: 'de-DE-Chirp3-HD-Leda'
        },
        audioConfig: {
          audioEncoding: 'MP3'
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
      originalText: cleanedText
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
