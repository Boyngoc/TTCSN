import { ArrowLeft, Check, Clock, ExternalLink, MapPin, Phone, QrCode, Star } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import DepositQrModal, { formatCountdown, useHoldCountdown } from '../components/DepositQrModal.jsx'
import { EmptyState, ErrorMessage, Loading, Notice } from '../components/Feedback.jsx'
import ReviewForm from '../components/ReviewForm.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useSiteSettings } from '../contexts/SiteSettingsContext.jsx'
import { useBookedSlots, useCreateBooking, useField, useMyBookings, useReviews } from '../hooks/useApi.js'
import { getErrorMessage } from '../services/api/client.js'
import { bookingsApi } from '../services/api/resources.js'
import { formatDate, formatPrice, localToday, statusLabel } from '../utils/format.js'

// Danh sách các ca đá cố định trong ngày, mỗi ca 90 phút (1h30m)
const BOOKING_SLOTS = [
  { id: 'slot-1', label: 'Ca 1', start: '06:00', end: '07:30' },
  { id: 'slot-2', label: 'Ca 2', start: '07:30', end: '09:00' },
  { id: 'slot-3', label: 'Ca 3', start: '09:00', end: '10:30' },
  { id: 'slot-4', label: 'Ca 4', start: '14:00', end: '15:30' },
  { id: 'slot-5', label: 'Ca 5', start: '15:30', end: '17:00' },
  { id: 'slot-6', label: 'Ca 6 (Giờ vàng)', start: '17:00', end: '18:30' },
  { id: 'slot-7', label: 'Ca 7 (Giờ vàng)', start: '18:30', end: '20:00' },
  { id: 'slot-8', label: 'Ca 8 (Giờ vàng)', start: '20:00', end: '21:30' },
  { id: 'slot-9', label: 'Ca 9', start: '21:30', end: '23:00' },
]

// Khung giờ cao điểm từ 17:00 đến 21:30 tăng +20% so với giá gốc
const PEAK_START = '17:00'
const PEAK_END = '21:30'
const PEAK_PRICE_MULTIPLIER = 1.2

const isPeakSlot = (start, end) => start >= PEAK_START && end <= PEAK_END

