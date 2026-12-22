import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { wishlistService } from "@/services/wishlistService";
import { ApiError } from "@/types/api";
import type { WishlistItem } from "@/types/wishlist";

export const useWishlistStore = defineStore("wishlist", () => {
  const items = ref<WishlistItem[]>([]);
  const loading = ref(false);
  const pendingVarianteIds = ref<Set<number>>(new Set());

  const totalItems = computed(() => items.value.length);

  const varianteIdsSet = computed(
    () => new Set(items.value.map((i) => i.varianteId)),
  );

  function isInWishlist(varianteId: number | null | undefined): boolean {
    if (!varianteId) return false;
    return varianteIdsSet.value.has(varianteId);
  }

  function isPending(varianteId: number | null | undefined): boolean {
    if (!varianteId) return false;
    return pendingVarianteIds.value.has(varianteId);
  }

  async function fetchWishlist(): Promise<WishlistItem[]> {
    loading.value = true;
    try {
      items.value = await wishlistService.getMias();
      return items.value;
    } catch {
      items.value = [];
      return [];
    } finally {
      loading.value = false;
    }
  }

  async function add(varianteId: number): Promise<void> {
    if (isInWishlist(varianteId)) return;
    pendingVarianteIds.value.add(varianteId);
    try {
      const created = await wishlistService.agregar(varianteId);
      items.value = [
        created,
        ...items.value.filter((i) => i.varianteId !== varianteId),
      ];
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        await fetchWishlist();
        return;
      }
      throw err;
    } finally {
      pendingVarianteIds.value.delete(varianteId);
    }
  }

  async function remove(varianteId: number): Promise<void> {
    pendingVarianteIds.value.add(varianteId);
    try {
      await wishlistService.quitar(varianteId);
      items.value = items.value.filter((i) => i.varianteId !== varianteId);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        items.value = items.value.filter((i) => i.varianteId !== varianteId);
        return;
      }
      throw err;
    } finally {
      pendingVarianteIds.value.delete(varianteId);
    }
  }

  async function toggle(varianteId: number): Promise<boolean> {
    if (isInWishlist(varianteId)) {
      await remove(varianteId);
      return false;
    }
    await add(varianteId);
    return true;
  }

  function reset(): void {
    items.value = [];
    pendingVarianteIds.value.clear();
  }

  return {
    items,
    loading,
    totalItems,
    isInWishlist,
    isPending,
    fetchWishlist,
    add,
    remove,
    toggle,
    reset,
  };
});
