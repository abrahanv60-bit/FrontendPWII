import { ref } from "vue";
import { defineStore } from "pinia";

export type ToastTone = "success" | "info" | "warning" | "error";

export interface ToastItem {
  id: number;
  title: string;
  message?: string;
  tone: ToastTone;
}

let nextToastId = 1;

export const useToastStore = defineStore("toast", () => {
  const items = ref<ToastItem[]>([]);

  function push(
    title: string,
    options?: { message?: string; tone?: ToastTone; durationMs?: number },
  ) {
    const id = nextToastId++;
    const tone = options?.tone ?? "info";
    const durationMs = options?.durationMs ?? 3800;

    items.value.push({
      id,
      title,
      message: options?.message,
      tone,
    });

    if (durationMs > 0) {
      setTimeout(() => remove(id), durationMs);
    }
  }

  function remove(id: number) {
    items.value = items.value.filter((t) => t.id !== id);
  }

  return {
    items,
    push,
    remove,
    success: (title: string, message?: string) =>
      push(title, { message, tone: "success" }),
    info: (title: string, message?: string) =>
      push(title, { message, tone: "info" }),
    warning: (title: string, message?: string) =>
      push(title, { message, tone: "warning" }),
    error: (title: string, message?: string) =>
      push(title, { message, tone: "error" }),
  };
});
