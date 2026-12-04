<script setup>
import { ref } from 'vue';
import { authApi } from '@/api';
import { errorMessage } from '@/api/http';
import { useInfoStore } from '@/stores/info';
import { phoneLooksValid } from '@/utils/pin';

const infoStore = useInfoStore();
const phone = ref('');
const sent = ref(false);
const busy = ref(false);
const error = ref('');

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    await authApi.forgotPin(phone.value);
    sent.value = true;
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-sm space-y-4 pt-4">
    <form v-if="!sent" class="card space-y-4" @submit.prevent="submit">
      <div>
        <h1 class="page-title">Forgot your PIN?</h1>
        <p class="text-sm text-stone-600">Enter your mobile number. We'll email a link to set a new PIN.</p>
      </div>
      <div>
        <label for="phone" class="label">Mobile number</label>
        <input id="phone" v-model="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0917 123 4567" class="input" />
      </div>
      <p v-if="error" class="error-box">{{ error }}</p>
      <button class="btn-primary w-full" :disabled="busy || !phoneLooksValid(phone)">{{ busy ? 'Sending…' : 'Email me a reset link' }}</button>
      <RouterLink to="/login" class="btn-ghost w-full">Back to sign in</RouterLink>
    </form>

    <div v-else class="card space-y-3">
      <h1 class="page-title">Check your email</h1>
      <p class="text-sm text-stone-600">
        If this number has an account, we sent a reset link to its email. The link works for 30 minutes.
        Check your Spam or Promotions folder too.
      </p>
      <p class="text-sm text-stone-600">
        No email?
        <template v-if="infoStore.info.contactPhone">
          Call <a :href="`tel:${infoStore.info.contactPhone}`" class="font-semibold text-brand-700 underline">{{ infoStore.info.contactPhone }}</a>
        </template>
        <template v-else>Contact the owner</template>
        and they can set a temporary PIN for you.
      </p>
      <RouterLink to="/login" class="btn-secondary w-full">Back to sign in</RouterLink>
    </div>
  </div>
</template>
