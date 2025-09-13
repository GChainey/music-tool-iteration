"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAudio } from "@/hooks/use-audio"
import { Play, X } from "lucide-react"

interface CountdownTimerProps {
  onComplete: () => void
  onCancel: () => void
  exerciseName: string
  countInBeats?: number
  tempo?: number
  resetKey?: number
}

export function CountdownTimer({
  onComplete,
  onCancel,
  exerciseName,
  countInBeats = 4,
  tempo = 120,
  resetKey = 0,
}: CountdownTimerProps) {
  const [currentBeat, setCurrentBeat] = useState(0)
  const [isActive, setIsActive] = useState(false)
  const [showReady, setShowReady] = useState(true)
  const [hasStarted, setHasStarted] = useState(false)
  const { playMetronomeClick } = useAudio()

  // Calculate interval between beats based on tempo (BPM)
  const beatInterval = (60 / tempo) * 1000 // Convert to milliseconds

  // Reset state when resetKey changes (new rep) - this is the key fix
  useEffect(() => {
    console.log("CountdownTimer: Resetting due to resetKey change:", resetKey)
    setCurrentBeat(0)
    setIsActive(false)
    setShowReady(true)
    setHasStarted(false)
  }, [resetKey])

  const startCountdown = useCallback(() => {
    console.log("CountdownTimer: Starting countdown")
    setShowReady(false)
    setIsActive(true)
    setHasStarted(true)
    setCurrentBeat(1)
  }, [])

  useEffect(() => {
    if (!isActive || !hasStarted) return

    console.log("CountdownTimer: Beat", currentBeat, "of", countInBeats)

    const timer = setTimeout(() => {
      // Play metronome click (accent on beat 1)
      playMetronomeClick(currentBeat === 1)

      if (currentBeat >= countInBeats) {
        // Countdown complete
        console.log("CountdownTimer: Countdown complete")
        setIsActive(false)
        setTimeout(onComplete, 100) // Small delay after final click
      } else {
        setCurrentBeat((prev) => prev + 1)
      }
    }, beatInterval)

    return () => clearTimeout(timer)
  }, [currentBeat, isActive, hasStarted, countInBeats, beatInterval, playMetronomeClick, onComplete])

  const getBeatDisplay = () => {
    if (showReady) return "Ready?"
    if (currentBeat === 0) return "Get ready..."
    return currentBeat.toString()
  }

  const getBeatDescription = () => {
    if (showReady) return `Starting ${exerciseName}`
    if (currentBeat === 0) return "Countdown starting..."
    if (currentBeat <= countInBeats) {
      return `Count in: ${currentBeat} of ${countInBeats}`
    }
    return "Starting now!"
  }

  const getTempoDescription = () => {
    return `${tempo} BPM • ${countInBeats} beat count-in`
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md mx-4">
        <CardContent className="text-center py-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-2">{exerciseName}</h2>
            <p className="text-sm text-muted-foreground">{getTempoDescription()}</p>
          </div>

          <div className="mb-6">
            <div
              className={`text-8xl font-mono font-bold mb-4 transition-all duration-200 ${
                isActive && currentBeat > 0 ? "text-blue-600 scale-110" : "text-muted-foreground"
              }`}
            >
              {getBeatDisplay()}
            </div>
            <p className="text-muted-foreground">{getBeatDescription()}</p>
          </div>

          {/* Visual metronome indicator */}
          {isActive && hasStarted && (
            <div className="mb-6">
              <div className="flex justify-center gap-2">
                {Array.from({ length: countInBeats }, (_, i) => (
                  <div
                    key={i}
                    className={`w-4 h-4 rounded-full transition-all duration-200 ${
                      i + 1 === currentBeat
                        ? "bg-blue-600 scale-125"
                        : i + 1 < currentBeat
                          ? "bg-green-600"
                          : "bg-gray-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Beat indicators</p>
            </div>
          )}

          <div className="flex gap-2 justify-center">
            {showReady ? (
              <>
                <Button onClick={startCountdown} size="lg">
                  <Play className="w-5 h-5 mr-2" />
                  Start count-in
                </Button>
                <Button onClick={onCancel} variant="outline" size="lg">
                  <X className="w-5 h-5 mr-2" />
                  Cancel
                </Button>
              </>
            ) : (
              <Button onClick={onCancel} variant="outline" size="lg">
                <X className="w-5 h-5 mr-2" />
                Cancel
              </Button>
            )}
          </div>

          {isActive && hasStarted && (
            <div className="mt-4 text-xs text-muted-foreground">Listen for the metronome clicks to count you in</div>
          )}

          {/* Debug info - remove in production */}
          <div className="mt-4 text-xs text-gray-400">
            Debug: resetKey={resetKey}, showReady={showReady.toString()}, isActive={isActive.toString()}, hasStarted=
            {hasStarted.toString()}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
