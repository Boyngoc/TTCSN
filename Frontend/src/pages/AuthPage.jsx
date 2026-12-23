import {
  AlertCircle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useSiteSettings } from '../contexts/SiteSettingsContext.jsx'
import { getErrorMessage } from '../services/api/client.js'
import { authApi } from '../services/api/resources.js'

function isAllowedRedirectForRole(path, userRole) {
  if (!path || typeof path !== 'string') return false
  if (path.startsWith('/quan-tri')) return userRole === 'ADMIN'
  if (path.startsWith('/chu-san')) return userRole === 'OWNER'
  if (path.startsWith('/dat-san-cua-toi')) return userRole === 'USER'
  return true
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const { settings } = useSiteSettings()

  const [role, setRole] = useState('USER')
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    otpCode: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpNotice, setOtpNotice] = useState('')
  const [otpCooldown, setOtpCooldown] = useState(0)

  useEffect(() => {
    setFieldErrors({})
    setGeneralError('')
    setOtpSent(false)
    setOtpNotice('')
    setOtpCooldown(0)
    setShowPassword(false)
    setShowConfirmPassword(false)
    setFormData({
      fullName: '',
      email: '',
      phone: '',
      otpCode: '',
      password: '',
      confirmPassword: '',
    })
  }, [mode])

  useEffect(() => {
    if (otpCooldown <= 0) return
    const timer = setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [otpCooldown])

  const sendOtpMutation = useMutation({
    mutationFn: (email) => authApi.sendOtp(email),
    onSuccess: (res) => {
      setGeneralError('')
      setFieldErrors((prev) => ({ ...prev, email: null, otpCode: null }))
      setOtpSent(true)
      setOtpNotice(res?.message || 'Đã gửi mã OTP 6 chữ số tới Gmail của bạn (hiệu lực 15 phút).')
      setOtpCooldown(res?.data?.resendCooldownSeconds || 30)
    },
    onError: (err) => {
      setOtpNotice('')
      setGeneralError(getErrorMessage(err, 'Không thể gửi mã OTP. Vui lòng thử lại.'))
    },
  })

  const mutation = useMutation({
    mutationFn: (payload) => (isRegister ? authApi.register(payload) : authApi.login(payload)),
    onSuccess: (response) => {
      if (isRegister) {
        navigate('/dang-nhap', { replace: true, state: { registered: true, registeredRole: role } })
      } else {
        login(response)
        const userRole = response.data.data.user.role
        const fallback = userRole === 'ADMIN' ? '/quan-tri' : userRole === 'OWNER' ? '/chu-san' : '/san'
        const from = location.state?.from
        navigate(isAllowedRedirectForRole(from, userRole) ? from : fallback, { replace: true })
      }
    },
    onError: (err) => {
      setGeneralError(getErrorMessage(err, 'Đã xảy ra lỗi. Vui lòng thử lại.'))
    },
  })

  const handleChange = (e) => {
    const { name, value } = e.target
    const nextValue = name === 'otpCode' ? value.replace(/\D/g, '').slice(0, 6) : value
    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
      ...(name === 'email' && isRegister ? { otpCode: '' } : {}),
    }))
    if (name === 'email' && isRegister) {
      setOtpSent(false)
      setOtpNotice('')
    }
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }))
    }
    setGeneralError('')
  }

  const handleSendOtp = () => {
    const email = formData.email.trim()
    setGeneralError('')
    if (!email) {
      setFieldErrors((prev) => ({ ...prev, email: 'Vui lòng nhập địa chỉ Gmail trước khi lấy mã OTP' }))
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldErrors((prev) => ({ ...prev, email: 'Email không đúng định dạng' }))
      return
    }
    sendOtpMutation.mutate(email)
  }

  const validate = () => {
    const errors = {}

    if (isRegister) {
      if (!formData.fullName.trim()) {
        errors.fullName = 'Họ và tên không được để trống'
      }

      if (!formData.email.trim()) {
        errors.email = 'Email không được để trống'
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        errors.email = 'Email không đúng định dạng'
      }

      if (!formData.phone.trim()) {
        errors.phone = 'Số điện thoại không được để trống'
      } else if (!/^0\d{9}$/.test(formData.phone.trim())) {
        errors.phone = 'Số điện thoại gồm 10 chữ số bắt đầu bằng 0'
      }

      if (!otpSent) {
        if (!errors.email) {
          errors.email = 'Vui lòng bấm "Lấy mã OTP" để xác thực Gmail trước khi tạo tài khoản'
        }
      } else if (!formData.otpCode.trim()) {
        errors.otpCode = 'Vui lòng nhập mã OTP 6 số đã gửi về Gmail'
      } else if (!/^\d{6}$/.test(formData.otpCode.trim())) {
        errors.otpCode = 'Mã OTP phải gồm đúng 6 chữ số'
      }

      if (!formData.password) {
        errors.password = 'Mật khẩu không được để trống'
      } else if (formData.password.length < 6) {
        errors.password = 'Mật khẩu phải có ít nhất 6 ký tự'
      }

      if (!formData.confirmPassword) {
        errors.confirmPassword = 'Vui lòng xác nhận mật khẩu'
      } else if (formData.password !== formData.confirmPassword) {
        errors.confirmPassword = 'Mật khẩu xác nhận không khớp'
      }
    } else {
      if (!formData.email.trim()) {
        errors.email = 'Vui lòng nhập email'
      }
      if (!formData.password) {
        errors.password = 'Vui lòng nhập mật khẩu'
      }
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setGeneralError('')

    if (!validate()) return

    if (isRegister) {
      mutation.mutate({
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        otpCode: formData.otpCode.trim(),
        password: formData.password,
        role,
      })
    } else {
      mutation.mutate({
        email: formData.email.trim(),
        password: formData.password,
      })
    }
  }

  const inputBorderClass = (hasError) =>
    hasError
      ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100 dark:border-red-500 dark:focus:border-red-400 dark:focus:ring-red-900/40'
      : 'border-slate-200 focus:border-pitch-600 focus:ring-4 focus:ring-pitch-100 dark:border-slate-700 dark:focus:border-pitch-400 dark:focus:ring-pitch-900/40'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">

        {/* Khối giới thiệu (hiển thị bên trái trên Desktop, xuống dưới form trên Mobile) */}
        <div className="pitch-panel pitch-lines relative order-2 flex flex-col justify-between overflow-hidden rounded-3xl p-6 text-white shadow-xl shadow-pitch-900/10 sm:p-10 lg:order-1 lg:col-span-5 lg:min-h-[580px] lg:p-12">
          <Link to="/" className="group inline-flex w-fit items-center gap-3">
            <BrandLogo settings={settings} variant="glass" />
            <div>
              <span className="block text-lg font-black leading-tight tracking-tight text-white">
                {settings.siteName || ''}
              </span>
              <span className="text-[11px] font-semibold text-emerald-100/85">
                {settings.siteBadge || 'Đặt sân nhanh · Không trùng lịch'}
              </span>
            </div>
          </Link>

          <div className="my-7 space-y-6 lg:my-10 lg:space-y-8">
            <h1 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              {isRegister
                ? 'Sân bóng của bạn, đặt trước chỉ trong vài phút.'
                : `Chào mừng trở lại với ${settings.siteName || 'hệ thống'}.`}
            </h1>

            <div className="space-y-5 lg:space-y-6">
              <div className="flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 text-white backdrop-blur sm:h-11 sm:w-11">
                  <CalendarDays size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">Lịch trống theo thời gian thực</h3>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                    Xem chính xác khung giờ còn trống của từng sân, không cần gọi điện hỏi chủ sân.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 text-white backdrop-blur sm:h-11 sm:w-11">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">Giữ chỗ 5 phút & đặt cọc</h3>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                    Khung giờ được khóa ngay 5 phút để bạn chuyển khoản đặt cọc qua VietQR minh bạch, chống trùng lịch tuyệt đối.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/15 text-white backdrop-blur sm:h-11 sm:w-11">
                  <Sparkles size={20} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">Quản lý sân trong một trang</h3>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                    Chủ sân duyệt đơn, cấu hình tài khoản VietQR và theo dõi đánh giá ngay trên một bảng điều khiển.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-emerald-100/75">
            © {new Date().getFullYear()} {settings.siteName || ''} · {settings.copyrightText || ''}
          </p>
        </div>

        {/* Form tạo tài khoản / đăng nhập (lên đầu trên Mobile để không bị đẩy xuống dưới) */}
        <div className="order-1 flex flex-col justify-center rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 sm:p-10 lg:order-2 lg:col-span-7">
          <div className="mx-auto w-full max-w-xl">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {isRegister
                  ? 'Đăng ký để bắt đầu đặt sân hoặc trở thành đối tác chủ sân.'
                  : 'Đăng nhập để tiếp tục đặt sân và theo dõi lịch của bạn.'}
              </p>
            </div>

            {location.state?.registered && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-pitch-100 bg-pitch-50 p-3.5 text-xs font-semibold text-pitch-700 dark:border-pitch-800 dark:bg-pitch-950/60 dark:text-pitch-300">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-pitch-600 dark:text-pitch-400" />
                <span>
                  {location.state?.registeredRole === 'OWNER'
                    ? 'Tạo tài khoản chủ sân thành công! Vui lòng đăng nhập và liên hệ Admin để gửi hồ sơ xét duyệt trước khi sử dụng chức năng quản lý sân.'
                    : 'Tạo tài khoản thành công! Vui lòng đăng nhập để bắt đầu.'}
                </span>
              </div>
            )}

            {generalError && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                <span>{generalError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {isRegister && (
                <div className="space-y-2">
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Bạn đăng ký với vai trò
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setRole('USER')}
                      className={`flex items-start gap-3 rounded-2xl p-3.5 text-left transition-all cursor-pointer ${role === 'USER'
                          ? 'border-2 border-pitch-600 bg-pitch-50 shadow-sm dark:border-pitch-500 dark:bg-pitch-950/70'
                          : 'border border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-600'
                        }`}
                    >
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${role === 'USER' ? 'bg-pitch-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                          }`}
                      >
                        <UserRound size={18} />
                      </span>
                      <div>
                        <p
                          className={`text-sm font-extrabold leading-tight ${role === 'USER' ? 'text-pitch-900 dark:text-pitch-200' : 'text-slate-800 dark:text-slate-200'
                            }`}
                        >
                          Khách hàng
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Tìm và đặt sân</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('OWNER')}
                      className={`flex items-start gap-3 rounded-2xl p-3.5 text-left transition-all cursor-pointer ${role === 'OWNER'
                          ? 'border-2 border-pitch-600 bg-pitch-50 shadow-sm dark:border-pitch-500 dark:bg-pitch-950/70'
                          : 'border border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-600'
                        }`}
                    >
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition ${role === 'OWNER' ? 'bg-pitch-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                          }`}
                      >
                        <Building2 size={18} />
                      </span>
                      <div>
                        <p
                          className={`text-sm font-extrabold leading-tight ${role === 'OWNER' ? 'text-pitch-900 dark:text-pitch-200' : 'text-slate-800 dark:text-slate-200'
                            }`}
                        >
                          Chủ sân
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Cho thuê sân của bạn</p>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {isRegister && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="auth-fullName"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    >
                      Họ và tên <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <UserRound size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-fullName"
                        type="text"
                        name="fullName"
                        placeholder="Nguyễn Văn A"
                        value={formData.fullName}
                        onChange={handleChange}
                        maxLength={100}
                        autoComplete="name"
                        className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 ${inputBorderClass(
                          Boolean(fieldErrors.fullName)
                        )}`}
                      />
                    </div>
                    {fieldErrors.fullName && <p className="mt-1 text-xs font-medium text-red-500">{fieldErrors.fullName}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    >
                      Số điện thoại <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-phone"
                        type="tel"
                        name="phone"
                        placeholder="0912345678"
                        value={formData.phone}
                        onChange={handleChange}
                        inputMode="numeric"
                        autoComplete="tel"
                        className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 ${inputBorderClass(
                          Boolean(fieldErrors.phone)
                        )}`}
                      />
                    </div>
                    {fieldErrors.phone && <p className="mt-1 text-xs font-medium text-red-500">{fieldErrors.phone}</p>}
                  </div>
                </div>
              )}

              {/* Email / Gmail + Nút lấy mã OTP (khi đăng ký) */}
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                >
                  {isRegister ? 'Gmail' : 'Email'} <span className="text-red-500">*</span>
                </label>
                <div className={isRegister ? 'flex flex-col gap-2.5 sm:flex-row' : ''}>
                  <div className="relative flex-1">
                    <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      name="email"
                      placeholder={isRegister ? 'tenban@gmail.com' : 'ban@vidu.vn'}
                      value={formData.email}
                      onChange={handleChange}
                      autoComplete="email"
                      className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 ${inputBorderClass(
                        Boolean(fieldErrors.email)
                      )}`}
                    />
                  </div>
                  {isRegister && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendOtpMutation.isPending || otpCooldown > 0}
                      className="btn-secondary shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      {sendOtpMutation.isPending ? (
                        <>
                          <LoaderCircle size={15} className="animate-spin" />
                          <span>Đang gửi...</span>
                        </>
                      ) : otpCooldown > 0 ? (
                        <span>Gửi lại ({otpCooldown}s)</span>
                      ) : (
                        <>
                          <Send size={15} />
                          <span>Lấy mã OTP</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
                {fieldErrors.email && <p className="mt-1 text-xs font-medium text-red-500">{fieldErrors.email}</p>}
              </div>

              {/* Chỉ hiện khung nhập OTP 6 số sau khi người dùng đã bấm Lấy mã OTP thành công */}
              {isRegister && otpSent && (
                <div className="rounded-2xl border border-pitch-200 bg-pitch-50/50 p-3.5 dark:border-pitch-800/70 dark:bg-pitch-950/30">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="auth-otpCode"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    >
                      Mã xác thực Gmail (OTP 6 số) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-pitch-700 dark:text-pitch-400">
                      Hiệu lực 15 phút
                    </span>
                  </div>
                  <div className="relative">
                    <KeyRound size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-otpCode"
                      type="text"
                      name="otpCode"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Nhập 6 chữ số OTP đã gửi về Gmail"
                      value={formData.otpCode}
                      onChange={handleChange}
                      autoComplete="one-time-code"
                      className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-4 font-mono text-sm font-bold tracking-[0.25em] text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 transition focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 ${inputBorderClass(
                        Boolean(fieldErrors.otpCode)
                      )}`}
                    />
                  </div>
                  {otpNotice && (
                    <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-pitch-700 dark:text-pitch-400">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                      <span>{otpNotice}</span>
                    </p>
                  )}
                  {fieldErrors.otpCode && (
                    <p className="mt-1.5 text-xs font-medium text-red-500">{fieldErrors.otpCode}</p>
                  )}
                </div>
              )}

              <div className={`grid grid-cols-1 gap-4 ${isRegister ? 'sm:grid-cols-2' : ''}`}>
                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                  >
                    Mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={handleChange}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 ${inputBorderClass(
                        Boolean(fieldErrors.password)
                      )}`}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {isRegister && <p className="mt-1 text-xs text-slate-400 dark:text-slate-400">Ít nhất 6 ký tự</p>}
                  {fieldErrors.password && <p className="mt-1 text-xs font-medium text-red-500">{fieldErrors.password}</p>}
                </div>

                {isRegister && (
                  <div>
                    <label
                      htmlFor="auth-confirmPassword"
                      className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
                    >
                      Xác nhận mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        autoComplete="new-password"
                        className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 ${inputBorderClass(
                          Boolean(fieldErrors.confirmPassword)
                        )}`}
                      />
                      <button
                        type="button"
                        aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1 text-xs font-medium text-red-500">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={mutation.isPending}
                className="btn-primary mt-6 w-full py-3.5 text-sm font-bold shadow-md shadow-pitch-600/25 transition active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {mutation.isPending ? (
                  <>
                    <LoaderCircle className="animate-spin" size={18} />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  <span>{isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}</span>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
              <Link
                to={isRegister ? '/dang-nhap' : '/dang-ky'}
                className="font-bold text-pitch-600 hover:text-pitch-700 hover:underline dark:text-pitch-400 dark:hover:text-pitch-300"
              >
                {isRegister ? 'Đăng nhập' : 'Tạo tài khoản'}
              </Link>
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}
