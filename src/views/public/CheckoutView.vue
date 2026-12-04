<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { bookingApi, publicApi } from '@/api';
import { errorCode, errorMessage } from '@/api/http';
import PinAuthFlow from '@/components/auth/PinAuthFlow.vue';
import ProofUpload from '@/components/payment/ProofUpload.vue';
import AppIcon from '@/components/ui/AppIcon.vue';
import MissingHint from '@/components/ui/MissingHint.vue';
import { useAuthStore } from '@/stores/auth';
import { clearCheckout, readCheckout } from '@/utils/checkout';
import { hourRangeLabel, longDate, peso } from '@/utils/format';

// Checkout: sign in / sign up → summary → pay by QR + upload proof.
// The grid stores the selection in sessionStorage; ?ref=PB-XXXXX resumes payment for an existing hold.

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const selection = ref(null); // { date, courtId, courtName, startHour, hours, totalCentavos }
const step = ref('loading'); // auth | summary | payment | expired | empty
const booking = ref(null);
const methods = ref([]);
const chosenLabel = ref('');
const amountPesos = ref('');
const proof = ref('');
const emailDraft = ref('');
const editingEmail = ref(false);
const busy = ref(false);
const error = ref('');
const secondsLeft = ref(0);
let timer = null;

const chosen = computed(() => methods.value.find((m) => m.label === chosenLabel.value));
const amountCentavos = computed(() => Math.round(Number(amountPesos.value || 0) * 100));
const balanceCentavos = computed(() => Math.max(0, (booking.value?.totalCentavos ?? 0) - amountCentavos.value));
const countdown = computed(() => {
  const m = Math.floor(secondsLeft.value / 60);
  const s = String(secondsLeft.value % 60).padStart(2, '0');
  return `${m}:${s}`;
});
// What's still needed before the booking can be submitted (shown under the disabled button).
const paymentMissing = computed(() => {
  const total = booking.value?.totalCentavos ?? 0;
  return [
    !chosen.value && 'choose which QR you paid with',
    (amountCentavos.value < 100 || amountCentavos.value > total) && `the amount you paid (₱1 to ${peso(total)})`,
    !proof.value && 'your payment screenshot',
  ].filter(Boolean);
});
const canSubmit = computed(() => paymentMissing.value.length === 0);
// Under 3 minutes left: warn so nobody loses the slot mid-payment.
const timeLow = computed(() => secondsLeft.value > 0 && secondsLeft.value < 180);

// Sign in · Summary · Pay
const STEPS = ['Sign in', 'Summary', 'Pay'];
const stepIndex = computed(() => ({ auth: 0, summary: 1, payment: 2 })[step.value] ?? -1);

function afterSignIn() {
  emailDraft.value = auth.user?.email || '';
  editingEmail.value = !auth.user?.email;
  step.value = 'summary';
}

