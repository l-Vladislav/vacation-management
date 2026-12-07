<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import { api, errorMessage } from '@/api/client'
import { roles, statuses, type CalendarEntry, type Department, type StatusId } from '@/api/types'
import OutTodayAndNext from '@/components/OutTodayAndNext.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import RiskNote from '@/components/RiskNote.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useLoader } from '@/composables/useLoader'
import { addDays, addMonths, formatDate, monthWeeks, weekDays } from '@/lib/dates'
import { useAuthStore } from '@/stores/auth'
import { usePendingStore } from '@/stores/pending'

const auth = useAuthStore()
const pending = usePendingStore()
const today = auth.user!.today
const isValidator = auth.user!.roleId === roles.validator
const anchor = ref(today)
const view = ref<'month' | 'week'>('month')
const selected = ref<CalendarEntry | null>(null)
const rejectOpen = ref(false)
const actionError = ref('')
const busy = ref(false)
const departments = ref<Department[]>([])
const departmentId = ref<number | ''>('')
const departmentsError = ref('')
const outTodayAndNext = useTemplateRef('outTodayAndNext')

const weeks = computed(() =>
  view.value === 'month' ? monthWeeks(anchor.value) : [weekDays(anchor.value)],
)
const title = computed(() => {
  if (view.value === 'week') {
    const days = weeks.value[0]!
    return `${formatDate(days[0]!)} - ${formatDate(days[6]!)}`
  }
  const month = { month: 'long', year: 'numeric', timeZone: 'UTC' } as const
  return new Date(anchor.value).toLocaleDateString('en-GB', month)
})
const isOtherMonth = (day: string) =>
  view.value === 'month' && day.slice(0, 7) !== anchor.value.slice(0, 7)
const detailsOpen = computed({
  get: () => selected.value !== null,
  set: (open) => {
    if (open) return
    selected.value = null
    actionError.value = ''
  },
})

const { data, loading, error, reload } = useLoader(async (signal) => {
  const days = weeks.value.flat()
  const params = { from: days[0], to: days[days.length - 1] }
  return (await api.get<CalendarEntry[]>('/calendar', { params, signal })).data
})
watch(weeks, reload, { immediate: true })

onMounted(async () => {
  try {
    departments.value = (await api.get<Department[]>('/departments')).data
  } catch (e) {
    departmentsError.value = errorMessage(e)
  }
})

const approvedClass = 'bg-emerald-100 text-emerald-900'
const pendingClass = 'bg-amber-100 text-amber-900'
const entryClass = (statusId: StatusId) =>
  statusId === statuses.approved ? approvedClass : pendingClass

const shown = computed(() =>
  (data.value ?? []).filter(
    (request) => departmentId.value === '' || request.departmentId === departmentId.value,
  ),
)
const onDay = (day: string) =>
  shown.value.filter((request) => request.startDate <= day && day <= request.endDate)

function shift(delta: number) {
  anchor.value =
    view.value === 'month' ? addMonths(anchor.value, delta) : addDays(anchor.value, 7 * delta)
}

function startReject() {
  actionError.value = ''
  rejectOpen.value = true
}

async function decide(request: CalendarEntry, action: 'approve' | 'reject', comment?: string) {
  actionError.value = ''
  busy.value = true
  try {
    await api.post(`/requests/${request.id}/${action}`, { comment })
    rejectOpen.value = false
    selected.value = null
  } catch (e) {
    actionError.value = errorMessage(e)
  } finally {
    busy.value = false
  }
  await Promise.all([reload(), outTodayAndNext.value?.reload(), pending.refresh()])
  if (selected.value) selected.value = data.value?.find((entry) => entry.id === request.id) ?? null
  if (selected.value?.statusId !== statuses.pending) rejectOpen.value = false
}
</script>

