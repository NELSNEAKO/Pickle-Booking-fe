<script setup>
import { computed, nextTick, ref } from 'vue';
import { errorCode, errorMessage } from '@/api/http';
import PinInput from '@/components/auth/PinInput.vue';
import MissingHint from '@/components/ui/MissingHint.vue';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';
import { phoneLooksValid, pinProblem } from '@/utils/pin';

// Sign in with phone + PIN. If the number isn't registered yet, switch to a one-step
// "Create account" form with the number and PIN already filled in.
const props = defineProps({
  intro: { type: String, default: '' },
  showCancel: { type: Boolean, default: false },
});
const emit = defineEmits(['done', 'cancel']);

const auth = useAuthStore();
const infoStore = useInfoStore();

const mode = ref('signin'); // signin | register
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
const notice = ref('');
const lastCode = ref('');
const confirmInput = ref(null);

// What's still missing before the button can be used (shown under the disabled button).
const signInMissing = computed(() => [
  !phoneLooksValid(phone.value) && 'a valid mobile number',
  pin.value.length !== 6 && 'your 6-digit PIN',
].filter(Boolean));
const registerMissing = computed(() => [
  !phoneLooksValid(phone.value) && 'a valid mobile number',
  pin.value.length !== 6 && 'a 6-digit PIN',
  pin2.value.length !== 6 && 'the PIN again',
  !firstName.value.trim() && 'first name',
  !lastName.value.trim() && 'last name',
  !email.value.includes('@') && 'email',
  !consent.value && 'agree to the privacy notice',
].filter(Boolean));

function fail(err) {
  error.value = errorMessage(err);
  lastCode.value = errorCode(err) || '';
}

async function switchToRegister(fromSignIn) {
  mode.value = 'register';
  error.value = '';
  pin2.value = '';
  notice.value = fromSignIn ? "This number isn't registered yet. Create your account in one step:" : '';
  await nextTick();
  confirmInput.value?.focus();
}

function switchToSignIn() {
  mode.value = 'signin';
  error.value = notice.value = '';
  pin.value = pin2.value = '';
}

async function submitSignIn() {
  error.value = '';
  busy.value = true;
  try {
    const status = await auth.signIn(phone.value, pin.value);
    if (status === 'signed_in') emit('done');
    else await switchToRegister(true);
  } catch (err) {
    fail(err);
    pin.value = '';
  } finally {
    busy.value = false;
  }
}

async function submitRegister() {
  error.value = pinProblem(pin.value) || (pin.value !== pin2.value ? "The PINs don't match. Please type the same 6 digits twice." : '');
  if (error.value) return;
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
    if (errorCode(err) === 'PHONE_TAKEN') switchToSignIn();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <!-- Sign in -->
  <form v-if="mode === 'signin'" class="space-y-4" @submit.prevent="submitSignIn">
    <p v-if="props.intro" class="text-sm text-stone-600">{{ props.intro }}</p>
    <div>
      <label for="phone" class="label">Mobile number</label>
      <input id="phone" v-model="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0917 123 4567" class="input text-lg tracking-wide" />
    </div>
    <PinInput v-model="pin" id="pin-signin" />
    <p v-if="error" class="error-box">
      {{ error }}
      <RouterLink v-if="['WRONG_PIN', 'LOCKED', 'NO_PIN'].includes(lastCode)" to="/forgot-pin" class="ml-1 font-semibold underline">
        Forgot PIN?
      </RouterLink>
    </p>
    <button type="submit" class="btn-primary w-full" :disabled="busy || signInMissing.length > 0">
      {{ busy ? 'Checking…' : 'Sign in' }}
    </button>
    <MissingHint :items="signInMissing" />
    <div class="flex items-center justify-between text-sm">
      <RouterLink to="/forgot-pin" class="font-semibold text-brand-700 underline">Forgot PIN?</RouterLink>
      <button type="button" class="font-semibold text-brand-700 underline" @click="switchToRegister(false)">Create an account</button>
    </div>
    <button v-if="showCancel" type="button" class="btn-secondary w-full" @click="emit('cancel')">Cancel</button>
  </form>

  <!-- Create account (one step) -->
  <form v-else class="space-y-4" @submit.prevent="submitRegister">
    <p v-if="notice" class="rounded-[10px] bg-brand-50 px-3 py-2 text-sm text-brand-800">{{ notice }}</p>
    <p v-else class="text-sm text-stone-600">Create an account to book. It only takes a minute.</p>
    <div>
      <label for="reg-phone" class="label">Mobile number</label>
      <input id="reg-phone" v-model="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0917 123 4567" class="input" />
    </div>
    <PinInput v-model="pin" id="pin-new" label="6-digit PIN" />
    <PinInput ref="confirmInput" v-model="pin2" id="pin-confirm" label="Confirm PIN" />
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
    <div v-if="showPrivacy" class="rounded-[10px] bg-chalk p-3 text-xs leading-relaxed text-stone-700">
      {{ infoStore.info.facilityName }} collects your mobile number, name, email and payment screenshots only to manage
      your court bookings: confirming bookings, sending receipts and reminders, and contacting you about your booking.
      Only the facility's staff can see your details. We don't sell or share them. Under the Data Privacy Act of 2012
      (RA 10173), you can ask the owner to see, correct or delete your data at any time.
    </div>
    <p v-if="error" class="error-box">{{ error }}</p>
    <button
      type="submit"
      class="btn-primary w-full"
      :disabled="busy || registerMissing.length > 0"
    >
      {{ busy ? 'Creating account…' : 'Create account' }}
    </button>
    <MissingHint :items="registerMissing" />
    <p class="text-center text-sm text-stone-600">
      Already have an account?
      <button type="button" class="font-semibold text-brand-700 underline" @click="switchToSignIn">Sign in</button>
    </p>
    <button v-if="showCancel" type="button" class="btn-secondary w-full" @click="emit('cancel')">Cancel</button>
  </form>
</template>
