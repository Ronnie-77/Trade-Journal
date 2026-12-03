'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

export function Logo({
  className,
  size = 32,
  title = 'Trade Journal',
}: {
  className?: string
  size?: number
  title?: string
}) {
  return (
    <svg
      viewBox="428 312 463 509"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={cn(className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{title}</title>
      <g fill="#FF9D2E">
        <rect x="525" y="484" width="9" height="50" />
        <rect x="499" y="531" width="61" height="211" />
        <rect x="525" y="738" width="9" height="53" />
        <rect x="634" y="377" width="9" height="58" />
        <rect x="608" y="431" width="60" height="187" />
        <rect x="634" y="614" width="9" height="22" />
        <rect x="742" y="443" width="9" height="50" />
        <rect x="716" y="490" width="62" height="175" />
        <rect x="742" y="661" width="9" height="70" />
      </g>
      <polygon
        fill="var(--foreground)"
        stroke="var(--background)"
        strokeWidth="10"
        strokeLinejoin="miter"
        paintOrder="stroke fill"
        points="438,811 568,627 632,675 829,384 786,380 881,322 866,432 845,395 635,708 574,654"
      />
    </svg>
  )
}
