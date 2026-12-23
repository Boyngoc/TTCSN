import { CalendarDays, Hash, Lock, Mail, Phone, ShieldCheck, UserCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import PageHeading from '../components/PageHeading.jsx'
import { ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import { queryKeys, useProfile } from '../hooks/useApi.js'
import { usersApi } from '../services/api/resources.js'
import { getErrorMessage } from '../services/api/client.js'
import { statusLabel } from '../utils/format.js'
import { useAuth } from '../contexts/AuthContext.jsx'

function formatCreatedAt(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export default function ProfilePage() {
  const profile = useProfile()
  const client = useQueryClient()
  const { updateUser } = useAuth()
  const [fullName, setFullName] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (profile.data) {
      setFullName(profile.data.fullName || '')
    }
  }, [profile.data])

  const update = useMutation({
    mutationFn: usersApi.updateMe,
    onSuccess: (data) => {
      client.setQueryData(queryKeys.profile, data)
      updateUser(data)
      setSaved(true)
    },
  })

  if (profile.isLoading) return <div className="page-wrap"><Loading /></div>
  if (profile.isError) {
    return (
      <div className="page-wrap">
        <ErrorMessage message={getErrorMessage(profile.error)} onRetry={profile.refetch} />
      </div>
    )
  }

  const user = profile.data
  const lockedInputClass =
    'input-control cursor-not-allowed bg-slate-100 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400'

  return (
    <div className="page-wrap max-w-4xl">
      <PageHeading
        eyebrow="Tài khoản"
        title="Thông tin cá nhân"
        description="Xem toàn bộ thông tin tài khoản của bạn"
      />
      {saved && (
        <div className="mb-5">
          <Notice>Đã cập nhật hồ sơ thành công.</Notice>
        </div>
      )}
      {update.isError && (
        <div className="mb-5">
          <ErrorMessage message={getErrorMessage(update.error)} />
        </div>
      )}
      <div className="grid gap-6 md:grid-cols-[.85fr_1.15fr]">
        <section className="pitch-panel pitch-lines rounded-3xl p-6 text-white shadow-lg shadow-pitch-900/10">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Thông tin tài khoản</p>
          <p className="mt-5 text-2xl font-black">{user.fullName}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{statusLabel(user.role)}</span>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{statusLabel(user.status)}</span>
            {user.role === 'OWNER' && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  user.ownerApproved ? 'bg-emerald-300/25 text-white' : 'bg-amber-300/90 text-amber-950'
                }`}
              >
                {user.ownerApproved ? 'Hồ sơ đã duyệt' : 'Chờ Admin xét duyệt'}
              </span>
            )}
          </div>

          <dl className="mt-6 space-y-3 border-t border-white/15 pt-5 text-sm">
            <div className="flex items-start gap-2.5">
              <Hash size={16} className="mt-0.5 shrink-0 text-emerald-200" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/80">Mã tài khoản</dt>
                <dd className="font-bold">#{user.id}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail size={16} className="mt-0.5 shrink-0 text-emerald-200" />
              <div className="min-w-0">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/80">Email (Gmail)</dt>
                <dd className="break-all font-bold">{user.email || '—'}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone size={16} className="mt-0.5 shrink-0 text-emerald-200" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/80">Số điện thoại</dt>
                <dd className="font-bold">{user.phone || 'Chưa cập nhật'}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-200" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/80">Vai trò</dt>
                <dd className="font-bold">{statusLabel(user.role)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <UserCheck size={16} className="mt-0.5 shrink-0 text-emerald-200" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/80">Trạng thái</dt>
                <dd className="font-bold">{statusLabel(user.status)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CalendarDays size={16} className="mt-0.5 shrink-0 text-emerald-200" />
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-emerald-100/80">Ngày tham gia</dt>
                <dd className="font-bold">{formatCreatedAt(user.createdAt)}</dd>
              </div>
            </div>
          </dl>
        </section>

        <form
          className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          onSubmit={(event) => {
            event.preventDefault()
            setSaved(false)
            update.mutate({ fullName: fullName.trim() })
          }}
        >
          <h2 className="text-lg font-black text-slate-900 dark:text-white">Chi tiết & cập nhật hồ sơ</h2>
          <div className="mt-5 space-y-4">
            <label className="field-label" htmlFor="profile-fullName">
              Họ và tên
              <input
                id="profile-fullName"
                name="fullName"
                className="input-control"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </label>

            <label className="field-label" htmlFor="profile-email">
              <span className="flex items-center justify-between gap-2">
                <span>Email (Gmail)</span>
                {/* <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <Lock size={12} /> Không thể thay đổi
                </span> */}
              </span>
              <input
                id="profile-email"
                name="email"
                type="email"
                className={lockedInputClass}
                value={user.email || ''}
                readOnly
                disabled
              />
            </label>

            <label className="field-label" htmlFor="profile-phone">
              <span className="flex items-center justify-between gap-2">
                <span>Số điện thoại</span>
                {/* <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                  <Lock size={12} /> Không thể thay đổi
                </span> */}
              </span>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                className={lockedInputClass}
                value={user.phone || 'Chưa cập nhật'}
                readOnly
                disabled
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label" htmlFor="profile-role">
                Vai trò
                <input
                  id="profile-role"
                  className={lockedInputClass}
                  value={statusLabel(user.role)}
                  readOnly
                  disabled
                />
              </label>
              <label className="field-label" htmlFor="profile-status">
                Trạng thái
                <input
                  id="profile-status"
                  className={lockedInputClass}
                  value={statusLabel(user.status)}
                  readOnly
                  disabled
                />
              </label>
            </div>

            <label className="field-label" htmlFor="profile-createdAt">
              Ngày tạo tài khoản
              <input
                id="profile-createdAt"
                className={lockedInputClass}
                value={formatCreatedAt(user.createdAt)}
                readOnly
                disabled
              />
            </label>

            {/* <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
              Email (Gmail), số điện thoại, vai trò và trạng thái được cố định để bảo vệ tài khoản và không thể chỉnh sửa tại đây.
            </p> */}
            <button type="submit" className="btn-primary cursor-pointer" disabled={update.isPending}>
              {update.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
