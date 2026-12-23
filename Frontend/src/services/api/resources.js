import { apiClient } from './client.js'

const unwrap = (request) => request.then((response) => response.data.data)
const query = (params) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value != null))

export const authApi = {
  login: (credentials) => apiClient.post('/auth/login', credentials),
  sendOtp: (email) => apiClient.post('/auth/send-otp', { email }).then((response) => response.data),
  register: (payload) => unwrap(apiClient.post('/auth/register', payload)),
}

export const fieldsApi = {
  list: (params = {}) => unwrap(apiClient.get('/fields', { params: query(params) })),
  owner: (params = {}) => unwrap(apiClient.get('/owner/fields', { params })),
  detail: (id) => unwrap(apiClient.get(`/fields/${id}`)),
  bookedSlots: (id, date) => unwrap(apiClient.get(`/fields/${id}/booked-slots`, { params: date ? { date } : {} })),
  types: () => unwrap(apiClient.get('/field-types')),
  filterOptions: () => unwrap(apiClient.get('/fields/filter-options')),
  create: (payload) => unwrap(apiClient.post('/owner/fields', payload)),
  update: (id, payload) => unwrap(apiClient.put(`/owner/fields/${id}`, payload)),
  remove: (id) => unwrap(apiClient.delete(`/owner/fields/${id}`)),
}

export const bookingsApi = {
  mine: (params = {}) => unwrap(apiClient.get('/bookings/my', { params })),
  detail: (id) => unwrap(apiClient.get(`/bookings/${id}`)),
  owner: (params = {}) => unwrap(apiClient.get('/owner/bookings', { params })),
  create: (payload) => unwrap(apiClient.post('/bookings', payload)),
  confirmDeposit: (id) => unwrap(apiClient.post(`/bookings/${id}/confirm-deposit`)),
  cancel: (id) => unwrap(apiClient.post(`/bookings/${id}/cancel`)),
  confirm: (id) => unwrap(apiClient.post(`/owner/bookings/${id}/confirm`)),
  reject: (id) => unwrap(apiClient.post(`/owner/bookings/${id}/reject`)),
  complete: (id) => unwrap(apiClient.post(`/owner/bookings/${id}/complete`)),
}

export const paymentSettingsApi = {
  banks: () => unwrap(apiClient.get('/vietqr/banks')),
  getOwner: () => unwrap(apiClient.get('/owner/payment-settings')),
  updateOwner: (payload) => unwrap(apiClient.put('/owner/payment-settings', payload)),
}

export const settingsApi = {
  getPublic: () => unwrap(apiClient.get('/settings')),
  getAdmin: () => unwrap(apiClient.get('/admin/settings')),
  updateAdmin: (payload) => unwrap(apiClient.put('/admin/settings', payload)),
  resetAdmin: () => unwrap(apiClient.post('/admin/settings/reset')),
}

export const contactApi = {
  submit: (payload) => unwrap(apiClient.post('/contact', payload)),
}

export const usersApi = {
  me: () => unwrap(apiClient.get('/users/me')),
  updateMe: (payload) => unwrap(apiClient.put('/users/me', payload)),
  submitOwnerVerification: (payload) => unwrap(apiClient.post('/owner/verification-request', payload)),
}

export const reviewsApi = {
  field: (id, params = {}) => unwrap(apiClient.get(`/fields/${id}/reviews`, { params })),
  owner: (params = {}) => unwrap(apiClient.get('/owner/reviews', { params: query(params) })),
  create: (payload) => unwrap(apiClient.post('/reviews', payload)),
}

export const adminApi = {
  statistics: (params = {}) => unwrap(apiClient.get('/admin/statistics', { params: query(params) })),
  users: (params = {}) => unwrap(apiClient.get('/admin/users', { params: query(params) })),
  owners: (params = {}) => unwrap(apiClient.get('/admin/owners', { params: query(params) })),
  fields: (params = {}) => unwrap(apiClient.get('/admin/fields', { params: query(params) })),
  bookings: (params = {}) => unwrap(apiClient.get('/admin/bookings', { params: query(params) })),
  contacts: (params = {}) => unwrap(apiClient.get('/admin/contacts', { params: query(params) })),
  getSmtpSettings: () => unwrap(apiClient.get('/admin/smtp-settings')),
  updateSmtpSettings: (payload) => unwrap(apiClient.put('/admin/smtp-settings', payload)),
  sendTestEmail: (toEmail) => apiClient.post('/admin/smtp-settings/test', { toEmail }).then((res) => res.data),
  updateUserStatus: (id, status) => unwrap(apiClient.put(`/admin/users/${id}/status`, { status })),
  updateOwnerApproval: (id, approved) => unwrap(apiClient.put(`/admin/owners/${id}/approval`, { approved })),
  updateFieldStatus: (id, status) => unwrap(apiClient.put(`/admin/fields/${id}/status`, { status })),
}
