"use client"

import { useState, useEffect, useRef } from "react"

export function useTimer(initialTime = 0, onComplete?: () => void) {
  const [time, setTime] = useState(initialTime)
  const [isRunning, setIsRunning] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const start = () => {
    if (time > 0) {
      setIsRunning(true)
      setHasStarted(true)
    }
  }

  const pause = () => {
    setIsRunning(false)
  }

  const reset = () => {
    setIsRunning(false)
    setTime(initialTime)
    setHasStarted(false)
  }

  const setTimer = (newTime: number) => {
    setIsRunning(false)
    setTime(newTime)
    setHasStarted(false)
  }

  useEffect(() => {
    if (isRunning && time > 0) {
      intervalRef.current = setInterval(() => {
        setTime((prev) => {
          const newTime = prev - 1
          if (newTime <= 0) {
            setIsRunning(false)
            // Call completion callback when timer finishes
            if (onComplete) {
              setTimeout(onComplete, 100) // Small delay for better UX
            }
            return 0
          }
          return newTime
        })
      }, 1000)
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isRunning, onComplete])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  return {
    time,
    isRunning,
    hasStarted,
    start,
    pause,
    reset,
    setTimer,
    formatTime: () => formatTime(time),
    isFinished: time === 0 && hasStarted && !isRunning,
  }
}
