<script setup>
import { computed, ref } from 'vue';
import { authApi } from '@/api';
import { errorMessage } from '@/api/http';
import PinInput from '@/components/auth/PinInput.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import MissingHint from '@/components/ui/MissingHint.vue';
import { useAuthStore } from '@/stores/auth';
import { formatPhone } from '@/utils/format';
import { pinProblem } from '@/utils/pin';

const auth = useAuthStore();

const firstName = ref(auth.user?.firstName || '');
const lastName = ref(auth.user?.lastName || '');
const email = ref(auth.user?.email || '');
const profileMsg = ref('');
const profileError = ref('');
const savingProfile = ref(false);

const currentPin = ref('');
const newPin = ref('');
const newPin2 = ref('');
const pinMsg = ref('');
const pinError = ref('');
const savingPin = ref(false);
const pinMissing = computed(() =>
  [currentPin.value.length !== 6 && 'your current PIN', newPin.value.length !== 6 && 'a new PIN', newPin2.value.length !== 6 && 'the new PIN again'].filter(Boolean),
);

async function saveProfile() {
  profileMsg.value = profileError.value = '';
  savingProfile.value = true;
  try {
    await auth.updateProfile({ firstName: firstName.value, lastName: lastName.value, email: email.value });
    profileMsg.value = 'Saved';
  } catch (err) {
    profileError.value = errorMessage(err);
  } finally {
    savingProfile.value = false;
  }
}

async function savePin() {
  pinMsg.value = '';
  pinError.value = pinProblem(newPin.value) || (newPin.value !== newPin2.value ? "The new PINs don't match." : '');
  if (pinError.value) return;
  savingPin.value = true;
  try {
    await authApi.changePin(currentPin.value, newPin.value);
    pinMsg.value = 'PIN changed';
    currentPin.value = newPin.value = newPin2.value = '';
  } catch (err) {
    pinError.value = errorMessage(err);
  } finally {
    savingPin.value = false;
  }
}
</script>

<template>
  <div class="mx-auto max-w-md space-y-4">
    <div>
      <h1 class="page-title">My account</h1>
      <p class="text-sm text-stone-600">Mobile number: <span class="font-semibold">{{ formatPhone(auth.user?.phone) }}</span></p>
    </div>

    <form class="card space-y-3" @submit.prevent="saveProfile">
      <h2 class="font-semibold">Your details</h2>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="label" for="acc-first">First name</label>
          <input id="acc-first" v-model="firstName" autocomplete="given-name" class="input" />
        </div>
        <div>
          <label class="label" for="acc-last">Last name</label>
          <input id="acc-last" v-model="lastName" autocomplete="family-name" class="input" />
        </div>
      </div>
      <div>
        <label class="label" for="acc-email">Email (receipts and PIN reset)</label>
        <input id="acc-email" v-model="email" type="email" inputmode="email" class="input" />
      </div>
      <p v-if="profileError" class="error-box">{{ profileError }}</p>
      <div class="flex items-center gap-3">
        <button class="btn-primary" :disabled="savingProfile">{{ savingProfile ? 'Saving…' : 'Save' }}</button>
        <span v-if="profileMsg" class="text-sm font-medium text-brand-700"><AppIcon name="check" :size="14" /> {{ profileMsg }}</span>
      </div>
    </form>

    <form class="card space-y-3" @submit.prevent="savePin">
      <h2 class="font-semibold">Change PIN</h2>
      <PinInput v-model="currentPin" id="pin-current" label="Current PIN" />
      <PinInput v-model="newPin" id="pin-new" label="New PIN" />
      <PinInput v-model="newPin2" id="pin-new2" label="Repeat new PIN" />
      <p v-if="pinError" class="error-box">{{ pinError }}</p>
      <div class="flex items-center gap-3">
        <button class="btn-primary" :disabled="savingPin || pinMissing.length > 0">
          {{ savingPin ? 'Saving…' : 'Change PIN' }}
        </button>
        <span v-if="pinMsg" class="text-sm font-medium text-brand-700"><AppIcon name="check" :size="14" /> {{ pinMsg }}</span>
      </div>
      <MissingHint v-if="!pinMsg" :items="pinMissing" class="!justify-start !text-left" />
    </form>
  </div>
</template>
