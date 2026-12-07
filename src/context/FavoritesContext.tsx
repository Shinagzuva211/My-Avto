import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import type { Car } from "../Types/car";
import { FavoritesContext } from "./favorites-context";

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Car[]>(() => {
    const stored = localStorage.getItem("favorites");
    if (!stored) return [];
    try {
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      localStorage.removeItem("favorites");
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("favorites", JSON.stringify(favorites));
    } catch {
      // localStorage to'la yoki mavjud emas — sahifa ishlashda davom etadi.
    }
  }, [favorites]);

  const toggleFavorite = (car: Car) => {
    setFavorites((prev) => {
      const exists = prev.some((c) => c.id === car.id);
      if (exists) {
        return prev.filter((c) => c.id !== car.id);
      } else {
        return [...prev, car];
      }
    });
  };

  const isFavorite = (id: number | string) => {
    return favorites.some((c) => c.id === id);
  };

  const removeFromFavorites = (id: number | string) => {
    setFavorites((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite, isFavorite, removeFromFavorites }}>
      {children}
    </FavoritesContext.Provider>
  );
}