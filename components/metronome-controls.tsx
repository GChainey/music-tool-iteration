"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useMetronome } from "@/hooks/use-metronome"
import { Play, Square } from "lucide-react"

interface MetronomeControlsProps {
  tempo: number
  timeSignature?: number
  isExerciseRunning: boolean
  className?: string
}

export function MetronomeControls({
  tempo,
  timeSignature = 4,
  isExerciseRunning,
  className = "",
}: MetronomeControlsProps) {
  const { isPlaying, currentBeat, start, stop, toggle } = useMetronome(tempo, timeSignature)

  return (
    <Card className={`${className} ${isPlaying ? "border-blue-200 bg-blue-50" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {/* Visual beat indicator */}
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {Array.from({ length: timeSignature }, (_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full transition-all duration-100 ${
                    i + 1 === currentBeat && isPlaying
                      ? i === 0
                        ? "bg-red-500 scale-125" // Accent beat (beat 1)
                        : "bg-blue-500 scale-125" // Regular beats
                      : "bg-gray-300"
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-mono min-w-[20px]">{isPlaying ? currentBeat : "-"}</span>
          </div>

          <div className="flex-1">
            <div className="font-medium">Metronome {isPlaying ? "playing" : "stopped"}</div>
            <div className="text-sm text-muted-foreground">
              {tempo} BPM • {timeSignature}/4 time
            </div>
          </div>

          <div className="flex gap-2">
            <Button onClick={toggle} size="sm" variant={isPlaying ? "destructive" : "default"}>
              {isPlaying ? (
                <>
                  <Square className="w-4 h-4 mr-2" />
                  Stop
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start
                </>
              )}
            </Button>
          </div>
        </div>

        {isExerciseRunning && !isPlaying && (
          <div className="mt-2 text-xs text-muted-foreground">
            Start the metronome to keep time during your exercise
          </div>
        )}
      </CardContent>
    </Card>
  )
}
