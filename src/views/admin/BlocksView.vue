<script setup>
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import { dateTime, hourLabel, manilaToday, timeOnly } from '@/utils/format';

const blocks = ref([]);
const courts = ref([]);
const error = ref('');
const warning = ref('');
const busy = ref(false);
const form = reactive({ courtId: null, date: manilaToday(), startHour: 6, endHour: 22, reason: '' });
const hourOptions = Array.from({ length: 25 }, (_, i) => i);

async function load() {
  try {
    const [b, c] = await Promise.all([adminApi.blocks(), adminApi.courts()]);
    blocks.value = b.blocks;
    courts.value = c.courts;
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function add() {
  busy.value = true;
  error.value = '';
  warning.value = '';
  try {
    const r = await adminApi.createBlock({ ...form, reason: form.reason.trim() });
    if (r.overlappingBookings.length) {
      warning.value =
        `Blocked. Note: ${r.overlappingBookings.length} existing booking(s) overlap this time and were NOT cancelled: ` +
        r.overlappingBookings.map((b) => b.referenceNo).join(', ') +
        '. Contact those players and cancel them from Bookings if needed.';
    }
    form.reason = '';
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

async function remove(block) {
  if (!confirm('Remove this block? Those hours become bookable again.')) return;
  try {
    await adminApi.deleteBlock(block.id);
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

function courtName(id) {
  return id ? courts.value.find((c) => c.id === id)?.name || 'Unknown court' : 'All courts';
}

onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-4">
    <div>
      <h1 class="page-title">Blocked times</h1>
      <p class="text-sm text-stone-600">Close a court (or all courts) for maintenance, events or tournaments.</p>
    </div>
    <p v-if="error" class="error-box">{{ error }}</p>
    <p v-if="warning" class="rounded-[10px] bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">{{ warning }}</p>

    <form class="card grid gap-3 sm:grid-cols-2" @submit.prevent="add">
      <div>
        <label class="label">Court</label>
        <select v-model="form.courtId" class="input">
          <option :value="null">All courts</option>
          <option v-for="c in courts" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>
      <div>
        <label class="label">Date</label>
        <input v-model="form.date" type="date" class="input" />
      </div>
      <div>
        <label class="label">From</label>
        <select v-model.number="form.startHour" class="input">
          <option v-for="o in hourOptions.slice(0, 24)" :key="o" :value="o">{{ hourLabel(o) }}</option>
        </select>
      </div>
      <div>
        <label class="label">To</label>
        <select v-model.number="form.endHour" class="input">
          <option v-for="o in hourOptions.slice(1)" :key="o" :value="o">{{ o === 24 ? 'Midnight' : hourLabel(o) }}</option>
        </select>
      </div>
      <div class="sm:col-span-2">
        <label class="label">Reason</label>
        <input v-model="form.reason" class="input" placeholder="e.g. Resurfacing, Tournament" />
      </div>
      <button class="btn-primary sm:col-span-2" :disabled="busy || form.reason.trim().length < 2">Block this time</button>
    </form>

    <section class="space-y-2">
      <h2 class="font-semibold">Upcoming blocks</h2>
      <p v-if="!blocks.length" class="card text-center text-sm text-stone-500">No upcoming blocks.</p>
      <div v-for="b in blocks" :key="b.id" class="card flex items-center justify-between gap-3 text-sm">
        <div>
          <p class="font-semibold">{{ b.reason }}</p>
          <p class="text-xs text-stone-600">{{ courtName(b.courtId) }} · {{ dateTime(b.startAt) }} – {{ timeOnly(b.endAt) }}</p>
        </div>
        <button class="btn-ghost btn-sm text-red-700" @click="remove(b)">Remove</button>
      </div>
    </section>
  </div>
</template>
