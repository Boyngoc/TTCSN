import { ArrowLeft, CalendarClock, CheckCircle2, Clock, MapPin, QrCode, ReceiptText, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import DepositQrModal, { formatCountdown, useHoldCountdown } from '../components/DepositQrModal.jsx'
import { EmptyState, ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import PageHeading from '../components/PageHeading.jsx'
import ReviewForm from '../components/ReviewForm.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useBooking, useBookingAction } from '../hooks/useApi.js'
import { getErrorMessage } from '../services/api/client.js'
import { bookingsApi } from '../services/api/resources.js'
import { formatDate, formatPrice, statusLabel } from '../utils/format.js'

export default function BookingDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const booking = useBooking(id)
  const cancel = useBookingAction(bookingsApi.cancel)
  const [message, setMessage] = useState('')
  const [showQrModal, setShowQrModal] = useState(false)
  const item = booking.data
  const remaining = useHoldCountdown(item, {
    active: !showQrModal,
    onExpired: () => booking.refetch(),
  })
  const backPath = user?.role === 'ADMIN' ? '/quan-tri' : user?.role === 'OWNER' ? '/chu-san' : '/dat-san-cua-toi'

  if (booking.isLoading) return <div className="page-wrap"><Loading label="Đang tải chi tiết lượt đặt..." /></div>
  if (booking.isError) {
    return (
      <div className="page-wrap">
        <Link
          to={backPath}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-pitch-700 dark:text-slate-400 dark:hover:text-pitch-400"
        >
          <ArrowLeft size={16} />
          Quay lại
        </Link>
        <ErrorMessage message={getErrorMessage(booking.error, 'Không tải được chi tiết lượt đặt.')} onRetry={booking.refetch} />
      </div>
    )
  }

  if (!item) return <div className="page-wrap"><EmptyState title="Không tìm thấy lượt đặt." /></div>

  const isBookingOwner = user?.id === item.userId
  const canCancel = isBookingOwner && ['PENDING', 'CONFIRMED'].includes(item.status)
  const canDeposit = isBookingOwner && item.status === 'PENDING' && !item.depositConfirmed && remaining > 0
  const canReview = isBookingOwner && item.status === 'COMPLETED' && !item.reviewed

  return (
    <div className="page-wrap max-w-4xl">
      <Link
        to={backPath}
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-pitch-700 dark:text-slate-400 dark:hover:text-pitch-400"
      >
        <ArrowLeft size={16} />
        Quay lại
      </Link>
      <PageHeading
        eyebrow={`Chi tiết lượt đặt #${item.id}`}
        title={item.fieldName}
        description="Thông tin chi tiết lịch thi đấu, tiền đặt cọc và trạng thái xác nhận của đơn đặt sân."
      />
      {message && (
        <div className="mb-5">
          <Notice>{message}</Notice>
        </div>
      )}
      {cancel.isError && (
        <div className="mb-5">
          <ErrorMessage message={getErrorMessage(cancel.error)} />
        </div>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5 dark:border-slate-800">
          <span className="text-sm font-bold text-slate-500 dark:text-slate-400">Đơn đặt sân #{item.id}</span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-pitch-50 px-3 py-1 text-xs font-bold text-pitch-700 dark:bg-pitch-950/70 dark:text-pitch-300">
              {statusLabel(item.status)}
            </span>
            {item.status === 'PENDING' && item.depositConfirmed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <Clock size={13} />
                Sân đang chờ duyệt
              </span>
            )}
            {item.status === 'PENDING' && !item.depositConfirmed && remaining > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                <Clock size={13} />
                Chờ đặt cọc · còn {formatCountdown(remaining)}
              </span>
            )}
          </div>
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
              <CalendarClock size={16} />
              Ngày và giờ
            </dt>
            <dd className="mt-2 font-bold text-slate-900 dark:text-white">
              {formatDate(item.bookingDate)} · {item.startTime}–{item.endTime}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
              <ReceiptText size={16} />
              Tổng tiền thanh toán
            </dt>
            <dd className="mt-2 font-black text-pitch-600 dark:text-pitch-400">{formatPrice(item.totalPrice)}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-slate-500 dark:text-slate-400">Tiền đặt cọc ({item.depositInfo?.depositPercent ?? 30}%)</dt>
            <dd className="mt-2 font-bold text-slate-900 dark:text-white">
              {formatPrice(item.depositAmount ?? item.depositInfo?.depositAmount)}
              {item.depositConfirmed && (
                <span className="ml-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">(Đã xác nhận chuyển khoản)</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
              <MapPin size={16} />
              Sân bóng
            </dt>
            <dd className="mt-2">
              <Link to={`/san/${item.fieldId}`} className="font-bold text-pitch-600 hover:underline dark:text-pitch-400">
                {item.fieldName}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-slate-500 dark:text-slate-400">Người đặt</dt>
            <dd className="mt-2 font-bold text-slate-900 dark:text-white">{item.userFullName || '—'}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-slate-500 dark:text-slate-400">Thời điểm tạo</dt>
            <dd className="mt-2 font-medium text-slate-700 dark:text-slate-300">
              {item.createdAt
                ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))
                : '—'}
            </dd>
          </div>
        </dl>

        {(canDeposit || canCancel) && (
          <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            {canDeposit && (
              <button
                type="button"
                className="btn-primary cursor-pointer"
                onClick={() => setShowQrModal(true)}
              >
                <QrCode size={16} />
                Thanh toán đặt cọc (QR)
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                className="btn-danger cursor-pointer"
                disabled={cancel.isPending}
                onClick={() => {
                  if (window.confirm('Bạn có chắc muốn hủy lượt đặt này?')) {
                    cancel.mutate(item.id, { onSuccess: () => setMessage(`Đã hủy lượt đặt #${item.id}.`) })
                  }
                }}
              >
                {cancel.isPending ? 'Đang hủy...' : 'Hủy lượt đặt'}
              </button>
            )}
          </div>
        )}

        {isBookingOwner && item.reviewed && (
          <div className="mt-7 flex items-center gap-2 border-t border-slate-100 pt-5 text-sm font-bold text-amber-600 dark:border-slate-800 dark:text-amber-400">
            <Star size={16} fill="currentColor" />
            Bạn đã gửi đánh giá cho trận đấu này.
          </div>
        )}

        {canReview && (
          <div className="mt-7 border-t border-slate-100 pt-5 dark:border-slate-800">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Đánh giá trận đấu</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Trận bóng đã hoàn thành. Hãy chấm điểm số sao và chia sẻ cảm nhận của bạn (bình luận không bắt buộc).
            </p>
            <ReviewForm
              booking={item}
              onDone={() => {
                setMessage('Cảm ơn bạn đã gửi đánh giá cho sân bóng!')
                booking.refetch()
              }}
            />
          </div>
        )}
      </section>

      {showQrModal && (
        <DepositQrModal
          booking={item}
          onClose={() => setShowQrModal(false)}
          onConfirmed={() => {
            setMessage(`Đã xác nhận đặt cọc cho đơn #${item.id}. Sân đang chờ chủ sân duyệt!`)
            booking.refetch()
          }}
          onExpired={() => booking.refetch()}
          onCancelled={() => {
            setMessage(`Đã hủy lượt đặt #${item.id}.`)
            booking.refetch()
          }}
        />
      )}
    </div>
  )
}
