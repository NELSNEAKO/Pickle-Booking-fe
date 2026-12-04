<script setup>
import { computed, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import StatusBadge from '@/components/StatusBadge.vue';
import { useAdminStore } from '@/stores/admin';
import { bookingTimeRange, dateTime, formatPhone, longDate, peso } from '@/utils/format';

const props = defineProps({ booking: { type: Object, required: true } });
const emit = defineEmits(['updated']);
const admin = useAdminStore();

const busy = ref(false);
const error = ref('');
const reasonFor = ref(null); // 'reject' | 'cancel'
const reason = ref('');
const payMethod = ref('CASH');

const b = computed(() => props.booking);
const started = computed(() => new Date(b.value.startAt) <= new Date());
const canPay = computed(() => ['CONFIRMED', 'COMPLETED'].includes(b.value.status) && !b.value.paidAt);

async function run(fn) {
  busy.value = true;
  error.value = '';
  try {
    const { booking } = await fn();
    emit('updated', booking);
    reasonFor.value = null;
    reason.value = '';
    admin.refreshPending();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

function submitReason() {
  const id = b.value.id;
  if (reasonFor.value === 'reject') run(() => adminApi.reject(id, reason.value));
  else run(() => adminApi.cancel(id, reason.value));
}

function confirmNoShow() {
  if (confirm(`Mark ${b.value.user.name || 'this player'} as a no-show? This adds a strike to their account.`)) {
    run(() => adminApi.noShow(b.value.id));
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="font-mono text-xl font-bold tracking-wider text-brand-800">{{ b.referenceNo }}</p>
        <p class="text-sm text-stone-600">Booked {{ dateTime(b.createdAt) }}</p>
      </div>
      <StatusBadge :status="b.status" />
    </div>

    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      <dt class="text-stone-500">Player</dt>
      <dd class="font-semibold">
        {{ b.user.name || '(no name)' }}
        <a :href="`tel:${b.user.phone}`" class="ml-1 font-normal text-brand-700 underline">{{ formatPhone(b.user.phone) }}</a>
        <span v-if="b.user.noShowCount" class="ml-1 rounded bg-red-100 px-1.5 text-xs font-semibold text-red-700">
          {{ b.user.noShowCount }} no-show{{ b.user.noShowCount > 1 ? 's' : '' }}
        </span>
        <span v-if="b.user.isBookingBlocked" class="ml-1 rounded bg-stone-800 px-1.5 text-xs font-semibold text-white">Blocked</span>
      </dd>
      <dt class="text-stone-500">Court</dt>
      <dd class="font-semibold">{{ b.court.name }}</dd>
      <dt class="text-stone-500">When</dt>
      <dd class="font-semibold">{{ longDate(b.startAt) }}, {{ bookingTimeRange(b) }}</dd>
      <dt class="text-stone-500">Amount</dt>
      <dd class="font-semibold">
        {{ peso(b.totalCentavos) }}
        <span v-if="b.paidAt" class="ml-1 text-xs font-semibold text-brand-700">✓ Paid ({{ b.paidMethod }}) {{ dateTime(b.paidAt) }}</span>
        <span v-else-if="['CONFIRMED', 'COMPLETED'].includes(b.status)" class="ml-1 text-xs font-semibold text-amber-700">Unpaid</span>
      </dd>
      <template v-if="b.rejectReason">
        <dt class="text-stone-500">Rejected</dt><dd>{{ b.rejectReason }}</dd>
      </template>
      <template v-if="b.cancelReason">
        <dt class="text-stone-500">Cancelled</dt><dd>{{ b.cancelReason }}</dd>
      </template>
      <template v-if="b.checkedInAt">
        <dt class="text-stone-500">Checked in</dt><dd>{{ dateTime(b.checkedInAt) }}</dd>
      </template>
    </dl>

    <p v-if="error" class="error-box">{{ error }}</p>

    <!-- Reason form for reject / cancel -->
    <form v-if="reasonFor" class="space-y-2 rounded-xl bg-stone-100 p-3" @submit.prevent="submitReason">
      <label class="label">
        {{ reasonFor === 'reject' ? 'Reason for rejecting (sent to the player by SMS)' : 'Reason for cancelling' }}
      </label>
      <input v-model="reason" class="input" placeholder="e.g. Court reserved for a private event" autofocus />
      <div class="flex gap-2">
        <button type="button" class="btn-secondary flex-1" @click="reasonFor = null">Back</button>
        <button type="submit" class="btn-danger flex-1" :disabled="busy || reason.trim().length < 2">
          {{ reasonFor === 'reject' ? 'Reject booking' : 'Cancel booking' }}
        </button>
      </div>
    </form>

    <div v-else class="space-y-2">
      <div v-if="b.status === 'PENDING_APPROVAL'" class="flex gap-2">
        <button class="btn-secondary flex-1" :disabled="busy" @click="reasonFor = 'reject'">Reject</button>
        <button class="btn-primary flex-1" :disabled="busy" @click="run(() => adminApi.approve(b.id))">Approve</button>
      </div>

      <div v-if="canPay" class="flex gap-2">
        <select v-model="payMethod" class="input w-auto">
          <option value="CASH">Cash</option>
          <option value="GCASH">GCash</option>
          <option value="MAYA">Maya</option>
        </select>
        <button class="btn-primary flex-1" :disabled="busy" @click="run(() => adminApi.markPaid(b.id, payMethod))">
          Mark paid {{ peso(b.totalCentavos) }}
        </button>
      </div>

      <div v-if="b.status === 'CONFIRMED'" class="flex flex-wrap gap-2">
        <button class="btn-primary flex-1" :disabled="busy" @click="run(() => adminApi.checkIn(b.id))">Check in</button>
        <button v-if="started" class="btn-secondary flex-1" :disabled="busy" @click="confirmNoShow">No-show</button>
      </div>

      <button
        v-if="['PENDING_APPROVAL', 'CONFIRMED'].includes(b.status)"
        class="btn-ghost w-full text-red-700"
        :disabled="busy"
        @click="reasonFor = 'cancel'"
      >
        Cancel booking
      </button>
    </div>
  </div>
</template>
