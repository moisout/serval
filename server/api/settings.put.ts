import { parseTtsSettings } from '~/utils/ttsSettings'
import { usersTable } from '~~/server/db/schema'

export default defineEventHandler(async (event) => {
  const session = await requireTeacherSession(event)

  const body = await readBody<{ tts?: unknown }>(event)
  const tts = parseTtsSettings(body?.tts)

  if (!tts) {
    throw createError({ statusCode: 400, message: 'Invalid speech settings' })
  }

  await useDrizzle()
    .update(usersTable)
    .set(ttsSettingsToRow(tts))
    .where(eq(usersTable.id, session.id))

  return {
    tts
  }
})
