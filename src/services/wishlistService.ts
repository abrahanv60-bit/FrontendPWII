import type { WishlistItem } from "@/types/wishlist";
import { http } from "./http";

export const wishlistService = {
  getMias(): Promise<WishlistItem[]> {
    return http.get<WishlistItem[]>("/api/listas-deseos");
  },

  agregar(varianteId: number): Promise<WishlistItem> {
    return http.post<WishlistItem>("/api/listas-deseos", { varianteId });
  },

  quitar(varianteId: number): Promise<void> {
    return http.delete(`/api/listas-deseos/${varianteId}`);
  },
};
