<script setup>
import { computed, onMounted, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import BookingActions from '@/components/admin/BookingActions.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import { useAdminStore } from '@/stores/admin';
import { bookingTimeRange, dateTime, formatPhone, longDate, peso } from '@/utils/format';

const admin = useAdminStore();
const bookings = ref([]);
const loading = ref(true);
const error = ref('');
const selected = ref(new Set());
const busy = ref(false);
const open = ref(null);

const allSelected = computed(() => bookings.value.length > 0 && selected.value.size === bookings.value.length);

async function load() {
  loading.value = true;
  try {
    bookings.value = (await adminApi.pending()).bookings;
    selected.value = new Set([...selected.value].filter((id) => bookings.value.some((b) => b.id === id)));
    admin.pendingCount = bookings.value.length;
    error.value = '';
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
}

function toggle(id) {
  const s = new Set(selected.value);
  s.has(id) ? s.delete(id) : s.add(id);
  selected.value = s;
}

function toggleAll() {
  selected.value = allSelected.value ? new Set() : new Set(bookings.value.map((b) => b.id));
}

async function approve(ids) {
  busy.value = true;
  error.value = '';
  try {
    const { results } = await adminApi.approveBulk(ids);
    const failed = results.filter((r) => !r.ok);
    if (failed.length) error.value = `${failed.length} could not be approved: ${failed[0].error}`;
    selected.value = new Set();
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

function onUpdated() {
  open.value = null;
  load();
}

onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="page-title">Pending approvals</h1>
        <p class="text-sm text-stone-600">
          Soonest first. Check each payment proof against your GCash / Maya history. Players get an email when you approve or reject.
        </p>
      </div>
      <button v-if="selected.size" class="btn-primary" :disabled="busy" @click="approve([...selected])">
        Approve {{ selected.size }} selected
      </button>
    </div>

    <p v-if="error" class="error-box">{{ error }}</p>

    <div v-if="loading && !bookings.length" class="h-24 animate-pulse rounded-2xl bg-stone-200"></div>
    <div v-else-if="!bookings.length" class="card flex flex-col items-center gap-2 py-10 text-center text-stone-500">
      <AppIcon name="check-circle" :size="28" class="text-brand-600" />
      <p class="font-semibold text-stone-700">All caught up</p>
      <p class="text-sm">No bookings are waiting for approval. New ones appear here with their payment proof.</p>
    </div>

    <template v-else>
      <label class="flex items-center gap-2 px-1 text-sm text-stone-600">
        <input type="checkbox" class="size-4 accent-brand-700" :checked="allSelected" @change="toggleAll" />
        Select all
      </label>
      <div
        v-for="b in bookings"
        :key="b.id"
        class="card flex flex-wrap items-center gap-3"
        :class="b.user.noShowCount ? 'border-red-200' : ''"
      >
        <input type="checkbox" class="size-5 accent-brand-700" :checked="selected.has(b.id)" @change="toggle(b.id)" />
        <button v-if="b.proofUrl" class="shrink-0" title="View payment proof" @click="open = b">
          <img :src="b.proofUrl" alt="Payment proof" class="h-16 w-16 rounded-lg object-cover ring-1 ring-stone-200" />
        </button>
        <button class="min-w-0 flex-1 text-left" @click="open = b">
          <p class="font-semibold">{{ longDate(b.startAt) }} · {{ bookingTimeRange(b) }} · {{ b.court.name }}</p>
          <p class="text-sm text-stone-600">
            {{ b.user.name || '(no name)' }} · {{ formatPhone(b.user.phone) }}
            <span v-if="b.user.noShowCount" class="ml-1 rounded bg-red-100 px-1.5 text-xs font-semibold text-red-700">
              {{ b.user.noShowCount }} no-show{{ b.user.noShowCount > 1 ? 's' : '' }}
            </span>
          </p>
          <p class="text-xs text-stone-500">
            <span class="font-mono">{{ b.referenceNo }}</span> · requested {{ dateTime(b.createdAt) }}
          </p>
          <p class="text-sm">
            <span class="font-semibold text-brand-800">Paid {{ peso(b.paidOnlineCentavos) }}</span>
            <span class="text-stone-500"> via {{ b.paymentMethodLabel }} of {{ peso(b.totalCentavos) }}</span>
            <span v-if="b.balanceCentavos" class="text-stone-500"> · {{ peso(b.balanceCentavos) }} at venue</span>
          </p>
        </button>
        <div class="flex w-full gap-2 sm:w-auto">
          <button class="btn-secondary flex-1 sm:flex-none" @click="open = b">Review…</button>
          <button class="btn-primary flex-1 sm:flex-none" :disabled="busy" @click="approve([b.id])">Approve</button>
        </div>
      </div>
    </template>

    <AppModal v-if="open" title="Review booking" @close="open = null">
      <BookingActions :booking="open" @updated="onUpdated" />
    </AppModal>
  </div>
</template>
