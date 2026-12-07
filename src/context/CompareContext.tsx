import { useState, useEffect } from "react"
import type { ReactNode } from "react"
import type { Car } from "../Types/car"
import { CompareContext } from "./compare-context"

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareList, setCompareList] = useState<Car[]>(() => {
    const stored = localStorage.getItem("compare")
    if (!stored) return []
    try {
      const parsed = JSON.parse(stored)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      localStorage.removeItem("compare")
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem("compare", JSON.stringify(compareList))
    } catch {
      // localStorage to'la yoki mavjud emas — sahifa ishlashda davom etadi.
    }
  }, [compareList])

  const toggleCompare = (car: Car) => {
    setCompareList((prev) => {
      const exists = prev.some((c) => c.id === car.id)
      if (exists) return prev.filter((c) => c.id !== car.id)
      if (prev.length >= 3) return prev
      return [...prev, car]
    })
  }

  const isInCompare = (id: number | string) => compareList.some((c) => c.id === id)

  const removeFromCompare = (id: number | string) =>
    setCompareList((prev) => prev.filter((c) => c.id !== id))

  const clearCompare = () => setCompareList([])

  return (
    <CompareContext.Provider value={{ compareList, toggleCompare, isInCompare, removeFromCompare, clearCompare }}>
      {children}
    </CompareContext.Provider>
  )
}