export default function FieldDetailPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const { settings } = useSiteSettings()
  const field = useField(id)
  const reviews = useReviews(id)
  const createBooking = useCreateBooking()
  const today = localToday()
  const paramDate = searchParams.get('date')
  const initialDate = paramDate && paramDate >= today ? paramDate : today
  const [booking, setBooking] = useState({ bookingDate: initialDate, startTime: '', endTime: '' })
  const bookedSlotsQuery = useBookedSlots(id, booking.bookingDate)
  const bookedSlots = bookedSlotsQuery.data || []
  const [createdBooking, setCreatedBooking] = useState(null)
  const [showQrModal, setShowQrModal] = useState(false)
  const [reviewNotice, setReviewNotice] = useState('')
  const canBook = user?.role === 'USER'
  const myBookingsQuery = useMyBookings(0, { size: 100, enabled: canBook })
  const fieldIdNum = Number(id)
  const completedBookingsForField = (myBookingsQuery.data?.content || []).filter(
    (b) => Number(b.fieldId) === fieldIdNum && b.status === 'COMPLETED'
  )
  const reviewableBookings = completedBookingsForField.filter((b) => !b.reviewed)
  const hasReviewedAllCompleted = completedBookingsForField.length > 0 && reviewableBookings.length === 0

  const holdRemaining = useHoldCountdown(createdBooking, {
    active: !showQrModal,
    onExpired: () => {
      if (!createdBooking?.id) return
      bookingsApi
        .detail(createdBooking.id)
        .then((latest) => setCreatedBooking(latest))
        .catch(() => { })
      bookedSlotsQuery.refetch()
    },
  })

  const isSlotBooked = (start, end) =>
    bookedSlots.some((slot) => slot.startTime < end && slot.endTime > start)

  const isPastSlot = (slotDate, startTime) => {
    if (slotDate !== localToday()) return false
    const now = new Date()
    const [h, m] = startTime.split(':').map(Number)
    const slotTime = new Date()
    slotTime.setHours(h, m, 0, 0)
    return slotTime <= now
  }

  const submitBooking = (event) => {
    event.preventDefault()
    if (!booking.startTime || !booking.endTime) return
    createBooking.mutate(
      {
        fieldId: Number(id),
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
      },
      {
        onSuccess: (created) => {
          setCreatedBooking(created)
          setShowQrModal(true)
          setBooking((prev) => ({ ...prev, startTime: '', endTime: '' }))
        },
      }
    )
  }

  if (field.isLoading) return <div className="page-wrap"><Loading /></div>
  if (field.isError) {
    return (
      <div className="page-wrap">
        <ErrorMessage message={getErrorMessage(field.error, 'Không tìm thấy sân bóng.')} onRetry={field.refetch} />
      </div>
    )
  }
  const item = field.data
  const isFullForSelectedDate =
    item.status === 'ACTIVE' &&
    bookedSlots.length > 0 &&
    BOOKING_SLOTS.every((slot) => isSlotBooked(slot.start, slot.end) || isPastSlot(booking.bookingDate, slot.start))
  const canReopenDeposit =
    createdBooking &&
    createdBooking.status === 'PENDING' &&
    !createdBooking.depositConfirmed &&
    holdRemaining > 0

  return (
    <div className="page-wrap">
      <Link
        to="/san"
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-pitch-700 dark:text-slate-400 dark:hover:text-pitch-400"
      >
        <ArrowLeft size={16} />
        Quay lại danh sách sân
      </Link>

      <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_.85fr]">
        {/* Cột 1 trên desktop / Khối 1 trên mobile: Ảnh & Thông tin sân */}
        <div className="lg:col-start-1">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#129953] via-[#0e8a4a] to-[#0a6336]">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt={item.name} className="h-[260px] w-full object-cover sm:h-[420px]" />
            ) : (
              <div className="pitch-lines grid h-[260px] place-items-center sm:h-[420px]">
                <span className="rounded-full border border-white/50 bg-white/10 px-6 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white">
                  {settings.siteName || 'Sân bóng'}
                </span>
              </div>
            )}
          </div>
          <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-pitch-50 px-3 py-1 text-xs font-bold text-pitch-700 dark:bg-pitch-950/70 dark:text-pitch-300">
                {item.fieldType?.name || 'Sân bóng'}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  item.status !== 'ACTIVE'
                    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    : isFullForSelectedDate
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}
              >
                {item.status !== 'ACTIVE' ? 'Tạm ngưng' : isFullForSelectedDate ? 'Đã hết sân' : 'Đang nhận đặt'}
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-black text-slate-950 dark:text-white sm:text-4xl">{item.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-slate-500 dark:text-slate-400">
              <p className="flex items-center gap-2">
                <MapPin size={18} className="shrink-0" />
                {item.address}
              </p>
              {item.phone && (
                <a
                  href={`tel:${item.phone}`}
                  className="flex items-center gap-2 font-semibold text-pitch-600 hover:underline dark:text-pitch-400"
                >
                  <Phone size={16} />
                  {item.phone}
                </a>
              )}
              {item.mapLink?.startsWith('http') && (
                <a
                  href={item.mapLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 font-semibold text-pitch-600 hover:underline dark:text-pitch-400"
                >
                  <ExternalLink size={16} />
                  Xem trên bản đồ
                </a>
              )}
            </div>
            <p className="mt-5 whitespace-pre-line leading-7 text-slate-600 dark:text-slate-300">
              {item.description || 'Chủ sân chưa bổ sung mô tả cho sân này.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-6 border-y border-slate-200 py-5 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Giá thuê theo giờ</p>
                <p className="mt-1 text-2xl font-black text-pitch-600 dark:text-pitch-400">{formatPrice(item.pricePerHour)}</p>
              </div>
              {item.averageRating != null && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Đánh giá</p>
                  <p className="mt-1 flex items-center gap-1 text-xl font-black text-amber-500">
                    <Star size={18} fill="currentColor" />
                    {Number(item.averageRating).toFixed(1)}{' '}
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">({item.reviewCount || 0})</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cột 2 trên desktop (sticky) / Khối 2 trên mobile (trước Đánh giá): Chọn ca đặt sân */}
        <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <p className="eyebrow">Đặt lịch sân</p>
          <h2 className="mt-2 text-2xl font-black text-slate-950 dark:text-white">Chọn ca thi đấu</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
            Mỗi ca cố định 90 phút. Sau khi bấm đặt ca, khung giờ sẽ được <strong className="text-slate-700 dark:text-slate-200">giữ chỗ trong 5 phút</strong> để bạn quét đặt cọc.
          </p>

          {createdBooking && (
            <div className="mt-5 space-y-2.5">
              {createdBooking.status === 'PENDING' && createdBooking.depositConfirmed ? (
                <Notice>
                  <strong>Sân đang chờ duyệt!</strong> Bạn đã xác nhận đặt cọc cho đơn <strong>#{createdBooking.id}</strong> (
                  {createdBooking.startTime?.slice(0, 5)} – {createdBooking.endTime?.slice(0, 5)}). Vui lòng chờ chủ sân kiểm tra và xác nhận để hoàn tất đặt sân.
                </Notice>
              ) : createdBooking.status === 'CANCELLED' ? (
                <Notice kind="error">
                  Đơn <strong>#{createdBooking.id}</strong> đã bị hủy (hết thời gian 5 phút giữ chỗ chưa xác nhận đặt cọc). Khung giờ đã được mở lại.
                </Notice>
              ) : (
                <Notice>
                  Đơn <strong>#{createdBooking.id}</strong> ({createdBooking.startTime?.slice(0, 5)} – {createdBooking.endTime?.slice(0, 5)}) · Tổng tiền:{' '}
                  <strong>{formatPrice(createdBooking.totalPrice)}</strong> · Trạng thái:{' '}
                  <strong>{statusLabel(createdBooking.status)}</strong>
                </Notice>
              )}
              {canReopenDeposit && (
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  className="btn-primary w-full justify-center cursor-pointer"
                >
                  <QrCode size={17} />
                  Mở mã VietQR để đặt cọc ({formatCountdown(holdRemaining)})
                </button>
              )}
            </div>
          )}

          {createBooking.isError && (
            <div className="mt-5">
              <ErrorMessage message={getErrorMessage(createBooking.error)} />
            </div>
          )}

          {canBook ? (
            <form onSubmit={submitBooking} className="mt-6 space-y-5">
              <label className="field-label" htmlFor="booking-date">
                Ngày đặt
                <input
                  id="booking-date"
                  name="bookingDate"
                  className="input-control"
                  type="date"
                  min={localToday()}
                  required
                  value={booking.bookingDate}
                  onChange={(e) => setBooking({ bookingDate: e.target.value, startTime: '', endTime: '' })}
                />
              </label>

              {/* Chọn theo ca (90 phút/ca) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">Chọn ca giờ đá (1h30m / ca)</span>
                  <span className="text-slate-400">9 ca trong ngày</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {BOOKING_SLOTS.map((slot) => {
                    const isSelected = booking.startTime === slot.start && booking.endTime === slot.end
                    const isPast = isPastSlot(booking.bookingDate, slot.start)
                    const isBooked = isSlotBooked(slot.start, slot.end)
                    const isDisabled = isPast || isBooked
                    const isPeak = isPeakSlot(slot.start, slot.end)
                    const basePrice = Number(item.pricePerHour || 0)
                    const ratePerHour = isPeak ? Math.round(basePrice * PEAK_PRICE_MULTIPLIER) : basePrice
                    const slotPrice = Math.round(ratePerHour * 1.5)

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => setBooking({ ...booking, startTime: slot.start, endTime: slot.end })}
                        className={`relative flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                          } ${isSelected
                            ? 'border-pitch-600 bg-pitch-50 text-pitch-900 ring-2 ring-pitch-600 shadow-sm dark:bg-pitch-950/70 dark:text-pitch-200 dark:ring-pitch-500'
                            : isBooked
                              ? 'border-rose-200 bg-rose-50/60 text-rose-500 opacity-80 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300'
                              : isPast
                                ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-65 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                                : isPeak
                                  ? 'border-amber-200 bg-amber-50/40 hover:border-amber-400 hover:bg-amber-50/70 text-slate-800 dark:border-amber-800/60 dark:bg-amber-950/25 dark:text-amber-100'
                                  : 'border-slate-200 bg-white hover:border-pitch-300 hover:bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-pitch-500 dark:hover:bg-slate-700/60'
                          }`}
                      >
                        {isSelected && (
                          <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-pitch-600 text-white">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">{slot.label}</span>
                        <span className="text-sm font-black tracking-tight">
                          {slot.start} - {slot.end}
                        </span>
                        <span className="mt-0.5 text-[11px] font-bold text-pitch-600 dark:text-pitch-400">
                          {formatPrice(slotPrice)}
                        </span>
                        {isBooked ? (
                          <span className="mt-0.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-700 dark:bg-rose-900/50 dark:text-rose-200">
                            Đã có người đặt
                          </span>
                        ) : isPeak ? (
                          <span className="mt-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                            {`+20% (${formatPrice(ratePerHour)}/h)`}
                          </span>
                        ) : (
                          <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-400">
                            {formatPrice(item.pricePerHour)}/h
                          </span>
                        )}
                        {!isBooked && isPast && <span className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-400">Đã qua giờ</span>}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Thông tin tóm tắt ca đã chọn */}
              {booking.startTime && booking.endTime ? (
                (() => {
                  const isPeakSelected = isPeakSlot(booking.startTime, booking.endTime)
                  const basePrice = Number(item.pricePerHour || 0)
                  const currentRate = isPeakSelected ? Math.round(basePrice * PEAK_PRICE_MULTIPLIER) : basePrice
                  const currentTotal = Math.round(currentRate * 1.5)
                  return (
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-pitch-200 bg-pitch-50/70 p-3.5 text-xs text-pitch-900 dark:border-pitch-800 dark:bg-pitch-950/40 dark:text-pitch-200">
                      <div>
                        <p className="flex items-center gap-1.5 font-bold">
                          <Clock size={14} /> Ca: {booking.startTime} – {booking.endTime} (90 phút)
                        </p>
                        <p className="mt-1 text-[11px] text-pitch-700 dark:text-pitch-300">
                          Đơn giá: <strong>{formatPrice(currentRate)}/giờ</strong>{' '}
                          {isPeakSelected && (
                            <span className="ml-1 rounded-full bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                              Giờ vàng (+20%)
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">Ngày: {formatDate(booking.bookingDate)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400">Tổng tiền (1.5h)</span>
                        <span className="text-lg font-black text-pitch-600 dark:text-pitch-400">{formatPrice(currentTotal)}</span>
                      </div>
                    </div>
                  )
                })()
              ) : isFullForSelectedDate ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  Sân đã hết lịch trong ngày {formatDate(booking.bookingDate)}. Vui lòng chọn ngày khác.
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  Vui lòng bấm chọn một ca giờ ở trên để đặt sân.
                </div>
              )}

              <button
                type="submit"
                className="btn-primary w-full justify-center cursor-pointer"
                disabled={
                  createBooking.isPending ||
                  !item.status ||
                  item.status !== 'ACTIVE' ||
                  isFullForSelectedDate ||
                  !booking.startTime ||
                  !booking.endTime
                }
              >
                {createBooking.isPending
                  ? 'Đang giữ chỗ & tạo mã QR...'
                  : isFullForSelectedDate
                  ? 'Đã hết sân trong ngày này'
                  : booking.startTime
                    ? `Đặt ca (${booking.startTime} - ${booking.endTime})`
                    : 'Chọn ca để đặt sân'}
              </button>
            </form>
          ) : (
            <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {user ? (
                'Tài khoản hiện tại không thuộc vai trò người chơi nên không thể đặt sân.'
              ) : (
                <>
                  Đăng nhập tài khoản người chơi để đặt sân.{' '}
                  <Link className="font-bold text-pitch-700 underline dark:text-pitch-400" to="/dang-nhap">
                    Đăng nhập ngay
                  </Link>
                </>
              )}
            </div>
          )}

          {item.status !== 'ACTIVE' && (
            <p className="mt-3 text-center text-sm font-semibold text-amber-700 dark:text-amber-400">
              Sân hiện đang tạm ngưng nhận đặt.
            </p>
          )}
        </aside>

        {/* Cột 1 hàng 2 trên desktop / Khối 3 trên mobile: Đánh giá */}
        <section className="lg:col-start-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">Đánh giá từ người chơi</h2>
            {item.averageRating != null && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                <Star size={14} fill="currentColor" />
                {Number(item.averageRating).toFixed(1)}/5 ({item.reviewCount || 0} đánh giá)
              </span>
            )}
          </div>

          {reviewNotice && (
            <div className="mt-4">
              <Notice>{reviewNotice}</Notice>
            </div>
          )}

          {canBook && reviewableBookings.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-semibold text-pitch-700 dark:text-pitch-300">
                Bạn đã hoàn thành trận bóng tại sân này — hãy để lại đánh giá của bạn:
              </p>
              <ReviewForm
                bookings={reviewableBookings}
                fieldId={fieldIdNum}
                onDone={() => {
                  setReviewNotice('Cảm ơn bạn đã gửi đánh giá cho sân bóng!')
                  reviews.refetch()
                  field.refetch()
                  myBookingsQuery.refetch()
                }}
              />
            </div>
          )}

          {canBook && reviewableBookings.length === 0 && !myBookingsQuery.isLoading && (
            <p className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              {hasReviewedAllCompleted
                ? 'Bạn đã gửi đánh giá cho tất cả các trận bóng đã hoàn thành tại sân này.'
                : 'Chỉ người chơi đã đặt sân và hoàn thành trận bóng tại sân này mới có thể gửi đánh giá.'}
            </p>
          )}

          {!canBook && (
            <p className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              {user
                ? 'Chỉ tài khoản người chơi sau khi đặt sân và hoàn thành trận bóng mới có thể gửi đánh giá.'
                : 'Đăng nhập bằng tài khoản người chơi và hoàn thành trận bóng tại sân này để gửi đánh giá.'}
            </p>
          )}

          {reviews.isLoading ? (
            <Loading />
          ) : reviews.isError ? (
            <div className="mt-4">
              <ErrorMessage message={getErrorMessage(reviews.error, 'Không tải được đánh giá.')} onRetry={reviews.refetch} />
            </div>
          ) : reviews.data?.content?.length ? (
            <div className="mt-4 space-y-3">
              {reviews.data.content.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-bold text-slate-900 dark:text-white">{review.userFullName}</p>
                    <span className="flex items-center gap-1 text-sm font-bold text-amber-500">
                      <span className="flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={14}
                            className={star <= review.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-700'}
                            fill={star <= review.rating ? 'currentColor' : 'none'}
                          />
                        ))}
                      </span>
                      <span className="ml-1">{review.rating}/5</span>
                    </span>
                  </div>
                  {review.comment ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{review.comment}</p>
                  ) : (
                    <p className="mt-2 text-xs italic text-slate-400 dark:text-slate-500">Người chơi chỉ chấm điểm số sao.</p>
                  )}
                  <p className="mt-3 text-xs text-slate-400">{formatDate(review.createdAt?.slice(0, 10))}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState title="Sân chưa có đánh giá" />
            </div>
          )}
        </section>
      </div>

      {showQrModal && createdBooking && (
        <DepositQrModal
          booking={createdBooking}
          onClose={() => setShowQrModal(false)}
          onConfirmed={(updated) => setCreatedBooking(updated)}
          onExpired={() => {
            bookedSlotsQuery.refetch()
            bookingsApi
              .detail(createdBooking.id)
              .then((latest) => setCreatedBooking(latest))
              .catch(() => setCreatedBooking((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev)))
          }}
          onCancelled={() => {
            bookedSlotsQuery.refetch()
            setCreatedBooking((prev) => (prev ? { ...prev, status: 'CANCELLED' } : prev))
          }}
        />
      )}
    </div>
  )
}
