<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { api } from '@/api/client'
import { statuses, type CalendarEntry } from '@/api/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLoader } from '@/composables/useLoader'
import { addDays, daysBetween, formatDate } from '@/lib/dates'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{ departmentId: number | '' }>()

const today = useAuthStore().user!.today
const lookAheadDays = 30
const nextCount = 3

const { data, loading, error, reload } = useLoader(async (signal) => {
  const params = { from: today, to: addDays(today, lookAheadDays) }
  return (await api.get<CalendarEntry[]>('/calendar', { params, signal })).data
})
onMounted(reload)
defineExpose({ reload })

const approved = computed(() =>
  (data.value ?? []).filter(
    (entry) =>
      entry.statusId === statuses.approved &&
      (props.departmentId === '' || entry.departmentId === props.departmentId),
  ),
)
const outToday = computed(() => approved.value.filter((entry) => entry.startDate <= today))
const next = computed(() =>
  approved.value.filter((entry) => entry.startDate > today).slice(0, nextCount),
)

const dayOf = (entry: CalendarEntry) => daysBetween(entry.startDate, today) + 1
const startsIn = (entry: CalendarEntry) => {
  const days = daysBetween(today, entry.startDate)
  return days === 1 ? 'tomorrow' : `in ${days} days`
}
</script>

<template>
  <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
  <p v-else-if="!data">Loading...</p>
  <div v-else class="grid gap-4 sm:grid-cols-2" :class="{ 'opacity-60': loading }">
    <Card>
      <CardHeader><CardTitle>Out today</CardTitle></CardHeader>
      <CardContent class="grid gap-3 text-sm">
        <p v-if="!outToday.length" class="text-muted-foreground">Everyone is in.</p>
        <div v-for="entry in outToday" :key="entry.id" class="grid gap-1">
          <div class="flex justify-between">
            <span>{{ entry.userName }}</span>
            <span class="text-muted-foreground">day {{ dayOf(entry) }} of {{ entry.days }}</span>
          </div>
          <div class="h-1.5 rounded bg-muted">
            <div
              class="h-full rounded bg-emerald-500"
              :style="{ width: `${(dayOf(entry) / entry.days) * 100}%` }"
            />
          </div>
        </div>
      </CardContent>
    </Card>
    <Card>
      <CardHeader><CardTitle>Coming up</CardTitle></CardHeader>
      <CardContent class="grid gap-2 text-sm">
        <p v-if="!next.length" class="text-muted-foreground">
          No vacations in the next {{ lookAheadDays }} days.
        </p>
        <div v-for="entry in next" :key="entry.id" class="flex justify-between">
          <span>{{ entry.userName }}, from {{ formatDate(entry.startDate) }}</span>
          <span class="text-muted-foreground">starts {{ startsIn(entry) }}</span>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
