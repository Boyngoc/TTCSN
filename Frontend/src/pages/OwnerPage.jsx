import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Building2,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Landmark,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Send,
  Star,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCountdown, useHoldCountdown } from '../components/DepositQrModal.jsx'
import PageHeading from '../components/PageHeading.jsx'
import { EmptyState, ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useSiteSettings } from '../contexts/SiteSettingsContext.jsx'
import {
  queryKeys,
  useFieldTypes,
  useOwnerBookings,
  useOwnerPaymentSettings,
  useOwnerReviews,
  useProfile,
  useVietQrBanks,
} from '../hooks/useApi.js'
import { bookingsApi, fieldsApi, paymentSettingsApi, usersApi } from '../services/api/resources.js'
import { getErrorMessage } from '../services/api/client.js'
import { formatDate, formatPrice, statusLabel } from '../utils/format.js'

function OwnerHoldBadge({ booking, onExpired }) {
  const remaining = useHoldCountdown(booking, { onExpired })

  if (booking.status !== 'PENDING') return null
  if (booking.depositConfirmed) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
        <CheckCircle2 size={12} />
        Khách đã xác nhận đặt cọc · Chờ duyệt
      </span>
    )
  }
  if (booking.holdExpiresAt && remaining <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
        Hết hạn giữ chỗ 5 phút
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
      <Clock size={12} />
      Đang giữ chỗ · Chưa xác nhận cọc ({formatCountdown(remaining)})
    </span>
  )
}

function buildPreviewQrUrl(bankCode, accountNumber, accountName) {
  const cleanBank = (bankCode || '').trim().replace(/[^A-Za-z0-9]/g, '')
  const cleanAcc = (accountNumber || '').trim().replace(/\s+/g, '')
  if (!cleanBank || !cleanAcc) return null
  const params = new URLSearchParams({
    amount: '150000',
    addInfo: 'DATCOC SAN DEMO',
  })
  if (accountName?.trim()) {
    params.set('accountName', accountName.trim().toUpperCase())
  }
  return `https://img.vietqr.io/image/${cleanBank}-${cleanAcc}-compact2.png?${params.toString()}`
}

