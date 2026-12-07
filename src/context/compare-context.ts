import { createContext } from "react"
import type { Car } from "../Types/car"

export interface CompareContextType {
  compareList: Car[]
  toggleCompare: (car: Car) => void
  isInCompare: (id: number | string) => boolean
  removeFromCompare: (id: number | string) => void
  clearCompare: () => void
}

export const CompareContext = createContext<CompareContextType | undefined>(undefined)