async function saveEmail() {
  error.value = '';
  try {
    await auth.updateProfile({ email: emailDraft.value });
    editingEmail.value = false;
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function continueToPayment() {
  error.value = '';
  busy.value = true;
  try {
    const { courtId, date, startHour, hours } = selection.value;
    booking.value = (await bookingApi.create({ courtId, date, startHour, hours })).booking;
    clearCheckout();
    router.replace({ query: { ref: booking.value.referenceNo } }); // survives a page refresh
    await enterPayment();
  } catch (err) {
    error.value = errorMessage(err);
    if (errorCode(err) === 'EMAIL_REQUIRED') editingEmail.value = true;
  } finally {
    busy.value = false;
  }
}

async function enterPayment() {
  methods.value = (await publicApi.paymentMethods()).methods;
  if (methods.value.length === 1) chosenLabel.value = methods.value[0].label;
  amountPesos.value = String(booking.value.totalCentavos / 100);
  step.value = 'payment';
  startCountdown();
}

function startCountdown() {
  clearInterval(timer);
  const tick = () => {
    secondsLeft.value = Math.max(0, Math.round((new Date(booking.value.holdExpiresAt) - Date.now()) / 1000));
    if (secondsLeft.value === 0) {
      clearInterval(timer);
      step.value = 'expired';
    }
  };
  tick();
  timer = setInterval(tick, 1000);
}

async function submitPayment() {
  error.value = '';
  busy.value = true;
  try {
    const { booking: b } = await bookingApi.submitPayment(booking.value.referenceNo, {
      methodLabel: chosenLabel.value,
      amountCentavos: amountCentavos.value,
      image: proof.value,
    });
    clearInterval(timer);
    router.replace({ name: 'booking', params: { ref: b.referenceNo } });
  } catch (err) {
    error.value = errorMessage(err);
    if (errorCode(err) === 'HOLD_EXPIRED') step.value = 'expired';
  } finally {
    busy.value = false;
  }
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* not available */
  }
}

onMounted(async () => {
  await auth.ensureLoaded();
  const heldRef = route.query.ref;
  if (heldRef) {
    // Resume paying for a held booking.
    if (!auth.isLoggedIn) return router.replace({ name: 'login', query: { redirect: route.fullPath } });
    try {
      booking.value = (await bookingApi.get(heldRef)).booking;
    } catch (err) {
      error.value = errorMessage(err);
      step.value = 'empty';
      return;
    }
    if (booking.value.status !== 'AWAITING_PAYMENT') {
      return router.replace({ name: 'booking', params: { ref: booking.value.referenceNo } });
    }
    selection.value = {
      courtName: booking.value.court.name,
      date: booking.value.startAt,
      hours: booking.value.hours,
      totalCentavos: booking.value.totalCentavos,
    };
    return enterPayment();
  }
  selection.value = readCheckout();
  if (!selection.value) return (step.value = 'empty');
  if (auth.isLoggedIn) afterSignIn();
  else step.value = 'auth';
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <div class="mx-auto max-w-md space-y-4">
    <!-- What's being booked (always visible) -->
    <div v-if="selection" class="flex items-center justify-between gap-3 rounded-[14px] bg-ink px-4 py-3 text-white">
      <div class="min-w-0">
        <p class="display truncate text-lg">{{ selection.courtName }} · {{ longDate(selection.date) }}</p>
        <p class="text-xs text-white/70">
          <template v-if="selection.startHour !== undefined">{{ hourRangeLabel(selection.startHour, selection.hours) }} · </template>
          {{ selection.hours }} hr{{ selection.hours > 1 ? 's' : '' }}
        </p>
      </div>
      <p class="display shrink-0 text-2xl text-ball">{{ peso(selection.totalCentavos) }}</p>
    </div>

    <!-- Sign in · Summary · Pay, joined by court lines -->
    <ol v-if="stepIndex >= 0" class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide" aria-label="Checkout steps">
      <li v-for="(label, i) in STEPS" :key="label" class="flex flex-1 items-center gap-2" :aria-current="i === stepIndex ? 'step' : undefined">
        <span
          class="flex size-6 shrink-0 items-center justify-center rounded-full text-xs"
          :class="i < stepIndex ? 'bg-brand-700 text-white' : i === stepIndex ? 'bg-ball text-ink ring-2 ring-ink' : 'bg-white text-stone-500 ring-1 ring-line'"
        >
          <AppIcon v-if="i < stepIndex" name="check" :size="13" />
          <template v-else>{{ i + 1 }}</template>
        </span>
        <span :class="i === stepIndex ? 'text-ink' : 'text-stone-500'">{{ label }}</span>
        <span
          v-if="i < STEPS.length - 1"
          class="flex-1 border-t-2"
          :class="i < stepIndex ? 'border-brand-700' : 'border-dashed border-line'"
          aria-hidden="true"
        ></span>
      </li>
    </ol>

    <div v-if="step === 'loading'" class="h-48 animate-pulse rounded-[14px] bg-white"></div>

    <div v-else-if="step === 'empty'" class="card space-y-3 text-center">
      <p class="section-title">Nothing to check out</p>
      <p class="text-sm text-stone-600">{{ error || 'Pick a court and time first.' }}</p>
      <RouterLink to="/" class="btn-primary">Book a court</RouterLink>
    </div>

    <!-- A–C. Sign in or create account -->
    <div v-else-if="step === 'auth'" class="card space-y-4">
      <h2 class="section-title">Sign in to book</h2>
      <PinAuthFlow @done="afterSignIn" />
    </div>

    <!-- D. Summary -->
    <div v-else-if="step === 'summary'" class="card space-y-4">
      <div>
        <h2 class="section-title">Booking summary</h2>
        <p class="mt-1 text-sm text-stone-600">Hi {{ auth.user?.firstName || auth.user?.name }}, check the details below.</p>
      </div>
      <dl class="divide-y divide-line text-sm">
        <div class="flex justify-between py-2"><dt class="text-stone-600">Court</dt><dd class="font-semibold">{{ selection.courtName }}</dd></div>
        <div class="flex justify-between py-2"><dt class="text-stone-600">Date</dt><dd class="font-semibold">{{ longDate(selection.date) }}</dd></div>
        <div class="flex justify-between py-2">
          <dt class="text-stone-600">Time</dt><dd class="font-semibold">{{ hourRangeLabel(selection.startHour, selection.hours) }}</dd>
        </div>
        <div class="flex items-baseline justify-between py-2">
          <dt class="text-stone-600">Total</dt><dd class="display text-2xl">{{ peso(selection.totalCentavos) }}</dd>
        </div>
      </dl>
      <div class="rounded-[10px] bg-chalk p-3 text-sm">
        <template v-if="!editingEmail">
          Receipt goes to <span class="font-semibold">{{ auth.user?.email }}</span>
          <button class="ml-1 font-semibold text-brand-700 underline" @click="editingEmail = true">Change</button>
        </template>
        <form v-else class="space-y-2" @submit.prevent="saveEmail">
          <label class="label" for="email-edit">Email for your receipt</label>
          <div class="flex gap-2">
            <input id="email-edit" v-model="emailDraft" type="email" inputmode="email" class="input" />
            <button class="btn-primary" :disabled="!emailDraft.includes('@')">Save</button>
          </div>
        </form>
      </div>
      <p class="text-sm text-stone-600">
        Next, pay by QR (any amount; the rest at the venue) and upload a screenshot. Your slot is held while you pay.
      </p>
      <p v-if="error" class="error-box">{{ error }}</p>
      <button class="btn-primary w-full" :disabled="busy || editingEmail" @click="continueToPayment">
        {{ busy ? 'Holding your slot…' : 'Continue to payment' }}
      </button>
      <MissingHint :items="editingEmail ? ['save your email above'] : []" />
      <RouterLink to="/" class="btn-ghost w-full">Back to the schedule</RouterLink>
    </div>

    <!-- E. Payment -->
    <template v-else-if="step === 'payment'">
      <!-- Hold timer: scoreboard digits; turns red under 3 minutes -->
      <div
        class="space-y-1 rounded-[14px] px-4 py-3 transition-colors"
        :class="timeLow ? 'bg-red-700 text-white' : 'bg-ink text-white'"
        role="timer"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/75">
              <AppIcon name="clock" :size="14" /> Slot held for you
            </p>
            <p class="font-mono text-sm">{{ booking.referenceNo }}</p>
          </div>
          <span class="display text-[2.1rem]" :class="timeLow ? 'text-white' : 'text-ball'">{{ countdown }}</span>
        </div>
        <p v-if="timeLow" class="text-xs font-semibold" aria-live="assertive">
          Less than 3 minutes left. Send your proof now so you don't lose this slot.
        </p>
      </div>

      <div class="card space-y-4">
        <div>
          <h2 class="section-title">1 · Scan and pay</h2>
          <p class="mt-1 text-sm text-stone-600">Choose one, then scan it, or save it and open it in your e-wallet app.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="m in methods"
            :key="m.id"
            type="button"
            class="rounded-[8px] px-4 py-2 text-sm font-semibold ring-1"
            :class="chosenLabel === m.label ? 'bg-ink text-white ring-ink' : 'bg-white text-ink ring-line hover:ring-ink-soft'"
            :aria-pressed="chosenLabel === m.label"
            @click="chosenLabel = m.label"
          >
            {{ m.label }}
          </button>
        </div>
        <div v-if="chosen" class="space-y-3 text-center">
          <img :src="chosen.qrUrl" :alt="`${chosen.label} QR code`" class="mx-auto max-h-72 rounded-[10px] border-2 border-ink p-1" />
          <div v-if="chosen.accountName || chosen.accountNumber" class="text-sm">
            <p v-if="chosen.accountName" class="font-semibold">{{ chosen.accountName }}</p>
            <p v-if="chosen.accountNumber" class="font-mono">
              {{ chosen.accountNumber }}
              <button type="button" class="ml-1 text-xs font-semibold text-brand-700 underline" @click="copy(chosen.accountNumber)">Copy</button>
            </p>
          </div>
          <a :href="chosen.qrUrl" :download="`${chosen.label}-QR.jpg`" class="btn-secondary btn-sm">Save QR</a>
        </div>
      </div>

      <form class="card space-y-4" @submit.prevent="submitPayment">
        <h2 class="section-title">2 · Send your proof</h2>
        <div>
          <label for="amount" class="label">Amount you paid</label>
          <div class="relative">
            <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-500">₱</span>
            <input id="amount" v-model="amountPesos" type="number" inputmode="decimal" min="1" :max="booking.totalCentavos / 100" step="0.01" class="input pl-7" />
          </div>
          <p class="mt-1 text-xs text-stone-600">
            Total {{ peso(booking.totalCentavos) }} ·
            <span class="font-semibold text-ink">{{ balanceCentavos > 0 ? `${peso(balanceCentavos)} to pay at the venue` : 'Fully paid' }}</span>
          </p>
        </div>
        <ProofUpload v-model="proof" />
        <p v-if="error" class="error-box">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="busy || !canSubmit">
          {{ busy ? 'Sending…' : 'Submit booking' }}
        </button>
        <MissingHint :items="busy ? [] : paymentMissing" />
        <p class="text-center text-xs text-stone-500">The owner checks your payment, then confirms your booking by email.</p>
      </form>
    </template>

    <!-- Hold expired -->
    <div v-else-if="step === 'expired'" class="card space-y-3 text-center">
      <p class="section-title">Time ran out</p>
      <p class="text-sm text-stone-600">
        The slot was released because the payment wasn't sent in time. If it's still free, you can book it again.
      </p>
      <RouterLink to="/" class="btn-primary">Back to the schedule</RouterLink>
    </div>
  </div>
</template>
