<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { errorMessage } from '@/api/http';
import PinInput from '@/components/auth/PinInput.vue';
import { useAuthStore } from '@/stores/auth';
import { pinProblem } from '@/utils/pin';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const token = String(route.query.token || '');
const pin = ref('');
const pin2 = ref('');
const busy = ref(false);
const error = ref('');

async function submit() {
  error.value = pinProblem(pin.value) || (pin.value !== pin2.value ? "The PINs don't match." : '');
  if (error.value) return;
  busy.value = true;
  try {
    await auth.resetPin(token, pin.value);
    router.replace('/bookings');
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-sm space-y-4 pt-4">
    <div v-if="!token" class="card space-y-3">
      <h1 class="page-title">Link not valid</h1>
      <p class="text-sm text-stone-600">Please open the link from the email again, or request a new one.</p>
      <RouterLink to="/forgot-pin" class="btn-primary w-full">Request a new link</RouterLink>
    </div>
    <form v-else class="card space-y-4" @submit.prevent="submit">
      <div>
        <h1 class="page-title">Set a new PIN</h1>
        <p class="text-sm text-stone-600">Choose 6 digits that are easy for you to remember but hard to guess.</p>
      </div>
      <PinInput v-model="pin" id="pin-new" label="New PIN" autofocus />
      <PinInput v-model="pin2" id="pin-new2" label="Repeat new PIN" />
      <p v-if="error" class="error-box">
        {{ error }}
        <RouterLink v-if="error.includes('expired')" to="/forgot-pin" class="ml-1 font-semibold underline">Get a new link</RouterLink>
      </p>
      <button class="btn-primary w-full" :disabled="busy || pin.length !== 6 || pin2.length !== 6">
        {{ busy ? 'Saving…' : 'Save PIN and sign in' }}
      </button>
    </form>
  </div>
</template>
