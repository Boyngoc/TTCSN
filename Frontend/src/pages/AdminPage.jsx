import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Ban,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Mail,
  Phone,
  RotateCcw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import PageHeading from '../components/PageHeading.jsx'
import { EmptyState, ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import { queryKeys, useAdminData, useAdminMutation } from '../hooks/useApi.js'
import { adminApi, settingsApi } from '../services/api/resources.js'
import { getErrorMessage } from '../services/api/client.js'
import { formatDate, formatPrice, statusLabel } from '../utils/format.js'

const tabs = [
  ['overview', 'Tổng quan', BarChart3],
  ['users', 'Người chơi', Users],
  ['owners', 'Chủ sân', ShieldCheck],
  ['fields', 'Sân bóng', Building2],
  ['bookings', 'Đơn đặt sân', CalendarDays],
  ['contacts', 'Liên hệ', Mail],
  ['siteSettings', 'Cài đặt website', Globe],
  ['settings', 'Cài đặt SMTP', Settings],
]

const BOOKING_STATUS_META = [
  {
    key: 'PENDING',
    label: 'Chờ xác nhận',
    icon: Clock,
    iconBox: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    bar: 'bg-amber-500',
    ring: 'hover:border-amber-300 dark:hover:border-amber-700/80',
  },
  {
    key: 'CONFIRMED',
    label: 'Đã xác nhận',
    icon: CheckCircle2,
    iconBox: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    badge: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    bar: 'bg-sky-500',
    ring: 'hover:border-sky-300 dark:hover:border-sky-700/80',
  },
  {
    key: 'COMPLETED',
    label: 'Đã hoàn thành',
    icon: Trophy,
    iconBox: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    bar: 'bg-emerald-500',
    ring: 'hover:border-emerald-300 dark:hover:border-emerald-700/80',
  },
  {
    key: 'CANCELLED',
    label: 'Đã hủy',
    icon: XCircle,
    iconBox: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    bar: 'bg-rose-500',
    ring: 'hover:border-rose-300 dark:hover:border-rose-700/80',
  },
  {
    key: 'REJECTED',
    label: 'Đã từ chối',
    icon: Ban,
    iconBox: 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    bar: 'bg-slate-400',
    ring: 'hover:border-slate-300 dark:hover:border-slate-600',
  },
]

function BookingStatusBreakdown({ bookingsByStatus = {}, totalBookings = 0, onViewAll }) {
  const counts = BOOKING_STATUS_META.map((meta) => ({
    ...meta,
    count: Number(bookingsByStatus[meta.key] || 0),
  }))
  const sum = counts.reduce((acc, item) => acc + item.count, 0) || Number(totalBookings || 0)

  return (
    <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-pitch-50 text-pitch-600 dark:bg-pitch-950/70 dark:text-pitch-300">
            <Activity size={20} />
          </span>
          <div>
            <h2 className="text-lg font-black text-slate-950 dark:text-white">Đơn đặt theo trạng thái</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phân bổ chi tiết trên tổng số <strong className="text-slate-800 dark:text-slate-200">{sum}</strong> lượt đặt sân
            </p>
          </div>
        </div>
        {onViewAll && (
          <button type="button" onClick={onViewAll} className="btn-secondary self-start sm:self-auto cursor-pointer">
            Xem danh sách đơn
            <ArrowRight size={15} />
          </button>
        )}
      </div>

      {/* Thanh tỷ lệ trực quan tổng hợp */}
      <div className="mt-5">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {sum > 0 &&
            counts.map((item) => {
              if (!item.count) return null
              const pct = (item.count / sum) * 100
              return (
                <div
                  key={item.key}
                  title={`${item.label}: ${item.count} (${Math.round(pct)}%)`}
                  className={`h-full transition-all duration-500 ${item.bar}`}
                  style={{ width: `${pct}%` }}
                />
              )
            })}
        </div>
      </div>

      {/* 5 thẻ trạng thái cân đối */}
      <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {counts.map((item) => {
          const Icon = item.icon
          const pct = sum > 0 ? Math.round((item.count / sum) * 100) : 0
          return (
            <article
              key={item.key}
              className={`group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-md dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800 ${item.ring}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`grid h-9 w-9 place-items-center rounded-xl ${item.iconBox}`}>
                  <Icon size={17} />
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${item.badge}`}>
                  {pct}%
                </span>
              </div>

              <div className="mt-4">
                <p className="text-3xl font-black tracking-tight text-slate-950 tabular-nums dark:text-white">
                  {item.count}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
              </div>

              <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/70">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${item.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function SummaryCard({ icon: Icon, label, value, detail }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-pitch-50 text-pitch-600 dark:bg-pitch-950/70 dark:text-pitch-300">
        <Icon size={20} />
      </span>
      <p className="mt-5 text-sm font-semibold text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">{value ?? '—'}</p>
      {detail && <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">{detail}</p>}
    </article>
  )
}

function Result({ query, children, empty }) {
  if (query.isLoading) return <Loading />
  if (query.isError) return <ErrorMessage message={getErrorMessage(query.error)} onRetry={query.refetch} />
  return query.data?.content?.length ? children : <EmptyState title={empty} />
}

export default function AdminPage() {
  const [tab, setTab] = useState('overview')
  const [listPage, setListPage] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [dateFilter, setDateFilter] = useState({ fromDate: '', toDate: '' })
  const [appliedDate, setAppliedDate] = useState({ fromDate: '', toDate: '' })
  const [inspectingOwner, setInspectingOwner] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [search])

  const handleSearchChange = (value) => {
    setSearch(value)
    setListPage(0)
  }

  const statistics = useAdminData([...queryKeys.statistics, appliedDate], () => adminApi.statistics(appliedDate), tab === 'overview')
  const users = useAdminData(
    [...queryKeys.adminUsers, listPage, debouncedSearch],
    () => adminApi.users({ keyword: debouncedSearch, page: listPage, size: 10 }),
    tab === 'users'
  )
  const owners = useAdminData(
    [...queryKeys.adminOwners, listPage, debouncedSearch],
    () => adminApi.owners({ keyword: debouncedSearch, page: listPage, size: 10 }),
    tab === 'owners'
  )
  const fields = useAdminData(
    [...queryKeys.adminFields, listPage, debouncedSearch],
    () => adminApi.fields({ keyword: debouncedSearch, page: listPage, size: 10 }),
    tab === 'fields'
  )
  const bookings = useAdminData(
    [...queryKeys.adminBookings, listPage, debouncedSearch],
    () => adminApi.bookings({ keyword: debouncedSearch, page: listPage, size: 10 }),
    tab === 'bookings'
  )
  const contacts = useAdminData(
    [...queryKeys.adminContacts, listPage, debouncedSearch],
    () => adminApi.contacts({ keyword: debouncedSearch, page: listPage, size: 10 }),
    tab === 'contacts'
  )
  const updateUser = useAdminMutation(
    ({ id, status }) => adminApi.updateUserStatus(id, status),
    [queryKeys.adminUsers, queryKeys.adminOwners, queryKeys.statistics]
  )
  const updateOwnerApproval = useAdminMutation(
    ({ id, approved }) => adminApi.updateOwnerApproval(id, approved),
    [queryKeys.adminOwners, queryKeys.statistics]
  )
  const updateField = useAdminMutation(
    ({ id, status }) => adminApi.updateFieldStatus(id, status),
    [queryKeys.adminFields, queryKeys.statistics, ['fields']]
  )

  const data = statistics.data
  const navigateTab = (value) => {
    setError('')
    setSearch('')
    setDebouncedSearch('')
    setListPage(0)
    setTab(value)
  }

  return (
    <div className="page-wrap">
      <PageHeading
        eyebrow="Khu vực quản trị"
        title="Tổng quan hệ thống"
        description="Theo dõi số liệu vận hành, quản lý tài khoản, sân bóng, đơn đặt sân và yêu cầu liên hệ."
      />
      <div className="mb-7 flex flex-wrap gap-2">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => navigateTab(key)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition cursor-pointer ${tab === key
              ? 'bg-pitch-600 text-white shadow-sm'
              : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      {error && (
        <div className="mb-5">
          <ErrorMessage message={error} />
        </div>
      )}

      {tab === 'overview' && (
        <>
          <form
            className="mb-6 flex flex-wrap items-end gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            onSubmit={(e) => {
              e.preventDefault()
              if (dateFilter.fromDate && dateFilter.toDate && dateFilter.fromDate > dateFilter.toDate) {
                setError('Ngày bắt đầu không được sau ngày kết thúc.')
                return
              }
              setError('')
              setAppliedDate(dateFilter)
            }}
          >
            <label className="field-label flex-1 sm:flex-none" htmlFor="stats-from-date">
              Từ ngày
              <input
                id="stats-from-date"
                name="fromDate"
                className="input-control"
                type="date"
                value={dateFilter.fromDate}
                onChange={(e) => setDateFilter((cur) => ({ ...cur, fromDate: e.target.value }))}
              />
            </label>
            <label className="field-label flex-1 sm:flex-none" htmlFor="stats-to-date">
              Đến ngày
              <input
                id="stats-to-date"
                name="toDate"
                className="input-control"
                type="date"
                value={dateFilter.toDate}
                onChange={(e) => setDateFilter((cur) => ({ ...cur, toDate: e.target.value }))}
              />
            </label>
            <button type="submit" className="btn-primary w-full sm:w-auto cursor-pointer">
              Lọc thống kê
            </button>
            {(appliedDate.fromDate || appliedDate.toDate) && (
              <button
                type="button"
                className="btn-secondary w-full sm:w-auto cursor-pointer"
                onClick={() => {
                  const empty = { fromDate: '', toDate: '' }
                  setDateFilter(empty)
                  setAppliedDate(empty)
                  setError('')
                }}
              >
                Tất cả thời gian
              </button>
            )}
          </form>

          {statistics.isLoading ? (
            <Loading />
          ) : statistics.isError ? (
            <ErrorMessage message={getErrorMessage(statistics.error)} onRetry={statistics.refetch} />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryCard icon={Users} label="Người chơi" value={data.totalUsers} />
                <SummaryCard icon={ShieldCheck} label="Chủ sân" value={data.totalOwners} />
                <SummaryCard icon={Building2} label="Sân bóng" value={data.totalFields} />
                <SummaryCard icon={CalendarDays} label="Lượt đặt" value={data.totalBookings} />
              </div>
              <BookingStatusBreakdown
                bookingsByStatus={data.bookingsByStatus}
                totalBookings={data.totalBookings}
                onViewAll={() => navigateTab('bookings')}
              />
            </>
          )}
        </>
      )}

      {tab === 'users' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Tài khoản người chơi</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-search-users"
                name="searchUsers"
                aria-label="Tìm kiếm tài khoản người chơi"
                className="input-control pl-9"
                placeholder="Tìm tên, email..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <Result query={users} empty={debouncedSearch ? 'Không tìm thấy người chơi phù hợp' : 'Chưa có người chơi'}>
            <Rows
              rows={users.data?.content || []}
              kind="user"
              action={(person, nextStatus) => {
                if (nextStatus !== person.status && window.confirm(`Đổi trạng thái ${person.email} sang ${statusLabel(nextStatus)}?`)) {
                  setError('')
                  updateUser.mutate(
                    { id: person.id, status: nextStatus },
                    { onError: (reason) => setError(getErrorMessage(reason)) }
                  )
                }
              }}
            />
          </Result>
          <AdminPagination data={users.data} page={listPage} setPage={setListPage} />
        </section>
      )}

      {tab === 'owners' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Tài khoản chủ sân</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Các hồ sơ chủ sân đăng ký mới đang chờ xét duyệt được hiển thị ưu tiên ở đầu danh sách.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-search-owners"
                name="searchOwners"
                aria-label="Tìm kiếm tài khoản chủ sân"
                className="input-control pl-9"
                placeholder="Tìm tên, email..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <Result query={owners} empty={debouncedSearch ? 'Không tìm thấy chủ sân phù hợp' : 'Chưa có chủ sân'}>
            <Rows
              rows={owners.data?.content || []}
              kind="owner"
              action={(person, nextStatus) => {
                if (nextStatus !== person.status && window.confirm(`Đổi trạng thái ${person.email} sang ${statusLabel(nextStatus)}?`)) {
                  setError('')
                  updateUser.mutate(
                    { id: person.id, status: nextStatus },
                    { onError: (reason) => setError(getErrorMessage(reason)) }
                  )
                }
              }}
              onInspect={(person) => {
                setError('')
                setInspectingOwner(person)
              }}
            />
          </Result>
          <AdminPagination data={owners.data} page={listPage} setPage={setListPage} />
        </section>
      )}

      {tab === 'fields' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Toàn bộ sân bóng</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-search-fields"
                name="searchFields"
                aria-label="Tìm kiếm sân bóng"
                className="input-control pl-9"
                placeholder="Tìm tên sân, địa chỉ..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <Result query={fields} empty={debouncedSearch ? 'Không tìm thấy sân bóng phù hợp' : 'Chưa có sân bóng'}>
            <Rows
              rows={fields.data?.content || []}
              kind="field"
              action={(field) => {
                const next = field.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
                if (window.confirm(`${next === 'ACTIVE' ? 'Mở hoạt động' : 'Tạm ngưng'} sân "${field.name}"?`)) {
                  setError('')
                  updateField.mutate(
                    { id: field.id, status: next },
                    { onError: (reason) => setError(getErrorMessage(reason)) }
                  )
                }
              }}
            />
          </Result>
          <AdminPagination data={fields.data} page={listPage} setPage={setListPage} />
        </section>
      )}

      {tab === 'bookings' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Danh sách đơn đặt sân</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-search-bookings"
                name="searchBookings"
                aria-label="Tìm kiếm đơn đặt sân"
                className="input-control pl-9"
                placeholder="Tìm mã đơn, sân, khách..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <Result query={bookings} empty={debouncedSearch ? 'Không tìm thấy lượt đặt phù hợp' : 'Chưa có lượt đặt'}>
            <Rows rows={bookings.data?.content || []} kind="booking" />
          </Result>
          <AdminPagination data={bookings.data} page={listPage} setPage={setListPage} />
        </section>
      )}

      {tab === 'contacts' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Yêu cầu liên hệ & Hợp tác</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-search-contacts"
                name="searchContacts"
                aria-label="Tìm kiếm liên hệ"
                className="input-control pl-9"
                placeholder="Tìm tên, số điện thoại..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <Result query={contacts} empty={debouncedSearch ? 'Không tìm thấy liên hệ phù hợp' : 'Chưa có yêu cầu liên hệ nào'}>
            <Rows rows={contacts.data?.content || []} kind="contact" />
          </Result>
          <AdminPagination data={contacts.data} page={listPage} setPage={setListPage} />
        </section>
      )}

      {tab === 'siteSettings' && <SiteSettingsTab />}

      {tab === 'settings' && <SmtpSettingsTab />}

      {inspectingOwner && (
        <OwnerProfileModal
          owner={inspectingOwner}
          pending={updateOwnerApproval.isPending}
          onClose={() => setInspectingOwner(null)}
          onApprove={(approved) => {
            if (approved && !inspectingOwner.ownerVerificationNote) {
              if (
                !window.confirm(
                  'Chủ sân này chưa gửi nội dung hồ sơ trên hệ thống. Bạn vẫn muốn duyệt thủ công (ví dụ đã xác minh qua Zalo/Email)?'
                )
              ) {
                return
              }
            } else {
              const label = approved ? 'DUYỆT hồ sơ' : 'THU HỒI DUYỆT hồ sơ'
              if (!window.confirm(`Bạn có chắc muốn ${label} chủ sân ${inspectingOwner.fullName} (${inspectingOwner.email})?`)) {
                return
              }
            }
            setError('')
            updateOwnerApproval.mutate(
              { id: inspectingOwner.id, approved },
              {
                onSuccess: (updated) => setInspectingOwner(updated),
                onError: (reason) => setError(getErrorMessage(reason)),
              }
            )
          }}
        />
      )}
    </div>
  )
}

