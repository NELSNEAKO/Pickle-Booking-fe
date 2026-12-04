<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { authApi } from '@/api';
import { errorMessage } from '@/api/http';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const infoStore = useInfoStore();

const step = ref('phone'); // phone | code | name
const phone = ref('');
const sentTo = ref('');
const consent = ref(false);
const code = ref('');
const name = ref('');
const busy = ref(false);
const error = ref('');
const resendIn = ref(0);
const showPrivacy = ref(false);
const codeInput = ref(null);
let timer = null;

const redirectTo = computed(() => route.query.redirect || '/');
const phoneLooksValid = computed(() => {
  const d = phone.value.replace(/\D/g, '');
  return /^(09\d{9}|9\d{9}|639\d{9})$/.test(d);
});

function startCountdown(seconds) {
  clearInterval(timer);
  resendIn.value = seconds;
  timer = setInterval(() => {
    resendIn.value -= 1;
    if (resendIn.value <= 0) clearInterval(timer);
  }, 1000);
}

async function sendCode() {
  error.value = '';
  if (!consent.value) {
    error.value = 'Please agree to the privacy notice first.';
    return;
  }
  busy.value = true;
  try {
    const r = await authApi.requestOtp(phone.value);
    sentTo.value = r.phone;
    step.value = 'code';
    code.value = '';
    startCountdown(r.resendInSeconds);
    await nextTick();
    codeInput.value?.focus();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

async function verify() {
  if (code.value.length !== 6 || busy.value) return;
  error.value = '';
  busy.value = true;
  try {
    const r = await auth.verifyOtp(sentTo.value, code.value, consent.value);
    if (r.needsName) step.value = 'name';
    else router.replace(redirectTo.value);
  } catch (err) {
    error.value = errorMessage(err);
    code.value = '';
  } finally {
    busy.value = false;
  }
}

function onCodeInput(e) {
  code.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  if (code.value.length === 6) verify();
}

async function saveName() {
  error.value = '';
  busy.value = true;
  try {
    await auth.updateName(name.value.trim());
    router.replace(redirectTo.value);
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

function displayPhone(p) {
  const local = `0${p.slice(3)}`;
  return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
}

onMounted(() => {
  if (auth.isLoggedIn && !auth.user?.name) step.value = 'name';
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="mx-auto max-w-sm space-y-5 pt-4">
    <!-- Phone -->
    <form v-if="step === 'phone'" class="card space-y-4" @submit.prevent="sendCode">
      <div>
        <h1 class="page-title">Sign in with your phone</h1>
        <p class="text-sm text-stone-600">We'll text you a 6-digit code. No password needed.</p>
      </div>
      <div>
        <label for="phone" class="label">Mobile number</label>
        <input
          id="phone"
          v-model="phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          placeholder="0917 123 4567"
          class="input text-lg tracking-wide"
          autofocus
        />
      </div>
      <label class="flex items-start gap-2 text-sm text-stone-700">
        <input v-model="consent" type="checkbox" class="mt-0.5 size-4 accent-brand-700" />
        <span>
          I agree to the
          <button type="button" class="font-semibold text-brand-700 underline" @click="showPrivacy = !showPrivacy">
            privacy notice
          </button>.
        </span>
      </label>
      <div v-if="showPrivacy" class="rounded-xl bg-stone-100 p-3 text-xs leading-relaxed text-stone-700">
        {{ infoStore.info.facilityName }} collects your mobile number and name only to manage your court bookings:
        sending login codes, booking confirmations and reminders, and contacting you about your booking. Only the
        facility's staff can see your details. We don't sell or share them. Under the Data Privacy Act of 2012
        (RA 10173), you can ask the owner to see, correct or delete your data at any time.
      </div>
      <p v-if="error" class="error-box">{{ error }}</p>
      <button type="submit" class="btn-primary w-full" :disabled="busy || !phoneLooksValid">
        {{ busy ? 'Sending…' : 'Send code' }}
      </button>
    </form>

    <!-- Code -->
    <form v-else-if="step === 'code'" class="card space-y-4" @submit.prevent="verify">
      <div>
        <h1 class="page-title">Enter the code</h1>
        <p class="text-sm text-stone-600">
          Sent by SMS to <span class="font-semibold">{{ displayPhone(sentTo) }}</span>.
          <button type="button" class="font-semibold text-brand-700 underline" @click="step = 'phone'">Change</button>
        </p>
      </div>
      <input
        ref="codeInput"
        :value="code"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        maxlength="6"
        placeholder="••••••"
        class="input text-center text-2xl font-bold tracking-[0.5em]"
        aria-label="6-digit code"
        @input="onCodeInput"
      />
      <p v-if="error" class="error-box">{{ error }}</p>
      <button type="submit" class="btn-primary w-full" :disabled="busy || code.length !== 6">
        {{ busy ? 'Checking…' : 'Sign in' }}
      </button>
      <p class="text-center text-sm text-stone-600">
        Didn't get it?
        <button v-if="resendIn <= 0" type="button" class="font-semibold text-brand-700 underline" :disabled="busy" @click="sendCode">
          Send again
        </button>
        <span v-else>Send again in {{ resendIn }}s</span>
      </p>
    </form>

    <!-- Name (first time) -->
    <form v-else class="card space-y-4" @submit.prevent="saveName">
      <div>
        <h1 class="page-title">What's your name?</h1>
        <p class="text-sm text-stone-600">So the staff know who booked. You only do this once.</p>
      </div>
      <div>
        <label for="name" class="label">Full name</label>
        <input id="name" v-model="name" autocomplete="name" placeholder="Juan Dela Cruz" class="input" autofocus />
      </div>
      <p v-if="error" class="error-box">{{ error }}</p>
      <button type="submit" class="btn-primary w-full" :disabled="busy || name.trim().length < 2">
        {{ busy ? 'Saving…' : 'Continue' }}
      </button>
    </form>
  </div>
</template>
