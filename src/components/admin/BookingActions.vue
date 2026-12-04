<script setup>
import { computed, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import StatusBadge from '@/components/StatusBadge.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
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
const bigProof = ref(false);

const b = computed(() => props.booking);
const started = computed(() => new Date(b.value.startAt) <= new Date());
// What's left to collect at the venue after the online payment.
const balance = computed(() => b.value.balanceCentavos ?? b.value.totalCentavos);
const canPay = computed(() => ['CONFIRMED', 'COMPLETED'].includes(b.value.status) && !b.value.paidAt && balance.value > 0);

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
        <span v-if="b.user.email" class="block text-xs font-normal text-stone-500">{{ b.user.email }}</span>
      </dd>
      <dt class="text-stone-500">Court</dt>
      <dd class="font-semibold">{{ b.court.name }}</dd>
      <dt class="text-stone-500">When</dt>
      <dd class="font-semibold">{{ longDate(b.startAt) }}, {{ bookingTimeRange(b) }}</dd>
      <dt class="text-stone-500">Total</dt>
      <dd class="font-semibold">{{ peso(b.totalCentavos) }}</dd>
      <template v-if="b.proofSubmittedAt">
        <dt class="text-stone-500">Paid online</dt>
        <dd class="font-semibold">
          {{ peso(b.paidOnlineCentavos) }}
          <span class="text-xs font-normal text-stone-500">via {{ b.paymentMethodLabel }} · {{ dateTime(b.proofSubmittedAt) }}</span>
        </dd>
      </template>
      <dt class="text-stone-500">At the venue</dt>
      <dd class="font-semibold">
        <template v-if="balance === 0">Nothing — fully paid online</template>
        <template v-else>
          {{ peso(balance) }}
          <span v-if="b.paidAt" class="ml-1 text-xs font-semibold text-brand-700">
            <AppIcon name="check" :size="12" /> Paid ({{ b.paidMethod }}) {{ dateTime(b.paidAt) }}
          </span>
          <span v-else-if="['CONFIRMED', 'COMPLETED'].includes(b.status)" class="ml-1 text-xs font-semibold text-amber-700">Unpaid</span>
        </template>
      </dd>
      <template v-if="b.status === 'AWAITING_PAYMENT' && b.holdExpiresAt">
        <dt class="text-stone-500">Hold</dt>
        <dd>Waiting for payment until {{ dateTime(b.holdExpiresAt) }}</dd>
      </template>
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

    <!-- Payment proof: compare it with the GCash / Maya / bank history before approving -->
    <div v-if="b.proofUrl" class="rounded-xl bg-stone-100 p-3">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-semibold">Payment proof</p>
        <button type="button" class="text-xs font-semibold text-brand-700 underline" @click="bigProof = !bigProof">
          {{ bigProof ? 'Smaller' : 'Bigger' }}
        </button>
      </div>
      <a :href="b.proofUrl" target="_blank" rel="noopener">
        <img :src="b.proofUrl" alt="Payment proof" class="mt-2 rounded-lg ring-1 ring-stone-200" :class="bigProof ? 'w-full' : 'max-h-48'" />
      </a>
    </div>

    <p v-if="error" class="error-box">{{ error }}</p>

    <!-- Reason form for reject / cancel -->
    <form v-if="reasonFor" class="space-y-2 rounded-xl bg-stone-100 p-3" @submit.prevent="submitReason">
      <label class="label">
        {{ reasonFor === 'reject' ? 'Reason for rejecting (emailed to the player)' : 'Reason for cancelling' }}
      </label>
      <input
        v-model="reason"
        class="input"
        :placeholder="reasonFor === 'reject' ? 'e.g. Payment not found in our GCash' : 'e.g. Player asked to cancel'"
        autofocus
      />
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
          Balance paid {{ peso(balance) }}
        </button>
      </div>

      <div v-if="b.status === 'CONFIRMED'" class="flex flex-wrap gap-2">
        <button class="btn-primary flex-1" :disabled="busy" @click="run(() => adminApi.checkIn(b.id))">Check in</button>
        <button v-if="started" class="btn-secondary flex-1" :disabled="busy" @click="confirmNoShow">No-show</button>
      </div>

      <button
        v-if="['AWAITING_PAYMENT', 'PENDING_APPROVAL', 'CONFIRMED'].includes(b.status)"
        class="btn-ghost w-full text-red-700"
        :disabled="busy"
        @click="reasonFor = 'cancel'"
      >
        Cancel booking
      </button>
    </div>
  </div>
</template>
