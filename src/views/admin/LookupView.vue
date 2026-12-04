<script setup>
import { ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import BookingActions from '@/components/admin/BookingActions.vue';
import { site } from '@/config/site';

const ref_ = ref('');
const booking = ref(null);
const error = ref('');
const busy = ref(false);
const input = ref(null);

async function lookup() {
  if (!ref_.value.trim()) return;
  busy.value = true;
  error.value = '';
  booking.value = null;
  try {
    booking.value = (await adminApi.lookup(ref_.value)).booking;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

function next() {
  ref_.value = '';
  booking.value = null;
  error.value = '';
  input.value?.focus();
}
</script>

<template>
  <div class="mx-auto max-w-lg space-y-4">
    <div>
      <h1 class="page-title">Counter lookup</h1>
      <p class="text-sm text-stone-600">
        Type the player's reference number, or scan their QR code with a USB/Bluetooth scanner into the box.
      </p>
    </div>

    <form class="flex gap-2" @submit.prevent="lookup">
      <input
        ref="input"
        v-model="ref_"
        class="input font-mono text-lg uppercase tracking-widest"
        :placeholder="site.referenceExample"
        autocomplete="off"
        autocapitalize="characters"
        autofocus
      />
      <button class="btn-primary" :disabled="busy">Find</button>
    </form>

    <p v-if="error" class="error-box">{{ error }}</p>

    <div v-if="booking" class="card space-y-4">
      <BookingActions :booking="booking" @updated="booking = $event" />
      <button class="btn-ghost w-full" @click="next">Look up another</button>
    </div>
  </div>
</template>
