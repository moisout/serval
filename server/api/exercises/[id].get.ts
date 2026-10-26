import { asc } from 'drizzle-orm'
import { exercisesTable, questionsTable, usersTable } from '~~/server/db/schema'

export default defineEventHandler(async (event) => {
  await requireUserSession(event)

  const exerciseId = getRouterParam(event, 'id')

  if (!exerciseId) {
    throw createError({ statusCode: 400, message: 'Missing exercise id' })
  }

  const drizzle = useDrizzle()

  const exercise = await drizzle.query.exercisesTable.findFirst({
    where: eq(exercisesTable.id, exerciseId)
  })

  const exerciseQuestions = await drizzle.query.questionsTable.findMany({
    where: eq(questionsTable.exerciseId, exerciseId),
    orderBy: [asc(questionsTable.order), asc(questionsTable.createdAt)]
  })

  let exerciseAuthor = 'Unbekannt'
  if (exercise?.authorId) {
    const exerciseUser = await drizzle.query.usersTable.findFirst({
      where: eq(usersTable.id, exercise?.authorId)
    })
    exerciseAuthor = exerciseUser?.username ?? 'Unbekannt'
  }

  if (!exercise) {
    setResponseStatus(event, 404)

    return {
      error: 'Exercise not found'
    }
  }

  const { ttsModel, ttsSpeakingRate, ttsPause, ...exerciseFields } = exercise

  return {
    ...exerciseFields,
    tts: ttsSettingsFromRow(exercise),
    questions: exerciseQuestions ?? [],
    author: exerciseAuthor
  }
})
