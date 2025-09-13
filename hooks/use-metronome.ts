"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useAudio } from "@/hooks/use-audio"

export function useMetronome(tempo = 120, timeSignature = 4) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentBeat, setCurrentBeat] = useState(1)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const { playMetronomeClick } = useAudio()

  // Calculate interval between beats based on tempo (BPM)
  const beatInterval = (60 / tempo) * 1000 // Convert to milliseconds

  const start = useCallback(() => {
    if (isPlaying) return

    setIsPlaying(true)
    setCurrentBeat(1)

    // Play the first beat immediately
    playMetronomeClick(true)

    intervalRef.current = setInterval(() => {
      setCurrentBeat((prevBeat) => {
        const nextBeat = prevBeat >= timeSignature ? 1 : prevBeat + 1

        // Play metronome click (accent on beat 1)
        playMetronomeClick(nextBeat === 1)

        return nextBeat
      })
    }, beatInterval)
  }, [isPlaying, beatInterval, timeSignature, playMetronomeClick])

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setIsPlaying(false)
    setCurrentBeat(1)
  }, [])

  const toggle = useCallback(() => {
    if (isPlaying) {
      stop()
    } else {
      start()
    }
  }, [isPlaying, start, stop])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  // Update interval when tempo changes
  useEffect(() => {
    if (isPlaying) {
      stop()
      // Small delay to ensure clean restart
      setTimeout(start, 50)
    }
  }, [tempo, timeSignature])

  return {
    isPlaying,
    currentBeat,
    start,
    stop,
    toggle,
  }
}
