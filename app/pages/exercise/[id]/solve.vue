<script setup lang="ts">
import { NButton, NSpin } from 'naive-ui'

definePageMeta({
  layout: 'exercise'
})

const route = useRoute()
const router = useRouter()

const headers = useRequestHeaders(['cookie'])
const { data: exercise } = useFetch<Exercise>(
  `/api/exercises/${route.params.id}`,
  {
    headers,
    credentials: 'include'
  }
)
const questionsCount = computed(() => exercise?.value?.questions?.length ?? 0)

const currentScreen = ref(-1)

const yellowButton = () => {
  if (currentScreen.value === -1) {
    currentScreen.value = 0
    playScreenAudio()
  } else if (currentScreen.value < questionsCount.value) {
    playScreenAudio()
  } else {
    router.push(`/exercise/${route.params.id}`)
  }
}

const currentlySpeaking = ref(false)

const correctScreenVisible = ref(false)
const incorrectScreenVisible = ref(false)

const redButton = async () => {
  const currentQuestion = exercise.value?.questions[currentScreen.value]
  if (currentQuestion?.correctAnswer === 'no') {
    correctScreenVisible.value = true
    await playScreenAudio()
    correctScreenVisible.value = false
  } else {
    incorrectScreenVisible.value = true
    await playScreenAudio()
    incorrectScreenVisible.value = false
  }
  storeAnswer('no')
  currentScreen.value++
  await playScreenAudio()
}

const greenButton = async () => {
  const currentQuestion = exercise.value?.questions[currentScreen.value]
  if (currentQuestion?.correctAnswer === 'yes') {
    correctScreenVisible.value = true
    await playScreenAudio()
    correctScreenVisible.value = false
  } else {
    incorrectScreenVisible.value = true
    await playScreenAudio()
    incorrectScreenVisible.value = false
  }
  storeAnswer('yes')
  currentScreen.value++
  await playScreenAudio()
}

const storeAnswer = async (answer: string) => {
  const currentQuestion = exercise.value?.questions[currentScreen.value]
  if (currentQuestion) {
    await $fetch(`/api/exercises/${exercise.value?.id}/answers`, {
      method: 'POST',
      body: {
        answer,
        questionId: currentQuestion.id
      },
      credentials: 'include'
    })
  }
}

const isQuestionScreen = () =>
  currentScreen.value >= 0 && currentScreen.value < questionsCount.value

const onButtonPress = (event: KeyboardEvent) => {
  if (currentlySpeaking.value) {
    return
  }

  if (event.key === 'ArrowLeft') {
    yellowButton()
  } else if (event.key === 'ArrowDown' && isQuestionScreen()) {
    redButton()
  } else if (event.key === 'ArrowUp' && isQuestionScreen()) {
    greenButton()
  }
}

const audioElement = ref<HTMLAudioElement | null>(null)
// New audio takes about a second to generate
const audioLoading = ref(false)

const playScreenAudio = async () => {
  currentlySpeaking.value = true

  let textToPlay = ''
  let additionalText: string | undefined
  if (correctScreenVisible.value) {
    textToPlay = defaultTexts.correct
  } else if (incorrectScreenVisible.value) {
    textToPlay = defaultTexts.incorrect
  } else {
    if (currentScreen.value === -1) {
      textToPlay = defaultTexts.startScreen
    } else if (currentScreen.value < questionsCount.value) {
      const question = exercise.value?.questions[currentScreen.value]
      textToPlay = question?.question ?? ''
      additionalText = question?.additionalText
    } else if (currentScreen.value === questionsCount.value) {
      textToPlay = defaultTexts.endScreen
    }
  }

  // Always release the key lock, otherwise a failed or blocked playback
  // (e.g. autoplay before the first user interaction) disables the arrow keys
  try {
    audioLoading.value = true
    const audioResponse = await $fetch('/api/tts/synthesize', {
      method: 'POST',
      body: {
        text: textToPlay,
        additionalText,
        exerciseId: route.params.id
      }
    }).finally(() => {
      audioLoading.value = false
    })
    const audioError = (audioResponse as any)?.error
    if (!audioResponse || audioError) {
      console.log(audioError || 'Audio not found')
      return
    }
    const audioBlob = new Blob([audioResponse as unknown as string], {
      type: 'audio/mpeg'
    })
    const audioUrl = URL.createObjectURL(audioBlob)
    if (audioElement.value) {
      audioElement.value.pause()
      audioElement.value = null
    }
    await new Promise<void>((resolve) => {
      const audio = new Audio(audioUrl)
      audioElement.value = audio

      const done = () => {
        audio.removeEventListener('ended', done)
        audio.removeEventListener('error', done)
        URL.revokeObjectURL(audioUrl)
        resolve()
      }

      audio.addEventListener('ended', done)
      audio.addEventListener('error', done)
      audio.play().catch((error) => {
        console.log(error)
        done()
      })
    })
  } catch (error) {
    console.log(error)
  } finally {
    currentlySpeaking.value = false
  }
}

