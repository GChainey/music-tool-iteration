"use client"

import { useRef, useCallback } from "react"

export function useAudio() {
  const audioContextRef = useRef<AudioContext | null>(null)

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    return audioContextRef.current
  }, [])

  const playGuitarChord = useCallback(async () => {
    try {
      const audioContext = getAudioContext()

      // Resume audio context if suspended (required by browsers)
      if (audioContext.state === "suspended") {
        await audioContext.resume()
      }

      // Create a pleasant guitar-like chord (C Major)
      const frequencies = [261.63, 329.63, 392.0, 523.25] // C4, E4, G4, C5
      const duration = 1.5
      const now = audioContext.currentTime

      frequencies.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        // Use a more guitar-like waveform
        oscillator.type = "sawtooth"
        oscillator.frequency.setValueAtTime(freq, now)

        // Create envelope for more natural sound
        gainNode.gain.setValueAtTime(0, now)
        gainNode.gain.linearRampToValueAtTime(0.1 / frequencies.length, now + 0.01)
        gainNode.gain.exponentialRampToValueAtTime(0.05 / frequencies.length, now + 0.3)
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration)

        // Add some detuning for richness
        const detuneAmount = (Math.random() - 0.5) * 10
        oscillator.detune.setValueAtTime(detuneAmount, now)

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.start(now + index * 0.02) // Slight stagger for strumming effect
        oscillator.stop(now + duration)
      })
    } catch (error) {
      console.log("Audio playback failed:", error)
    }
  }, [getAudioContext])

  const playRestComplete = useCallback(async () => {
    try {
      const audioContext = getAudioContext()

      if (audioContext.state === "suspended") {
        await audioContext.resume()
      }

      // Create a gentle ascending arpeggio for rest completion
      const frequencies = [261.63, 329.63, 392.0] // C4, E4, G4
      const duration = 0.8
      const now = audioContext.currentTime

      frequencies.forEach((freq, index) => {
        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        oscillator.type = "sine"
        oscillator.frequency.setValueAtTime(freq, now + index * 0.15)

        gainNode.gain.setValueAtTime(0, now + index * 0.15)
        gainNode.gain.linearRampToValueAtTime(0.08, now + index * 0.15 + 0.01)
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + index * 0.15 + 0.4)

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.start(now + index * 0.15)
        oscillator.stop(now + index * 0.15 + 0.4)
      })
    } catch (error) {
      console.log("Audio playback failed:", error)
    }
  }, [getAudioContext])

  const playMetronomeClick = useCallback(
    async (isAccent = false) => {
      try {
        const audioContext = getAudioContext()

        // Resume audio context if suspended
        if (audioContext.state === "suspended") {
          await audioContext.resume()
        }

        const oscillator = audioContext.createOscillator()
        const gainNode = audioContext.createGain()

        // Different frequencies for accent (downbeat) and regular clicks
        oscillator.frequency.setValueAtTime(isAccent ? 1000 : 800, audioContext.currentTime)
        oscillator.type = "square"

        // Sharp, percussive envelope
        gainNode.gain.setValueAtTime(0, audioContext.currentTime)
        gainNode.gain.linearRampToValueAtTime(isAccent ? 0.3 : 0.2, audioContext.currentTime + 0.01)
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.1)

        oscillator.connect(gainNode)
        gainNode.connect(audioContext.destination)

        oscillator.start(audioContext.currentTime)
        oscillator.stop(audioContext.currentTime + 0.1)
      } catch (error) {
        console.log("Metronome click failed:", error)
      }
    },
    [getAudioContext],
  )

  return {
    playGuitarChord,
    playRestComplete,
    playMetronomeClick,
  }
}
