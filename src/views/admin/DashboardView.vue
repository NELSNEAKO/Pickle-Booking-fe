<script setup>
import { onMounted, ref, watch } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import BookingActions from '@/components/admin/BookingActions.vue';
import BookingRow from '@/components/admin/BookingRow.vue';
import { longDate, manilaToday, peso } from '@/utils/format';

const date = ref(manilaToday());
const data = ref(null);
const error = ref('');
const open = ref(null);

async function load() {
  try {
    data.value = await adminApi.dashboard(date.value);
    error.value = '';
  } catch (err) {
    error.value = errorMessage(err);
  }
}

function onUpdated(booking) {
  open.value = booking;
  load();
}

watch(date, load);
onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="text-sm text-stone-600">{{ longDate(date) }}</p>
      </div>
      <input v-model="date" type="date" class="input w-auto" />
    </div>

    <p v-if="error" class="error-box">{{ error }}</p>

    <template v-if="data">
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
        <RouterLink
          to="/admin/approvals"
          class="card transition hover:border-amber-400"
          :class="data.pendingCount ? 'border-amber-300 bg-amber-50' : ''"
        >
          <p class="text-xs font-medium text-stone-500">Waiting for approval</p>
          <p class="text-2xl font-bold" :class="data.pendingCount ? 'text-amber-700' : ''">{{ data.pendingCount }}</p>
        </RouterLink>
        <div class="card">
          <p class="text-xs font-medium text-stone-500">Bookings this day</p>
          <p class="text-2xl font-bold">{{ data.bookings.length }}</p>
        </div>
        <div class="card">
          <p class="text-xs font-medium text-stone-500">Collected</p>
          <p class="text-2xl font-bold text-brand-700">{{ peso(data.collections.totalCentavos) }}</p>
          <p class="text-[11px] text-stone-500">
            Cash {{ peso(data.collections.byMethod.CASH) }} · GCash {{ peso(data.collections.byMethod.GCASH) }} · Maya
            {{ peso(data.collections.byMethod.MAYA) }}
          </p>
        </div>
        <div class="card">
          <p class="text-xs font-medium text-stone-500">Unpaid (confirmed)</p>
          <p class="text-2xl font-bold">{{ data.unpaidCount }}</p>
        </div>
      </div>

      <section class="space-y-2">
        <h2 class="font-semibold">Bookings</h2>
        <p v-if="!data.bookings.length" class="card text-center text-sm text-stone-500">No bookings for this day.</p>
        <BookingRow v-for="b in data.bookings" :key="b.id" :booking="b" @open="open = $event" />
      </section>
    </template>

    <AppModal v-if="open" title="Booking" @close="open = null">
      <BookingActions :booking="open" @updated="onUpdated" />
    </AppModal>
  </div>
</template>
