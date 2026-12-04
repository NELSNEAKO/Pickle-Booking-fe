<script setup>
import { onMounted, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import PaymentMethodsManager from '@/components/admin/PaymentMethodsManager.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import { useInfoStore } from '@/stores/info';

const infoStore = useInfoStore();
const form = ref(null);
const error = ref('');
const saved = ref(false);
const busy = ref(false);

const FIELDS = [
  'facilityName',
  'address',
  'contactPhone',
  'messengerUrl',
  'maxHoursPerBooking',
  'bookingWindowDays',
  'maxActiveBookings',
  'noShowStrikeLimit',
  'reminderEnabled',
  'reminderHoursBefore',
  'paymentHoldMinutes',
];

onMounted(async () => {
  try {
    const { settings } = await adminApi.settings();
    form.value = Object.fromEntries(FIELDS.map((k) => [k, settings[k]]));
    form.value.paymentHoldMinutes ??= 15;
  } catch (err) {
    error.value = errorMessage(err);
  }
});

async function save() {
  busy.value = true;
  error.value = '';
  saved.value = false;
  try {
    const body = { ...form.value };
    for (const k of ['maxHoursPerBooking', 'bookingWindowDays', 'maxActiveBookings', 'noShowStrikeLimit', 'reminderHoursBefore', 'paymentHoldMinutes']) {
      body[k] = Number(body[k]);
    }
    body.messengerUrl = body.messengerUrl.trim();
    await adminApi.saveSettings(body);
    saved.value = true;
    infoStore.load();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-4">
    <h1 class="page-title">Settings</h1>
    <p v-if="error" class="error-box">{{ error }}</p>

    <form v-if="form" class="space-y-4" @submit.prevent="save">
      <section class="card space-y-3">
        <h2 class="font-semibold">Facility</h2>
        <div>
          <label class="label">Name</label>
          <input v-model="form.facilityName" class="input" />
        </div>
        <div>
          <label class="label">Address</label>
          <input v-model="form.address" class="input" />
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="label">Contact number (for cancellations)</label>
            <input v-model="form.contactPhone" type="tel" class="input" placeholder="0917 123 4567" />
          </div>
          <div>
            <label class="label">Messenger link</label>
            <input v-model="form.messengerUrl" type="url" class="input" placeholder="https://m.me/yourpage" />
          </div>
        </div>
      </section>

      <section class="card space-y-3">
        <h2 class="font-semibold">Booking rules</h2>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="label">Max hours per booking</label>
            <input v-model="form.maxHoursPerBooking" type="number" min="1" max="12" class="input" />
          </div>
          <div>
            <label class="label">Days ahead players can book</label>
            <input v-model="form.bookingWindowDays" type="number" min="0" max="60" class="input" />
          </div>
          <div>
            <label class="label">Max upcoming bookings per player</label>
            <input v-model="form.maxActiveBookings" type="number" min="1" max="20" class="input" />
          </div>
          <div>
            <label class="label">No-shows before online booking is blocked</label>
            <input v-model="form.noShowStrikeLimit" type="number" min="1" max="20" class="input" />
          </div>
          <div>
            <label class="label">Minutes to pay and upload proof</label>
            <input v-model="form.paymentHoldMinutes" type="number" min="5" max="120" class="input" />
          </div>
        </div>
      </section>

      <section class="card space-y-3">
        <h2 class="font-semibold">Reminder email</h2>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="form.reminderEnabled" type="checkbox" class="size-4 accent-brand-700" />
          Send players a reminder before confirmed bookings
        </label>
        <div v-if="form.reminderEnabled" class="flex items-center gap-2 text-sm">
          <input v-model="form.reminderHoursBefore" type="number" min="1" max="48" class="input w-24" />
          hours before the booking
        </div>
      </section>

      <div class="flex items-center gap-3">
        <button class="btn-primary" :disabled="busy">{{ busy ? 'Saving…' : 'Save settings' }}</button>
        <span v-if="saved" class="text-sm font-medium text-brand-700"><AppIcon name="check" :size="14" /> Saved</span>
      </div>
    </form>

    <PaymentMethodsManager />
  </div>
</template>