onMounted(() => {
  window.addEventListener('keyup', onButtonPress)

  playScreenAudio()
})

onBeforeUnmount(() => {
  window.removeEventListener('keyup', onButtonPress)
  if (audioElement.value) {
    audioElement.value.pause()
    audioElement.value = null
  }
})
</script>

<template>
  <div class="solve" v-if="exercise">
    <div class="audio-loading" v-if="audioLoading">
      <n-spin size="small" />
    </div>
    <div class="status">
      <nuxt-link :to="`/exercise/${route.params.id}`">
        <n-button>
          <template #icon>
            <Icon name="material-symbols:cancel-outline-rounded" />
          </template>
          Übung abbrechen
        </n-button>
      </nuxt-link>
    </div>
    <div
      class="repeat-info"
      v-if="currentScreen > -1 && currentScreen < questionsCount"
    >
      <Icon
        name="material-symbols:radio-button-checked-outline"
        size="50"
        class="push-button"
      />
      <p>Gesprochenes wiederholen</p>
    </div>
    <div
      class="exercise-progress"
      v-if="currentScreen > -1 && currentScreen < questionsCount"
    >
      <p class="exercise-progress-text">
        {{ currentScreen + 1 }} / {{ questionsCount }}
      </p>
    </div>
    <SolveStartScreen v-if="currentScreen === -1" />
    <div class="question-screens" v-else-if="currentScreen < questionsCount">
      <div
        class="question-screen"
        v-for="(question, index) in exercise.questions"
      >
        <SolveQuestionScreen
          v-if="index === currentScreen"
          :question="question"
        />
      </div>
    </div>
    <SolveEndScreen v-else />
    <SolveOverlay v-if="correctScreenVisible" :text="defaultTexts.correct" />
    <SolveOverlay
      v-if="incorrectScreenVisible"
      :text="defaultTexts.incorrect"
    />
  </div>
  <LoadingIndicator v-else />
</template>

<style lang="scss" scoped>
.solve {
  position: relative;
  width: 100%;
  height: 100%;
  background-color: globals.$bg-primary;

  .audio-loading {
    position: fixed;
    z-index: 9999;
    top: 0;
    right: 0;
    margin: 15px;
  }

  .status {
    position: fixed;
    z-index: 9999;
    top: 0;
    left: 0;
    margin: 10px;
  }

  .repeat-info {
    position: fixed;
    z-index: 9999;
    bottom: 0;
    left: 0;
    margin: 10px;
    display: flex;
    align-items: center;
    gap: 10px;

    .push-button {
      color: #eaea00;
    }

    p {
      font-size: 2rem;
      color: globals.$gray-900;
    }
  }

  .exercise-progress {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    display: flex;
    justify-content: center;
    z-index: 999;

    .exercise-progress-text {
      font-size: 3.2rem;
      color: globals.$gray-900;
    }
  }

  .question-screens {
    width: 100%;
    height: 100%;

    .question-screen {
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
    }
  }
}
</style>
