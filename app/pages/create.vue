<script setup lang="ts">
import {
  NPageHeader,
  NBreadcrumb,
  NBreadcrumbItem,
  NSpace,
  NButton
} from 'naive-ui'

definePageMeta({ middleware: 'teacher' })

import { v4 } from 'uuid'
import { useDialog, useMessage } from 'naive-ui'

const router = useRouter()
const { data } = useAuth()

const dialog = useDialog()
const message = useMessage()

const exercise = reactive<Exercise>({
  id: v4(),
  name: 'Neues Aufgabenbuch',
  topic: 'z.B. Mathe',
  author: data.value?.username || 'Unbekannt',
  questions: [],
  tts: { ...defaultTtsSettings }
})

const { data: settings } = await useFetch<{ tts: TtsSettings }>(
  '/api/settings',
  { headers: useRequestHeaders(['cookie']) }
)
if (settings.value) {
  exercise.tts = { ...settings.value.tts }
}

const saving = ref(false)
const saveExercise = async () => {
  saving.value = true
  try {
    await $fetch('/api/exercises', {
      method: 'POST',
      body: exercise,
      credentials: 'include'
    })
    router.push('/')
  } catch {
    message.error('Aufgabenbuch konnte nicht gespeichert werden')
  } finally {
    saving.value = false
  }
}

const warnLeave = () => {
  dialog.warning(
    confirmDialogOptions({
      title: 'Aufgabenbuch nicht gespeichert',
      content:
        'Möchtest du das Aufgabenbuch verlassen? Deine Eingaben werden nicht gespeichert.',
      positiveText: 'Abbrechen',
      negativeText: 'Ja, verlassen',
      onNegativeClick: () => router.push('/'),
      negativeButtonProps: {
        size: 'large'
      },
      positiveButtonProps: {
        size: 'large'
      }
    })
  )
}
</script>

<template>
  <n-page-header @back="warnLeave">
    <template #title>Aufgabenbuch erstellen</template>
    <template #header>
      <n-breadcrumb>
        <n-breadcrumb-item @click.stop.prevent="warnLeave">
          Aufgabenbücher
        </n-breadcrumb-item>
        <n-breadcrumb-item>{{ exercise.name }}</n-breadcrumb-item>
      </n-breadcrumb>
    </template>
    <template #extra>
      <n-space>
        <n-button type="primary" :loading="saving" @click="saveExercise"
          >Speichern</n-button
        >
      </n-space>
    </template>
  </n-page-header>
  <div class="create-outer">
    <CreateForm :exercise="exercise" />
  </div>
</template>

<style lang="scss" scoped>
.create-outer {
  max-width: 900px;
  width: 100%;
  margin: 0 auto;
  padding: 20px 0;
}
</style>
