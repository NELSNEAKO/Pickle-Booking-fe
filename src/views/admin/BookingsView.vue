<script setup>
import { onMounted, reactive, ref, watch } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import BookingActions from '@/components/admin/BookingActions.vue';
import BookingRow from '@/components/admin/BookingRow.vue';
import { STATUS_LABELS } from '@/utils/format';

const filters = reactive({ q: '', date: '', status: '' });
const page = ref(1);
const result = ref({ bookings: [], total: 0, pageSize: 30 });
const loading = ref(false);
const error = ref('');
const open = ref(null);

async function load() {
  loading.value = true;
  try {
    const params = { page: page.value };
    for (const [k, v] of Object.entries(filters)) if (v) params[k] = v;
    result.value = await adminApi.bookings(params);
    error.value = '';
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    loading.value = false;
  }
}

function search() {
  page.value = 1;
  load();
}

function onUpdated(booking) {
  open.value = booking;
  load();
}

watch(() => [filters.date, filters.status], search);
watch(page, load);
onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-4">
    <h1 class="page-title">Bookings</h1>

    <form class="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]" @submit.prevent="search">
      <input v-model="filters.q" class="input" placeholder="Reference no., name or phone" />
      <input v-model="filters.date" type="date" class="input" />
      <select v-model="filters.status" class="input">
        <option value="">All statuses</option>
        <option v-for="(label, key) in STATUS_LABELS" :key="key" :value="key">{{ label }}</option>
      </select>
      <button class="btn-primary">Search</button>
    </form>

    <p v-if="error" class="error-box">{{ error }}</p>
    <p class="text-sm text-stone-500">{{ result.total }} booking{{ result.total === 1 ? '' : 's' }}</p>

    <div class="space-y-2" :class="{ 'opacity-60': loading }">
      <BookingRow v-for="b in result.bookings" :key="b.id" :booking="b" show-date @open="open = $event" />
      <p v-if="!loading && !result.bookings.length" class="card text-center text-sm text-stone-500">No bookings found.</p>
    </div>

    <div v-if="result.total > result.pageSize" class="flex items-center justify-center gap-2">
      <button class="btn-secondary btn-sm" :disabled="page === 1" @click="page--">Previous</button>
      <span class="text-sm text-stone-600">Page {{ page }} of {{ Math.ceil(result.total / result.pageSize) }}</span>
      <button class="btn-secondary btn-sm" :disabled="page * result.pageSize >= result.total" @click="page++">Next</button>
    </div>

    <AppModal v-if="open" title="Booking" @close="open = null">
      <BookingActions :booking="open" @updated="onUpdated" />
    </AppModal>
  </div>
</template>
