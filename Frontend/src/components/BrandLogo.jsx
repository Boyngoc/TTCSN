import { Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'

/**
 * Hiển thị Logo website theo cài đặt lưu trong MySQL (icon mặc định hoặc ảnh URL).
 */
export default function BrandLogo({ settings, variant = 'solid' }) {
  const [imgError, setImgError] = useState(false)
  const logoType = settings?.logoType
  const logoUrl = settings?.logoUrl

  useEffect(() => {
    setImgError(false)
  }, [logoType, logoUrl])

  const useImage = logoType === 'image' && Boolean(logoUrl) && !imgError

  const boxClass =
    variant === 'glass'
      ? 'grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/25 bg-white/15 text-white backdrop-blur'
      : 'grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-pitch-600 text-white shadow-md shadow-pitch-600/25'

  return (
    <span className={boxClass}>
      {useImage ? (
        <img
          src={logoUrl}
          alt={settings?.siteName || 'Logo'}
          className="h-full w-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <Trophy size={20} />
      )}
    </span>
  )
}
