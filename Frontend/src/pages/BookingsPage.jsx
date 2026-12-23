import { CalendarClock, CheckCircle2, Clock, Eye, MapPin, QrCode, Star, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DepositQrModal, { formatCountdown, getRemainingSeconds } from '../components/DepositQrModal.jsx'
import { EmptyState, ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import PageHeading from '../components/PageHeading.jsx'
import { useBookingAction, useCreateReview, useMyBookings } from '../hooks/useApi.js'
import { getErrorMessage } from '../services/api/client.js'
import { bookingsApi } from '../services/api/resources.js'
import { formatDate, formatPrice, statusLabel } from '../utils/format.js'

const canCancel = (status) => ['PENDING', 'CONFIRMED'].includes(status)
const reviewableStatus = (status) => ['CONFIRMED', 'COMPLETED'].includes(status)
const canReview = (booking) => reviewableStatus(booking.status) && !booking.reviewed

function HoldBadge({ booking, onOpenQr, onExpired }) {
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(booking.holdExpiresAt))

  useEffect(() => {
    const initial = getRemainingSeconds(booking.holdExpiresAt)
    setRemaining(initial)
    if (booking.status !== 'PENDING' || booking.depositConfirmed || !booking.holdExpiresAt) return
    if (initial <= 0) {
      onExpired?.()
      return
    }
    const timer = setInterval(() => {
      const next = getRemainingSeconds(booking.holdExpiresAt)
      setRemaining(next)
      if (next <= 0) {
        clearInterval(timer)
        onExpired?.()
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [booking.holdExpiresAt, booking.status, booking.depositConfirmed, onExpired])

  if (booking.status !== 'PENDING') return null
  if (booking.depositConfirmed) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
        <Clock size={13} />
        Sân đang chờ duyệt
      </span>
    )
  }
  if (remaining <= 0 && booking.holdExpiresAt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
        Hết hạn giữ chỗ 5 phút
      </span>
    )
  }
  return (
    <button
      type="button"
      onClick={onOpenQr}
      className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 transition hover:bg-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:hover:bg-amber-900/70 cursor-pointer"
    >
      <Clock size={13} />
      Chờ đặt cọc · {formatCountdown(remaining)}
    </button>
  )
}

function ReviewForm({ booking, onDone }) {
  const [rating, setRating] = useState('5')
  const [comment, setComment] = useState('')
  const review = useCreateReview(booking.fieldId)
  return (
    <form
      className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[140px_1fr_auto] dark:bg-slate-800"
      onSubmit={(event) => {
        event.preventDefault()
        review.mutate(
          { bookingId: booking.id, rating: Number(rating), comment: comment.trim() || null },
          { onSuccess: onDone }
        )
      }}
    >
      <label className="field-label" htmlFor={`review-rating-${booking.id}`}>
        Điểm đánh giá
        <select
          id={`review-rating-${booking.id}`}
          name="rating"
          className="input-control"
          value={rating}
          onChange={(event) => setRating(event.target.value)}
        >
          {[5, 4, 3, 2, 1].map((score) => (
            <option key={score} value={score}>
              {score} sao
            </option>
          ))}
        </select>
      </label>
      <label className="field-label" htmlFor={`review-comment-${booking.id}`}>
        Nhận xét
        <input
          id={`review-comment-${booking.id}`}
          name="comment"
          className="input-control"
          value={comment}
          maxLength={1000}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Chia sẻ trải nghiệm của bạn"
        />
      </label>
      <button className="btn-primary self-end cursor-pointer" disabled={review.isPending}>
        {review.isPending ? 'Đang gửi...' : 'Gửi đánh giá'}
      </button>
      {review.isError && (
        <div className="sm:col-span-3">
          <ErrorMessage message={getErrorMessage(review.error)} />
        </div>
      )}
    </form>
  )
}

export default function BookingsPage() {
  const [page, setPage] = useState(0)
  const query = useMyBookings(page)
  const cancel = useBookingAction(bookingsApi.cancel)
  const [reviewing, setReviewing] = useState(null)
  const [qrBooking, setQrBooking] = useState(null)
  const [message, setMessage] = useState('')

  if (query.isLoading) return <div className="page-wrap"><Loading /></div>
  if (query.isError) {
    return (
      <div className="page-wrap">
        <ErrorMessage message={getErrorMessage(query.error, 'Không tải được lịch đặt.')} onRetry={query.refetch} />
      </div>
    )
  }

  const bookings = query.data?.content || []
  return (
    <div className="page-wrap">
      <PageHeading
        eyebrow="Tài khoản người chơi"
        title="Lịch đặt của tôi"
        description="Theo dõi trạng thái, thời gian giữ chỗ đặt cọc và chi tiết các lượt đặt sân của bạn."
        action={
          <Link to="/san" className="btn-primary">
            Tìm sân bóng
          </Link>
        }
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

      {bookings.length ? (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const needsDeposit =
                booking.status === 'PENDING' &&
                !booking.depositConfirmed &&
                getRemainingSeconds(booking.holdExpiresAt) > 0
              return (
                <article
                  key={booking.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Đơn #{booking.id}</span>
                        <span className="rounded-full bg-pitch-50 px-3 py-1 text-xs font-bold text-pitch-700 dark:bg-pitch-950/70 dark:text-pitch-300">
                          {statusLabel(booking.status)}
                        </span>
                        <HoldBadge booking={booking} onOpenQr={() => setQrBooking(booking)} onExpired={() => query.refetch()} />
                      </div>
                      <h2 className="mt-3 text-xl font-black text-slate-900 dark:text-white">{booking.fieldName}</h2>
                      <p className="mt-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                        <CalendarClock size={16} />
                        {formatDate(booking.bookingDate)} · {booking.startTime}–{booking.endTime}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tổng tiền</p>
                      <p className="mt-1 text-xl font-black text-pitch-600 dark:text-pitch-400">{formatPrice(booking.totalPrice)}</p>
                      {booking.depositAmount != null && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Tiền đặt cọc: <strong className="text-slate-700 dark:text-slate-200">{formatPrice(booking.depositAmount)}</strong>
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    {needsDeposit && (
                      <button
                        type="button"
                        onClick={() => setQrBooking(booking)}
                        className="btn-primary cursor-pointer"
                      >
                        <QrCode size={16} />
                        Thanh toán đặt cọc (QR)
                      </button>
                    )}
                    <Link to={`/luot-dat/${booking.id}`} className="btn-secondary">
                      <Eye size={16} />
                      Chi tiết đơn
                    </Link>
                    {canCancel(booking.status) && (
                      <button
                        type="button"
                        className="btn-danger cursor-pointer"
                        disabled={cancel.isPending}
                        onClick={() => {
                          if (window.confirm('Bạn có chắc muốn hủy lượt đặt này?')) {
                            cancel.mutate(booking.id, {
                              onSuccess: () => setMessage(`Đã hủy đơn đặt sân #${booking.id}.`),
                            })
                          }
                        }}
                      >
                        <XCircle size={16} />
                        Hủy lượt đặt
                      </button>
                    )}
                    {canReview(booking) && (
                      <button
                        type="button"
                        className="btn-secondary cursor-pointer"
                        onClick={() => setReviewing(reviewing === booking.id ? null : booking.id)}
                      >
                        <Star size={16} />
                        Viết đánh giá
                      </button>
                    )}
                    {booking.reviewed && (
                      <span className="inline-flex items-center gap-2 self-center text-sm font-bold text-amber-600 dark:text-amber-400">
                        <Star size={16} fill="currentColor" />
                        Đã đánh giá
                      </span>
                    )}
                    <Link to={`/san/${booking.fieldId}`} className="btn-secondary">
                      <MapPin size={16} />
                      Xem sân
                    </Link>
                  </div>
                  {reviewing === booking.id && (
                    <ReviewForm
                      booking={booking}
                      onDone={() => {
                        setReviewing(null)
                        setMessage('Cảm ơn bạn đã gửi đánh giá.')
                      }}
                    />
                  )}
                </article>
              )
            })}
          </div>
          {query.data.totalPages > 1 && (
            <div className="mt-7 flex items-center justify-center gap-3">
              <button
                type="button"
                className="btn-secondary cursor-pointer"
                disabled={page === 0}
                onClick={() => setPage((current) => current - 1)}
              >
                Trang trước
              </button>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Trang {query.data.page + 1} / {query.data.totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary cursor-pointer"
                disabled={page + 1 >= query.data.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      ) : (
        <EmptyState title="Bạn chưa có lượt đặt sân nào">
          Hãy tìm một sân phù hợp để bắt đầu trận đấu tiếp theo.
        </EmptyState>
      )}

      {qrBooking && (
        <DepositQrModal
          booking={qrBooking}
          onClose={() => setQrBooking(null)}
          onConfirmed={() => {
            setMessage(`Đã xác nhận đặt cọc cho đơn #${qrBooking.id}. Sân đang chờ chủ sân duyệt!`)
            query.refetch()
          }}
          onExpired={() => query.refetch()}
          onCancelled={() => {
            setMessage(`Đã hủy đơn đặt sân #${qrBooking.id}.`)
            query.refetch()
          }}
        />
      )}
    </div>
  )
}