<template>
  <section class="grid gap-4">
    <div class="flex items-center gap-2">
      <h1 class="mr-auto text-xl font-semibold">Team calendar: {{ title }}</h1>
      <NativeSelect v-model="departmentId" aria-label="Department">
        <NativeSelectOption value="">All departments</NativeSelectOption>
        <NativeSelectOption
          v-for="department in departments"
          :key="department.id"
          :value="department.id"
        >
          {{ department.name }}
        </NativeSelectOption>
      </NativeSelect>
      <NativeSelect v-model="view" aria-label="View">
        <NativeSelectOption value="month">Month</NativeSelectOption>
        <NativeSelectOption value="week">Week</NativeSelectOption>
      </NativeSelect>
      <Button variant="outline" size="sm" @click="shift(-1)">Previous</Button>
      <Button variant="outline" size="sm" @click="anchor = today">Today</Button>
      <Button variant="outline" size="sm" @click="shift(1)">Next</Button>
    </div>
    <p v-if="departmentsError" class="text-sm text-destructive">{{ departmentsError }}</p>
    <OutTodayAndNext ref="outTodayAndNext" :department-id="departmentId" />
    <div class="flex gap-2 text-sm">
      <span class="rounded px-2" :class="approvedClass">Approved</span>
      <span class="rounded px-2" :class="pendingClass">Pending</span>
    </div>

    <p v-if="actionError && !selected && !rejectOpen" class="text-sm text-destructive">
      {{ actionError }}
    </p>
    <p v-if="error" class="text-destructive">{{ error }}</p>
    <p v-else-if="!data">Loading...</p>
    <div
      v-else
      class="grid grid-cols-7 border-t border-l text-sm"
      :class="{ 'opacity-60': loading }"
    >
      <div
        v-for="name in ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']"
        :key="name"
        class="border-r border-b bg-muted p-1 text-center font-medium"
      >
        {{ name }}
      </div>
      <template v-for="week in weeks" :key="week[0]">
        <div
          v-for="day in week"
          :key="day"
          class="border-r border-b p-1"
          :class="[
            view === 'week' ? 'min-h-48' : 'min-h-24',
            { 'text-muted-foreground': isOtherMonth(day) },
          ]"
        >
          <span
            class="inline-block size-6 rounded-full text-center leading-6"
            :class="{ 'bg-primary text-primary-foreground': day === today }"
          >
            {{ Number(day.slice(8)) }}
          </span>
          <button
            v-for="request in onDay(day)"
            :key="request.id"
            class="mt-1 block w-full truncate rounded px-1 text-left text-xs"
            :class="entryClass(request.statusId)"
            @click="selected = request"
          >
            {{ request.userName }}
          </button>
        </div>
      </template>
    </div>
    <p v-if="data && !shown.length && !error" class="text-muted-foreground">
      Nobody{{ departmentId === '' ? '' : ' in this department' }} is on vacation this {{ view }}.
    </p>

    <Dialog v-model:open="detailsOpen">
      <DialogContent v-if="selected">
        <DialogHeader>
          <DialogTitle>{{ selected.userName }}</DialogTitle>
          <DialogDescription>Vacation request</DialogDescription>
        </DialogHeader>
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt>Dates</dt>
          <dd>{{ formatDate(selected.startDate) }} - {{ formatDate(selected.endDate) }}</dd>
          <dt>Days</dt>
          <dd>{{ selected.days }}</dd>
          <template v-if="selected.substituteName">
            <dt>Substitute</dt>
            <dd>{{ selected.substituteName }}</dd>
          </template>
          <dt>Status</dt>
          <dd><StatusBadge :status-id="selected.statusId" /></dd>
        </dl>
        <RiskNote v-if="selected.risk" :risk="selected.risk" />
        <p v-if="actionError && !rejectOpen" class="text-sm text-destructive">{{ actionError }}</p>
        <DialogFooter v-if="isValidator && selected.statusId === statuses.pending">
          <Button variant="destructive" :disabled="busy" @click="startReject">Reject</Button>
          <Button
            v-if="selected.startDate > today"
            :disabled="busy"
            @click="decide(selected, 'approve')"
          >
            Approve
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <RejectDialog
      v-model:open="rejectOpen"
      :busy="busy"
      :error="actionError"
      @reject="(comment) => selected && decide(selected, 'reject', comment)"
    />
  </section>
</template>
