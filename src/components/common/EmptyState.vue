<script setup lang="ts">
import { PackageSearch } from "lucide-vue-next";

defineProps<{
  title: string;
  description?: string;
  actionLabel?: string;
}>();

defineEmits<{
  action: [];
}>();
</script>

<template>
  <div
    class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"
  >
    <div
      class="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"
    >
      <slot name="icon">
        <PackageSearch class="h-6 w-6" />
      </slot>
    </div>
    <h3 class="mt-4 text-base font-semibold text-slate-900">{{ title }}</h3>
    <p v-if="description" class="mt-1.5 max-w-md text-sm text-slate-500">
      {{ description }}
    </p>
    <button
      v-if="actionLabel"
      type="button"
      class="mt-5 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </button>
  </div>
</template>
