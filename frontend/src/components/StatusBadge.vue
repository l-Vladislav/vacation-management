<script setup lang="ts">
import { statusNames, statuses, type StatusId } from '@/api/types'
import { Badge } from '@/components/ui/badge'

defineProps<{ statusId: StatusId }>()

const classes: Record<StatusId, string> = {
  [statuses.pending]: 'bg-amber-100 text-amber-900',
  [statuses.approved]: 'bg-emerald-100 text-emerald-900',
  [statuses.rejected]: 'bg-red-100 text-red-900',
  [statuses.cancelled]: 'bg-muted text-muted-foreground',
}
</script>

<template>
  <Badge :class="classes[statusId]" class="capitalize">{{ statusNames[statusId] }}</Badge>
</template>
