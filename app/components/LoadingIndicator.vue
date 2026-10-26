<script setup lang="ts">
import { NSpin } from 'naive-ui'
</script>

<template>
  <div class="loading-indicator" role="status" aria-label="Wird geladen">
    <n-spin size="medium" />
  </div>
</template>

<style lang="scss" scoped>
.loading-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 0;
  width: 100%;
  height: 100%;
}
</style>
