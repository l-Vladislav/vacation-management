<script setup lang="ts">
import { statuses, type VacationRequest } from '@/api/types'

defineProps<{ request: Pick<VacationRequest, 'statusId' | 'decidedByName'> }>()
</script>

<template>
  <span
    v-if="request.statusId === statuses.approved || request.statusId === statuses.rejected"
    class="block text-xs text-muted-foreground"
  >
    {{ request.decidedByName ? `by ${request.decidedByName}` : 'automatically' }}
  </span>
</template>
