<script setup>
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import ProofUpload from '@/components/payment/ProofUpload.vue';

// QR codes players pay with at checkout (GCash, Maya, bank...). At least one active is needed to take bookings.
const methods = ref([]);
const error = ref('');
const busy = ref(false);
const editing = ref(null); // method id or 'new'
const form = reactive({ label: '', accountName: '', accountNumber: '', qrImage: '' });

async function load() {
  try {
    methods.value = (await adminApi.paymentMethods()).methods;
  } catch (err) {
    error.value = errorMessage(err);
  }
}

function edit(m) {
  error.value = '';
  editing.value = m?.id || 'new';
  Object.assign(form, { label: m?.label || '', accountName: m?.accountName || '', accountNumber: m?.accountNumber || '', qrImage: '' });
}

async function save() {
  error.value = '';
  busy.value = true;
  try {
    const body = { label: form.label.trim(), accountName: form.accountName.trim(), accountNumber: form.accountNumber.trim() };
    if (form.qrImage) body.qrImage = form.qrImage;
    if (editing.value === 'new') {
      await adminApi.createPaymentMethod({ ...body, sortOrder: methods.value.length });
    } else {
      await adminApi.updatePaymentMethod(editing.value, body);
    }
    editing.value = null;
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  } finally {
    busy.value = false;
  }
}

async function toggle(m) {
  try {
    await adminApi.updatePaymentMethod(m.id, { isActive: !m.isActive });
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function remove(m) {
  if (!confirm(`Remove ${m.label}? Players won't see this QR anymore.`)) return;
  try {
    await adminApi.deletePaymentMethod(m.id);
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

onMounted(load);
</script>

<template>
  <section class="card space-y-3">
    <div class="flex items-center justify-between gap-3">
      <div>
        <h2 class="font-semibold">Payment QR codes</h2>
        <p class="text-sm text-stone-600">Players scan one of these to pay, then upload a screenshot.</p>
      </div>
      <button v-if="!editing" type="button" class="btn-secondary btn-sm shrink-0" @click="edit(null)">Add QR</button>
    </div>

    <p v-if="!methods.length && !editing" class="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
      No QR codes yet — players can't book until you add at least one.
    </p>

    <div v-for="m in methods" :key="m.id" class="flex items-center gap-3 rounded-xl border border-stone-200 p-2" :class="{ 'opacity-60': !m.isActive }">
      <img :src="m.qrUrl" :alt="`${m.label} QR`" class="h-16 w-16 rounded-lg object-cover ring-1 ring-stone-200" />
      <div class="min-w-0 flex-1 text-sm">
        <p class="font-semibold">{{ m.label }} <span v-if="!m.isActive" class="text-xs font-normal text-stone-500">(hidden)</span></p>
        <p class="truncate text-xs text-stone-600">{{ [m.accountName, m.accountNumber].filter(Boolean).join(' · ') || '—' }}</p>
      </div>
      <div class="flex shrink-0 flex-col gap-1 sm:flex-row">
        <button type="button" class="btn-ghost btn-sm" @click="edit(m)">Edit</button>
        <button type="button" class="btn-ghost btn-sm" @click="toggle(m)">{{ m.isActive ? 'Hide' : 'Show' }}</button>
        <button type="button" class="btn-ghost btn-sm text-red-700" @click="remove(m)">Remove</button>
      </div>
    </div>

    <form v-if="editing" class="space-y-3 rounded-xl bg-stone-100 p-3" @submit.prevent="save">
      <div class="grid gap-2 sm:grid-cols-3">
        <div>
          <label class="label" for="pm-label">Name</label>
          <input id="pm-label" v-model="form.label" class="input" placeholder="GCash" />
        </div>
        <div>
          <label class="label" for="pm-name">Account name</label>
          <input id="pm-name" v-model="form.accountName" class="input" placeholder="Juan D." />
        </div>
        <div>
          <label class="label" for="pm-number">Number</label>
          <input id="pm-number" v-model="form.accountNumber" class="input" placeholder="0917 123 4567" />
        </div>
      </div>
      <ProofUpload v-model="form.qrImage" :label="editing === 'new' ? 'QR code image' : 'New QR image (optional)'" />
      <p v-if="error" class="error-box">{{ error }}</p>
      <div class="flex gap-2">
        <button type="button" class="btn-secondary" @click="editing = null">Cancel</button>
        <button class="btn-primary" :disabled="busy || !form.label.trim() || (editing === 'new' && !form.qrImage)">
          {{ busy ? 'Saving…' : 'Save' }}
        </button>
      </div>
    </form>
    <p v-else-if="error" class="error-box">{{ error }}</p>
  </section>
</template>
