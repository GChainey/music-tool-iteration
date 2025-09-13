"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Play, Pause, CheckCircle, Clock, Music, ListMusic, AlertCircle, BarChart3, FileText } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { AudioVisualizer } from "@/components/audio-visualizer"
import confetti from "canvas-confetti"

interface SessionCompleteProps {
  session: any
  recording: { audioBlob: Blob; duration: number } | null
  exercises: any[]
  onFinish: (sessionWithNotes: any) => void
}

export function SessionComplete({ session, recording, exercises, onFinish }: SessionCompleteProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [audioReady, setAudioReady] = useState(false)
  const [showVisualizer, setShowVisualizer] = useState(true)
  const [notes, setNotes] = useState("")
  const [showNotesSection, setShowNotesSection] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const { toast } = useToast()

  // Create confetti effect on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      })
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  // Set up audio from recording blob
  useEffect(() => {
    const setupAudio = async () => {
      if (!recording?.audioBlob) {
        console.log("No recording available for session complete")
        return
      }

      try {
        console.log("Setting up audio for session complete:", {
          blobSize: recording.audioBlob.size,
          blobType: recording.audioBlob.type,
          duration: recording.duration,
        })

        // Clean up previous URL
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current)
        }

        // Create new object URL
        audioUrlRef.current = URL.createObjectURL(recording.audioBlob)
        console.log("Created audio URL for session complete:", audioUrlRef.current)

        // Set up audio element
        if (audioRef.current) {
          audioRef.current.src = audioUrlRef.current
          audioRef.current.load()

          // Test playability
          try {
            await audioRef.current.play()
            await audioRef.current.pause()
            audioRef.current.currentTime = 0
            setAudioReady(true)
            setAudioError(null)
            console.log("Session complete audio setup successful")
          } catch (playError) {
            console.error("Session complete audio play test failed:", playError)
            setAudioError("Audio format not supported")
          }
        }
      } catch (error) {
        console.error("Error setting up session complete audio:", error)
        setAudioError("Failed to load recording")
      }
    }

    setupAudio()

    return () => {
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current)
        audioUrlRef.current = null
      }
    }
  }, [recording])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds} seconds`
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins} ${mins === 1 ? "minute" : "minutes"}${secs > 0 ? ` ${secs} seconds` : ""}`
  }

  const handlePlayPause = async () => {
    if (!audioRef.current || !audioReady) {
      console.error("Session complete: Audio not ready for playback")
      setAudioError("Audio not ready for playback")
      return
    }

    try {
      if (isPlaying) {
        console.log("Session complete: Pausing audio")
        audioRef.current.pause()
      } else {
        console.log("Session complete: Starting audio playback")
        await audioRef.current.play()
      }
    } catch (error) {
      console.error("Session complete: Error during playback:", error)
      setAudioError("Playback failed. The recording may be corrupted.")
      toast({
        title: "Playback error",
        description: "Could not play the recording. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime)
    }
  }

  const handleEnded = () => {
    console.log("Session complete: Audio playback ended")
    setIsPlaying(false)
    setCurrentTime(0)
  }

  const handleAudioError = (e: any) => {
    console.error("Session complete: Audio element error:", e.target.error)
    setAudioError("Audio playback error occurred")
    setIsPlaying(false)
  }

  const handleLoadedData = () => {
    console.log("Session complete: Audio data loaded successfully")
    setAudioReady(true)
    setAudioError(null)
  }

  const handleFinish = () => {
    // Add notes to the session before finishing
    const sessionWithNotes = {
      ...session,
      notes: notes.trim() || undefined,
    }
    onFinish(sessionWithNotes)
  }

  const progress = recording?.duration ? (currentTime / recording.duration) * 100 : 0

  // Calculate stats
  const totalExercises = exercises.reduce((sum, ex) => sum + ex.reps, 0)
  const completedExercises = session.exercises.reduce((sum: number, ex: any) => sum + ex.completedReps, 0)
  const completionRate = Math.round((completedExercises / totalExercises) * 100)

  return (
    <div className="max-w-[700px] mx-auto space-y-6">
      <Card className="border-green-200 bg-green-50">
        <CardHeader>
          <div className="flex items-center justify-center mb-4">
            <CheckCircle className="w-16 h-16 text-green-600" />
          </div>
          <CardTitle className="text-center text-2xl">Practice session complete!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg p-4 shadow-sm flex flex-col items-center justify-center">
              <Clock className="w-8 h-8 text-blue-600 mb-2" />
              <div className="text-2xl font-bold">{formatDuration(session.totalDuration)}</div>
              <div className="text-sm text-muted-foreground">Total practice time</div>
            </div>

            <div className="bg-white rounded-lg p-4 shadow-sm flex flex-col items-center justify-center">
              <ListMusic className="w-8 h-8 text-purple-600 mb-2" />
              <div className="text-2xl font-bold">
                {completedExercises} / {totalExercises}
              </div>
              <div className="text-sm text-muted-foreground">Exercises completed</div>
            </div>

            <div className="bg-white rounded-lg p-4 shadow-sm flex flex-col items-center justify-center">
              <Music className="w-8 h-8 text-orange-600 mb-2" />
              <div className="text-2xl font-bold">{completionRate}%</div>
              <div className="text-sm text-muted-foreground">Completion rate</div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 shadow-sm">
            <h3 className="font-semibold mb-2">Completed exercises</h3>
            <div className="space-y-2">
              {session.exercises.map((ex: any, index: number) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span>{ex.exerciseName}</span>
                  </div>
                  <Badge variant="outline">
                    {ex.completedReps} {ex.completedReps === 1 ? "rep" : "reps"} • {formatDuration(ex.totalDuration)}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {recording && recording.audioBlob.size > 0 && (
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Session recording</h3>
                {audioReady && (
                  <Button size="sm" variant="outline" onClick={() => setShowVisualizer(!showVisualizer)}>
                    <BarChart3 className="w-4 h-4 mr-2" />
                    {showVisualizer ? "Hide" : "Show"} waveform
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                {showVisualizer && audioReady && (
                  <AudioVisualizer
                    audioBlob={recording.audioBlob}
                    isPlaying={isPlaying}
                    currentTime={currentTime}
                    duration={recording.duration}
                  />
                )}

                {audioError ? (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <div>
                      <p className="text-sm font-medium text-red-800">Recording Error</p>
                      <p className="text-sm text-red-600">{audioError}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    <Button size="sm" onClick={handlePlayPause} disabled={!audioReady}>
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>

                    <div className="flex-1">
                      <div className="text-sm text-muted-foreground mb-1">
                        {formatTime(currentTime)} / {formatTime(recording.duration)}
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {!audioReady && !audioError && (
                  <div className="text-sm text-muted-foreground">Loading recording...</div>
                )}

                <audio
                  ref={audioRef}
                  onPlay={() => {
                    console.log("Session complete: Audio started playing")
                    setIsPlaying(true)
                  }}
                  onPause={() => {
                    console.log("Session complete: Audio paused")
                    setIsPlaying(false)
                  }}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={handleEnded}
                  onError={handleAudioError}
                  onLoadedData={handleLoadedData}
                  onCanPlay={() => {
                    console.log("Session complete: Audio can play")
                    setAudioReady(true)
                  }}
                  preload="metadata"
                />
              </div>
            </div>
          )}

          <div className="bg-white rounded-lg p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">Session notes</h3>
              <Button size="sm" variant="outline" onClick={() => setShowNotesSection(!showNotesSection)}>
                <FileText className="w-4 h-4 mr-2" />
                {showNotesSection ? "Hide" : "Add"} notes
              </Button>
            </div>

            {showNotesSection && (
              <div className="space-y-2">
                <Label htmlFor="session-notes">How did this practice session go?</Label>
                <Textarea
                  id="session-notes"
                  placeholder="Add your thoughts about this practice session... What went well? What needs improvement? Any insights or observations?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  These notes will be saved with both your session and recording for future reference.
                </p>
              </div>
            )}

            {notes.trim() && !showNotesSection && (
              <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{notes}</p>
              </div>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleFinish} className="w-full">
            Save session{notes.trim() ? " and notes" : ""}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