function SiteSettingsTab() {
  const queryClient = useQueryClient()
  const siteQuery = useAdminData(queryKeys.siteSettings, settingsApi.getAdmin, true)
  const [form, setForm] = useState({
    siteName: '',
    siteBadge: '',
    siteTitle: '',
    siteDescription: '',
    logoType: 'icon',
    logoUrl: '',
    heroBadge: '',
    phone: '',
    email: '',
    supportEmail: '',
    address: '',
    workingHours: '',
    zaloUrl: '',
    facebookUrl: '',
    footerDescription: '',
    copyrightText: '',
    announcementEnabled: false,
    announcementText: '',
  })
  const [notice, setNotice] = useState('')
  const [errMsg, setErrMsg] = useState('')

  useEffect(() => {
    if (siteQuery.data) {
      setForm((prev) => ({
        ...prev,
        ...siteQuery.data,
        announcementEnabled: Boolean(siteQuery.data.announcementEnabled),
      }))
    }
  }, [siteQuery.data])

  const saveMutation = useMutation({
    mutationFn: settingsApi.updateAdmin,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.siteSettings, updated)
      setErrMsg('')
      setNotice('Đã lưu cài đặt website vào cơ sở dữ liệu MySQL và áp dụng ngay cho toàn trang.')
    },
    onError: (err) => {
      setNotice('')
      setErrMsg(getErrorMessage(err, 'Không thể lưu cài đặt website.'))
    },
  })

  const resetMutation = useMutation({
    mutationFn: settingsApi.resetAdmin,
    onSuccess: (resetData) => {
      queryClient.setQueryData(queryKeys.siteSettings, resetData)
      setForm((prev) => ({ ...prev, ...resetData, announcementEnabled: Boolean(resetData.announcementEnabled) }))
      setErrMsg('')
      setNotice('Đã khôi phục toàn bộ cài đặt website về mặc định.')
    },
    onError: (err) => {
      setNotice('')
      setErrMsg(getErrorMessage(err, 'Không thể khôi phục mặc định.'))
    },
  })

  if (siteQuery.isLoading) return <Loading label="Đang tải cài đặt website từ MySQL..." />
  if (siteQuery.isError) {
    return <ErrorMessage message={getErrorMessage(siteQuery.error, 'Không tải được cài đặt website.')} onRetry={siteQuery.refetch} />
  }

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSave = (e) => {
    e.preventDefault()
    setNotice('')
    setErrMsg('')
    saveMutation.mutate({
      ...form,
      siteName: form.siteName.trim(),
      siteBadge: form.siteBadge.trim(),
      siteTitle: form.siteTitle.trim(),
      siteDescription: form.siteDescription.trim(),
      logoUrl: form.logoUrl.trim(),
      heroBadge: form.heroBadge.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      supportEmail: form.supportEmail.trim(),
      address: form.address.trim(),
      workingHours: form.workingHours.trim(),
      zaloUrl: form.zaloUrl.trim(),
      facebookUrl: form.facebookUrl.trim(),
      footerDescription: form.footerDescription.trim(),
      copyrightText: form.copyrightText.trim(),
      announcementText: form.announcementText.trim(),
    })
  }

  const handleReset = () => {
    if (!window.confirm('Khôi phục toàn bộ cài đặt website (logo, tiêu đề, liên hệ...) về mặc định?')) return
    setNotice('')
    setErrMsg('')
    resetMutation.mutate()
  }

  return (
    <div className="space-y-5">
      {notice && <Notice>{notice}</Notice>}
      {errMsg && <ErrorMessage message={errMsg} />}

      <form onSubmit={handleSave} className="space-y-6">
        {/* 1. Thương hiệu, Logo & Tiêu đề */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Thương hiệu, Logo & Tiêu đề</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Toàn bộ tên website, logo, tiêu đề trình duyệt và thông tin liên hệ được tải trực tiếp từ MySQL.
              </p>
            </div>
            {/* Xem trước logo & thương hiệu trực tiếp */}
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800">
              <BrandLogo settings={form} />
              <div>
                <span className="block text-base font-black leading-5 text-slate-950 dark:text-white">
                  {form.siteName || 'Tên website'}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-pitch-600 dark:text-pitch-400">
                  {form.siteBadge || 'Slogan ngắn'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label" htmlFor="site-name">
              Tên website
              <input
                id="site-name"
                name="siteName"
                className="input-control"
                required
                value={form.siteName}
                onChange={(e) => update('siteName', e.target.value)}
                placeholder="Sân Nhà"
              />
            </label>

            <label className="field-label" htmlFor="site-badge">
              Dòng phụ dưới logo
              <input
                id="site-badge"
                name="siteBadge"
                className="input-control"
                value={form.siteBadge}
                onChange={(e) => update('siteBadge', e.target.value)}
                placeholder="Football booking"
              />
            </label>

            <label className="field-label" htmlFor="site-title">
              Tiêu đề tab trình duyệt (&lt;title&gt;)
              <input
                id="site-title"
                name="siteTitle"
                className="input-control"
                required
                value={form.siteTitle}
                onChange={(e) => update('siteTitle', e.target.value)}
                placeholder="Sân Nhà — Đặt sân bóng dễ dàng"
              />
            </label>

            <label className="field-label" htmlFor="site-heroBadge">
              Nhãn nổi bật trên Hero trang chủ
              <input
                id="site-heroBadge"
                name="heroBadge"
                className="input-control"
                value={form.heroBadge}
                onChange={(e) => update('heroBadge', e.target.value)}
                placeholder="NỀN TẢNG ĐẶT SÂN BÓNG ĐÁ TRỰC TUYẾN 2026"
              />
            </label>

            <label className="field-label" htmlFor="site-logoType">
              Kiểu hiển thị Logo
              <select
                id="site-logoType"
                name="logoType"
                className="input-control cursor-pointer"
                value={form.logoType}
                onChange={(e) => update('logoType', e.target.value)}
              >
                <option value="icon">Biểu tượng mặc định (Cúp bóng đá)</option>
                <option value="image">Ảnh Logo tùy chỉnh (URL)</option>
              </select>
            </label>

            <label className="field-label" htmlFor="site-logoUrl">
              Đường dẫn ảnh Logo (khi chọn Ảnh Logo)
              <input
                id="site-logoUrl"
                name="logoUrl"
                type="url"
                className="input-control"
                disabled={form.logoType !== 'image'}
                value={form.logoUrl}
                onChange={(e) => update('logoUrl', e.target.value)}
                placeholder="https://example.com/logo.png"
              />
            </label>

            <label className="field-label sm:col-span-2" htmlFor="site-description">
              Mô tả SEO (meta description)
              <textarea
                id="site-description"
                name="siteDescription"
                rows={2}
                className="input-control"
                value={form.siteDescription}
                onChange={(e) => update('siteDescription', e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* 2. Thông tin liên hệ & Mạng xã hội */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-black text-slate-900 dark:text-white">Thông tin liên hệ & Mạng xã hội</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label" htmlFor="site-phone">
              Hotline / Số điện thoại hỗ trợ
              <input
                id="site-phone"
                name="phone"
                className="input-control"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="1900 6868 / 0901 234 567"
              />
            </label>

            <label className="field-label" htmlFor="site-workingHours">
              Giờ làm việc / hỗ trợ
              <input
                id="site-workingHours"
                name="workingHours"
                className="input-control"
                value={form.workingHours}
                onChange={(e) => update('workingHours', e.target.value)}
                placeholder="06:00 - 23:00 (Tất cả các ngày)"
              />
            </label>

            <label className="field-label" htmlFor="site-email">
              Email liên hệ chính
              <input
                id="site-email"
                name="email"
                type="email"
                className="input-control"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="hotro@sannha.vn"
              />
            </label>

            <label className="field-label" htmlFor="site-supportEmail">
              Email hỗ trợ phụ (hiển thị ở chân trang)
              <input
                id="site-supportEmail"
                name="supportEmail"
                type="email"
                className="input-control"
                value={form.supportEmail}
                onChange={(e) => update('supportEmail', e.target.value)}
                placeholder="support@footballbooking.com"
              />
            </label>

            <label className="field-label sm:col-span-2" htmlFor="site-address">
              Địa chỉ / Khu vực hoạt động
              <input
                id="site-address"
                name="address"
                className="input-control"
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                placeholder="Hà Nội & TP. Hồ Chí Minh"
              />
            </label>

            <label className="field-label" htmlFor="site-zaloUrl">
              Link Zalo (tùy chọn)
              <input
                id="site-zaloUrl"
                name="zaloUrl"
                type="url"
                className="input-control"
                value={form.zaloUrl}
                onChange={(e) => update('zaloUrl', e.target.value)}
                placeholder="https://zalo.me/..."
              />
            </label>

            <label className="field-label" htmlFor="site-facebookUrl">
              Link Facebook (tùy chọn)
              <input
                id="site-facebookUrl"
                name="facebookUrl"
                type="url"
                className="input-control"
                value={form.facebookUrl}
                onChange={(e) => update('facebookUrl', e.target.value)}
                placeholder="https://facebook.com/..."
              />
            </label>
          </div>
        </section>

        {/* 3. Chân trang & Thanh thông báo đầu trang */}
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-black text-slate-900 dark:text-white">Chân trang & Thông báo toàn trang</h2>
          <div className="space-y-4">
            <label
              htmlFor="site-announcementEnabled"
              className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60"
            >
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Hiển thị thanh thông báo trên cùng website</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Dùng để thông báo khuyến mãi, lịch bảo trì hoặc tin tức nổi bật tới mọi người dùng.
                </p>
              </div>
              <input
                id="site-announcementEnabled"
                name="announcementEnabled"
                type="checkbox"
                checked={form.announcementEnabled}
                onChange={(e) => update('announcementEnabled', e.target.checked)}
                className="h-5 w-5 shrink-0 accent-pitch-600 cursor-pointer"
              />
            </label>

            <label className="field-label" htmlFor="site-announcementText">
              Nội dung thanh thông báo
              <input
                id="site-announcementText"
                name="announcementText"
                className="input-control"
                value={form.announcementText}
                onChange={(e) => update('announcementText', e.target.value)}
                placeholder="Nhập nội dung thông báo hiển thị trên thanh đầu trang..."
              />
            </label>

            <label className="field-label" htmlFor="site-footerDescription">
              Mô tả giới thiệu ở chân trang (Footer)
              <textarea
                id="site-footerDescription"
                name="footerDescription"
                rows={2}
                className="input-control"
                value={form.footerDescription}
                onChange={(e) => update('footerDescription', e.target.value)}
              />
            </label>

            <label className="field-label" htmlFor="site-copyrightText">
              Dòng bản quyền (Copyright)
              <input
                id="site-copyrightText"
                name="copyrightText"
                className="input-control"
                value={form.copyrightText}
                onChange={(e) => update('copyrightText', e.target.value)}
                placeholder="All Rights Reserved."
              />
            </label>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={resetMutation.isPending}
            onClick={handleReset}
            className="btn-secondary cursor-pointer"
          >
            <RotateCcw size={16} />
            {resetMutation.isPending ? 'Đang khôi phục...' : 'Khôi phục mặc định'}
          </button>
          <button type="submit" disabled={saveMutation.isPending} className="btn-primary cursor-pointer">
            <Globe size={17} />
            {saveMutation.isPending ? 'Đang lưu cài đặt...' : 'Lưu cài đặt website'}
          </button>
        </div>
      </form>
    </div>
  )
}

function SmtpSettingsTab() {
  const queryClient = useQueryClient()
  const smtpQuery = useAdminData(queryKeys.adminSmtpSettings, adminApi.getSmtpSettings, true)
  const [form, setForm] = useState({
    enabled: false,
    host: 'smtp.gmail.com',
    port: 587,
    username: '',
    password: '',
    fromName: 'Sân Nhà - Đặt sân bóng đá',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [testEmail, setTestEmail] = useState('')
  const [notice, setNotice] = useState('')
  const [errMsg, setErrMsg] = useState('')

  useEffect(() => {
    if (smtpQuery.data) {
      setForm({
        enabled: Boolean(smtpQuery.data.enabled),
        host: smtpQuery.data.host || 'smtp.gmail.com',
        port: smtpQuery.data.port || 587,
        username: smtpQuery.data.username || '',
        password: '',
        fromName: smtpQuery.data.fromName || 'Sân Nhà - Đặt sân bóng đá',
      })
    }
  }, [smtpQuery.data])

  const saveMutation = useMutation({
    mutationFn: adminApi.updateSmtpSettings,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.adminSmtpSettings, updated)
      setForm((prev) => ({ ...prev, password: '' }))
      setErrMsg('')
      setNotice('Đã lưu cấu hình SMTP Gmail thành công.')
    },
    onError: (err) => {
      setNotice('')
      setErrMsg(getErrorMessage(err, 'Không thể lưu cấu hình SMTP Gmail.'))
    },
  })

  const testMutation = useMutation({
    mutationFn: adminApi.sendTestEmail,
    onSuccess: (res) => {
      setErrMsg('')
      setNotice(res?.message || `Đã gửi email thử nghiệm thành công tới ${testEmail}.`)
    },
    onError: (err) => {
      setNotice('')
      setErrMsg(getErrorMessage(err, 'Gửi email kiểm tra thất bại.'))
    },
  })

  if (smtpQuery.isLoading) return <Loading label="Đang tải cấu hình SMTP Gmail..." />
  if (smtpQuery.isError) {
    return <ErrorMessage message={getErrorMessage(smtpQuery.error, 'Không tải được cấu hình SMTP.')} onRetry={smtpQuery.refetch} />
  }

  const hasPassword = Boolean(smtpQuery.data?.hasPassword)

  const handleSave = (e) => {
    e.preventDefault()
    setNotice('')
    setErrMsg('')
    saveMutation.mutate({
      enabled: form.enabled,
      host: form.host.trim() || 'smtp.gmail.com',
      port: Number(form.port) || 587,
      username: form.username.trim(),
      password: form.password.trim(),
      fromName: form.fromName.trim(),
    })
  }

  const handleTest = (e) => {
    e.preventDefault()
    if (!testEmail.trim()) return
    setNotice('')
    setErrMsg('')
    testMutation.mutate(testEmail.trim())
  }

  return (
    <div className="space-y-5">
      {notice && <Notice>{notice}</Notice>}
      {errMsg && <ErrorMessage message={errMsg} />}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Cấu hình SMTP Gmail</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Thiết lập tài khoản Gmail gửi email thông báo đặt cọc và duyệt đơn tự động.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${form.enabled
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
            >
              {form.enabled ? 'Đang bật gửi mail' : 'Đang tắt'}
            </span>
          </div>

          <div className="space-y-4">
            <label
              htmlFor="smtp-enabled"
              className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/60"
            >
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Kích hoạt gửi email thông báo</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Tự động gửi mail cho chủ sân khi khách xác nhận cọc, và cho khách khi chủ sân duyệt hoặc hủy đơn.
                </p>
              </div>
              <input
                id="smtp-enabled"
                name="smtpEnabled"
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-5 w-5 shrink-0 accent-pitch-600 cursor-pointer"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
              <label className="field-label" htmlFor="smtp-host">
                SMTP Host
                <input
                  id="smtp-host"
                  name="smtpHost"
                  className="input-control"
                  required
                  value={form.host}
                  onChange={(e) => setForm((prev) => ({ ...prev, host: e.target.value }))}
                  placeholder="smtp.gmail.com"
                />
              </label>

              <label className="field-label" htmlFor="smtp-port">
                SMTP Port
                <input
                  id="smtp-port"
                  name="smtpPort"
                  type="number"
                  min="1"
                  max="65535"
                  required
                  className="input-control"
                  value={form.port}
                  onChange={(e) => setForm((prev) => ({ ...prev, port: e.target.value }))}
                  placeholder="587"
                />
              </label>
            </div>

            <label className="field-label" htmlFor="smtp-username">
              Địa chỉ Gmail gửi thông báo
              <input
                id="smtp-username"
                name="smtpUsername"
                type="email"
                className="input-control"
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                placeholder="your-email@gmail.com"
                autoComplete="off"
              />
            </label>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="smtp-password" className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Mật khẩu ứng dụng Gmail (App Password)
                </label>
                {hasPassword && (
                  <span className="rounded-full bg-pitch-50 px-2.5 py-0.5 text-[11px] font-bold text-pitch-700 dark:bg-pitch-950/70 dark:text-pitch-300">
                    Đã lưu mật khẩu
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  id="smtp-password"
                  name="smtpPassword"
                  type={showPassword ? 'text' : 'password'}
                  className="input-control pr-10"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder={hasPassword ? 'Để trống nếu giữ nguyên mật khẩu đã lưu' : 'Nhập 16 ký tự App Password của Gmail'}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ẩn mật khẩu ứng dụng' : 'Hiện mật khẩu ứng dụng'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <label className="field-label" htmlFor="smtp-fromName">
              Tên người gửi hiển thị
              <input
                id="smtp-fromName"
                name="smtpFromName"
                className="input-control"
                value={form.fromName}
                onChange={(e) => setForm((prev) => ({ ...prev, fromName: e.target.value }))}
                placeholder="Sân Nhà - Đặt sân bóng đá"
              />
            </label>

            <button type="submit" disabled={saveMutation.isPending} className="btn-primary cursor-pointer">
              <Settings size={17} />
              {saveMutation.isPending ? 'Đang lưu cấu hình...' : 'Lưu cấu hình SMTP'}
            </button>
          </div>
        </form>

        <div className="space-y-5">
          <form
            onSubmit={handleTest}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-base font-black text-slate-900 dark:text-white">Gửi email kiểm tra</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              Lưu cấu hình bên trái trước, sau đó nhập một địa chỉ email nhận để kiểm tra kết nối Gmail SMTP.
            </p>
            <div className="mt-4 space-y-3">
              <label className="field-label" htmlFor="smtp-test-email">
                Email nhận thử nghiệm
                <input
                  id="smtp-test-email"
                  name="testEmail"
                  type="email"
                  required
                  className="input-control"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="nguoinhan@gmail.com"
                />
              </label>
              <button type="submit" disabled={testMutation.isPending} className="btn-secondary w-full cursor-pointer">
                <Send size={15} />
                {testMutation.isPending ? 'Đang gửi thử...' : 'Gửi email kiểm tra'}
              </button>
            </div>
          </form>

          <aside className="rounded-3xl border border-slate-200 bg-slate-50/80 p-5 text-xs leading-6 text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Sự kiện tự động gửi email</h3>
            <ul className="mt-2.5 space-y-1.5 list-disc pl-4">
              <li>
                <strong>Khách xác nhận đặt cọc:</strong> gửi email tới <strong>Chủ sân</strong> kèm tên khách, SĐT, ca giờ, tiền cọc và mã chuyển khoản.
              </li>
              <li>
                <strong>Chủ sân duyệt xác nhận:</strong> gửi email tới <strong>Người chơi</strong> báo đặt sân thành công.
              </li>
              <li>
                <strong>Chủ sân từ chối / hủy đơn:</strong> gửi email tới <strong>Người chơi</strong> thông báo đơn đã bị hủy.
              </li>
            </ul>
            <h4 className="mt-4 text-xs font-extrabold uppercase tracking-wider text-pitch-700 dark:text-pitch-400">
              Cách lấy App Password Gmail
            </h4>
            <ol className="mt-1.5 space-y-1 list-decimal pl-4">
              <li>Vào Tài khoản Google → Bảo mật → bật <strong>Xác minh 2 bước</strong>.</li>
              <li>Tìm mục <strong>Mật khẩu ứng dụng (App Passwords)</strong> và tạo mật khẩu cho ứng dụng mới.</li>
              <li>Dán chuỗi 16 ký tự vào ô Mật khẩu ứng dụng bên trái (Host <code>smtp.gmail.com</code>, Port <code>587</code>).</li>
            </ol>
          </aside>
        </div>
      </div>
    </div>
  )
}

function AdminPagination({ data, page, setPage }) {
  if (!data || data.totalPages < 2) return null
  return (
    <div className="mt-5 flex items-center justify-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
      <button type="button" className="btn-secondary cursor-pointer" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
        Trang trước
      </button>
      <span className="text-sm text-slate-500 dark:text-slate-400">
        Trang {data.page + 1} / {data.totalPages}
      </span>
      <button type="button" className="btn-secondary cursor-pointer" disabled={page + 1 >= data.totalPages} onClick={() => setPage((current) => current + 1)}>
        Trang sau
      </button>
    </div>
  )
}

function OwnerProfileModal({ owner, pending, onClose, onApprove }) {
  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [onClose])

  const formatDateTime = (value) =>
    value
      ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
      : '—'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="eyebrow flex items-center gap-1.5">
              <FileText size={14} /> Hồ sơ xét duyệt chủ sân
            </p>
            <h2 id="owner-profile-modal-title" className="mt-1 text-xl font-black text-slate-950 dark:text-white sm:text-2xl">
              {owner.fullName}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${owner.ownerApproved
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : owner.ownerVerificationNote
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                  }`}
              >
                {owner.ownerApproved
                  ? 'Đã duyệt hồ sơ'
                  : owner.ownerVerificationNote
                    ? 'Đã gửi hồ sơ · Chờ duyệt'
                    : 'Chưa gửi hồ sơ'}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {statusLabel(owner.status)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xem hồ sơ"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <dl className="mt-5 grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-sm sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/50">
          <div>
            <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mã tài khoản</dt>
            <dd className="mt-1 font-bold text-slate-900 dark:text-white">#{owner.id}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">Ngày đăng ký</dt>
            <dd className="mt-1 font-bold text-slate-900 dark:text-white">{formatDateTime(owner.createdAt)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Mail size={13} /> Email (Gmail)
            </dt>
            <dd className="mt-1 break-all font-bold text-slate-900 dark:text-white">{owner.email}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Phone size={13} /> Số điện thoại
            </dt>
            <dd className="mt-1 font-bold text-slate-900 dark:text-white">
              {owner.phone ? (
                <a href={`tel:${owner.phone}`} className="text-pitch-600 hover:underline dark:text-pitch-400">
                  {owner.phone}
                </a>
              ) : (
                'Chưa cập nhật'
              )}
            </dd>
          </div>
        </dl>

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              Nội dung hồ sơ chủ sân gửi xét duyệt
            </h3>
            {owner.ownerVerificationSubmittedAt && (
              <span className="text-xs text-slate-400">
                Gửi lúc: {formatDateTime(owner.ownerVerificationSubmittedAt)}
              </span>
            )}
          </div>

          {owner.ownerVerificationNote ? (
            <div className="mt-2.5 rounded-2xl border border-pitch-200 bg-pitch-50/50 p-4 text-sm leading-6 whitespace-pre-line text-slate-800 dark:border-pitch-900/60 dark:bg-pitch-950/30 dark:text-slate-200">
              {owner.ownerVerificationNote}
            </div>
          ) : (
            <div className="mt-2.5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs leading-5 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Chủ sân này <strong>chưa gửi thông tin hồ sơ xét duyệt</strong> qua hệ thống. Vui lòng chờ chủ sân gửi hồ sơ (hoặc chỉ duyệt sau khi đã xác minh trực tiếp qua Hotline/Email/Zalo).
              </span>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button type="button" onClick={onClose} className="btn-secondary cursor-pointer">
            Đóng
          </button>
          {owner.ownerApproved ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => onApprove(false)}
              className="btn-danger cursor-pointer"
            >
              {pending ? 'Đang xử lý...' : 'Thu hồi duyệt hồ sơ'}
            </button>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => onApprove(true)}
              className="btn-primary cursor-pointer"
            >
              <CheckCircle2 size={16} />
              {pending ? 'Đang duyệt...' : 'Duyệt hồ sơ chủ sân'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Rows({ rows = [], kind, action, onInspect }) {
  if (!rows.length) return <EmptyState title="Không có kết quả phù hợp" />
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {rows.map((row) => (
        <article key={row.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
          {(kind === 'user' || kind === 'owner') && (
            <>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900 dark:text-white">{row.fullName}</p>
                  {kind === 'owner' && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${row.ownerApproved
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : row.ownerVerificationNote
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : row.ownerVerificationNote
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                        }`}
                    >
                      {row.ownerApproved
                        ? 'Đã duyệt hồ sơ'
                        : row.ownerVerificationNote
                          ? 'Đã gửi hồ sơ · Chờ duyệt'
                          : 'Chưa gửi hồ sơ'}
                    </span>
                  )}
                </div>
                <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
                  {row.email} · {row.phone || 'Chưa có số điện thoại'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {kind === 'owner' && onInspect && (
                  <button
                    type="button"
                    onClick={() => onInspect(row)}
                    className={`${row.ownerApproved ? 'btn-secondary' : 'btn-primary'} py-1.5 text-xs cursor-pointer`}
                  >
                    <FileText size={14} />
                    {row.ownerApproved ? 'Xem hồ sơ' : 'Xem & xét duyệt'}
                  </button>
                )}
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {statusLabel(row.status)}
                </span>
                {action && (
                  <select
                    aria-label={`Trạng thái tài khoản ${row.email}`}
                    className="input-control w-auto py-1.5 text-xs font-semibold cursor-pointer"
                    value={row.status}
                    onChange={(e) => action(row, e.target.value)}
                  >
                    <option value="ACTIVE">Đang hoạt động</option>
                    <option value="INACTIVE">Tạm ngưng</option>
                    <option value="BLOCKED">Đã khóa</option>
                  </select>
                )}
              </div>
            </>
          )}
          {kind === 'field' && (
            <>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white">{row.name}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {row.address} · {row.fieldType?.name} · {formatPrice(row.pricePerHour)}/giờ
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {statusLabel(row.status)}
                </span>
                <button type="button" className="btn-secondary cursor-pointer" onClick={() => action(row)}>
                  {row.status === 'ACTIVE' ? 'Tạm ngưng' : 'Kích hoạt'}
                </button>
              </div>
            </>
          )}
          {kind === 'booking' && (
            <>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white">
                  #{row.id} · {row.fieldName}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {row.userFullName} · {formatDate(row.bookingDate)} · {row.startTime}–{row.endTime}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="sm:text-right">
                  <p className="font-bold text-pitch-700 dark:text-pitch-400">{formatPrice(row.totalPrice)}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {statusLabel(row.status)}
                    {row.status === 'PENDING' && (row.depositConfirmed ? ' · Đã cọc' : ' · Chờ cọc')}
                  </p>
                </div>
                <Link to={`/luot-dat/${row.id}`} className="btn-secondary">
                  <Eye size={16} />
                  Chi tiết
                </Link>
              </div>
            </>
          )}
          {kind === 'contact' && (
            <>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-slate-900 dark:text-white">{row.fullName}</p>
                  <span className="rounded-full bg-pitch-50 px-2.5 py-0.5 text-xs font-bold text-pitch-700 dark:bg-pitch-950/70 dark:text-pitch-300">
                    {statusLabel(row.role)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  SĐT:{' '}
                  <a href={`tel:${row.phone}`} className="font-semibold text-pitch-600 hover:underline dark:text-pitch-400">
                    {row.phone}
                  </a>
                </p>
                {row.message && <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{row.message}</p>}
              </div>
              <span className="shrink-0 text-xs text-slate-400">
                {row.createdAt
                  ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(row.createdAt))
                  : '—'}
              </span>
            </>
          )}
        </article>
      ))}
    </div>
  )
}
