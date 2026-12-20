'use client'

import { Crown } from 'lucide-react'

interface PremiumBadgeProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  showIcon?: boolean
}

export default function PremiumBadge({ 
  className = '', 
  size = 'md',
  showText = true,
  showIcon = true
}: PremiumBadgeProps) {
  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-2.5 py-1',
    lg: 'text-base px-3 py-1.5',
  }

  const iconSizes = {
    sm: 12,
    md: 14,
    lg: 16,
  }

  return (
    <span 
      className={`inline-flex items-center gap-1.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-semibold rounded-full ${sizes[size]} ${className}`}
      title="Premium member"
    >
      {showIcon && <Crown size={iconSizes[size]} className="fill-current" />}
      {showText && <span>Premium</span>}
    </span>
  )
}
