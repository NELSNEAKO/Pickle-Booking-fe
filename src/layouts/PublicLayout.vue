<script setup>
import { useRouter } from 'vue-router';
import { site } from '@/config/site';
import { useAuthStore } from '@/stores/auth';
import { useInfoStore } from '@/stores/info';

const auth = useAuthStore();
const infoStore = useInfoStore();
const router = useRouter();

async function signOut() {
  await auth.logout();
  router.push({ name: 'home' });
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="sticky top-0 z-20 border-b border-brand-800 bg-brand-700 text-white">
      <div class="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <RouterLink to="/" class="flex min-w-0 items-center gap-2 font-bold">
          <img :src="site.logo" alt="" class="size-7 shrink-0" />
          <!-- On phones the signed-in menu needs the room, so the logo stands in for the name. -->
          <span class="truncate" :class="auth.isLoggedIn ? 'hidden sm:inline' : ''">{{ infoStore.info.facilityName }}</span>
        </RouterLink>
        <nav class="flex shrink-0 items-center gap-1 text-sm font-medium">
          <RouterLink v-if="auth.isAdmin" to="/admin" class="rounded-lg px-2.5 py-1.5 hover:bg-brand-800">Admin</RouterLink>
          <RouterLink v-if="auth.isLoggedIn" to="/bookings" class="rounded-lg px-2.5 py-1.5 hover:bg-brand-800">
            My bookings
          </RouterLink>
          <RouterLink v-if="auth.isLoggedIn" to="/account" class="rounded-lg px-2.5 py-1.5 hover:bg-brand-800">
            Account
          </RouterLink>
          <button v-if="auth.isLoggedIn" class="rounded-lg px-2.5 py-1.5 hover:bg-brand-800" @click="signOut">
            Sign out
          </button>
          <RouterLink v-else to="/login" class="rounded-lg bg-highlight px-3 py-1.5 font-semibold text-brand-800">
            Sign in
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-3xl flex-1 px-4 py-5">
      <RouterView />
    </main>

    <footer class="border-t border-stone-200 bg-white">
      <div class="mx-auto max-w-3xl space-y-1 px-4 py-4 text-xs text-stone-500">
        <p class="font-semibold text-stone-700">{{ infoStore.info.facilityName }}</p>
        <p v-if="infoStore.info.address">{{ infoStore.info.address }}</p>
        <p v-if="infoStore.info.contactPhone">
          Contact: <a :href="`tel:${infoStore.info.contactPhone}`" class="underline">{{ infoStore.info.contactPhone }}</a>
        </p>
        <p><RouterLink to="/privacy" class="underline">Privacy Policy</RouterLink></p>
      </div>
    </footer>
  </div>
</template>
