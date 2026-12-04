<script setup>
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import AppModal from '@/components/AppModal.vue';
import BookingRow from '@/components/admin/BookingRow.vue';
import { useAuthStore } from '@/stores/auth';
import { dateTime, formatPhone } from '@/utils/format';

const auth = useAuthStore();
const q = ref('');
const blockedOnly = ref(false);
const players = ref([]);
const error = ref('');
const detail = ref(null); // { player, bookings }
const showAdd = ref(false);
const addForm = reactive({ phone: '', name: '', role: 'ADMIN' });
const shownPin = ref(null); // { who, pin } — a temporary PIN, shown once

async function giveTempPin(player) {
  if (!confirm(`Set a new temporary PIN for ${player.name || 'this player'}? Their current PIN stops working.`)) return;
  try {
    const { pin } = await adminApi.tempPin(player.id);
    shownPin.value = { who: player.name || formatPhone(player.phone), pin };
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function load() {
  try {
    players.value = (await adminApi.players({ q: q.value || undefined, blocked: blockedOnly.value || undefined })).players;
    error.value = '';
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function openPlayer(p) {
  try {
    detail.value = await adminApi.player(p.id);
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function act(fn) {
  try {
    const { player } = await fn();
    detail.value = { ...detail.value, player: { ...detail.value.player, ...player } };
    load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function addPerson() {
  try {
    const { player, pin } = await adminApi.addPlayer({ ...addForm });
    showAdd.value = false;
    if (pin) shownPin.value = { who: player.name, pin };
    Object.assign(addForm, { phone: '', name: '', role: 'ADMIN' });
    load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="page-title">Players</h1>
      <button class="btn-secondary btn-sm" @click="showAdd = true">Add staff / admin</button>
    </div>

    <form class="flex flex-wrap gap-2" @submit.prevent="load">
      <input v-model="q" class="input min-w-48 flex-1" placeholder="Name, phone or email" />
      <label class="flex items-center gap-1.5 text-sm">
        <input v-model="blockedOnly" type="checkbox" class="size-4 accent-brand-700" @change="load" /> Blocked only
      </label>
      <button class="btn-primary">Search</button>
    </form>

    <p v-if="error" class="error-box">{{ error }}</p>

    <div class="space-y-2">
      <button
        v-for="p in players"
        :key="p.id"
        class="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-left text-sm hover:border-brand-500"
        @click="openPlayer(p)"
      >
        <div class="min-w-0">
          <p class="font-semibold">
            {{ p.name || '(no name yet)' }}
            <span v-if="p.role === 'ADMIN'" class="ml-1 rounded bg-stone-800 px-1.5 text-[10px] font-bold text-white">ADMIN</span>
          </p>
          <p class="text-xs text-stone-600">
            {{ formatPhone(p.phone) }}<template v-if="p.email"> · {{ p.email }}</template> · {{ p.bookingCount }}
            booking{{ p.bookingCount === 1 ? '' : 's' }}<template v-if="!p.hasPin"> · <span class="text-amber-700">no PIN</span></template>
          </p>
        </div>
        <div class="shrink-0 text-right text-xs">
          <span v-if="p.isBookingBlocked" class="rounded bg-red-600 px-1.5 py-0.5 font-semibold text-white">Blocked</span>
          <span v-else-if="p.noShowCount" class="font-semibold text-red-700">{{ p.noShowCount }} no-show</span>
        </div>
      </button>
      <p v-if="!players.length" class="card text-center text-sm text-stone-500">No players found.</p>
    </div>

    <AppModal v-if="detail" :title="detail.player.name || 'Player'" @close="detail = null">
      <div class="space-y-4">
        <div class="text-sm">
          <p><a :href="`tel:${detail.player.phone}`" class="text-brand-700 underline">{{ formatPhone(detail.player.phone) }}</a></p>
          <p v-if="detail.player.email"><a :href="`mailto:${detail.player.email}`" class="text-brand-700 underline">{{ detail.player.email }}</a></p>
          <p class="text-stone-600">Joined {{ dateTime(detail.player.createdAt) }} · {{ detail.player.noShowCount }} no-show strike(s)</p>
          <p v-if="detail.player.isBookingBlocked" class="mt-2 rounded-lg bg-red-50 px-2 py-1 text-red-700">
            Online booking is blocked for this player.
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button v-if="detail.player.isBookingBlocked" class="btn-primary flex-1" @click="act(() => adminApi.unblockPlayer(detail.player.id))">
            Reinstate (reset strikes)
          </button>
          <button v-else class="btn-secondary flex-1" @click="act(() => adminApi.blockPlayer(detail.player.id))">Block online booking</button>
          <button
            v-if="detail.player.id !== auth.user?.id"
            class="btn-ghost flex-1"
            @click="act(() => adminApi.setRole(detail.player.id, detail.player.role === 'ADMIN' ? 'PLAYER' : 'ADMIN'))"
          >
            {{ detail.player.role === 'ADMIN' ? 'Remove admin' : 'Make admin' }}
          </button>
          <button class="btn-ghost w-full" @click="giveTempPin(detail.player)">
            {{ detail.player.hasPin ? 'Forgot PIN? Set a temporary PIN' : 'Set a PIN for this account' }}
          </button>
        </div>
        <div class="space-y-2">
          <h3 class="text-sm font-semibold">Recent bookings</h3>
          <p v-if="!detail.bookings.length" class="text-sm text-stone-500">No bookings yet.</p>
          <BookingRow v-for="b in detail.bookings" :key="b.id" :booking="b" show-date />
        </div>
      </div>
    </AppModal>

    <AppModal v-if="showAdd" title="Add staff or admin" @close="showAdd = false">
      <form class="space-y-3" @submit.prevent="addPerson">
        <p class="text-sm text-stone-600">
          They sign in with this phone number and a 6-digit PIN. You'll see a temporary PIN to give them; they can change it in Account.
        </p>
        <div>
          <label class="label">Mobile number</label>
          <input v-model="addForm.phone" type="tel" class="input" placeholder="0917 123 4567" />
        </div>
        <div>
          <label class="label">Name</label>
          <input v-model="addForm.name" class="input" />
        </div>
        <div>
          <label class="label">Role</label>
          <select v-model="addForm.role" class="input">
            <option value="ADMIN">Admin (full access)</option>
            <option value="PLAYER">Player</option>
          </select>
        </div>
        <button class="btn-primary w-full" :disabled="!addForm.phone || addForm.name.trim().length < 2">Save</button>
      </form>
    </AppModal>

    <AppModal v-if="shownPin" title="Temporary PIN" @close="shownPin = null">
      <div class="space-y-3 text-center">
        <p class="text-sm text-stone-600">Give this PIN to <span class="font-semibold">{{ shownPin.who }}</span>. It's shown only once.</p>
        <p class="font-mono text-4xl font-bold tracking-[0.3em] text-brand-800">{{ shownPin.pin }}</p>
        <p class="text-xs text-stone-500">They can change it after signing in, under Account → Change PIN.</p>
        <button class="btn-primary w-full" @click="shownPin = null">Done</button>
      </div>
    </AppModal>
  </div>
</template>
