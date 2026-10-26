<script setup lang="ts">
import {
  NButton,
  NInputNumber,
  NRadioButton,
  NRadioGroup,
  NSelect,
  NSlider
} from 'naive-ui'

const settings = defineModel<TtsSettings>({ required: true })

const props = defineProps<{
  // Spoken in the preview, defaults to an example question
  sample?: { text: string; additionalText?: string }
}>()

const modelOptions = Object.entries(ttsModels).map(([value, model]) => ({
  value,
  label: model.label
}))

const pauseOptions = Object.entries(ttsPauses).map(([value, pause]) => ({
  value: value as TtsPause,
  label: pause.label
}))

const previewSample = computed(() =>
  props.sample?.text
    ? props.sample
    : {
        text: 'Ist die Sonnenblume ein Frühblüher?',
        additionalText:
          'Drücke den glatten Knopf für ja. Drücke den rauen Knopf für nein.'
      }
)

// Only generated on request, every variant costs a generation
const previewSettings = ref<TtsSettings | null>(null)
const preview = () => {
  previewSettings.value = { ...settings.value }
}
</script>

<template>
  <div class="tts-settings-form">
    <div class="setting">
      <p class="label">Stimme</p>
      <n-select v-model:value="settings.model" :options="modelOptions" />
    </div>

    <div class="setting">
      <p class="label">Sprechgeschwindigkeit</p>
      <div class="speaking-rate">
        <n-slider
          v-model:value="settings.speakingRate"
          :min="ttsSpeakingRateRange.min"
          :max="ttsSpeakingRateRange.max"
          :step="ttsSpeakingRateRange.step"
          :marks="{ [defaultTtsSettings.speakingRate]: 'Standard' }"
        />
        <n-input-number
          :value="settings.speakingRate"
          @update:value="
            (value) =>
              (settings.speakingRate = value ?? defaultTtsSettings.speakingRate)
          "
          :min="ttsSpeakingRateRange.min"
          :max="ttsSpeakingRateRange.max"
          :step="ttsSpeakingRateRange.step"
          :precision="2"
          class="speaking-rate-input"
        />
      </div>
    </div>

    <div class="setting">
      <p class="label">Pause vor dem Hilfetext</p>
      <n-radio-group v-model:value="settings.pause">
        <n-radio-button
          v-for="option in pauseOptions"
          :key="option.value"
          :value="option.value"
          :label="option.label"
        />
      </n-radio-group>
    </div>

    <div class="preview">
      <n-button @click="preview">
        <template #icon>
          <Icon name="material-symbols:volume-up-outline-rounded" />
        </template>
        Probehören
      </n-button>
      <AudioPlayer
        v-if="previewSettings"
        :text="previewSample.text"
        :additional-text="previewSample.additionalText"
        :tts="previewSettings"
        autoplay
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.tts-settings-form {
  display: flex;
  flex-direction: column;
  gap: 20px;

  .setting {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .label {
    font-weight: 500;
    font-size: 0.9rem;
  }

  .speaking-rate {
    display: flex;
    align-items: center;
    gap: 20px;
    // Room for the slider mark label
    padding-bottom: 15px;

    .speaking-rate-input {
      width: 130px;
      flex-shrink: 0;
    }
  }

  .preview {
    display: flex;
    align-items: center;
    gap: 15px;
    flex-wrap: wrap;
  }
}
</style>
