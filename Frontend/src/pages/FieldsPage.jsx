import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import FieldCard from '../components/FieldCard.jsx'
import { EmptyState, ErrorMessage, Loading } from '../components/Feedback.jsx'
import PageHeading from '../components/PageHeading.jsx'
import { useFieldFilterOptions, useFields } from '../hooks/useApi.js'

function RadioDropdown({ id, label, name, value, options, placeholder, isOpen, onToggle, onClose, onChange, disabled }) {
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        onClose()
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onClose])

  const selectedOption = options.find((opt) => String(opt.value) === String(value))
  const displayLabel = selectedOption ? selectedOption.label : placeholder

  return (
    <div className="field-label relative" ref={containerRef}>
      <span>{label}</span>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`input-control flex items-center justify-between gap-2 text-left cursor-pointer ${
          value ? 'border-pitch-500 text-slate-900 font-semibold dark:border-pitch-500 dark:text-white' : ''
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition-transform duration-150 ${isOpen ? 'rotate-180 text-pitch-600' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="radiogroup"
          aria-label={label}
          className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-800"
        >
          {options.map((option) => {
            const checked = String(option.value) === String(value)
            return (
              <label
                key={String(option.value)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm cursor-pointer transition ${
                  checked
                    ? 'bg-pitch-50 font-semibold text-pitch-700 dark:bg-pitch-950/70 dark:text-pitch-300'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60'
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.value}
                  checked={checked}
                  onChange={() => {
                    onChange(option.value)
                    onClose()
                  }}
                  className="sr-only"
                />
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition ${
                    checked
                      ? 'border-pitch-600 bg-pitch-600 dark:border-pitch-400 dark:bg-pitch-500'
                      : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  {checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                </span>
                <span className="truncate">{option.label}</span>
              </label>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function FieldsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const bookingDate = searchParams.get('date') || ''
  const initialFilters = {
    keyword: searchParams.get('keyword') || '',
    address: searchParams.get('address') || '',
    fieldType: searchParams.get('fieldType') || '',
    priceRangeId: searchParams.get('priceRange') || '',
  }

  const [filters, setFilters] = useState(initialFilters)
  const [applied, setApplied] = useState(initialFilters)
  const [page, setPage] = useState(0)
  const [openDropdown, setOpenDropdown] = useState(null)

  useEffect(() => {
    const next = {
      keyword: searchParams.get('keyword') || '',
      address: searchParams.get('address') || '',
      fieldType: searchParams.get('fieldType') || '',
      priceRangeId: searchParams.get('priceRange') || '',
    }
    setFilters(next)
    setApplied(next)
    setPage(0)
  }, [searchParams])

  const filterOptionsQuery = useFieldFilterOptions()
  const areas = filterOptionsQuery.data?.areas || []
  const fieldTypes = filterOptionsQuery.data?.fieldTypes || []
  const priceRanges = filterOptionsQuery.data?.priceRanges || []

  const selectedPriceRange = priceRanges.find((r) => r.id === applied.priceRangeId)
  const queryParams = {
    keyword: applied.keyword,
    address: applied.address,
    fieldType: applied.fieldType,
    minPrice: selectedPriceRange?.minPrice ?? '',
    maxPrice: selectedPriceRange?.maxPrice ?? '',
    date: bookingDate || '',
    page,
    size: 9,
  }

  const fields = useFields(queryParams)

  const update = (key, value) => setFilters((current) => ({ ...current, [key]: value }))

  const syncUrlParams = (next) => {
    const params = new URLSearchParams()
    if (next.keyword?.trim()) params.set('keyword', next.keyword.trim())
    if (next.address) params.set('address', next.address)
    if (next.fieldType) params.set('fieldType', next.fieldType)
    if (next.priceRangeId) params.set('priceRange', next.priceRangeId)
    if (bookingDate) params.set('date', bookingDate)
    setSearchParams(params, { replace: true })
  }

  const submit = (event) => {
    event.preventDefault()
    setOpenDropdown(null)
    setPage(0)
    setApplied(filters)
    syncUrlParams(filters)
  }

  const resetFilters = () => {
    const empty = { keyword: '', address: '', fieldType: '', priceRangeId: '' }
    setFilters(empty)
    setApplied(empty)
    setPage(0)
    setOpenDropdown(null)
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilter = Boolean(filters.keyword || filters.address || filters.fieldType || filters.priceRangeId)

  const areaOptions = [
    { value: '', label: 'Tất cả khu vực' },
    ...areas.map((area) => ({ value: area, label: area })),
  ]

  const fieldTypeOptions = [
    { value: '', label: 'Tất cả loại sân' },
    ...fieldTypes.map((type) => ({ value: String(type.id), label: type.name })),
  ]

  const priceRangeOptions = [
    { value: '', label: 'Tất cả mức giá' },
    ...priceRanges.map((range) => ({ value: range.id, label: range.label })),
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeading
        eyebrow="Danh sách sân"
        title="Tìm sân phù hợp"
        description="Lọc sân theo thông tin thực tế từ hệ thống. Giá được hiển thị theo từng sân."
      />

      <form
        onSubmit={submit}
        className="mb-8 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
            <SlidersHorizontal size={17} className="text-pitch-600 dark:text-pitch-400" />
            Bộ lọc sân bóng
          </div>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-pitch-600 dark:text-slate-400 dark:hover:text-pitch-400 cursor-pointer"
            >
              <RotateCcw size={13} />
              Đặt lại bộ lọc
            </button>
          )}
        </div>

        {filterOptionsQuery.isError && (
          <p className="mb-3 text-sm text-red-700 dark:text-red-400">
            Không tải được danh sách lựa chọn bộ lọc từ cơ sở dữ liệu.
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="field-label" htmlFor="filter-keyword">
            Từ khóa
            <input
              id="filter-keyword"
              name="keyword"
              className="input-control"
              placeholder="Tên sân, địa chỉ..."
              value={filters.keyword}
              onChange={(e) => update('keyword', e.target.value)}
            />
          </label>

          <RadioDropdown
            id="filter-area"
            name="filter-area"
            label="Khu vực"
            value={filters.address}
            options={areaOptions}
            placeholder="Tất cả khu vực"
            isOpen={openDropdown === 'area'}
            onToggle={() => setOpenDropdown((cur) => (cur === 'area' ? null : 'area'))}
            onClose={() => setOpenDropdown(null)}
            onChange={(val) => update('address', val)}
            disabled={filterOptionsQuery.isLoading}
          />

          <RadioDropdown
            id="filter-field-type"
            name="filter-field-type"
            label="Loại sân"
            value={filters.fieldType}
            options={fieldTypeOptions}
            placeholder="Tất cả loại sân"
            isOpen={openDropdown === 'fieldType'}
            onToggle={() => setOpenDropdown((cur) => (cur === 'fieldType' ? null : 'fieldType'))}
            onClose={() => setOpenDropdown(null)}
            onChange={(val) => update('fieldType', val)}
            disabled={filterOptionsQuery.isLoading}
          />

          <RadioDropdown
            id="filter-price-range"
            name="filter-price-range"
            label="Khoảng giá"
            value={filters.priceRangeId}
            options={priceRangeOptions}
            placeholder="Tất cả mức giá"
            isOpen={openDropdown === 'priceRange'}
            onToggle={() => setOpenDropdown((cur) => (cur === 'priceRange' ? null : 'priceRange'))}
            onClose={() => setOpenDropdown(null)}
            onChange={(val) => update('priceRangeId', val)}
            disabled={filterOptionsQuery.isLoading}
          />
        </div>

        <div className="mt-4 flex justify-end">
          <button className="btn-primary w-full sm:w-auto cursor-pointer" type="submit">
            <Search size={17} />
            Áp dụng bộ lọc
          </button>
        </div>
      </form>

      {fields.isLoading ? (
        <Loading />
      ) : fields.isError ? (
        <ErrorMessage
          message={fields.error?.response?.data?.message || 'Không tải được danh sách sân.'}
          onRetry={fields.refetch}
        />
      ) : fields.data?.content?.length ? (
        <>
          <div className="mb-4 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
            <span>{fields.data.totalElements} sân phù hợp</span>
            <span>
              Trang {fields.data.page + 1} / {Math.max(fields.data.totalPages, 1)}
            </span>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fields.data.content.map((field) => (
              <FieldCard key={field.id} field={field} bookingDate={bookingDate} />
            ))}
          </div>
          {fields.data.totalPages > 1 && (
            <div className="mt-8 flex justify-center gap-3">
              <button
                type="button"
                className="btn-secondary cursor-pointer"
                disabled={page <= 0}
                onClick={() => setPage((current) => current - 1)}
              >
                Trang trước
              </button>
              <button
                type="button"
                className="btn-secondary cursor-pointer"
                disabled={page + 1 >= fields.data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyState title="Chưa tìm thấy sân phù hợp">Thử thay đổi từ khóa hoặc bộ lọc.</EmptyState>
      )}
    </div>
  )
}
