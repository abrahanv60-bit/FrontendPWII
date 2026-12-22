<script setup lang="ts">
import {
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  X,
} from "lucide-vue-next";
import { useToastStore, type ToastTone } from "@/stores/toastStore";

const toastStore = useToastStore();

function toneClasses(tone: ToastTone): string {
  switch (tone) {
    case "success":
      return "border-emerald-200 bg-white text-slate-900";
    case "error":
      return "border-rose-200 bg-white text-slate-900";
    case "warning":
      return "border-amber-200 bg-white text-slate-900";
    default:
      return "border-indigo-200 bg-white text-slate-900";
  }
}

function iconClasses(tone: ToastTone): string {
  switch (tone) {
    case "success":
      return "text-emerald-600";
    case "error":
      return "text-rose-600";
    case "warning":
      return "text-amber-600";
    default:
      return "text-indigo-600";
  }
}
</script>

<template>
  <div
    class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5"
    aria-live="polite"
  >
    <TransitionGroup
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-for="item in toastStore.items"
        :key="item.id"
        class="pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ring-1 ring-slate-900/5"
        :class="toneClasses(item.tone)"
      >
        <div class="mt-0.5 shrink-0" :class="iconClasses(item.tone)">
          <CheckCircle2 v-if="item.tone === 'success'" class="h-5 w-5" />
          <AlertCircle v-else-if="item.tone === 'error'" class="h-5 w-5" />
          <AlertTriangle v-else-if="item.tone === 'warning'" class="h-5 w-5" />
          <Info v-else class="h-5 w-5" />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold">{{ item.title }}</p>
          <p v-if="item.message" class="mt-0.5 text-xs text-slate-600">
            {{ item.message }}
          </p>
        </div>
        <button
          type="button"
          class="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label="Cerrar notificación"
          @click="toastStore.remove(item.id)"
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
