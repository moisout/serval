import { Exercise } from '~/utils/Exercise'
import { defaultTtsSettings, parseTtsSettings } from '~/utils/ttsSettings'
import { exercisesTable, questionsTable, usersTable } from '~~/server/db/schema'

export default defineEventHandler(async (event) => {
  const session = await requireTeacherSession(event)

  const body = await readBody<Exercise>(event)

  const drizzle = useDrizzle()

  if (!body) {
    throw createError({ statusCode: 400, message: 'Missing exercise body' })
  }

  // Without settings from the form, the teacher's preferences are used
  let tts = parseTtsSettings(body.tts)
  if (body.tts != null && !tts) {
    throw createError({ statusCode: 400, message: 'Invalid speech settings' })
  }
  if (!tts) {
    const author = await drizzle.query.usersTable.findFirst({
      where: eq(usersTable.id, session.id)
    })
    tts = author ? ttsSettingsFromRow(author) : defaultTtsSettings
  }

  await drizzle.insert(exercisesTable).values({
    authorId: session.id,
    id: body.id,
    name: body.name,
    topic: body.topic,
    ...ttsSettingsToRow(tts)
  })

  const questionsToInsert = body.questions.map((question, index) => ({
    id: question.id,
    order: index,
    exerciseId: body.id,
    question: question.question,
    additionalText: question.additionalText,
    correctAnswer: question.correctAnswer
  }))

  if (questionsToInsert?.length) {
    await drizzle.insert(questionsTable).values(questionsToInsert)
  }

  return body
})
