<script setup>
import { useInfoStore } from '@/stores/info';

const infoStore = useInfoStore();
</script>

<template>
  <article class="mx-auto max-w-2xl space-y-5 text-sm leading-relaxed text-stone-700">
    <header>
      <h1 class="text-2xl font-bold tracking-tight text-stone-900">Privacy Policy</h1>
      <p class="text-stone-500">{{ infoStore.info.facilityName }} · Court booking website</p>
    </header>

    <p>
      This page explains what personal information {{ infoStore.info.facilityName }} ("we") collects when you book a court
      on this website, why we collect it, and your rights under the Philippine Data Privacy Act of 2012 (Republic Act No. 10173).
    </p>

    <section class="space-y-2">
      <h2 class="text-base font-semibold text-stone-900">What we collect</h2>
      <ul class="list-disc space-y-1 pl-5">
        <li><strong>Mobile number</strong> — identifies your account and lets our staff contact you about a booking.</li>
        <li><strong>First and last name</strong> — so staff know who booked.</li>
        <li><strong>Email address</strong> — for your booking receipt, reference number, reminders and PIN reset links.</li>
        <li><strong>6-digit PIN</strong> — stored only in scrambled (hashed) form; nobody, including our staff, can read it.</li>
        <li><strong>Bookings and payments</strong> — court, date, time, amounts, and the payment screenshot you upload.</li>
      </ul>
    </section>

    <section class="space-y-2">
      <h2 class="text-base font-semibold text-stone-900">How we use it</h2>
      <ul class="list-disc space-y-1 pl-5">
        <li>To create your account and let you sign in.</li>
        <li>To hold, check and confirm your bookings, and to verify your payment.</li>
        <li>To email you about your bookings: booking received, confirmation, rejection, reminders and PIN resets.</li>
        <li>To keep records of bookings and payments for the facility's operations.</li>
      </ul>
      <p>
        We only send emails about your own bookings and account. <strong>We do not send marketing or newsletters</strong>,
        and we never sell, rent or share your information for advertising.
      </p>
    </section>

    <section class="space-y-2">
      <h2 class="text-base font-semibold text-stone-900">Who can see it</h2>
      <p>
        Only the facility's owner and authorized staff can see your details and payment screenshots. Other players cannot.
        We use trusted service providers to run this website, and they process data only on our behalf: our database host
        (MongoDB Atlas), website and server hosting (Vercel, Render), and email delivery (Mailjet).
      </p>
    </section>

    <section class="space-y-2">
      <h2 class="text-base font-semibold text-stone-900">How long we keep it</h2>
      <p>
        We keep your account and booking history while your account is in use and as long as needed for the facility's
        records. You can ask us to delete your account and data at any time (see below).
      </p>
    </section>

    <section class="space-y-2">
      <h2 class="text-base font-semibold text-stone-900">Your rights</h2>
      <p>
        Under the Data Privacy Act, you have the right to be informed, to access your data, to correct it, to object to its
        processing, to have it deleted or blocked, and to file a complaint with the National Privacy Commission. You can
        update your name and email yourself under <RouterLink to="/account" class="font-semibold text-brand-700 underline">Account</RouterLink>.
        For anything else, contact us.
      </p>
    </section>

    <section class="space-y-2">
      <h2 class="text-base font-semibold text-stone-900">Contact us</h2>
      <p>
        {{ infoStore.info.facilityName }}<template v-if="infoStore.info.address">, {{ infoStore.info.address }}</template>
      </p>
      <p v-if="infoStore.info.contactPhone">
        Phone: <a :href="`tel:${infoStore.info.contactPhone}`" class="font-semibold text-brand-700 underline">{{ infoStore.info.contactPhone }}</a>
      </p>
      <p v-if="infoStore.info.messengerUrl">
        Messenger: <a :href="infoStore.info.messengerUrl" target="_blank" rel="noopener" class="font-semibold text-brand-700 underline">message us</a>
      </p>
      <p v-if="!infoStore.info.contactPhone && !infoStore.info.messengerUrl">Please ask our staff at the venue.</p>
    </section>

    <p class="text-xs text-stone-500">We may update this policy; the latest version is always on this page.</p>
  </article>
</template>
