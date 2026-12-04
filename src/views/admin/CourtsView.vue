<script setup>
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';

const courts = ref([]);
const error = ref('');
const form = reactive({ name: '', type: 'OUTDOOR' });
const busy = ref(false);

async function load() {
  try {
    courts.value = (await adminApi.courts()).courts;
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function add() {
  busy.value = true;
  error.value = '';
  try {
    const sortOrder = Math.max(0, ...courts.value.map((c) => c.sortOrder)) + 1;
    await adminApi.createCourt({ name: form.name.trim(), type: form.type, isActive: true, sortOrder });
    form.name = '';
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

async function save(court, patch) {
  error.value = '';
  try {
    const { court: updated } = await adminApi.updateCourt(court.id, patch);
    Object.assign(court, updated);
  } catch (err) {
    error.value = errorMessage(err);
    load();
  }
}

onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-4">
    <div>
      <h1 class="page-title">Courts</h1>
      <p class="text-sm text-stone-600">Hidden courts stop showing on the booking page. Existing bookings stay.</p>
    </div>
    <p v-if="error" class="error-box">{{ error }}</p>

    <div class="space-y-2">
      <div v-for="c in courts" :key="c.id" class="card flex flex-wrap items-center gap-2" :class="{ 'opacity-60': !c.isActive }">
        <input
          :value="c.name"
          class="input min-w-36 flex-1"
          aria-label="Court name"
          @change="save(c, { name: $event.target.value })"
        />
        <select :value="c.type" class="input w-auto" @change="save(c, { type: $event.target.value })">
          <option value="OUTDOOR">Outdoor</option>
          <option value="INDOOR">Indoor</option>
        </select>
        <input
          :value="c.sortOrder"
          type="number"
          min="0"
          class="input w-20"
          title="Display order"
          aria-label="Display order"
          @change="save(c, { sortOrder: Number($event.target.value) })"
        />
        <button class="btn-secondary" @click="save(c, { isActive: !c.isActive })">
          {{ c.isActive ? 'Hide' : 'Show' }}
        </button>
      </div>
    </div>

    <form class="card flex flex-wrap gap-2" @submit.prevent="add">
      <input v-model="form.name" class="input min-w-36 flex-1" placeholder="New court name, e.g. Court 5" />
      <select v-model="form.type" class="input w-auto">
        <option value="OUTDOOR">Outdoor</option>
        <option value="INDOOR">Indoor</option>
      </select>
      <button class="btn-primary" :disabled="busy || !form.name.trim()">Add court</button>
    </form>
  </div>
</template>
