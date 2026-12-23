import { AlertTriangle, Check, CheckCircle2, Clock, Copy, Landmark, QrCode, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useBookingAction, useConfirmDeposit } from '../hooks/useApi.js'
import { getErrorMessage } from '../services/api/client.js'
import { bookingsApi } from '../services/api/resources.js'
import { formatDate, formatPrice } from '../utils/format.js'
import { ErrorMessage } from './Feedback.jsx'

const HOLD_TOTAL_SECONDS = 5 * 60
const bookingDeadlineMap = new WeakMap()

function getHoldDeadlineMs(bookingOrExpiresAt) {
  if (!bookingOrExpiresAt) return null
  if (typeof bookingOrExpiresAt === 'object') {
    if (bookingDeadlineMap.has(bookingOrExpiresAt)) {
      return bookingDeadlineMap.get(bookingOrExpiresAt)
    }
    let deadline = null
    if (typeof bookingOrExpiresAt.holdRemainingSeconds === 'number') {
      deadline = Date.now() + Math.max(0, bookingOrExpiresAt.holdRemainingSeconds) * 1000
    } else if (bookingOrExpiresAt.holdExpiresAt) {
      const parsed = new Date(bookingOrExpiresAt.holdExpiresAt).getTime()
      if (!Number.isNaN(parsed)) deadline = parsed
    }
    if (deadline !== null) {
      bookingDeadlineMap.set(bookingOrExpiresAt, deadline)
    }
    return deadline
  }
  const parsed = new Date(bookingOrExpiresAt).getTime()
  return Number.isNaN(parsed) ? null : parsed
}

export function getRemainingSeconds(bookingOrExpiresAt) {
  const deadlineMs = getHoldDeadlineMs(bookingOrExpiresAt)
  if (deadlineMs == null) return 0
  return Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))
}

export function useHoldCountdown(booking, { onExpired, active = true } = {}) {
  const isCounting = Boolean(
    active &&
      booking &&
      booking.status === 'PENDING' &&
      !booking.depositConfirmed &&
      (typeof booking.holdRemainingSeconds === 'number' || booking.holdExpiresAt)
  )
  const deadlineMs = isCounting ? getHoldDeadlineMs(booking) : null

  const [remaining, setRemaining] = useState(() =>
    deadlineMs != null ? Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)) : 0
  )

  const onExpiredRef = useRef(onExpired)
  useEffect(() => {
    onExpiredRef.current = onExpired
  }, [onExpired])

  const expiredFiredRef = useRef(false)

  useEffect(() => {
    expiredFiredRef.current = false
    if (!isCounting || deadlineMs == null) {
      setRemaining(0)
      return
    }

    const compute = () => Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))

    const sync = () => {
      const next = compute()
      setRemaining((prev) => (prev === next ? prev : next))
      if (next <= 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true
        onExpiredRef.current?.()
      }
      return next
    }

    if (sync() <= 0) return

    const timer = setInterval(() => {
      if (sync() <= 0) {
        clearInterval(timer)
      }
    }, 250)

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (sync() <= 0) clearInterval(timer)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [isCounting, deadlineMs, booking?.id])

  return remaining
}

