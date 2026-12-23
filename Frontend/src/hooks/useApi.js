import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { bookingsApi, fieldsApi, paymentSettingsApi, reviewsApi, usersApi } from '../services/api/resources.js'

export const queryKeys = {
  fields: (params) => ['fields', params],
  field: (id) => ['field', id],
  bookedSlots: (id, date) => ['booked-slots', id, date],
  fieldTypes: ['field-types'],
  fieldFilterOptions: ['field-filter-options'],
  reviews: (id) => ['reviews', id],
  ownerReviews: ['reviews', 'owner'],
  vietqrBanks: ['vietqr', 'banks'],
  ownerPaymentSettings: ['owner', 'payment-settings'],
  myBookings: ['bookings', 'mine'],
  booking: (id) => ['bookings', 'detail', id],
  ownerBookings: ['bookings', 'owner'],
  profile: ['users', 'me'],
  statistics: ['admin', 'statistics'],
  adminUsers: ['admin', 'users'],
  adminOwners: ['admin', 'owners'],
  adminFields: ['admin', 'fields'],
  adminBookings: ['admin', 'bookings'],
  adminContacts: ['admin', 'contacts'],
  adminSmtpSettings: ['admin', 'smtp-settings'],
  siteSettings: ['site-settings'],
}

export function useFields(params = {}) {
  return useQuery({ queryKey: queryKeys.fields(params), queryFn: () => fieldsApi.list(params), placeholderData: (previous) => previous })
}

export function useField(id) {
  return useQuery({ queryKey: queryKeys.field(id), queryFn: () => fieldsApi.detail(id), enabled: Boolean(id) })
}

export function useBookedSlots(id, date) {
  return useQuery({
    queryKey: queryKeys.bookedSlots(id, date),
    queryFn: () => fieldsApi.bookedSlots(id, date),
    enabled: Boolean(id && date),
  })
}

export function useFieldTypes(enabled = true) {
  return useQuery({ queryKey: queryKeys.fieldTypes, queryFn: fieldsApi.types, enabled })
}

export function useFieldFilterOptions(enabled = true) {
  return useQuery({ queryKey: queryKeys.fieldFilterOptions, queryFn: fieldsApi.filterOptions, enabled })
}

export function useBooking(id) {
  return useQuery({ queryKey: queryKeys.booking(id), queryFn: () => bookingsApi.detail(id), enabled: Boolean(id) })
}

export function useReviews(id) {
  return useQuery({ queryKey: queryKeys.reviews(id), queryFn: () => reviewsApi.field(id), enabled: Boolean(id) })
}

export function useOwnerReviews(params = {}, enabled = true) {
  const normalized = typeof params === 'number' ? { page: params, size: 10 } : { page: 0, size: 10, ...params }
  return useQuery({
    queryKey: [...queryKeys.ownerReviews, normalized],
    queryFn: () => reviewsApi.owner(normalized),
    enabled,
  })
}

export function useVietQrBanks(enabled = true) {
  return useQuery({
    queryKey: queryKeys.vietqrBanks,
    queryFn: paymentSettingsApi.banks,
    enabled,
    staleTime: 1000 * 60 * 60,
  })
}

export function useOwnerPaymentSettings(enabled = true) {
  return useQuery({
    queryKey: queryKeys.ownerPaymentSettings,
    queryFn: paymentSettingsApi.getOwner,
    enabled,
  })
}

export function useMyBookings(page = 0, { size = 10, enabled = true } = {}) {
  return useQuery({
    queryKey: [...queryKeys.myBookings, page, size],
    queryFn: () => bookingsApi.mine({ page, size }),
    enabled,
  })
}

export function useOwnerBookings(page = 0, enabled = true) {
  return useQuery({ queryKey: [...queryKeys.ownerBookings, page], queryFn: () => bookingsApi.owner({ page, size: 10 }), enabled })
}

export function useProfile() {
  return useQuery({ queryKey: queryKeys.profile, queryFn: usersApi.me })
}

export function useCreateBooking() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: bookingsApi.create,
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.myBookings }),
      client.invalidateQueries({ queryKey: ['fields'] }),
      client.invalidateQueries({ queryKey: ['field'] }),
      client.invalidateQueries({ queryKey: ['booked-slots'] }),
    ]),
  })
}

export function useConfirmDeposit() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: bookingsApi.confirmDeposit,
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.myBookings }),
      client.invalidateQueries({ queryKey: ['bookings', 'detail'] }),
      client.invalidateQueries({ queryKey: queryKeys.ownerBookings }),
      client.invalidateQueries({ queryKey: queryKeys.adminBookings }),
      client.invalidateQueries({ queryKey: ['booked-slots'] }),
    ]),
  })
}

export function useBookingAction(action) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: action,
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.myBookings }),
      client.invalidateQueries({ queryKey: ['bookings', 'detail'] }),
      client.invalidateQueries({ queryKey: queryKeys.ownerBookings }),
      client.invalidateQueries({ queryKey: queryKeys.adminBookings }),
      client.invalidateQueries({ queryKey: queryKeys.statistics }),
      client.invalidateQueries({ queryKey: ['fields'] }),
      client.invalidateQueries({ queryKey: ['field'] }),
      client.invalidateQueries({ queryKey: ['booked-slots'] }),
    ]),
  })
}

export function useCreateReview(fieldId) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: reviewsApi.create,
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.reviews(fieldId) }),
      client.invalidateQueries({ queryKey: queryKeys.ownerReviews }),
      client.invalidateQueries({ queryKey: queryKeys.myBookings }),
      client.invalidateQueries({ queryKey: ['bookings', 'detail'] }),
      client.invalidateQueries({ queryKey: queryKeys.field(fieldId) }),
      client.invalidateQueries({ queryKey: ['fields'] }),
    ]),
  })
}

export function useAdminData(key, queryFn, enabled = true) {
  return useQuery({ queryKey: key, queryFn, enabled })
}

export function useAdminMutation(mutationFn, invalidationKeys) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => Promise.all(invalidationKeys.map((queryKey) => client.invalidateQueries({ queryKey }))),
  })
}
