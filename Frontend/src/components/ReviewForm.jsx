import { Star } from 'lucide-react'
import { useState } from 'react'
import { useCreateReview } from '../hooks/useApi.js'
import { getErrorMessage } from '../services/api/client.js'
import { formatDate } from '../utils/format.js'
import { ErrorMessage } from './Feedback.jsx'

const RATING_LABELS = {
  1: 'Rất tệ',
  2: 'Chưa hài lòng',
  3: 'Bình thường',
  4: 'Tốt',
  5: 'Tuyệt vời',
}

export default function ReviewForm({ booking, bookings, fieldId, onDone, onCancel }) {
  const eligibleBookings = bookings?.length ? bookings : booking ? [booking] : []
  const [selectedBookingId, setSelectedBookingId] = useState(eligibleBookings[0]?.id ?? '')
  const [rating, setRating] = useState(5)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')

  const activeBooking =
    eligibleBookings.find((item) => String(item.id) === String(selectedBookingId)) || eligibleBookings[0]
  const targetFieldId = fieldId ?? activeBooking?.fieldId
  const review = useCreateReview(targetFieldId)

  if (!activeBooking) return null

  const activeRating = hovered || rating

  const handleSubmit = (event) => {
    event.preventDefault()
    review.mutate(
      {
        bookingId: Number(activeBooking.id),
        rating: Number(rating),
        comment: comment.trim() || null,
      },
      {
        onSuccess: (created) => {
          setComment('')
          setRating(5)
          onDone?.(created)
        },
      }
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 space-y-4 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 sm:p-5 dark:border-slate-700 dark:bg-slate-800/70"
    >
      {eligibleBookings.length > 1 && (
        <label className="field-label" htmlFor={`review-booking-select-${targetFieldId}`}>
          Chọn trận đấu đã hoàn thành
          <select
            id={`review-booking-select-${targetFieldId}`}
            className="input-control"
            value={activeBooking.id}
            onChange={(event) => setSelectedBookingId(event.target.value)}
          >
            {eligibleBookings.map((item) => (
              <option key={item.id} value={item.id}>
                Đơn #{item.id} · {formatDate(item.bookingDate)} ({item.startTime?.slice(0, 5)}–{item.endTime?.slice(0, 5)})
              </option>
            ))}
          </select>
        </label>
      )}

      <div>
        <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">
          Chấm điểm số sao <span className="text-rose-500">*</span>
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1" role="radiogroup" aria-label="Chọn số sao đánh giá">
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= activeRating
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} sao - ${RATING_LABELS[star]}`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  className="rounded-lg p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                >
                  <Star
                    size={26}
                    className={
                      filled
                        ? 'text-amber-400 drop-shadow-sm'
                        : 'text-slate-300 dark:text-slate-600'
                    }
                    fill={filled ? 'currentColor' : 'none'}
                  />
                </button>
              )
            })}
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            {activeRating}/5 · {RATING_LABELS[activeRating]}
          </span>
        </div>
      </div>

      <label className="field-label" htmlFor={`review-comment-${activeBooking.id}`}>
        <span>
          Bình luận <span className="font-normal text-slate-400">(không bắt buộc)</span>
        </span>
        <textarea
          id={`review-comment-${activeBooking.id}`}
          name="comment"
          rows={3}
          maxLength={1000}
          className="input-control min-h-[84px] resize-y"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Chia sẻ trải nghiệm về mặt cỏ, ánh sáng, thái độ chủ sân... (có thể bỏ trống)"
        />
        <span className="mt-1 block text-right text-[11px] text-slate-400">
          {comment.length}/1000 ký tự
        </span>
      </label>

      {review.isError && <ErrorMessage message={getErrorMessage(review.error)} />}

      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className="btn-primary cursor-pointer" disabled={review.isPending}>
          <Star size={15} fill="currentColor" />
          {review.isPending ? 'Đang gửi đánh giá...' : 'Gửi đánh giá'}
        </button>
        {onCancel && (
          <button type="button" className="btn-secondary cursor-pointer" onClick={onCancel}>
            Đóng
          </button>
        )}
      </div>
    </form>
  )
}