export function formatCountdown(seconds) {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = String(Math.floor(safe / 60)).padStart(2, '0')
  const secs = String(safe % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

function CopyRow({ label, value, highlight = false }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(String(value))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Ignore clipboard permission errors
    }
  }
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/80">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{label}</p>
        <p
          className={`truncate text-sm font-extrabold ${
            highlight ? 'text-pitch-600 dark:text-pitch-400' : 'text-slate-900 dark:text-white'
          }`}
        >
          {value || '—'}
        </p>
      </div>
      {value && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Sao chép ${label}`}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-pitch-400 hover:text-pitch-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-pitch-500 dark:hover:text-pitch-300 cursor-pointer"
        >
          {copied ? <Check size={13} className="text-pitch-600 dark:text-pitch-400" /> : <Copy size={13} />}
          <span>{copied ? 'Đã chép' : 'Chép'}</span>
        </button>
      )}
    </div>
  )
}

export default function DepositQrModal({ booking, onClose, onConfirmed, onExpired, onCancelled }) {
  const confirmDeposit = useConfirmDeposit()
  const cancelBooking = useBookingAction(bookingsApi.cancel)
  const [confirmedState, setConfirmedState] = useState(Boolean(booking?.depositConfirmed))
  const [qrFailed, setQrFailed] = useState(false)

  useEffect(() => {
    setConfirmedState(Boolean(booking?.depositConfirmed))
    setQrFailed(false)
  }, [booking?.id, booking?.holdExpiresAt, booking?.depositConfirmed])

  const remaining = useHoldCountdown(booking, {
    active: !confirmedState,
    onExpired,
  })

  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.()
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [])

  if (!booking) return null

  const depositInfo = booking.depositInfo || {}
  const depositAmount = booking.depositAmount ?? depositInfo.depositAmount
  const isExpired = !confirmedState && remaining <= 0
  const progress = Math.min(100, Math.max(0, (remaining / HOLD_TOTAL_SECONDS) * 100))
  const urgencyClass =
    remaining <= 60
      ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-800/80 dark:bg-red-950/50 dark:text-red-300'
      : remaining <= 120
      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-300'
      : 'border-pitch-200 bg-pitch-50 text-pitch-800 dark:border-pitch-800/80 dark:bg-pitch-950/50 dark:text-pitch-300'

  const handleConfirmDeposit = () => {
    confirmDeposit.mutate(booking.id, {
      onSuccess: (updated) => {
        setConfirmedState(true)
        onConfirmed?.(updated)
      },
    })
  }

  const handleCancel = () => {
    if (!window.confirm('Bạn muốn hủy lượt đặt sân này?')) return
    cancelBooking.mutate(booking.id, {
      onSuccess: () => {
        onCancelled?.()
        onClose?.()
      },
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deposit-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="eyebrow flex items-center gap-1.5">
              <QrCode size={14} /> Đặt cọc giữ chỗ VietQR
            </p>
            <h2 id="deposit-modal-title" className="mt-1 text-xl font-black text-slate-950 dark:text-white sm:text-2xl">
              Đơn #{booking.id} · {booking.fieldName}
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              {formatDate(booking.bookingDate)} · Ca {booking.startTime?.slice(0, 5)} – {booking.endTime?.slice(0, 5)} · Tổng tiền:{' '}
              <strong className="text-slate-800 dark:text-slate-200">{formatPrice(booking.totalPrice)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ thanh toán đặt cọc"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {confirmedState ? (
          <div className="mt-6 space-y-5 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Clock size={34} />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                Sân đang chờ duyệt
              </span>
              <h3 className="mt-3 text-xl font-black text-slate-950 dark:text-white">
                Đã xác nhận đặt cọc · Sân đang chờ chủ sân duyệt
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
                Bạn đã xác nhận chuyển khoản tiền cọc{' '}
                <strong className="text-pitch-600 dark:text-pitch-400">{formatPrice(depositAmount)}</strong>. Sân đang chờ chủ sân kiểm tra và duyệt để hoàn tất đặt sân.
              </p>
            </div>
            <div className="flex justify-center">
              <button type="button" onClick={onClose} className="btn-primary cursor-pointer">
                Đóng cửa sổ
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Thanh đếm ngược giữ chỗ 5 phút */}
            <div className={`rounded-2xl border p-4 ${urgencyClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Clock size={17} />
                  {isExpired ? 'Đã hết thời gian giữ chỗ 5 phút' : 'Thời gian giữ chỗ còn lại'}
                </div>
                <span className="font-mono text-2xl font-black tracking-tight tabular-nums">{formatCountdown(remaining)}</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ease-linear ${
                    remaining <= 60 ? 'bg-red-500' : remaining <= 120 ? 'bg-amber-500' : 'bg-pitch-600'
                  }`}
                  style={{ width: `${progress.toFixed(2)}%` }}
                />
              </div>
              <p className="mt-2 text-xs leading-5 opacity-90">
                {isExpired
                  ? 'Đơn đặt sân đã tự động bị hủy và khung giờ đã được trả lại hệ thống. Vui lòng đặt lại ca khác.'
                  : 'Vui lòng quét mã VietQR đặt cọc và bấm "Xác nhận đã đặt cọc" trước khi hết giờ, nếu không đơn sẽ tự động hủy.'}
              </p>
            </div>

            {confirmDeposit.isError && <ErrorMessage message={getErrorMessage(confirmDeposit.error)} />}
            {cancelBooking.isError && <ErrorMessage message={getErrorMessage(cancelBooking.error)} />}

            <div className="grid gap-5 md:grid-cols-[240px_1fr]">
              {/* Cột mã QR VietQR */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-800/60">
                {depositInfo.configured && depositInfo.qrUrl && !qrFailed ? (
                  <>
                    <div className="overflow-hidden rounded-2xl bg-white p-2 shadow-sm">
                      <img
                        src={depositInfo.qrUrl}
                        alt={`Mã VietQR đặt cọc đơn #${booking.id}`}
                        className="h-auto w-52 max-w-full object-contain"
                        onError={() => setQrFailed(true)}
                      />
                    </div>
                    <p className="mt-2.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Quét bằng ứng dụng ngân hàng (VietQR)
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center py-6 text-center">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      <AlertTriangle size={22} />
                    </span>
                    <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">Chưa có mã QR ngân hàng</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Chủ sân chưa cập nhật số tài khoản nhận cọc. Bạn vẫn có thể liên hệ chủ sân hoặc bấm xác nhận giữ chỗ bên dưới.
                    </p>
                  </div>
                )}
              </div>

              {/* Cột thông tin chuyển khoản */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Landmark size={14} className="text-pitch-600 dark:text-pitch-400" />
                  Thông tin chuyển khoản đặt cọc ({depositInfo.depositPercent ?? 30}%)
                </div>
                <CopyRow label="Ngân hàng" value={depositInfo.bankName ? `${depositInfo.bankName} (${depositInfo.bankCode})` : 'Chưa cấu hình'} />
                <CopyRow label="Số tài khoản" value={depositInfo.bankAccountNumber || ''} />
                <CopyRow label="Chủ tài khoản" value={depositInfo.bankAccountName || ''} />
                <CopyRow label="Số tiền đặt cọc" value={depositAmount != null ? formatPrice(depositAmount) : '—'} highlight />
                <CopyRow label="Nội dung chuyển khoản" value={depositInfo.transferContent || `DATCOC SAN ${booking.id}`} highlight />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelBooking.isPending || isExpired}
                className="btn-danger cursor-pointer"
              >
                {cancelBooking.isPending ? 'Đang hủy...' : 'Hủy lượt đặt'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDeposit}
                disabled={confirmDeposit.isPending || isExpired}
                className="btn-primary cursor-pointer"
              >
                <CheckCircle2 size={17} />
                {confirmDeposit.isPending ? 'Đang xác nhận...' : 'Xác nhận đã đặt cọc'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
