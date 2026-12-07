<script setup lang="ts">
import { onMounted, onWatcherCleanup, reactive, ref, watch } from 'vue'
import { api, errorMessage } from '@/api/client'
import { statuses, type RequestForm, type Risk, type User, type VacationRequest } from '@/api/types'
import DecisionNote from '@/components/DecisionNote.vue'
import RiskNote from '@/components/RiskNote.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { useLoader } from '@/composables/useLoader'
import { formatDate } from '@/lib/dates'
import { useAuthStore } from '@/stores/auth'

const {
  data: requests,
  loading,
  error,
  reload,
} = useLoader(
  async (signal) => (await api.get<VacationRequest[]>('/requests/mine', { signal })).data,
)
const emptyForm = (): RequestForm => ({
  startDate: '',
  endDate: '',
  reason: '',
  substituteId: null,
})
const form = reactive<RequestForm>(emptyForm())
const editingId = ref<number | null>(null)
const formError = ref('')
const actionError = ref('')
const busy = ref(false)
const colleagues = ref<User[]>([])
const colleaguesError = ref('')
const risk = ref<Risk | null>(null)
const earliestStart = useAuthStore().user!.earliestStart

onMounted(async () => {
  void reload()
  try {
    colleagues.value = (await api.get<User[]>('/users/colleagues')).data
  } catch (e) {
    colleaguesError.value = errorMessage(e)
  }
})

watch(
  () => [form.startDate, form.endDate, form.substituteId],
  async () => {
    risk.value = null
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) return
    const controller = new AbortController()
    onWatcherCleanup(() => controller.abort())
    const params = {
      startDate: form.startDate,
      endDate: form.endDate,
      substituteId: form.substituteId ?? undefined,
    }
    try {
      risk.value = (
        await api.get<Risk>('/requests/risk', { params, signal: controller.signal })
      ).data
    } catch {
      // The preview is a hint only; the submit reports real errors.
    }
  },
)

function resetForm() {
  Object.assign(form, emptyForm())
  editingId.value = null
  formError.value = ''
}

function edit(request: VacationRequest) {
  Object.assign(form, {
    startDate: request.startDate,
    endDate: request.endDate,
    reason: request.reason ?? '',
    substituteId: request.substituteId,
  })
  editingId.value = request.id
  formError.value = ''
}

async function submit() {
  formError.value = ''
  busy.value = true
  try {
    if (editingId.value) await api.put(`/requests/${editingId.value}`, form)
    else await api.post('/requests', form)
    resetForm()
    await reload()
  } catch (e) {
    formError.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}

async function cancel(request: VacationRequest) {
  actionError.value = ''
  busy.value = true
  try {
    await api.post(`/requests/${request.id}/cancel`)
    if (editingId.value === request.id) resetForm()
    await reload()
  } catch (e) {
    actionError.value = errorMessage(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="grid gap-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ editingId ? 'Edit request' : 'New vacation request' }}</CardTitle>
      </CardHeader>
      <CardContent>
        <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="submit">
          <div class="grid content-start gap-2">
            <Label for="start">Start date</Label>
            <Input id="start" v-model="form.startDate" type="date" :min="earliestStart" required />
            <p class="text-xs text-muted-foreground">
              Earliest possible start: {{ formatDate(earliestStart) }}.
            </p>
          </div>
          <div class="grid content-start gap-2">
            <Label for="end">End date</Label>
            <Input
              id="end"
              v-model="form.endDate"
              type="date"
              :min="form.startDate || earliestStart"
              required
            />
          </div>
          <div class="grid gap-2 sm:col-span-2">
            <Label for="substitute">Substitute (optional)</Label>
            <NativeSelect id="substitute" v-model="form.substituteId">
              <NativeSelectOption :value="null">None</NativeSelectOption>
              <NativeSelectOption
                v-for="colleague in colleagues"
                :key="colleague.id"
                :value="colleague.id"
              >
                {{ colleague.name }}
              </NativeSelectOption>
            </NativeSelect>
            <p v-if="colleaguesError" class="text-sm text-destructive">{{ colleaguesError }}</p>
            <RiskNote v-if="risk" :risk="risk" />
          </div>
          <div class="grid gap-2 sm:col-span-2">
            <Label for="reason">Reason (optional)</Label>
            <Textarea id="reason" v-model="form.reason" maxlength="500" />
          </div>
          <p v-if="formError" class="text-sm text-destructive sm:col-span-2">{{ formError }}</p>
          <div class="flex gap-2 sm:col-span-2">
            <Button type="submit" :disabled="busy">{{
              editingId ? 'Save changes' : 'Submit request'
            }}</Button>
            <Button
              v-if="editingId"
              type="button"
              variant="outline"
              :disabled="busy"
              @click="resetForm"
            >
              Cancel editing
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>

    <section class="grid gap-2">
      <h2 class="text-lg font-semibold">My requests</h2>
      <p v-if="actionError" class="text-sm text-destructive">{{ actionError }}</p>
      <p v-if="error" class="text-destructive">{{ error }}</p>
      <template v-if="requests">
        <p v-if="!requests.length" class="text-muted-foreground">No requests yet.</p>
        <Table v-else :class="{ 'opacity-60': loading }">
          <TableHeader>
            <TableRow>
              <TableHead>Dates</TableHead>
              <TableHead>Substitute</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Reason / comment</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="request in requests" :key="request.id">
              <TableCell>
                {{ formatDate(request.startDate) }} - {{ formatDate(request.endDate) }}
              </TableCell>
              <TableCell>{{ request.substituteName }}</TableCell>
              <TableCell>
                <StatusBadge :status-id="request.statusId" />
                <DecisionNote :request="request" />
              </TableCell>
              <TableCell class="whitespace-normal">
                {{ request.reason }}
                <span v-if="request.comment" class="block text-muted-foreground">
                  Comment: {{ request.comment }}
                </span>
              </TableCell>
              <TableCell class="text-right">
                <template v-if="request.statusId === statuses.pending">
                  <Button variant="ghost" size="sm" :disabled="busy" @click="edit(request)">
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" :disabled="busy" @click="cancel(request)">
                    Cancel
                  </Button>
                </template>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </template>
      <p v-else-if="!error">Loading...</p>
    </section>
  </div>
</template>
