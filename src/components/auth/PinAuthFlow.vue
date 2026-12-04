<script setup>
import { computed, nextTick, ref } from 'vue';
import { errorCode, errorMessage } from '@/api/http';
import PinInput from '@/components/auth/PinInput.vue';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';
import { phoneLooksValid, pinProblem } from '@/utils/pin';

// Phone + PIN sign-in that turns into sign-up for new numbers:
//   start (phone + PIN) → existing account: signed in
//                       → new number: confirm (PIN again) → details (names, email, consent) → signed in
defineProps({ title: { type: String, default: 'Your mobile number and PIN' } });
const emit = defineEmits(['done']);

const auth = useAuthStore();
const infoStore = useInfoStore();

const step = ref('start');
const phone = ref('');
const pin = ref('');
const pin2 = ref('');
const firstName = ref('');
const lastName = ref('');
const email = ref('');
const consent = ref(false);
const showPrivacy = ref(false);
const busy = ref(false);
const error = ref('');
const errorCodeRef = ref('');
const confirmInput = ref(null);

const displayPhone = computed(() => {
  const d = phone.value.replace(/\D/g, '').replace(/^63/, '0').replace(/^9/, '09');
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : phone.value;
});

function fail(err) {
  error.value = errorMessage(err);
  errorCodeRef.value = errorCode(err) || '';
}

async function submitStart() {
  error.value = '';
  busy.value = true;
  try {
    const status = await auth.signIn(phone.value, pin.value);
    if (status === 'signed_in') return emit('done');
    // New number: the PIN they typed becomes their new PIN, if it's a good one.
    const problem = pinProblem(pin.value);
    if (problem) {
      error.value = `This number is new here. ${problem}`;
      pin.value = '';
      return;
    }
    step.value = 'confirm';
    pin2.value = '';
    await nextTick();
    confirmInput.value?.focus();
  } catch (err) {
    fail(err);
    pin.value = '';
  } finally {
    busy.value = false;
  }
}

function submitConfirm() {
  error.value = '';
  if (pin2.value !== pin.value) {
    error.value = "The PINs don't match. Please try again.";
    pin2.value = '';
    return;
  }
  step.value = 'details';
}

async function submitDetails() {
  error.value = '';
  busy.value = true;
  try {
    await auth.register({
      phone: phone.value,
      pin: pin.value,
      firstName: firstName.value,
      lastName: lastName.value,
      email: email.value,
      consent: consent.value,
    });
    emit('done');
  } catch (err) {
    fail(err);
    if (['WEAK_PIN', 'INVALID_PIN'].includes(errorCode(err))) step.value = 'start';
  } finally {
    busy.value = false;
  }
}

function startOver() {
  step.value = 'start';
  pin.value = pin2.value = '';
  error.value = '';
}
</script>

<template>
  <!-- A. Phone + PIN -->
  <form v-if="step === 'start'" class="space-y-4" @submit.prevent="submitStart">
    <div>
      <h2 class="text-lg font-bold">{{ title }}</h2>
      <p class="text-sm text-stone-600">New here? Pick a 6-digit PIN now. You'll use it to sign in next time.</p>
    </div>
    <div>
      <label for="phone" class="label">Mobile number</label>
      <input id="phone" v-model="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0917 123 4567" class="input text-lg tracking-wide" />
    </div>
    <PinInput v-model="pin" id="pin-start" />
    <p v-if="error" class="error-box">
      {{ error }}
      <RouterLink v-if="['WRONG_PIN', 'LOCKED', 'NO_PIN'].includes(errorCodeRef)" to="/forgot-pin" class="ml-1 font-semibold underline">
        Forgot PIN?
      </RouterLink>
    </p>
    <button type="submit" class="btn-primary w-full" :disabled="busy || !phoneLooksValid(phone) || pin.length !== 6">
      {{ busy ? 'Checking…' : 'Continue' }}
    </button>
    <p class="text-center text-sm">
      <RouterLink to="/forgot-pin" class="font-semibold text-brand-700 underline">Forgot PIN?</RouterLink>
    </p>
  </form>

  <!-- B. Confirm the new PIN -->
  <form v-else-if="step === 'confirm'" class="space-y-4" @submit.prevent="submitConfirm">
    <div>
      <h2 class="text-lg font-bold">Confirm your PIN</h2>
      <p class="text-sm text-stone-600">
        Creating an account for <span class="font-semibold">{{ displayPhone }}</span>. Type the same 6 digits again.
        <button type="button" class="font-semibold text-brand-700 underline" @click="startOver">Change</button>
      </p>
    </div>
    <PinInput ref="confirmInput" v-model="pin2" id="pin-confirm" label="Repeat your PIN" autofocus @complete="submitConfirm" />
    <p v-if="error" class="error-box">{{ error }}</p>
    <button type="submit" class="btn-primary w-full" :disabled="pin2.length !== 6">Continue</button>
  </form>

  <!-- C. Name + email -->
  <form v-else class="space-y-4" @submit.prevent="submitDetails">
    <div>
      <h2 class="text-lg font-bold">Your details</h2>
      <p class="text-sm text-stone-600">So the staff know who booked, and so we can email your receipt.</p>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="first" class="label">First name</label>
        <input id="first" v-model="firstName" autocomplete="given-name" class="input" />
      </div>
      <div>
        <label for="last" class="label">Last name</label>
        <input id="last" v-model="lastName" autocomplete="family-name" class="input" />
      </div>
    </div>
    <div>
      <label for="email" class="label">Email (for your receipt and reference number)</label>
      <input id="email" v-model="email" type="email" inputmode="email" autocomplete="email" placeholder="juan@gmail.com" class="input" />
    </div>
    <label class="flex items-start gap-2 text-sm text-stone-700">
      <input v-model="consent" type="checkbox" class="mt-0.5 size-4 accent-brand-700" />
      <span>
        I agree to the
        <button type="button" class="font-semibold text-brand-700 underline" @click="showPrivacy = !showPrivacy">privacy notice</button>
        (<a href="/privacy" target="_blank" rel="noopener" class="underline">full policy</a>).
      </span>
    </label>
    <div v-if="showPrivacy" class="rounded-xl bg-stone-100 p-3 text-xs leading-relaxed text-stone-700">
      {{ infoStore.info.facilityName }} collects your mobile number, name, email and payment screenshots only to manage
      your court bookings: confirming bookings, sending receipts and reminders, and contacting you about your booking.
      Only the facility's staff can see your details. We don't sell or share them. Under the Data Privacy Act of 2012
      (RA 10173), you can ask the owner to see, correct or delete your data at any time.
    </div>
    <p v-if="error" class="error-box">{{ error }}</p>
    <button
      type="submit"
      class="btn-primary w-full"
      :disabled="busy || !firstName.trim() || !lastName.trim() || !email.includes('@') || !consent"
    >
      {{ busy ? 'Creating account…' : 'Create account' }}
    </button>
    <button type="button" class="btn-ghost w-full" @click="startOver">Back</button>
  </form>
</template>
