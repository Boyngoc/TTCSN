import {
  ChevronRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandLogo from './BrandLogo.jsx'
import { useSiteSettings } from '../contexts/SiteSettingsContext.jsx'

export default function Footer() {
  const { settings } = useSiteSettings()
  const primaryPhoneHref = (settings.phone || '').split('/')[0]?.replace(/\s+/g, '') || ''

  return (
    <footer className="mt-0 border-t border-slate-200/90 bg-slate-50 text-slate-600 transition-colors duration-200 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">

      {/* Top Banner / Feature Highlights */}
      <div className="border-b border-slate-200/80 bg-white py-6 transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-900/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">

            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-pitch-200 bg-pitch-50 text-pitch-700 dark:border-pitch-700/50 dark:bg-pitch-900/40 dark:text-pitch-300">
                <Clock size={20} />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Đặt sân theo ca cố định</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">90 phút / ca linh hoạt từ 06:00 đến 23:00</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-pitch-200 bg-pitch-50 text-pitch-700 dark:border-pitch-700/50 dark:bg-pitch-900/40 dark:text-pitch-300">
                <Sparkles size={20} />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Giờ vàng minh bạch</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">17:00 - 21:30 tăng +20% giá gốc</p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-1">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-pitch-200 bg-pitch-50 text-pitch-700 dark:border-pitch-700/50 dark:bg-pitch-900/40 dark:text-pitch-300">
                <ShieldCheck size={20} />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Xác nhận nhanh chóng</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Giữ chỗ 5 phút & thanh toán đặt cọc VietQR</p>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Main Footer Content (dữ liệu từ SQL system_settings) */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">

          {/* Brand & Introduction */}
          <div className="space-y-4">
            <Link to="/" className="group flex items-center gap-3">
              <BrandLogo settings={settings} />
              <span>
                <span className="block text-xl font-black leading-5 tracking-tight text-slate-900 dark:text-white">
                  {settings.siteName || ''}
                </span>
                {settings.siteBadge && (
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-pitch-600 dark:text-pitch-400">
                    {settings.siteBadge}
                  </span>
                )}
              </span>
            </Link>

            {settings.footerDescription && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {settings.footerDescription}
              </p>
            )}

            <div className="inline-flex items-center gap-2 rounded-full border border-pitch-200 bg-pitch-50 px-3 py-1.5 text-xs font-semibold text-pitch-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-pitch-600 dark:bg-emerald-400" />
              Hệ thống trực tuyến thời gian thực
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Khám Phá Sân
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/san" className="flex items-center gap-1.5 text-slate-600 transition-colors hover:text-pitch-600 dark:text-slate-400 dark:hover:text-pitch-300">
                  <ChevronRight size={14} className="text-slate-400" />
                  Tìm sân bóng gần bạn
                </Link>
              </li>
              <li>
                <Link to="/san" className="flex items-center gap-1.5 text-slate-600 transition-colors hover:text-pitch-600 dark:text-slate-400 dark:hover:text-pitch-300">
                  <ChevronRight size={14} className="text-slate-400" />
                  Sân cỏ nhân tạo 5 - 7 - 11 người
                </Link>
              </li>
              <li>
                <Link to="/dat-san-cua-toi" className="flex items-center gap-1.5 text-slate-600 transition-colors hover:text-pitch-600 dark:text-slate-400 dark:hover:text-pitch-300">
                  <ChevronRight size={14} className="text-slate-400" />
                  Lịch đặt sân của tôi
                </Link>
              </li>
              <li>
                <Link to="/tai-khoan" className="flex items-center gap-1.5 text-slate-600 transition-colors hover:text-pitch-600 dark:text-slate-400 dark:hover:text-pitch-300">
                  <ChevronRight size={14} className="text-slate-400" />
                  Thông tin tài khoản cá nhân
                </Link>
              </li>
              <li>
                <Link to="/dang-ky" className="flex items-center gap-1.5 text-slate-600 transition-colors hover:text-pitch-600 dark:text-slate-400 dark:hover:text-pitch-300">
                  <ChevronRight size={14} className="text-slate-400" />
                  Đăng ký tài khoản người chơi
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Booking Rules */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Quy Định Đặt Sân
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pitch-600" />
                <span><strong className="text-slate-800 dark:text-slate-200">Đặt theo ca:</strong> Mỗi ca thi đấu chuẩn 90 phút (Ca 1 đến Ca 9).</span>
              </li>
              <li className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pitch-600" />
                <span><strong className="text-slate-800 dark:text-slate-200">Giờ cao điểm:</strong> 17:00 - 21:30 tăng +20% so với giá gốc.</span>
              </li>
              <li className="flex items-start gap-2 text-slate-600 dark:text-slate-400">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-pitch-600" />
                <span><strong className="text-slate-800 dark:text-slate-200">Đặt cọc VietQR:</strong> Giữ chỗ 5 phút để chuyển khoản đặt cọc qua mã QR của chủ sân.</span>
              </li>
              <li>
                <Link to="/chu-san" className="flex items-center gap-1.5 pt-1 font-semibold text-pitch-600 transition-colors hover:text-pitch-700 dark:text-pitch-400 dark:hover:text-pitch-300">
                  <ChevronRight size={14} />
                  Kênh dành cho Chủ sân đối tác
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support (từ SQL system_settings) */}
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Liên Hệ & Hỗ Trợ
            </h4>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-400">
              {settings.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-pitch-600 dark:text-pitch-400" />
                  <div>
                    <a
                      href={primaryPhoneHref ? `tel:${primaryPhoneHref}` : undefined}
                      className="font-semibold text-slate-800 hover:text-pitch-600 dark:text-slate-200 dark:hover:text-pitch-400"
                    >
                      {settings.phone}
                    </a>
                    {settings.workingHours && <p className="text-xs text-slate-500">{settings.workingHours}</p>}
                  </div>
                </div>
              )}

              {(settings.email || settings.supportEmail) && (
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-pitch-600 dark:text-pitch-400" />
                  <div>
                    {settings.email && (
                      <a
                        href={`mailto:${settings.email}`}
                        className="block text-slate-800 hover:text-pitch-600 dark:text-slate-200 dark:hover:text-pitch-400"
                      >
                        {settings.email}
                      </a>
                    )}
                    {settings.supportEmail && <p className="text-xs text-slate-500">{settings.supportEmail}</p>}
                  </div>
                </div>
              )}

              {settings.address && (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-pitch-600 dark:text-pitch-400" />
                  <div>
                    <p className="text-slate-800 dark:text-slate-200">{settings.address}</p>
                    <p className="text-xs text-slate-500">Các cụm sân liên kết trên toàn quốc</p>
                  </div>
                </div>
              )}

              {(settings.zaloUrl || settings.facebookUrl) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {settings.zaloUrl?.startsWith('http') && (
                    <a
                      href={settings.zaloUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-pitch-400 hover:text-pitch-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-pitch-500"
                    >
                      Zalo <ExternalLink size={11} />
                    </a>
                  )}
                  {settings.facebookUrl?.startsWith('http') && (
                    <a
                      href={settings.facebookUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:border-pitch-400 hover:text-pitch-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-pitch-500"
                    >
                      Facebook <ExternalLink size={11} />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-12 border-t border-slate-200 pt-6 transition-colors duration-200 dark:border-slate-800">
          <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              © {new Date().getFullYear()}{' '}
              <strong className="text-slate-800 dark:text-slate-200">{settings.siteName || ''}</strong>
              {settings.copyrightText ? `. ${settings.copyrightText}` : ''}
            </p>
            <p className="text-xs text-slate-500">
              {settings.siteTitle || ''}
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
