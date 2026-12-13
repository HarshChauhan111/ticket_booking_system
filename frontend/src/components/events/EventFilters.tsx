import type { FormEvent } from 'react'
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'

export interface EventFilterValues {
  q: string
  venue: string
  category: string
  startDate: string
  endDate: string
  minPrice: string
  maxPrice: string
}

const EVENT_CATEGORIES = [
  { label: 'Music', value: 'Music' },
  { label: 'Technology', value: 'Technology' },
  { label: 'Sports', value: 'Sports' },
  { label: 'Arts & Culture', value: 'Arts' },
  { label: 'Business', value: 'Business' },
  { label: 'Comedy', value: 'Comedy' },
  { label: 'Workshop', value: 'Workshop' },
]

export interface EventFiltersProps {
  values: EventFilterValues
  onChange: (next: EventFilterValues) => void
  onSubmit: () => void
  onReset: () => void
  hasActiveFilters: boolean
}

export function EventFilters({
  values,
  onChange,
  onSubmit,
  onReset,
  hasActiveFilters,
}: EventFiltersProps) {
  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }

  const updateField = (field: keyof EventFilterValues, value: string) => {
    onChange({ ...values, [field]: value })
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      aria-label="Filter events"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          Search &amp; Filters
        </div>
        {hasActiveFilters && (
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear filters
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          id="filter-q"
          label="Search events"
          placeholder="Concert, conference..."
          value={values.q}
          onChange={(e) => updateField('q', e.target.value)}
        />

        <Input
          id="filter-venue"
          label="Venue"
          placeholder="City Arena, Hall..."
          value={values.venue}
          onChange={(e) => updateField('venue', e.target.value)}
        />

        <Select
          id="filter-category"
          label="Category"
          placeholder="All categories"
          options={EVENT_CATEGORIES}
          value={values.category}
          onChange={(e) => updateField('category', e.target.value)}
        />

        <div className="grid grid-cols-2 gap-2">
          <Input
            id="filter-min-price"
            label="Min price"
            type="number"
            min="0"
            placeholder="0"
            value={values.minPrice}
            onChange={(e) => updateField('minPrice', e.target.value)}
          />
          <Input
            id="filter-max-price"
            label="Max price"
            type="number"
            min="0"
            placeholder="500"
            value={values.maxPrice}
            onChange={(e) => updateField('maxPrice', e.target.value)}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 gap-4 sm:grid-cols-2 sm:max-w-lg">
          <Input
            id="filter-start-date"
            label="From date"
            type="date"
            value={values.startDate}
            onChange={(e) => updateField('startDate', e.target.value)}
          />
          <Input
            id="filter-end-date"
            label="To date"
            type="date"
            value={values.endDate}
            onChange={(e) => updateField('endDate', e.target.value)}
          />
        </div>

        <Button type="submit" size="md">
          <Search className="h-4 w-4" aria-hidden="true" />
          Apply filters
        </Button>
      </div>
    </form>
  )
}
