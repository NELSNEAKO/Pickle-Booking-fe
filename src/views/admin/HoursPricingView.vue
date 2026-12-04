<script setup>
import { onMounted, reactive, ref } from 'vue';
import { adminApi } from '@/api';
import { errorMessage } from '@/api/http';
import { DAY_NAMES, DAY_SHORT, hourLabel, peso } from '@/utils/format';

const hours = ref([]);
const rules = ref([]);
const courts = ref([]);
const defaultPrice = ref(300);
const error = ref('');
const saved = ref('');
const editing = ref(null); // rule id or 'new'
const ruleForm = reactive({ label: '', courtId: null, daysOfWeek: [], startHour: 17, endHour: 22, price: 350 });

const hourOptions = Array.from({ length: 25 }, (_, i) => i);

function flash(msg) {
  saved.value = msg;
  setTimeout(() => (saved.value = ''), 2000);
}

async function load() {
  try {
    const [h, r, c, s] = await Promise.all([adminApi.hours(), adminApi.pricingRules(), adminApi.courts(), adminApi.settings()]);
    hours.value = DAY_NAMES.map(
      (_, dayOfWeek) => h.hours.find((x) => x.dayOfWeek === dayOfWeek) || { dayOfWeek, openHour: 6, closeHour: 22, isClosed: true },
    ).map(({ dayOfWeek, openHour, closeHour, isClosed }) => ({ dayOfWeek, openHour, closeHour, isClosed }));
    rules.value = r.rules;
    courts.value = c.courts;
    defaultPrice.value = s.settings.defaultPricePerHourCentavos / 100;
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function saveHours() {
  error.value = '';
  try {
    await adminApi.saveHours(hours.value);
    flash('Opening hours saved.');
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function saveDefaultPrice() {
  error.value = '';
  try {
    await adminApi.saveSettings({ defaultPricePerHourCentavos: Math.round(Number(defaultPrice.value) * 100) });
    flash('Regular rate saved.');
  } catch (err) {
    error.value = errorMessage(err);
  }
}

function editRule(rule) {
  editing.value = rule?.id || 'new';
  Object.assign(
    ruleForm,
    rule
      ? { label: rule.label, courtId: rule.courtId, daysOfWeek: [...rule.daysOfWeek], startHour: rule.startHour, endHour: rule.endHour, price: rule.pricePerHourCentavos / 100 }
      : { label: 'Peak', courtId: null, daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startHour: 17, endHour: 22, price: 350 },
  );
}

function toggleDay(d) {
  const i = ruleForm.daysOfWeek.indexOf(d);
  i >= 0 ? ruleForm.daysOfWeek.splice(i, 1) : ruleForm.daysOfWeek.push(d);
}

async function saveRule() {
  error.value = '';
  const body = {
    label: ruleForm.label.trim(),
    courtId: ruleForm.courtId || null,
    daysOfWeek: [...ruleForm.daysOfWeek].sort(),
    startHour: Number(ruleForm.startHour),
    endHour: Number(ruleForm.endHour),
    pricePerHourCentavos: Math.round(Number(ruleForm.price) * 100),
  };
  try {
    if (editing.value === 'new') await adminApi.createRule(body);
    else await adminApi.updateRule(editing.value, body);
    editing.value = null;
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

async function deleteRule(rule) {
  if (!confirm(`Delete the "${rule.label}" price?`)) return;
  try {
    await adminApi.deleteRule(rule.id);
    await load();
  } catch (err) {
    error.value = errorMessage(err);
  }
}

function courtName(id) {
  return id ? courts.value.find((c) => c.id === id)?.name || 'Unknown court' : 'All courts';
}

function daysLabel(days) {
  return days.length === 7 ? 'Every day' : days.map((d) => DAY_SHORT[d]).join(', ');
}

onMounted(load);
</script>

<template>
  <div class="mx-auto max-w-2xl space-y-6">
    <h1 class="page-title">Hours & pricing</h1>
    <p v-if="error" class="error-box">{{ error }}</p>
    <p v-if="saved" class="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-800">{{ saved }}</p>

    <section class="card space-y-3">
      <h2 class="font-semibold">Opening hours</h2>
      <div v-for="h in hours" :key="h.dayOfWeek" class="flex flex-wrap items-center gap-2 text-sm">
        <span class="w-24 font-medium">{{ DAY_NAMES[h.dayOfWeek] }}</span>
        <label class="flex items-center gap-1.5">
          <input v-model="h.isClosed" type="checkbox" class="size-4 accent-brand-700" /> Closed
        </label>
        <template v-if="!h.isClosed">
          <select v-model.number="h.openHour" class="input w-auto py-1.5">
            <option v-for="o in hourOptions.slice(0, 24)" :key="o" :value="o">{{ hourLabel(o) }}</option>
          </select>
          <span>to</span>
          <select v-model.number="h.closeHour" class="input w-auto py-1.5">
            <option v-for="o in hourOptions.slice(1)" :key="o" :value="o">{{ o === 24 ? 'Midnight' : hourLabel(o) }}</option>
          </select>
        </template>
      </div>
      <button class="btn-primary" @click="saveHours">Save hours</button>
    </section>

    <section class="card space-y-3">
      <h2 class="font-semibold">Regular rate</h2>
      <p class="text-sm text-stone-600">Price per court per hour, used when no special price below applies.</p>
      <form class="flex gap-2" @submit.prevent="saveDefaultPrice">
        <div class="relative flex-1">
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-500">₱</span>
          <input v-model="defaultPrice" type="number" min="0" step="1" class="input pl-7" />
        </div>
        <button class="btn-primary">Save</button>
      </form>
    </section>

    <section class="card space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="font-semibold">Special prices (peak / off-peak)</h2>
        <button v-if="!editing" class="btn-secondary btn-sm" @click="editRule(null)">Add price</button>
      </div>
      <p class="text-sm text-stone-600">A court-specific price wins over an "All courts" price.</p>

      <div v-for="r in rules" :key="r.id" class="flex items-center justify-between gap-2 rounded-xl border border-stone-200 px-3 py-2 text-sm">
        <div>
          <p class="font-semibold">{{ r.label }} · {{ peso(r.pricePerHourCentavos) }}/hr</p>
          <p class="text-xs text-stone-600">
            {{ courtName(r.courtId) }} · {{ daysLabel(r.daysOfWeek) }} · {{ hourLabel(r.startHour) }}–{{ r.endHour === 24 ? 'Midnight' : hourLabel(r.endHour) }}
          </p>
        </div>
        <div class="flex gap-1">
          <button class="btn-ghost btn-sm" @click="editRule(r)">Edit</button>
          <button class="btn-ghost btn-sm text-red-700" @click="deleteRule(r)">Delete</button>
        </div>
      </div>
      <p v-if="!rules.length && !editing" class="text-sm text-stone-500">No special prices.</p>

      <form v-if="editing" class="space-y-3 rounded-xl bg-stone-100 p-3" @submit.prevent="saveRule">
        <div class="grid gap-2 sm:grid-cols-2">
          <div>
            <label class="label">Name</label>
            <input v-model="ruleForm.label" class="input" placeholder="Peak" />
          </div>
          <div>
            <label class="label">Price per hour (₱)</label>
            <input v-model="ruleForm.price" type="number" min="0" class="input" />
          </div>
          <div>
            <label class="label">Court</label>
            <select v-model="ruleForm.courtId" class="input">
              <option :value="null">All courts</option>
              <option v-for="c in courts" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div class="flex items-end gap-2">
            <div class="flex-1">
              <label class="label">From</label>
              <select v-model.number="ruleForm.startHour" class="input">
                <option v-for="o in hourOptions.slice(0, 24)" :key="o" :value="o">{{ hourLabel(o) }}</option>
              </select>
            </div>
            <div class="flex-1">
              <label class="label">To</label>
              <select v-model.number="ruleForm.endHour" class="input">
                <option v-for="o in hourOptions.slice(1)" :key="o" :value="o">{{ o === 24 ? 'Midnight' : hourLabel(o) }}</option>
              </select>
            </div>
          </div>
        </div>
        <div>
          <label class="label">Days</label>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="(d, i) in DAY_SHORT"
              :key="d"
              type="button"
              class="rounded-lg px-3 py-1.5 text-sm font-medium ring-1"
              :class="ruleForm.daysOfWeek.includes(i) ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white ring-stone-300'"
              @click="toggleDay(i)"
            >
              {{ d }}
            </button>
          </div>
        </div>
        <div class="flex gap-2">
          <button type="button" class="btn-secondary" @click="editing = null">Cancel</button>
          <button class="btn-primary" :disabled="!ruleForm.label.trim() || !ruleForm.daysOfWeek.length">Save price</button>
        </div>
      </form>
    </section>
  </div>
</template>
