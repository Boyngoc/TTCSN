import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import PageHeading from '../components/PageHeading.jsx'
import { ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import { queryKeys, useProfile } from '../hooks/useApi.js'
import { usersApi } from '../services/api/resources.js'
import { getErrorMessage } from '../services/api/client.js'
import { statusLabel } from '../utils/format.js'
import { useAuth } from '../contexts/AuthContext.jsx'

export default function ProfilePage() {
  const profile = useProfile()
  const client = useQueryClient()
  const { updateUser } = useAuth()
  const [form, setForm] = useState({ fullName: '', phone: '' })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (profile.data) {
      setForm({ fullName: profile.data.fullName || '', phone: profile.data.phone || '' })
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
  return (
    <div className="page-wrap max-w-4xl">
      <PageHeading
        eyebrow="Tài khoản"
        title="Thông tin cá nhân"
        description="Email, vai trò và trạng thái tài khoản được quản lý bởi hệ thống."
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
      <div className="grid gap-6 md:grid-cols-[.8fr_1.2fr]">
        <section className="pitch-panel pitch-lines rounded-3xl p-6 text-white shadow-lg shadow-pitch-900/10">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Thông tin hệ thống</p>
          <p className="mt-6 text-2xl font-black">{user.fullName}</p>
          <p className="mt-2 break-all text-sm text-emerald-50/80">{user.email}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{statusLabel(user.role)}</span>
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">{statusLabel(user.status)}</span>
          </div>
        </section>
        <form
          className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          onSubmit={(event) => {
            event.preventDefault()
            setSaved(false)
            update.mutate(form)
          }}
        >
          <h2 className="text-lg font-black text-slate-900 dark:text-white">Cập nhật hồ sơ</h2>
          <div className="mt-5 space-y-4">
            <label className="field-label" htmlFor="profile-fullName">
              Họ và tên
              <input
                id="profile-fullName"
                name="fullName"
                className="input-control"
                required
                value={form.fullName}
                onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              />
            </label>
            <label className="field-label" htmlFor="profile-phone">
              Số điện thoại
              <input
                id="profile-phone"
                name="phone"
                className="input-control"
                inputMode="numeric"
                pattern="0[0-9]{9}"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="0912345678"
              />
            </label>
            <p className="text-xs leading-5 text-slate-400 dark:text-slate-400">
              Email, vai trò và mật khẩu không thể thay đổi trực tiếp tại đây.
            </p>
            <button type="submit" className="btn-primary cursor-pointer" disabled={update.isPending}>
              {update.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