function FieldForm({ field, types, onClose, onSaved }) {
  const [form, setForm] = useState({
    fieldTypeId: field?.fieldType?.id || '',
    name: field?.name || '',
    address: field?.address || '',
    description: field?.description || '',
    pricePerHour: field?.pricePerHour || '',
    imageUrl: field?.imageUrl || '',
    phone: field?.phone || '',
    mapLink: field?.mapLink || '',
    status: field?.status || 'ACTIVE',
  })
  const save = useMutation({
    mutationFn: () => {
      const payload = {
        fieldTypeId: Number(form.fieldTypeId),
        name: form.name,
        address: form.address,
        description: form.description,
        pricePerHour: Number(form.pricePerHour),
        imageUrl: form.imageUrl || null,
        phone: form.phone || null,
        mapLink: form.mapLink || null,
      }
      if (field) payload.status = form.status
      return field ? fieldsApi.update(field.id, payload) : fieldsApi.create(payload)
    },
    onSuccess: onSaved,
  })
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  return (
    <form
      className="mb-6 rounded-3xl border border-pitch-100 bg-pitch-50/50 p-5 dark:border-pitch-900/60 dark:bg-slate-900"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate()
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-black text-slate-900 dark:text-white">{field ? 'Chỉnh sửa sân' : 'Thêm sân mới'}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng biểu mẫu sân"
          className="rounded-lg p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <X size={19} />
        </button>
      </div>
      {save.isError && <div className="mb-4"><ErrorMessage message={getErrorMessage(save.error)} /></div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="field-label" htmlFor="field-name">
          Tên sân
          <input id="field-name" name="name" className="input-control" required value={form.name} onChange={(e) => update('name', e.target.value)} />
        </label>
        <label className="field-label" htmlFor="field-type">
          Loại sân
          <select id="field-type" name="fieldTypeId" className="input-control" required value={form.fieldTypeId} onChange={(e) => update('fieldTypeId', e.target.value)}>
            <option value="">Chọn loại sân</option>
            {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
        </label>
        <label className="field-label" htmlFor="field-address">
          Địa chỉ
          <input id="field-address" name="address" className="input-control" required value={form.address} onChange={(e) => update('address', e.target.value)} />
        </label>
        <label className="field-label" htmlFor="field-price">
          Giá thuê mỗi giờ (₫)
          <input id="field-price" name="pricePerHour" className="input-control" type="number" min="1" required value={form.pricePerHour} onChange={(e) => update('pricePerHour', e.target.value)} />
        </label>
        <label className="field-label" htmlFor="field-phone">
          Số điện thoại sân (tùy chọn)
          <input id="field-phone" name="phone" className="input-control" type="tel" placeholder="0901234567" value={form.phone} onChange={(e) => update('phone', e.target.value)} />
        </label>
        <label className="field-label" htmlFor="field-map">
          Link Google Maps (tùy chọn)
          <input id="field-map" name="mapLink" className="input-control" type="url" placeholder="https://maps.google.com/..." value={form.mapLink} onChange={(e) => update('mapLink', e.target.value)} />
        </label>
        <label className="field-label sm:col-span-2" htmlFor="field-desc">
          Mô tả
          <textarea id="field-desc" name="description" className="input-control min-h-20" value={form.description} onChange={(e) => update('description', e.target.value)} />
        </label>
        <label className="field-label sm:col-span-2" htmlFor="field-image">
          Đường dẫn hình ảnh (tùy chọn)
          <input id="field-image" name="imageUrl" className="input-control" type="url" value={form.imageUrl} onChange={(e) => update('imageUrl', e.target.value)} />
        </label>
        {field && (
          <label className="field-label" htmlFor="field-status">
            Trạng thái
            <select id="field-status" name="status" className="input-control" value={form.status} onChange={(e) => update('status', e.target.value)}>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Tạm ngưng</option>
            </select>
          </label>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className="btn-primary cursor-pointer" disabled={save.isPending}>
          {save.isPending ? 'Đang lưu...' : 'Lưu sân'}
        </button>
        <button type="button" className="btn-secondary cursor-pointer" onClick={onClose}>
          Đóng
        </button>
      </div>
    </form>
  )
}

function PaymentSettingsTab({ onNotify, onError }) {
  const queryClient = useQueryClient()
  const settingsQuery = useOwnerPaymentSettings(true)
  const banksQuery = useVietQrBanks(true)
  const banks = banksQuery.data || []

  const [form, setForm] = useState({
    bankCode: '',
    bankName: '',
    bankAccountNumber: '',
    bankAccountName: '',
    depositPercent: 30,
  })
  const [qrPreviewError, setQrPreviewError] = useState(false)

  useEffect(() => {
    if (settingsQuery.data) {
      setForm({
        bankCode: settingsQuery.data.bankCode || '',
        bankName: settingsQuery.data.bankName || '',
        bankAccountNumber: settingsQuery.data.bankAccountNumber || '',
        bankAccountName: settingsQuery.data.bankAccountName || '',
        depositPercent: settingsQuery.data.depositPercent ?? 30,
      })
    }
  }, [settingsQuery.data])

  const saveSettings = useMutation({
    mutationFn: paymentSettingsApi.updateOwner,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.ownerPaymentSettings, updated)
      onError('')
      onNotify('Đã lưu cấu hình tài khoản ngân hàng VietQR thành công.')
    },
    onError: (err) => {
      onNotify('')
      onError(getErrorMessage(err, 'Không thể lưu cấu hình thanh toán.'))
    },
  })

  if (settingsQuery.isLoading) return <Loading label="Đang tải cấu hình thanh toán..." />
  if (settingsQuery.isError) {
    return (
      <ErrorMessage
        message={getErrorMessage(settingsQuery.error, 'Không tải được cấu hình tài khoản ngân hàng.')}
        onRetry={settingsQuery.refetch}
      />
    )
  }

  const previewUrl = buildPreviewQrUrl(form.bankCode, form.bankAccountNumber, form.bankAccountName)

  const handleBankSelect = (code) => {
    const matched = banks.find((b) => b.code === code)
    setQrPreviewError(false)
    setForm((prev) => ({
      ...prev,
      bankCode: code,
      bankName: matched ? matched.shortName : prev.bankName,
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    saveSettings.mutate({
      bankCode: form.bankCode,
      bankName: form.bankName || form.bankCode,
      bankAccountNumber: form.bankAccountNumber,
      bankAccountName: form.bankAccountName,
      depositPercent: Number(form.depositPercent),
    })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-5">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">Tài khoản ngân hàng nhận đặt cọc (VietQR)</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Khi người chơi đặt sân, hệ thống sẽ tự động sinh mã VietQR từ tài khoản dưới đây và giữ chỗ 5 phút để khách chuyển khoản đặt cọc.
          </p>
        </div>

        <div className="space-y-4">
          <label className="field-label" htmlFor="owner-bank-code">
            Ngân hàng (VietQR)
            <select
              id="owner-bank-code"
              name="bankCode"
              className="input-control cursor-pointer"
              required
              value={form.bankCode}
              onChange={(e) => handleBankSelect(e.target.value)}
            >
              <option value="">Chọn ngân hàng...</option>
              {banks.map((bank) => (
                <option key={bank.code} value={bank.code}>
                  {bank.shortName} ({bank.code}) — {bank.name}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="field-label" htmlFor="owner-bank-account-number">
              Số tài khoản
              <input
                id="owner-bank-account-number"
                name="bankAccountNumber"
                className="input-control"
                required
                placeholder="Ví dụ: 0901234567"
                value={form.bankAccountNumber}
                onChange={(e) => {
                  setQrPreviewError(false)
                  setForm((prev) => ({ ...prev, bankAccountNumber: e.target.value }))
                }}
              />
            </label>

            <label className="field-label" htmlFor="owner-deposit-percent">
              Tỷ lệ đặt cọc (% tổng tiền)
              <input
                id="owner-deposit-percent"
                name="depositPercent"
                type="number"
                min="10"
                max="100"
                required
                className="input-control"
                value={form.depositPercent}
                onChange={(e) => setForm((prev) => ({ ...prev, depositPercent: e.target.value }))}
              />
            </label>
          </div>

          <label className="field-label" htmlFor="owner-bank-account-name">
            Tên chủ tài khoản (viết hoa không dấu)
            <input
              id="owner-bank-account-name"
              name="bankAccountName"
              className="input-control uppercase"
              required
              placeholder="NGUYEN VAN A"
              value={form.bankAccountName}
              onChange={(e) => {
                setQrPreviewError(false)
                setForm((prev) => ({ ...prev, bankAccountName: e.target.value.toUpperCase() }))
              }}
            />
          </label>

          <button type="submit" disabled={saveSettings.isPending} className="btn-primary cursor-pointer">
            <Landmark size={17} />
            {saveSettings.isPending ? 'Đang lưu cấu hình...' : 'Lưu tài khoản nhận cọc'}
          </button>
        </div>
      </form>

      <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pitch-600 dark:text-pitch-400">
          <QrCode size={15} />
          Xem trước mã VietQR
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Mẫu QR hiển thị cho người chơi khi đặt sân (ví dụ cọc 150.000 ₫).
        </p>

        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-800/60">
          {previewUrl && !qrPreviewError ? (
            <div className="overflow-hidden rounded-2xl bg-white p-2 shadow-sm">
              <img
                src={previewUrl}
                alt="Xem trước mã VietQR của chủ sân"
                className="h-auto w-56 max-w-full object-contain"
                onError={() => setQrPreviewError(true)}
              />
            </div>
          ) : (
            <div className="py-10 text-xs text-slate-500 dark:text-slate-400">
              Chọn ngân hàng và nhập số tài khoản để xem trước mã VietQR.
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}

function OwnerApprovalBanner({ profileData, onRecheck, onSubmitted, isRechecking }) {
  const { settings } = useSiteSettings()
  const [showContactForm, setShowContactForm] = useState(false)
  const [note, setNote] = useState(profileData?.ownerVerificationNote || '')
  const [sentNotice, setSentNotice] = useState('')

  useEffect(() => {
    if (profileData?.ownerVerificationNote && !note) {
      setNote(profileData.ownerVerificationNote)
    }
  }, [profileData?.ownerVerificationNote])

  const sendRequest = useMutation({
    mutationFn: () => usersApi.submitOwnerVerification({ note: note.trim() }),
    onSuccess: (updated) => {
      setShowContactForm(false)
      onSubmitted?.(updated)
      setSentNotice('Đã gửi hồ sơ xét duyệt tới Quản trị viên. Admin sẽ kiểm tra hồ sơ và kích hoạt tài khoản cho bạn sớm nhất!')
    },
  })

  const hasSubmitted = Boolean(profileData?.ownerVerificationNote)
  const submittedAtText = profileData?.ownerVerificationSubmittedAt
    ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(profileData.ownerVerificationSubmittedAt)
      )
    : null

  const adminPhone = settings.phone || '1900 6868 / 0901 234 567'
  const firstPhoneDigits = adminPhone.split('/')[0].replace(/[^0-9+]/g, '')
  const adminEmail = settings.email || settings.supportEmail || 'hotro@sannha.vn'

  return (
    <section
      role="alert"
      className="mb-6 rounded-3xl border-2 border-amber-300 bg-amber-50/95 p-5 shadow-sm dark:border-amber-700/80 dark:bg-amber-950/40 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-500 text-white shadow-sm">
            <AlertTriangle size={22} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:bg-amber-900/70 dark:text-amber-200">
                Chờ Admin xét duyệt hồ sơ
              </span>
            </div>
            <h2 className="mt-2 text-lg font-black text-amber-950 dark:text-amber-100">
              Tài khoản chủ sân của bạn chưa được Quản trị viên xét duyệt
            </h2>
            <p className="mt-1 text-sm leading-6 text-amber-900/90 dark:text-amber-200/90">
              Trong thời gian chờ duyệt, <strong>toàn bộ chức năng quản lý sân</strong> (thêm/sửa/xóa sân, duyệt đơn đặt cọc, xem đánh giá, cài đặt thanh toán) tạm thời bị khóa. Vui lòng liên hệ Admin bên dưới để gửi hồ sơ xét duyệt chủ sân:
            </p>

            <div className="mt-3.5 flex flex-wrap items-center gap-2.5 text-xs font-bold">
              <a
                href={`tel:${firstPhoneDigits}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
              >
                <Phone size={14} />
                Hotline Admin: {adminPhone}
              </a>
              <a
                href={`mailto:${adminEmail}?subject=${encodeURIComponent(`Xét duyệt hồ sơ chủ sân - ${profileData?.email || ''}`)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
              >
                <Mail size={14} />
                Email: {adminEmail}
              </a>
              {settings.zaloUrl && (
                <a
                  href={settings.zaloUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
                >
                  <MessageSquare size={14} />
                  Zalo hỗ trợ
                  <ExternalLink size={12} />
                </a>
              )}
              {settings.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3.5 py-1.5 text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-900/40"
                >
                  Facebook Admin
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col">
          <button
            type="button"
            onClick={() => {
              setSentNotice('')
              setShowContactForm((prev) => !prev)
            }}
            className="btn-primary cursor-pointer justify-center"
          >
            <Send size={15} />
            {showContactForm
              ? 'Ẩn biểu mẫu gửi hồ sơ'
              : hasSubmitted
              ? 'Cập nhật hồ sơ đã gửi'
              : 'Gửi hồ sơ xét duyệt'}
          </button>
          <button
            type="button"
            onClick={onRecheck}
            disabled={isRechecking}
            className="btn-secondary cursor-pointer justify-center"
          >
            <RefreshCw size={15} className={isRechecking ? 'animate-spin' : ''} />
            {isRechecking ? 'Đang kiểm tra...' : 'Kiểm tra trạng thái duyệt'}
          </button>
        </div>
      </div>

      {sentNotice && (
        <div className="mt-4">
          <Notice>{sentNotice}</Notice>
        </div>
      )}

      {hasSubmitted && !showContactForm && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-white/90 p-4 text-sm dark:border-amber-800/60 dark:bg-slate-900/90">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-pitch-700 dark:text-pitch-300">
              <CheckCircle2 size={15} />
              Hồ sơ xét duyệt bạn đã gửi cho Admin
            </span>
            {submittedAtText && (
              <span className="text-xs text-slate-400">Gửi lúc {submittedAtText}</span>
            )}
          </div>
          <p className="mt-2 whitespace-pre-line text-xs leading-5 text-slate-600 dark:text-slate-300">
            {profileData.ownerVerificationNote}
          </p>
        </div>
      )}

      {showContactForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendRequest.mutate()
          }}
          className="mt-4 space-y-3 rounded-2xl border border-amber-200 bg-white p-4 dark:border-amber-800/70 dark:bg-slate-900"
        >
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Gửi thông tin hồ sơ cụm sân tới Quản trị viên
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tài khoản gửi: <strong>{profileData?.fullName}</strong> ({profileData?.email} · SĐT: {profileData?.phone || 'Chưa cập nhật'})
          </p>
          <label className="field-label" htmlFor="owner-verify-note">
            Thông tin hồ sơ cụm sân (tên cụm sân, địa chỉ, số lượng sân, giấy tờ / link Google Maps...)
            <textarea
              id="owner-verify-note"
              rows={3}
              required
              maxLength={900}
              className="input-control min-h-[84px]"
              placeholder="Ví dụ: Cụm sân bóng Mỹ Đình, địa chỉ..., gồm 4 sân 7 người, link Google Maps..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {sendRequest.isError && <ErrorMessage message={getErrorMessage(sendRequest.error)} />}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={sendRequest.isPending} className="btn-primary cursor-pointer">
              <Send size={15} />
              {sendRequest.isPending ? 'Đang gửi hồ sơ...' : 'Gửi tới Admin ngay'}
            </button>
            <button type="button" onClick={() => setShowContactForm(false)} className="btn-secondary cursor-pointer">
              Hủy
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export default function OwnerPage() {
  const { user, updateUser } = useAuth()
  const profile = useProfile()
  const profileData = profile.data || user
  const waitingApprovalCheck = profile.isLoading && user?.ownerApproved === undefined
  const isOwnerApproved = !waitingApprovalCheck && (profileData ? profileData.ownerApproved !== false : false)

  useEffect(() => {
    if (profile.data) {
      updateUser(profile.data)
    }
  }, [profile.data, updateUser])

  const [tab, setTab] = useState('fields')
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [bookingsPage, setBookingsPage] = useState(0)
  const [fieldsPage, setFieldsPage] = useState(0)
  const [reviewsPage, setReviewsPage] = useState(0)
  const [reviewFieldFilter, setReviewFieldFilter] = useState('')
  const [reviewRatingFilter, setReviewRatingFilter] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const types = useFieldTypes(isOwnerApproved)
  const bookings = useOwnerBookings(bookingsPage, isOwnerApproved && tab === 'bookings')
  const reviews = useOwnerReviews(
    {
      page: reviewsPage,
      size: 10,
      fieldId: reviewFieldFilter || undefined,
      rating: reviewRatingFilter || undefined,
    },
    isOwnerApproved && tab === 'reviews'
  )
  const queryClient = useQueryClient()
  const fields = useQuery({
    queryKey: ['owner', 'fields', fieldsPage],
    queryFn: () => fieldsApi.owner({ page: fieldsPage, size: 10 }),
    enabled: isOwnerApproved && tab === 'fields',
  })
  const allOwnerFields = useQuery({
    queryKey: ['owner', 'fields', 'all-filter'],
    queryFn: () => fieldsApi.owner({ page: 0, size: 100 }),
    enabled: isOwnerApproved && tab === 'reviews',
  })

  const invalidateBookingCaches = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.ownerBookings }),
      queryClient.invalidateQueries({ queryKey: queryKeys.adminBookings }),
      queryClient.invalidateQueries({ queryKey: queryKeys.statistics }),
      queryClient.invalidateQueries({ queryKey: ['booked-slots'] }),
    ])

  const confirmMutation = useMutation({ mutationFn: bookingsApi.confirm })
  const rejectMutation = useMutation({ mutationFn: bookingsApi.reject })
  const completeMutation = useMutation({ mutationFn: bookingsApi.complete })
  const deleteField = useMutation({
    mutationFn: fieldsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'fields'] })
      queryClient.invalidateQueries({ queryKey: ['fields'] })
    },
  })
  const typesData = types.data || []

  const switchTab = (nextTab) => {
    setTab(nextTab)
    setMessage('')
    setError('')
    setShowForm(false)
    setEditing(null)
  }

  const nav = (value, label, Icon) => (
    <button
      type="button"
      disabled={!isOwnerApproved}
      onClick={() => isOwnerApproved && switchTab(value)}
      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${
        !isOwnerApproved
          ? 'cursor-not-allowed bg-slate-100 text-slate-400 opacity-70 dark:bg-slate-800/60 dark:text-slate-500'
          : tab === value
          ? 'cursor-pointer bg-pitch-600 text-white shadow-sm'
          : 'cursor-pointer bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
      }`}
    >
      {isOwnerApproved ? <Icon size={16} /> : <Lock size={14} />}
      {label}
    </button>
  )

  if (waitingApprovalCheck) {
    return (
      <div className="page-wrap">
        <Loading label="Đang kiểm tra trạng thái xét duyệt hồ sơ chủ sân..." />
      </div>
    )
  }

  return (
    <div className="page-wrap">
      {!isOwnerApproved && (
        <OwnerApprovalBanner
          profileData={profileData}
          isRechecking={profile.isFetching}
          onRecheck={() => profile.refetch()}
          onSubmitted={(updated) => {
            queryClient.setQueryData(queryKeys.profile, updated)
            updateUser(updated)
          }}
        />
      )}

      <PageHeading
        eyebrow="Không gian chủ sân"
        title="Quản lý sân bóng"
        description="Quản lý sân, duyệt đơn đặt cọc, xem đánh giá và cấu hình tài khoản ngân hàng của bạn."
      />
      <div className="mb-6 flex flex-wrap gap-2">
        {nav('fields', 'Sân của tôi', Building2)}
        {nav('bookings', 'Đơn đặt sân', CalendarCheck)}
        {nav('reviews', 'Đánh giá sân', Star)}
        {nav('payment', 'Cài đặt thanh toán', Landmark)}
      </div>

      {!isOwnerApproved ? (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-8 text-center dark:border-slate-700 dark:bg-slate-900/70 sm:p-12">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Lock size={26} />
          </span>
          <h3 className="mt-4 text-xl font-black text-slate-900 dark:text-white">
            Các chức năng quản lý sân đang tạm khóa
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            Sau khi Quản trị viên xét duyệt hồ sơ chủ sân của bạn, toàn bộ tính năng quản lý sân bóng, duyệt đơn đặt cọc, xem đánh giá và cài đặt thanh toán VietQR sẽ tự động được mở khóa.
          </p>
        </section>
      ) : (
        <>
          {message && (
            <div className="mb-5">
              <Notice>{message}</Notice>
            </div>
          )}
          {error && (
            <div className="mb-5">
              <ErrorMessage message={error} />
            </div>
          )}

          {tab === 'fields' && (
        <>
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              className="btn-primary cursor-pointer"
              onClick={() => {
                setError('')
                setMessage('')
                setEditing(null)
                setShowForm(true)
              }}
            >
              <Plus size={17} />
              Thêm sân
            </button>
          </div>
          {(showForm || editing) && types.isError && (
            <div className="mb-4">
              <ErrorMessage message={getErrorMessage(types.error, 'Không tải được danh sách loại sân.')} onRetry={types.refetch} />
            </div>
          )}
          {(showForm || editing) && (
            <FieldForm
              key={editing?.id ?? 'new'}
              field={editing}
              types={typesData.filter((item) => item.status === 'ACTIVE' || item.id === editing?.fieldType?.id)}
              onClose={() => {
                setShowForm(false)
                setEditing(null)
              }}
              onSaved={() => {
                setShowForm(false)
                setEditing(null)
                setError('')
                queryClient.invalidateQueries({ queryKey: ['owner', 'fields'] })
                queryClient.invalidateQueries({ queryKey: ['fields'] })
                setMessage('Đã lưu thông tin sân.')
              }}
            />
          )}
          {fields.isLoading ? (
            <Loading />
          ) : fields.isError ? (
            <ErrorMessage message={getErrorMessage(fields.error, 'Không tải được danh sách sân.')} onRetry={fields.refetch} />
          ) : fields.data?.content?.length ? (
            <>
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {fields.data.content.map((field) => (
                  <article
                    key={field.id}
                    className="flex flex-col gap-4 border-b border-slate-100 p-5 last:border-0 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h3 className="font-extrabold text-slate-900 dark:text-white">{field.name}</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {field.address} · {formatPrice(field.pricePerHour)}/giờ · {field.fieldType?.name}
                      </p>
                      <span className="mt-2 inline-block text-xs font-bold text-pitch-600 dark:text-pitch-400">
                        {statusLabel(field.status)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn-secondary cursor-pointer"
                        onClick={() => {
                          setReviewFieldFilter(String(field.id))
                          setReviewRatingFilter('')
                          setReviewsPage(0)
                          switchTab('reviews')
                        }}
                      >
                        <Star size={15} />
                        Xem đánh giá
                      </button>
                      <button
                        type="button"
                        className="btn-secondary cursor-pointer"
                        onClick={() => {
                          setError('')
                          setMessage('')
                          setEditing(field)
                          setShowForm(false)
                        }}
                      >
                        Chỉnh sửa
                      </button>
                      <button
                        type="button"
                        className="btn-danger cursor-pointer"
                        disabled={deleteField.isPending}
                        onClick={() => {
                          if (window.confirm(`Xóa sân "${field.name}"? Nếu sân đã có lịch đặt, hệ thống sẽ từ chối.`)) {
                            setError('')
                            setMessage('')
                            deleteField.mutate(field.id, {
                              onSuccess: () => setMessage('Đã xóa sân.'),
                              onError: (reason) => setError(getErrorMessage(reason)),
                            })
                          }
                        }}
                      >
                        Xóa sân
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {fields.data.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    className="btn-secondary cursor-pointer"
                    disabled={fieldsPage === 0}
                    onClick={() => setFieldsPage((current) => current - 1)}
                  >
                    Trang trước
                  </button>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    Trang {fields.data.page + 1} / {fields.data.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary cursor-pointer"
                    disabled={fieldsPage + 1 >= fields.data.totalPages}
                    onClick={() => setFieldsPage((current) => current + 1)}
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState title="Bạn chưa có sân nào">Thêm sân để bắt đầu quản lý lịch đặt.</EmptyState>
          )}
        </>
      )}

      {tab === 'bookings' &&
        (bookings.isLoading ? (
          <Loading />
        ) : bookings.isError ? (
          <ErrorMessage message={getErrorMessage(bookings.error)} onRetry={bookings.refetch} />
        ) : bookings.data?.content?.length ? (
          <>
            <div className="space-y-4">
              {bookings.data.content.map((booking) => (
                <article
                  key={booking.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-400">
                          ĐƠN #{booking.id} · {statusLabel(booking.status)}
                        </span>
                        <OwnerHoldBadge booking={booking} onExpired={() => invalidateBookingCaches()} />
                      </div>
                      <h3 className="mt-2 text-lg font-black text-slate-900 dark:text-white">{booking.fieldName}</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {booking.userFullName} · {formatDate(booking.bookingDate)} · {booking.startTime}–{booking.endTime}
                      </p>
                      {booking.depositAmount != null && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Tiền cọc: <strong className="text-slate-700 dark:text-slate-200">{formatPrice(booking.depositAmount)}</strong> · Nội dung CK:{' '}
                          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {booking.depositInfo?.transferContent || `DATCOC SAN ${booking.id}`}
                          </code>
                        </p>
                      )}
                    </div>
                    <p className="font-black text-pitch-600 dark:text-pitch-400">{formatPrice(booking.totalPrice)}</p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <Link to={`/luot-dat/${booking.id}`} className="btn-secondary">
                      <Eye size={16} />
                      Chi tiết
                    </Link>
                    {booking.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          className="btn-primary cursor-pointer"
                          disabled={confirmMutation.isPending}
                          onClick={() => {
                            setError('')
                            setMessage('')
                            confirmMutation.mutate(booking.id, {
                              onSuccess: () => {
                                invalidateBookingCaches()
                                setMessage(`Đã xác nhận đơn #${booking.id}.`)
                              },
                              onError: (reason) => setError(getErrorMessage(reason)),
                            })
                          }}
                        >
                          <Check size={16} />
                          Xác nhận
                        </button>
                        <button
                          type="button"
                          className="btn-danger cursor-pointer"
                          disabled={rejectMutation.isPending}
                          onClick={() => {
                            if (window.confirm('Bạn có chắc muốn từ chối đơn đặt này?')) {
                              setError('')
                              setMessage('')
                              rejectMutation.mutate(booking.id, {
                                onSuccess: () => {
                                  invalidateBookingCaches()
                                  setMessage(`Đã từ chối đơn #${booking.id}.`)
                                },
                                onError: (reason) => setError(getErrorMessage(reason)),
                              })
                            }
                          }}
                        >
                          <X size={16} />
                          Từ chối
                        </button>
                      </>
                    )}
                    {booking.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        className="btn-primary cursor-pointer"
                        disabled={completeMutation.isPending}
                        onClick={() => {
                          setError('')
                          setMessage('')
                          completeMutation.mutate(booking.id, {
                            onSuccess: () => {
                              invalidateBookingCaches()
                              setMessage(`Đã đánh dấu hoàn thành đơn #${booking.id}.`)
                            },
                            onError: (reason) => setError(getErrorMessage(reason)),
                          })
                        }}
                      >
                        <CheckCircle2 size={16} />
                        Đánh dấu hoàn thành
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            {bookings.data.totalPages > 1 && (
              <div className="mt-7 flex items-center justify-center gap-3">
                <button
                  type="button"
                  className="btn-secondary cursor-pointer"
                  disabled={bookingsPage === 0}
                  onClick={() => setBookingsPage((current) => current - 1)}
                >
                  Trang trước
                </button>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  Trang {bookings.data.page + 1} / {bookings.data.totalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary cursor-pointer"
                  disabled={bookingsPage + 1 >= bookings.data.totalPages}
                  onClick={() => setBookingsPage((current) => current + 1)}
                >
                  Trang sau
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState title="Chưa có yêu cầu đặt sân" />
        ))}

      {tab === 'reviews' && (
        <>
          <div className="mb-5 flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-900">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <label className="field-label" htmlFor="owner-review-field-filter">
                Lọc theo sân
                <select
                  id="owner-review-field-filter"
                  className="input-control"
                  value={reviewFieldFilter}
                  onChange={(e) => {
                    setReviewFieldFilter(e.target.value)
                    setReviewsPage(0)
                  }}
                >
                  <option value="">Tất cả sân của tôi</option>
                  {(allOwnerFields.data?.content || []).map((field) => (
                    <option key={field.id} value={field.id}>
                      {field.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-label" htmlFor="owner-review-rating-filter">
                Lọc theo số sao
                <select
                  id="owner-review-rating-filter"
                  className="input-control"
                  value={reviewRatingFilter}
                  onChange={(e) => {
                    setReviewRatingFilter(e.target.value)
                    setReviewsPage(0)
                  }}
                >
                  <option value="">Tất cả mức sao</option>
                  {[5, 4, 3, 2, 1].map((score) => (
                    <option key={score} value={score}>
                      {score} sao
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {(reviewFieldFilter || reviewRatingFilter) && (
              <button
                type="button"
                className="btn-secondary shrink-0 cursor-pointer"
                onClick={() => {
                  setReviewFieldFilter('')
                  setReviewRatingFilter('')
                  setReviewsPage(0)
                }}
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          <p className="mb-4 text-xs font-medium text-slate-500 dark:text-slate-400">
            Chế độ chỉ xem: Chủ sân có thể theo dõi đánh giá theo từng sân nhưng không thể chỉnh sửa hoặc xóa đánh giá của người chơi.
          </p>

          {reviews.isLoading ? (
            <Loading />
          ) : reviews.isError ? (
            <ErrorMessage message={getErrorMessage(reviews.error)} onRetry={reviews.refetch} />
          ) : reviews.data?.content?.length ? (
            <>
              <div className="space-y-3">
                {reviews.data.content.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-slate-900 dark:text-white">
                          {review.fieldName || `Sân #${review.fieldId}`}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {review.userFullName} · {formatDate(review.createdAt?.slice(0, 10))}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                        <span className="flex items-center gap-0.5" aria-hidden="true">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={13}
                              className={star <= review.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}
                              fill={star <= review.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                        </span>
                        <span className="ml-1">{review.rating}/5</span>
                      </span>
                    </div>
                    {review.comment ? (
                      <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {review.comment}
                      </p>
                    ) : (
                      <p className="mt-3 text-xs italic text-slate-400 dark:text-slate-500">
                        Người chơi không để lại bình luận.
                      </p>
                    )}
                  </article>
                ))}
              </div>
              {reviews.data.totalPages > 1 && (
                <div className="mt-7 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    className="btn-secondary cursor-pointer"
                    disabled={reviewsPage === 0}
                    onClick={() => setReviewsPage((current) => current - 1)}
                  >
                    Trang trước
                  </button>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    Trang {reviews.data.page + 1} / {reviews.data.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary cursor-pointer"
                    disabled={reviewsPage + 1 >= reviews.data.totalPages}
                    onClick={() => setReviewsPage((current) => current + 1)}
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState title="Chưa có đánh giá nào phù hợp">
              {reviewFieldFilter || reviewRatingFilter
                ? 'Thử chọn sân khác hoặc xóa bộ lọc để xem toàn bộ đánh giá.'
                : 'Khi người chơi hoàn thành trận bóng và gửi đánh giá, nội dung sẽ hiển thị tại đây.'}
            </EmptyState>
          )}
        </>
      )}

      {tab === 'payment' && <PaymentSettingsTab onNotify={setMessage} onError={setError} />}
        </>
      )}
    </div>
  )
}
