<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

const open = defineModel<boolean>('open', { required: true })
defineProps<{ busy?: boolean; error?: string }>()
const emit = defineEmits<{ reject: [comment: string] }>()
const comment = ref('')

watch(open, () => (comment.value = ''))
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Reject request</DialogTitle>
        <DialogDescription>A comment is required to reject.</DialogDescription>
      </DialogHeader>
      <Textarea v-model="comment" maxlength="500" placeholder="Why is it rejected?" />
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <DialogFooter>
        <Button variant="outline" @click="open = false">Back</Button>
        <Button
          variant="destructive"
          :disabled="busy || !comment.trim()"
          @click="emit('reject', comment.trim())"
        >
          Reject
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
