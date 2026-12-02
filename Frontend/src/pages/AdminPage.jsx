import { useState } from 'react'
import { Activity, BarChart3, Building2, CalendarDays, CircleDollarSign, Eye, Search, Shapes, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeading from '../components/PageHeading.jsx'
import { EmptyState, ErrorMessage, Loading } from '../components/Feedback.jsx'
import { useAdminData, useAdminMutation, useFieldTypes, queryKeys } from '../hooks/useApi.js'
import { adminApi } from '../services/api/resources.js'
import { getErrorMessage } from '../services/api/client.js'
import { formatDate, formatPrice, statusLabel } from '../utils/format.js'

const tabs = [
  ['overview', 'Tổng quan', BarChart3],
  ['users', 'Người chơi', Users],
  ['owners', 'Chủ sân', ShieldCheck],
  ['fields', 'Sân bóng', Building2],
  ['fieldTypes', 'Loại sân', Shapes],
  ['bookings', 'Đơn đặt sân', CalendarDays],
]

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
  const [dateFilter, setDateFilter] = useState({ fromDate: '', toDate: '' })
  const [appliedDate, setAppliedDate] = useState({ fromDate: '', toDate: '' })
  const [error, setError] = useState('')

  const statistics = useAdminData([...queryKeys.statistics, appliedDate], () => adminApi.statistics(appliedDate), tab === 'overview')
  const users = useAdminData([...queryKeys.adminUsers, listPage], () => adminApi.users({ page: listPage, size: 10 }), tab === 'users')
  const owners = useAdminData([...queryKeys.adminOwners, listPage], () => adminApi.owners({ page: listPage, size: 10 }), tab === 'owners')
  const fields = useAdminData([...queryKeys.adminFields, listPage], () => adminApi.fields({ page: listPage, size: 10 }), tab === 'fields')
  const bookings = useAdminData([...queryKeys.adminBookings, listPage], () => adminApi.bookings({ page: listPage, size: 10 }), tab === 'bookings')
  const fieldTypes = useFieldTypes(tab === 'fieldTypes')
  const updateUser = useAdminMutation(({ id, status }) => adminApi.updateUserStatus(id, status), [queryKeys.adminUsers, queryKeys.adminOwners])
  const updateField = useAdminMutation(({ id, status }) => adminApi.updateFieldStatus(id, status), [queryKeys.adminFields])

  const data = statistics.data
  const navigateTab = (value) => {
    setError('')
    setSearch('')
    setListPage(0)
    setTab(value)
  }

  const filterRows = (rows = [], kind) => {
    const kw = search.trim().toLowerCase()
    if (!kw) return rows
    return rows.filter((row) => {
      if (kind === 'user') return `${row.fullName} ${row.email} ${row.phone || ''}`.toLowerCase().includes(kw)
      if (kind === 'field') return `${row.name} ${row.address} ${row.fieldType?.name || ''}`.toLowerCase().includes(kw)
      if (kind === 'booking') return `#${row.id} ${row.fieldName} ${row.userFullName || ''}`.toLowerCase().includes(kw)
      return true
    })
  }

  return (
    <div className="page-wrap">
      <PageHeading eyebrow="Khu vực quản trị" title="Tổng quan hệ thống" description="Số liệu và danh sách được truy xuất từ API quản trị backend." />
      <div className="mb-7 flex flex-wrap gap-2">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => navigateTab(key)}
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition cursor-pointer ${
              tab === key
                ? 'bg-pitch-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Icon size={16} />{label}
          </button>
        ))}
      </div>
      {error && <div className="mb-5"><ErrorMessage message={error} /></div>}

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
            <label className="field-label">
              Từ ngày
              <input className="input-control" type="date" value={dateFilter.fromDate} onChange={(e) => setDateFilter((cur) => ({ ...cur, fromDate: e.target.value }))} />
            </label>
            <label className="field-label">
              Đến ngày
              <input className="input-control" type="date" value={dateFilter.toDate} onChange={(e) => setDateFilter((cur) => ({ ...cur, toDate: e.target.value }))} />
            </label>
            <button type="submit" className="btn-primary cursor-pointer">Lọc thống kê</button>
            {(appliedDate.fromDate || appliedDate.toDate) && (
              <button
                type="button"
                className="btn-secondary cursor-pointer"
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

          {statistics.isLoading ? <Loading /> : statistics.isError ? <ErrorMessage message={getErrorMessage(statistics.error)} onRetry={statistics.refetch} /> : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryCard icon={Users} label="Người chơi" value={data.totalUsers} />
                <SummaryCard icon={ShieldCheck} label="Chủ sân" value={data.totalOwners} />
                <SummaryCard icon={Building2} label="Sân bóng" value={data.totalFields} />
                <SummaryCard icon={CalendarDays} label="Lượt đặt" value={data.totalBookings} />
              </div>
              <section className="mt-6 grid gap-5 lg:grid-cols-[.7fr_1.3fr]">
                <article className="pitch-panel pitch-lines rounded-3xl p-6 text-white shadow-lg shadow-pitch-900/10">
                  <CircleDollarSign className="text-lime-300" size={24} />
                  <p className="mt-5 text-sm font-semibold text-emerald-100/90">Doanh thu thống kê</p>
                  <p className="mt-2 text-3xl font-black">{formatPrice(data.totalRevenue)}</p>
                  <p className="mt-3 text-xs leading-5 text-emerald-100/75">Theo quy tắc backend: booking CONFIRMED và COMPLETED.</p>
                </article>
                <article className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center gap-2">
                    <Activity size={19} className="text-pitch-600 dark:text-pitch-400" />
                    <h2 className="font-black text-slate-900 dark:text-white">Booking theo trạng thái</h2>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {Object.entries(data.bookingsByStatus || {}).map(([status, count]) => (
                      <div key={status} className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/80">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{statusLabel(status)}</p>
                        <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{count}</p>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            </>
          )}
        </>
      )}

      {tab === 'users' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Tài khoản người chơi</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input-control pl-9" placeholder="Tìm tên, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <Result query={users} empty="Chưa có người chơi">
            <Rows
              rows={filterRows(users.data?.content, 'user')}
              kind="user"
              action={(person, nextStatus) => {
                if (nextStatus !== person.status && window.confirm(`Đổi trạng thái ${person.email} sang ${statusLabel(nextStatus)}?`)) {
                  updateUser.mutate({ id: person.id, status: nextStatus }, { onError: (reason) => setError(getErrorMessage(reason)) })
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
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Tài khoản chủ sân</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input-control pl-9" placeholder="Tìm tên, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <Result query={owners} empty="Chưa có chủ sân">
            <Rows
              rows={filterRows(owners.data?.content, 'user')}
              kind="user"
              action={(person, nextStatus) => {
                if (nextStatus !== person.status && window.confirm(`Đổi trạng thái ${person.email} sang ${statusLabel(nextStatus)}?`)) {
                  updateUser.mutate({ id: person.id, status: nextStatus }, { onError: (reason) => setError(getErrorMessage(reason)) })
                }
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
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input-control pl-9" placeholder="Tìm tên sân, địa chỉ..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <Result query={fields} empty="Chưa có sân bóng">
            <Rows
              rows={filterRows(fields.data?.content, 'field')}
              kind="field"
              action={(field) => {
                const next = field.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
                if (window.confirm(`${next === 'ACTIVE' ? 'Mở hoạt động' : 'Tạm ngưng'} sân "${field.name}"?`)) {
                  updateField.mutate({ id: field.id, status: next }, { onError: (reason) => setError(getErrorMessage(reason)) })
                }
              }}
            />
          </Result>
          <AdminPagination data={fields.data} page={listPage} setPage={setListPage} />
        </section>
      )}

      {tab === 'fieldTypes' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-2 text-lg font-black text-slate-900 dark:text-white">Danh mục loại sân</h2>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">Danh mục chỉ đọc: backend hiện chỉ cung cấp API lấy danh sách loại sân.</p>
          {fieldTypes.isLoading ? <Loading /> : fieldTypes.isError ? <ErrorMessage message={getErrorMessage(fieldTypes.error, 'Không tải được danh mục loại sân.')} onRetry={fieldTypes.refetch} /> : fieldTypes.data?.length ? (
            <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-[auto_1fr_1fr_auto] gap-4 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <span>Mã</span><span>Tên loại sân</span><span>Mô tả</span><span>Trạng thái</span>
              </div>
              {fieldTypes.data.map((type) => (
                <div key={type.id} className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-4 border-t border-slate-100 px-4 py-4 text-sm dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">#{type.id}</span>
                  <span className="font-bold text-slate-900 dark:text-white">{type.name}</span>
                  <span className="text-slate-600 dark:text-slate-300">{type.description || '—'}</span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${type.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                    {statusLabel(type.status)}
                  </span>
                </div>
              ))}
            </div>
          ) : <EmptyState title="Chưa có loại sân" />}
        </section>
      )}

      {tab === 'bookings' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Danh sách booking</h2>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input-control pl-9" placeholder="Tìm mã đơn, sân, khách..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <Result query={bookings} empty="Chưa có lượt đặt">
            <Rows rows={filterRows(bookings.data?.content, 'booking')} kind="booking" />
          </Result>
          <AdminPagination data={bookings.data} page={listPage} setPage={setListPage} />
        </section>
      )}
      {(updateUser.isError || updateField.isError) && <p className="mt-4 text-sm text-red-700 dark:text-red-400">Không thể cập nhật trạng thái. Vui lòng tải lại và thử lại.</p>}
    </div>
  )
}

function AdminPagination({ data, page, setPage }) {
  if (!data || data.totalPages < 2) return null
  return (
    <div className="mt-5 flex items-center justify-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
      <button className="btn-secondary" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>Trang trước</button>
      <span className="text-sm text-slate-500 dark:text-slate-400">Trang {data.page + 1} / {data.totalPages}</span>
      <button className="btn-secondary" disabled={page + 1 >= data.totalPages} onClick={() => setPage((current) => current + 1)}>Trang sau</button>
    </div>
  )
}

function Rows({ rows = [], kind, action }) {
  if (!rows.length) return <EmptyState title="Không có kết quả phù hợp" />
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {rows.map((row) => (
        <article key={row.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
          {kind === 'user' && (
            <>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{row.fullName}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{row.email} · {row.phone || 'Chưa có số điện thoại'}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {statusLabel(row.status)}
                </span>
                {action && (
                  <select
                    aria-label={`Trạng thái tài khoản ${row.email}`}
                    className="input-control w-auto py-1.5 text-xs font-semibold"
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
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{row.name}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{row.address} · {row.fieldType?.name} · {formatPrice(row.pricePerHour)}/giờ</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">{statusLabel(row.status)}</span>
                <button className="btn-secondary" onClick={() => action(row)}>{row.status === 'ACTIVE' ? 'Tạm ngưng' : 'Kích hoạt'}</button>
              </div>
            </>
          )}
          {kind === 'booking' && (
            <>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">#{row.id} · {row.fieldName}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{row.userFullName} · {formatDate(row.bookingDate)} · {row.startTime}–{row.endTime}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="sm:text-right">
                  <p className="font-bold text-pitch-700 dark:text-pitch-400">{formatPrice(row.totalPrice)}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{statusLabel(row.status)}</p>
                </div>
                <Link to={`/luot-dat/${row.id}`} className="btn-secondary"><Eye size={16} />Chi tiết</Link>
              </div>
            </>
          )}
        </article>
      ))}
    </div>
  )
}
