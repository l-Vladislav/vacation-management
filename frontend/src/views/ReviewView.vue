<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api, errorMessage } from '@/api/client'
import {
  statusNames,
  statuses,
  type Page,
  type StatusId,
  type User,
  type VacationRequest,
} from '@/api/types'
import DecisionNote from '@/components/DecisionNote.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import RiskNote from '@/components/RiskNote.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useLoader } from '@/composables/useLoader'
import { formatDate } from '@/lib/dates'
import { useAuthStore } from '@/stores/auth'
import { usePendingStore } from '@/stores/pending'

const filter = reactive({ statusId: '' as StatusId | '', userId: '' as number | '', page: 1 })
const users = ref<User[]>([])
const usersError = ref('')
const actionError = ref('')
const busy = ref(false)
const pending = usePendingStore()
const today = useAuthStore().user!.today
const rejecting = ref<VacationRequest | null>(null)
const rejectOpen = computed({
  get: () => rejecting.value !== null,
  set: (open) => {
    if (open) return
    rejecting.value = null
    actionError.value = ''
  },
})

const {
  data: page,
  loading,
  error,
  reload,
} = useLoader(async (signal) => {
  const params = {
    statusId: filter.statusId || undefined,
    userId: filter.userId || undefined,
    page: filter.page,
  }
  return (await api.get<Page<VacationRequest>>('/requests', { params, signal })).data
})
const pageCount = computed(() =>
  Math.max(1, Math.ceil((page.value?.total ?? 0) / (page.value?.pageSize ?? 1))),
)

onMounted(async () => {
  void reload()
  try {
    users.value = (await api.get<User[]>('/users/requesters')).data
  } catch (e) {
    usersError.value = errorMessage(e)
  }
})
watch([() => filter.statusId, () => filter.userId], () => {
  if (filter.page !== 1) filter.page = 1
  else void reload()
})
watch(() => filter.page, reload)
watch(pageCount, (count) => {
  if (filter.page > count) filter.page = count
})

function startReject(request: VacationRequest) {
  actionError.value = ''
  rejecting.value = request
}

async function decide(request: VacationRequest, action: 'approve' | 'reject', comment?: string) {
  actionError.value = ''
  busy.value = true
  try {
    await api.post(`/requests/${request.id}/${action}`, { comment })
  } catch (e) {
    actionError.value = errorMessage(e)
  } finally {
    busy.value = false
  }
  await Promise.all([reload(), pending.refresh()])
  const current = page.value?.items.find((item) => item.id === request.id)
  if (current?.statusId !== statuses.pending) rejecting.value = null
}
</script>

<template>
  <section class="grid gap-4">
    <h1 class="text-xl font-semibold">Review</h1>
    <div class="flex flex-wrap gap-4">
      <label class="grid gap-1 text-sm">
        Status
        <NativeSelect v-model="filter.statusId">
          <NativeSelectOption value="">All</NativeSelectOption>
          <NativeSelectOption
            v-for="statusId in Object.values(statuses)"
            :key="statusId"
            :value="statusId"
            class="capitalize"
          >
            {{ statusNames[statusId] }}
          </NativeSelectOption>
        </NativeSelect>
      </label>
      <label class="grid gap-1 text-sm">
        Employee
        <NativeSelect v-model="filter.userId">
          <NativeSelectOption value="">All</NativeSelectOption>
          <NativeSelectOption v-for="user in users" :key="user.id" :value="user.id">
            {{ user.name }}
          </NativeSelectOption>
        </NativeSelect>
      </label>
    </div>

    <p v-if="usersError" class="text-sm text-destructive">{{ usersError }}</p>
    <p v-if="actionError && !rejecting" class="text-sm text-destructive">{{ actionError }}</p>
    <p v-if="error" class="text-destructive">{{ error }}</p>
    <template v-if="page">
      <p v-if="!page.items.length" class="text-muted-foreground">No requests found.</p>
      <Table v-else :class="{ 'opacity-60': loading }">
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Dates</TableHead>
            <TableHead>Substitute</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Reason / comment</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="request in page.items" :key="request.id">
            <TableCell>{{ request.userName }}</TableCell>
            <TableCell>
              {{ formatDate(request.startDate) }} - {{ formatDate(request.endDate) }}
            </TableCell>
            <TableCell>{{ request.substituteName }}</TableCell>
            <TableCell>
              <StatusBadge :status-id="request.statusId" />
              <DecisionNote :request="request" />
              <RiskNote v-if="request.risk" :risk="request.risk" class="block" />
            </TableCell>
            <TableCell class="whitespace-normal">
              {{ request.reason }}
              <span v-if="request.comment" class="block text-muted-foreground">
                Comment: {{ request.comment }}
              </span>
            </TableCell>
            <TableCell class="text-right">
              <template v-if="request.statusId === statuses.pending">
                <Button
                  v-if="request.startDate > today"
                  size="sm"
                  class="mr-2"
                  :disabled="busy"
                  @click="decide(request, 'approve')"
                >
                  Approve
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  :disabled="busy"
                  @click="startReject(request)"
                >
                  Reject
                </Button>
              </template>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <div v-if="page.items.length" class="flex items-center gap-2">
        <Button variant="outline" size="sm" :disabled="filter.page <= 1" @click="filter.page--">
          Previous
        </Button>
        <span class="text-sm">Page {{ filter.page }} of {{ pageCount }}</span>
        <Button
          variant="outline"
          size="sm"
          :disabled="filter.page >= pageCount"
          @click="filter.page++"
        >
          Next
        </Button>
      </div>
    </template>
    <p v-else-if="!error">Loading...</p>

    <RejectDialog
      v-model:open="rejectOpen"
      :busy="busy"
      :error="actionError"
      @reject="(comment) => rejecting && decide(rejecting, 'reject', comment)"
    />
  </section>
</template>
