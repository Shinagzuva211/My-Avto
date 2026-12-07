import { BiFilter, BiReset, BiSearch, BiX } from "react-icons/bi"
import "./Sidebar.css"
import CarCard from "./CarCard"
import type { Car } from "../Types/car"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

interface SidebarProps {
  cars: Car[]
}

type SortValue = 'price-asc' | 'price-desc' | 'year-asc' | 'year-desc' | 'default'

export default function Sidebar({ cars }: SidebarProps) {
  const { t } = useTranslation()

  const [search, setSearch] = useState<string>('')
  const [brand, setBrand] = useState<string>('')
  const [price, setPrice] = useState<number | null>(null)
  const [price2, setPrice2] = useState<number | null>(null)
  const [year, setYear] = useState<number | null>(null)
  const [fuel, setFuel] = useState<string>("")
  const [sort, setSort] = useState<SortValue>('default')
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false)

  const searchText = search.trim().toLowerCase()

  useEffect(() => {
    if (!filtersOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFiltersOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [filtersOpen])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 700) setFiltersOpen(false)
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const brands = useMemo(
    () =>
      Array.from(new Set(cars.map((car) => car.brand).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [cars]
  )

  const fuels = useMemo(
    () => Array.from(new Set(cars.map((car) => car.fuel).filter(Boolean))),
    [cars]
  )

  const years = useMemo(
    () => Array.from(new Set(cars.map((car) => car.year))).sort((a, b) => b - a),
    [cars]
  )

  const fuelLabel = (value: string) => {
    const labels: Record<string, string> = {
      Benzin: t("car.fuelBenzin"),
      Gibrid: t("car.fuelGibrid"),
      Elektra: t("car.fuelElektra"),
      Dizel: t("car.fuelDizel"),
    }
    return labels[value] ?? value
  }

  const resetFilter = () => {
    setBrand('')
    setSearch('')
    setPrice(null)
    setPrice2(null)
    setYear(null)
    setFuel("")
  }

  const activeFilters = [
    search.trim() !== "",
    brand !== "",
    price !== null,
    price2 !== null,
    year !== null,
    fuel !== "",
  ].filter(Boolean).length

  const filteredCars = cars
    .filter((car) => {
      const matchSearch =
        car.brand.toLowerCase().includes(searchText) ||
        car.model.toLowerCase().includes(searchText)
      const matchBrand =
        brand === "" || car.brand.toLowerCase() === brand.toLowerCase()
      const matchPrice =
        price === null || car.price >= price
      const matchPrice2 =
        price2 === null || car.price <= price2
      const matchYear =
        year === null || car.year === year
      const matchFuel =
        fuel === "" || car.fuel.toLowerCase() === fuel.toLowerCase()

      return (
        matchSearch &&
        matchBrand &&
        matchPrice &&
        matchYear &&
        matchFuel &&
        matchPrice2
      )
    })
    .sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price
      if (sort === "price-desc") return b.price - a.price
      if (sort === "year-asc") return a.year - b.year
      if (sort === "year-desc") return b.year - a.year
      return 0
    })

  const renderFilters = (isDrawer: boolean) => (
    <div className="filters-fields">
      <div className="filter-section filter-section-search">
        <label className="search-npt">
          <BiSearch className="icon-npt" />
          <input
            type="text"
            placeholder={t("home.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t("common.search")}
          />
        </label>
      </div>

      {brands.length > 0 && (
        <div className="filter-section">
          <div className="filter-section-title">{t("common.brand")}</div>
          <div className="filter-chips">
            {brands.map((item) => {
              const isActive = brand.toLowerCase() === item.toLowerCase()
              return (
                <button
                  key={item}
                  type="button"
                  className={`filter-chip${isActive ? " active" : ""}`}
                  aria-pressed={isActive}
                  onClick={() => setBrand(isActive ? "" : item)}
                >
                  {item}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="filter-section">
        <div className="filter-section-title">{t("common.price")}</div>
        <div className="price-range">
          <label className="price-field">
            <span>{t("common.minPrice")}</span>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="0"
              value={price ?? ""}
              onChange={(e) => setPrice(e.target.value === "" ? null : Number(e.target.value))}
            />
          </label>
          <span className="price-range-sep" aria-hidden="true">—</span>
          <label className="price-field">
            <span>{t("common.maxPrice")}</span>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="0"
              value={price2 ?? ""}
              onChange={(e) => setPrice2(e.target.value === "" ? null : Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      <div className="filter-section">
        <label className="filter-field" htmlFor={isDrawer ? "year-drawer" : "year-sidebar"}>
          <span className="filter-section-title">{t("common.year")}</span>
          <select
            id={isDrawer ? "year-drawer" : "year-sidebar"}
            className="filter-select"
            value={year ?? ""}
            onChange={(e) => setYear(e.target.value === "" ? null : Number(e.target.value))}
          >
            <option value="">{t("common.all")}</option>
            {years.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      {fuels.length > 0 && (
        <div className="filter-section">
          <div className="filter-section-title">{t("common.fuel")}</div>
          <div className="filter-chips">
            {fuels.map((item) => {
              const isActive = fuel.toLowerCase() === item.toLowerCase()
              return (
                <button
                  key={item}
                  type="button"
                  className={`filter-chip${isActive ? " active" : ""}`}
                  aria-pressed={isActive}
                  onClick={() => setFuel(isActive ? "" : item)}
                >
                  {fuelLabel(item)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      <div className="filter-section">
        <label className="filter-field" htmlFor={isDrawer ? "sort-drawer" : "sort-sidebar"}>
          <span className="filter-section-title">{t("common.sort")}</span>
          <select
            id={isDrawer ? "sort-drawer" : "sort-sidebar"}
            className="filter-select"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortValue)}
          >
            <option value="default">{t("common.defaultSort")}</option>
            <option value="price-asc">{t("common.priceLowToHigh")}</option>
            <option value="price-desc">{t("common.priceHighToLow")}</option>
            <option value="year-asc">{t("common.oldToNew")}</option>
            <option value="year-desc">{t("common.newToOld")}</option>
          </select>
        </label>
      </div>
    </div>
  )

  const renderActions = (isDrawer: boolean) => (
    <div className="filter-actions">
      <button
        type="button"
        className="filter-reset"
        onClick={resetFilter}
        disabled={activeFilters === 0}
      >
        <BiReset />
        <span>{t("common.clearFilters")}</span>
      </button>
      {isDrawer && (
        <button
          type="button"
          className="filter-apply"
          onClick={() => setFiltersOpen(false)}
        >
          {t("common.apply")}
        </button>
      )}
    </div>
  )

  return (
    <>
      <div className="sidebar-cars">
        <aside className="sidebar" aria-label={t("common.filter")}>
          <div className="container">
            <div className="sidebar-content">
              <button
                className="filters-toggle"
                onClick={() => setFiltersOpen(true)}
                aria-expanded={filtersOpen}
                aria-haspopup="dialog"
              >
                <BiFilter />
                <span>{t("common.filter")}</span>
                {activeFilters > 0 && (
                  <span className="filters-toggle-badge">{activeFilters}</span>
                )}
              </button>

              <div className="sidebar-filters">
                <div className="filters-summary">
                  <span className="filters-summary-title">
                    <BiFilter /> {t("common.filter")}
                  </span>
                  <span className="filters-summary-count">
                    {t("common.carsFound", { count: filteredCars.length })}
                  </span>
                </div>
                <div className="filters-body">
                  {renderFilters(false)}
                </div>
                {renderActions(false)}
              </div>
            </div>
          </div>
        </aside>
        <div className="h-line"></div>
        <div className="cars-scroll">
          <div className="cars">
            {filteredCars.length === 0 ? (
              <div className="loading-text">{t("home.noCars")}</div>
            ) : (
              filteredCars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))
            )}
          </div>
        </div>
      </div>

      {filtersOpen && (
        <div className="filters-overlay" onClick={() => setFiltersOpen(false)}>
          <aside
            className="filters-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t("common.filter")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="filters-drawer-header">
              <div className="filters-drawer-title">
                <span>{t("common.filter")} <BiFilter /></span>
                <span className="filters-summary-count">
                  {t("common.carsFound", { count: filteredCars.length })}
                </span>
              </div>
              <button
                className="filters-close"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
              >
                <BiX />
              </button>
            </div>

            <div className="filters-body">
              {renderFilters(true)}
            </div>

            {renderActions(true)}
          </aside>
        </div>
      )}
    </>
  )
}
