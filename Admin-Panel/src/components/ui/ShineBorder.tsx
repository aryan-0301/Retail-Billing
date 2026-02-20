"use client"

import * as React from "react"
import "./ShineBorder.css"

interface ShineBorderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Width of the border in pixels
   * @default 2
   */
  borderWidth?: number
  /**
   * Duration of the animation in seconds
   * @default 14
   */
  duration?: number
  /**
   * Color of the border, can be a single color or an array of colors
   * @default "#000000"
   */
  shineColor?: string | string[]
}

/**
 * Shine Border
 *
 * An animated background border effect component with configurable properties.
 */
export function ShineBorder({
  borderWidth = 2,
  duration = 14,
  shineColor = "#000000",
  className = "",
  style,
  ...props
}: ShineBorderProps) {
  // Handle array of colors or single color
  let gradientColors = ""
  if (Array.isArray(shineColor)) {
    const colors = shineColor
    gradientColors = `transparent 0%, transparent 30%, ${colors[0]} 50%, ${colors[1] || colors[0]} 70%, transparent 100%`
  } else {
    gradientColors = `transparent 0%, transparent 30%, ${shineColor} 50%, transparent 70%, transparent 100%`
  }

  return (
    <div
      style={
        {
          "--border-width": `${borderWidth}px`,
          "--duration": `${duration}s`,
          "--gradient-colors": gradientColors,
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          borderRadius: "inherit",
          zIndex: 0,
          ...style,
        } as React.CSSProperties
      }
      className={`shine-border ${className}`}
      {...props}
    />
  )
}
