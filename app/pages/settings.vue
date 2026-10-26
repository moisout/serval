<script setup lang="ts">
import { NButton, NPageHeader, NSpace, useMessage } from 'naive-ui'

definePageMeta({ middleware: 'teacher' })

useHead({
  title: 'Einstellungen',
  meta: [
    {
      name: 'description',
      content: 'Einstellungen'
    }
  ]
})

const message = useMessage()

const tts = ref<TtsSettings>({ ...defaultTtsSettings })

const { data: settings } = await useFetch<{ tts: TtsSettings }>(
  '/api/settings',
  { headers: useRequestHeaders(['cookie']) }
)
if (settings.value) {
  tts.value = { ...settings.value.tts }
}

const saving = ref(false)
const saveSettings = async () => {
  saving.value = true
  try {
    await $fetch('/api/settings', {
      method: 'PUT',
      body: { tts: tts.value },
      credentials: 'include'
    })
    message.success('Einstellungen gespeichert')
  } catch {
    message.error('Einstellungen konnten nicht gespeichert werden')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <n-page-header>
    <template #title>Einstellungen</template>
    <template #extra>
      <n-space>
        <n-button type="primary" :loading="saving" @click="saveSettings">
          <template #icon>
            <Icon name="material-symbols:save-outline-rounded" />
          </template>
          Speichern
        </n-button>
      </n-space>
    </template>
  </n-page-header>
  <div class="settings">
    <div class="settings-section">
      <p class="section-title">Sprachausgabe</p>
      <p class="section-description">
        Diese Einstellungen werden für neue Aufgabenbücher übernommen. Jedes
        Aufgabenbuch kann sie beim Bearbeiten anpassen.
      </p>
      <TtsSettingsForm v-model="tts" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.settings {
  padding: 20px 0;

  .settings-section {
    border: solid 1px globals.$gray-300;
    border-radius: 10px;
    padding: 20px;
    background-color: globals.$bg-primary;
    display: flex;
    flex-direction: column;
    gap: 10px;

    .section-title {
      font-size: 1.2rem;
      font-weight: 600;
    }

    .section-description {
      color: globals.$gray-600;
      font-size: 0.9rem;
      margin-bottom: 10px;
    }
  }
}
</style>
