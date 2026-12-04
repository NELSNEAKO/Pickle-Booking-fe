<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import BookingActions from '@/components/admin/BookingActions.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import { addDays, hourLabel, longDate, manilaDateOf, manilaHourOf, manilaToday } from '@/utils/format';

const date = ref(manilaToday());
const data = ref(null);
const error = ref('');
const open = ref(null);

const hours = computed(() => {
  const h = data.value?.hours;
  if (!h || h.isClosed) return [];
  return Array.from({ length: h.closeHour - h.openHour }, (_, i) => h.openHour + i);
});

// Hour of the selected day covered by an instant (handles bookings that start the previous day).
function hourOnDate(instant) {
  return manilaDateOf(instant) === date.value ? manilaHourOf(instant) : manilaDateOf(instant) < date.value ? -1 : 24;
}

function cell(court, hour) {
  const booking = data.value.bookings.find(
    (b) => b.courtId === court.id && hourOnDate(b.startAt) <= hour && hour < (hourOnDate(b.endAt) || 24),
  );
  if (booking) return { booking, first: hourOnDate(booking.startAt) === hour };
  const block = data.value.blocks.find(
    (b) => (!b.courtId || b.courtId === court.id) && hourOnDate(b.startAt) <= hour && hour < (hourOnDate(b.endAt) || 24),
  );
  return block ? { block } : null;
}

const colors = {
  AWAITING_PAYMENT: 'bg-orange-50 text-orange-900 ring-orange-200',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-900 ring-amber-300',
  CONFIRMED: 'bg-brand-100 text-brand-900 ring-brand-300',
  COMPLETED: 'bg-sky-100 text-sky-900 ring-sky-300',
  NO_SHOW: 'bg-red-100 text-red-800 ring-red-300',
};

async function load() {
  try {
    data.value = await adminApi.schedule(date.value);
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
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="page-title">Schedule</h1>
        <p class="text-sm text-stone-600">{{ longDate(date) }}</p>
      </div>
      <div class="flex items-center gap-2">
        <button class="btn-secondary btn-sm" aria-label="Previous day" @click="date = addDays(date, -1)"><AppIcon name="chevron-left" /></button>
        <input v-model="date" type="date" class="input w-auto" />
        <button class="btn-secondary btn-sm" aria-label="Next day" @click="date = addDays(date, 1)"><AppIcon name="chevron-right" /></button>
      </div>
    </div>

    <div class="flex flex-wrap gap-3 text-xs text-stone-600">
      <span class="flex items-center gap-1"><span class="size-3 rounded bg-amber-200"></span>Pending</span>
      <span class="flex items-center gap-1"><span class="size-3 rounded bg-brand-200"></span>Confirmed</span>
      <span class="flex items-center gap-1"><span class="size-3 rounded bg-sky-200"></span>Checked in</span>
      <span class="flex items-center gap-1"><span class="size-3 rounded bg-red-200"></span>No-show</span>
      <span class="flex items-center gap-1"><span class="size-3 rounded bg-stone-300"></span>Blocked</span>
    </div>

    <p v-if="error" class="error-box">{{ error }}</p>

    <template v-if="data">
      <p v-if="!hours.length" class="card text-center text-stone-500">Closed on this day.</p>
      <div v-else class="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table class="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th class="sticky left-0 bg-white px-2 text-left font-medium text-stone-500">Time</th>
              <th v-for="c in data.courts" :key="c.id" class="min-w-32 px-2 py-1 font-semibold">{{ c.name }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="h in hours" :key="h">
              <th class="sticky left-0 bg-white px-2 text-left font-medium whitespace-nowrap text-stone-600">{{ hourLabel(h) }}</th>
              <td v-for="c in data.courts" :key="c.id" class="h-10 p-0">
                <template v-for="x in [cell(c, h)]" :key="h">
                  <button
                    v-if="x?.booking"
                    class="h-full w-full rounded-lg px-2 text-left ring-1"
                    :class="colors[x.booking.status]"
                    @click="open = x.booking"
                  >
                    <template v-if="x.first">
                      <span class="block truncate font-semibold">{{ x.booking.user.name || x.booking.user.phone }}</span>
                      <span class="block font-mono opacity-75">
                        {{ x.booking.referenceNo }}
                        <AppIcon v-if="x.booking.paidAt || x.booking.balanceCentavos === 0" name="check" :size="11" label="Paid" />
                      </span>
                    </template>
                    <AppIcon v-else name="arrow-up" :size="12" class="opacity-40" label="Same booking" />
                  </button>
                  <div v-else-if="x?.block" class="flex h-full items-center rounded-lg bg-stone-200 px-2 text-stone-600" :title="x.block.reason">
                    <span class="truncate">{{ x.block.reason }}</span>
                  </div>
                  <div v-else class="h-full rounded-lg bg-stone-50"></div>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <AppModal v-if="open" title="Booking" @close="open = null">
      <BookingActions :booking="open" @updated="onUpdated" />
    </AppModal>
  </div>
</template>
