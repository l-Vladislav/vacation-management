<script setup lang="ts">
import type { Risk } from '@/api/types'

defineProps<{ risk: Risk }>()
</script>

<template>
  <span :class="risk.atRisk ? 'text-destructive' : 'text-muted-foreground'" class="text-sm">
    Department: {{ risk.maxOff }} of {{ risk.size }} off{{
      risk.substituteOff ? ', substitute is off' : ''
    }}
    <strong v-if="risk.atRisk"> (at risk)</strong>
  </span>
</template>
