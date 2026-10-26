import { usersTable } from '~~/server/db/schema'

export default defineEventHandler(async (event) => {
  const session = await requireTeacherSession(event)

  const user = await useDrizzle().query.usersTable.findFirst({
    where: eq(usersTable.id, session.id)
  })

  if (!user) {
    throw createError({ statusCode: 404, message: 'User not found' })
  }

  return {
    tts: ttsSettingsFromRow(user)
  }
})
