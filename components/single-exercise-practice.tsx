"use client"

import { useState, useEffect, useRef } from "react"
import type { Exercise } from "@/types/practice"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useTimer } from "@/hooks/use-timer"
import { Play, Pause, SkipForward, RotateCcw, Clock, Mic, MicOff, ArrowLeft, Plus, Minus } from "lucide-react"
import { useAudio } from "@/hooks/use-audio"
import { useAudioRecorder } from "@/hooks/use-audio-recorder"
import type { Recording } from "@/types/practice"
import { storage } from "@/lib/storage"
import { useToast } from "@/components/ui/use-toast"
import { SessionComplete } from "@/components/session-complete"
import { CountdownTimer } from "@/components/countdown-timer"
import { MetronomeSettings } from "@/components/metronome-settings"
import { MetronomeControls } from "@/components/metronome-controls"
import { AddMoreReps } from "@/components/add-more-reps"

interface SingleExercisePracticeProps {
  exercise: Exercise
  onComplete: (session: any) => void
  onExit: () => void
}

export function SingleExercisePractice({ exercise, onComplete, onExit }: SingleExercisePracticeProps) {
  const [currentRep, setCurrentRep] = useState(1)
  const [totalReps, setTotalReps] = useState(exercise.reps)
  const [isResting, setIsResting] = useState(false)
  const [restDuration, setRestDuration] = useState(30)
  const [sessionStartTime] = useState(Date.now())
  const [sessionId] = useState(`single_${Date.now()}`)
  const [completedReps, setCompletedReps] = useState(0)
  const [recordingEnabled, setRecordingEnabled] = useState(false)
  const [sessionRecording, setSessionRecording] = useState<{ audioBlob: Blob; duration: number } | null>(null)
  const [hasRecordingStarted, setHasRecordingStarted] = useState(false)
  const [isSessionComplete, setIsSessionComplete] = useState(false)
  const [completedSession, setCompletedSession] = useState<any>(null)
  const { toast } = useToast()

  const [showCountdown, setShowCountdown] = useState(false)
  const [showAddMoreReps, setShowAddMoreReps] = useState(false)
  const [countdownResetKey, setCountdownResetKey] = useState(0) // Use resetKey instead of key

  const [tempo, setTempo] = useState(120)
  const [countInBeats, setCountInBeats] = useState(4)

  // Use refs to prevent duplicate effects
  const recordingStartedRef = useRef(false)
  const sessionCompletingRef = useRef(false)

  const { playGuitarChord, playRestComplete } = useAudio()
  const {
    isRecording,
    recordingDuration,
    hasPermission,
    requestPermission,
    startRecording,
    stopRecording,
    formatDuration,
  } = useAudioRecorder()

  const exerciseTimer = useTimer(0, playGuitarChord)
  const restTimer = useTimer(0, playRestComplete)

  const progress = (completedReps / totalReps) * 100

  // Set timer when exercise changes
  useEffect(() => {
    exerciseTimer.setTimer(exercise.duration)
  }, [currentRep])

  // Handle exercise completion only when timer actually finishes
  useEffect(() => {
    if (exerciseTimer.isFinished && !isResting) {
      handleExerciseComplete()
    }
  }, [exerciseTimer.isFinished])

  // Handle rest completion
  useEffect(() => {
    if (restTimer.isFinished && isResting) {
      setIsResting(false)
      restTimer.reset()
    }
  }, [restTimer.isFinished, isResting])

  // Auto-start recording when exercise timer starts (only once per session)
  useEffect(() => {
    if (
      recordingEnabled &&
      exerciseTimer.isRunning &&
      !isRecording &&
      !isResting &&
      !hasRecordingStarted &&
      !recordingStartedRef.current
    ) {
      recordingStartedRef.current = true
      setHasRecordingStarted(true)
      handleStartRecording()
    }
  }, [exerciseTimer.isRunning, recordingEnabled, isRecording, isResting, hasRecordingStarted])

  const handleToggleRecording = async () => {
    if (!recordingEnabled) {
      // Enabling recording
      if (hasPermission === null || hasPermission === false) {
        const granted = await requestPermission()
        if (!granted) {
          toast({
            title: "Microphone permission required",
            description: "Please allow microphone access to record practice sessions.",
            variant: "destructive",
          })
          return
        }
      }
      setRecordingEnabled(true)
      toast({
        title: "Recording enabled",
        description: "Recording will start automatically when you begin the exercise.",
      })
    } else {
      // Disabling recording
      if (isRecording) {
        await handleStopRecording()
      }
      setRecordingEnabled(false)
      setHasRecordingStarted(false)
      recordingStartedRef.current = false
      toast({
        title: "Recording disabled",
        description: "Automatic recording has been turned off.",
      })
    }
  }

  const handleStartRecording = async () => {
    if (!recordingEnabled || isRecording) return

    console.log("Starting recording for single exercise...")
    const success = await startRecording()
    if (success) {
      console.log("Recording started successfully")
    } else {
      toast({
        title: "Recording failed",
        description: "Could not start recording. Please check your microphone.",
        variant: "destructive",
      })
      setRecordingEnabled(false)
      setHasRecordingStarted(false)
      recordingStartedRef.current = false
    }
  }

  const handleStopRecording = async () => {
    if (!isRecording) return null

    console.log("Stopping recording...")

    try {
      const audioBlob = await stopRecording()
      if (audioBlob && audioBlob.size > 0 && recordingDuration > 0) {
        console.log("Recording stopped successfully:", {
          size: audioBlob.size,
          duration: recordingDuration,
          type: audioBlob.type,
        })

        const recordingData = { audioBlob, duration: recordingDuration }
        setSessionRecording(recordingData)
        return recordingData
      } else {
        console.error("Recording stopped but no valid audio blob returned", {
          blobExists: !!audioBlob,
          size: audioBlob?.size,
          duration: recordingDuration,
        })
      }
    } catch (error) {
      console.error("Error stopping recording:", error)
    }

    return null
  }

  const handleExerciseComplete = () => {
    const newCompletedReps = completedReps + 1
    setCompletedReps(newCompletedReps)

    if (newCompletedReps < totalReps) {
      setCurrentRep((prev) => prev + 1)
      exerciseTimer.reset()
    } else {
      // Show the "Add More Reps" option instead of immediately completing
      setShowAddMoreReps(true)
    }
  }

  const handleAddMoreReps = (additionalReps: number) => {
    // Reset the UI
    setShowAddMoreReps(false)

    // Reset the timer for the next rep
    exerciseTimer.reset()

    // Update the total reps
    setTotalReps((prev) => prev + additionalReps)

    // Continue with the next rep
    setCurrentRep((prev) => prev + 1)

    toast({
      title: "Repetitions added",
      description: `Added ${additionalReps} more ${additionalReps === 1 ? "repetition" : "repetitions"} to your practice`,
    })
  }

  const completeSession = async () => {
    // Reset the UI
    setShowAddMoreReps(false)

    // Prevent multiple calls
    if (sessionCompletingRef.current) return
    sessionCompletingRef.current = true

    let recordingData = sessionRecording

    // Stop recording if it's still running
    if (isRecording && hasRecordingStarted) {
      console.log("Session completing: stopping active recording")
      try {
        const result = await handleStopRecording()
        if (result) {
          console.log("Recording successfully captured for session completion")
          recordingData = result
          setSessionRecording(result)
        }
      } catch (error) {
        console.error("Error stopping recording during session completion:", error)
      }

      // Wait a bit for recording to complete
      await new Promise((resolve) => setTimeout(resolve, 500))
    } else {
      console.log("No active recording to stop during session completion")
    }

    const session = {
      id: sessionId,
      date: new Date().toISOString(),
      exercises: [
        {
          exerciseId: exercise.id,
          exerciseName: exercise.name,
          completedReps: completedReps,
          totalDuration: completedReps * exercise.duration,
        },
      ],
      totalDuration: Math.floor((Date.now() - sessionStartTime) / 1000),
      completed: true,
    }

    console.log("Single exercise session completed:", session)
    console.log("Recording data for completed session:", recordingData)

    setCompletedSession(session)
    setIsSessionComplete(true)
  }

  const handleFinishSession = async (sessionWithNotes: any) => {
    if (!sessionWithNotes) return

    // Save recording if available
    if (sessionRecording && sessionRecording.audioBlob && sessionRecording.audioBlob.size > 0) {
      try {
        console.log("Saving recording to storage:", {
          size: sessionRecording.audioBlob.size,
          duration: sessionRecording.duration,
          type: sessionRecording.audioBlob.type,
        })

        const recording: Recording = {
          id: `rec_${sessionId}`,
          sessionId: sessionWithNotes.id,
          date: sessionWithNotes.date,
          duration: sessionRecording.duration,
          audioBlob: sessionRecording.audioBlob,
          exercises: [exercise.name],
          exerciseIds: [exercise.id], // Track the specific exercise ID
          isFavorite: false,
          notes: sessionWithNotes.notes,
          completedReps: completedReps, // Track completed reps for this exercise
          sessionType: "single", // Mark as single exercise session
        }

        const success = await storage.saveRecording(recording)

        if (success) {
          console.log("Recording saved successfully to IndexedDB")
          toast({
            title: "Session saved",
            description: `Your practice session${sessionWithNotes.notes ? " and notes" : ""} have been saved.`,
          })
        } else {
          console.error("Failed to save recording to IndexedDB")
          toast({
            title: "Error saving recording",
            description: "Could not save your recording. Please try again.",
            variant: "destructive",
          })
        }
      } catch (error) {
        console.error("Error saving recording:", error)
        toast({
          title: "Error saving recording",
          description: "An unexpected error occurred while saving your recording.",
          variant: "destructive",
        })
      }
    } else {
      console.log("No recording to save")
      toast({
        title: "Session saved",
        description: `Your practice session${sessionWithNotes.notes ? " and notes" : ""} have been saved.`,
      })
    }

    // Save the session
    const sessions = storage.getSessions()
    storage.saveSessions([...sessions, sessionWithNotes])

    onComplete(sessionWithNotes)
  }

  const startRest = () => {
    setIsResting(true)
    restTimer.setTimer(restDuration)
    restTimer.start()
  }

  const adjustReps = (delta: number) => {
    const newTotal = Math.max(1, totalReps + delta)
    setTotalReps(newTotal)
  }

  const handleCountdownComplete = () => {
    setShowCountdown(false)
    exerciseTimer.start()
  }

  const handleCountdownCancel = () => {
    setShowCountdown(false)
  }

  const handleStartExercise = () => {
    setCountdownResetKey((prev) => prev + 1) // Force countdown reset
    setShowCountdown(true)
  }

  // Show session complete view
  if (isSessionComplete) {
    return (
      <SessionComplete
        session={completedSession}
        recording={sessionRecording}
        exercises={[exercise]}
        onFinish={handleFinishSession}
      />
    )
  }

  // Show "Add More Reps" option when all planned reps are completed
  if (showAddMoreReps) {
    return (
      <div className="max-w-[700px] mx-auto space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="outline" onClick={onExit}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to exercises
                </Button>
                <CardTitle>Single exercise practice</CardTitle>
              </div>
            </div>
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-muted-foreground">
              {completedReps} of {totalReps} repetitions completed
            </p>
          </CardHeader>
        </Card>

        <AddMoreReps exerciseName={exercise.name} onAddMoreReps={handleAddMoreReps} onComplete={completeSession} />
      </div>
    )
  }

  const formatDurationDisplay = (seconds: number) => {
    if (seconds < 60) return `${seconds} second${seconds !== 1 ? "s" : ""}`
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins} minute${mins !== 1 ? "s" : ""}${secs > 0 ? ` ${secs} second${secs !== 1 ? "s" : ""}` : ""}`
  }

  return (
    <div className="max-w-[700px] mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={onExit}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to exercises
              </Button>
              <CardTitle>Single exercise practice</CardTitle>
            </div>
          </div>
          <Progress value={progress} className="w-full" />
          <p className="text-sm text-muted-foreground">
            {completedReps} of {totalReps} repetitions completed
          </p>
        </CardHeader>
      </Card>

      {/* Recording Toggle */}
      <Card className={recordingEnabled ? "border-red-200 bg-red-50" : "border-gray-200"}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {isRecording ? (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                <span className="font-mono text-lg">{formatDuration()}</span>
              </div>
            ) : recordingEnabled ? (
              <Mic className="w-6 h-6 text-red-600" />
            ) : (
              <MicOff className="w-6 h-6 text-gray-600" />
            )}

            <div className="flex-1">
              <h3 className="font-semibold">
                {isRecording ? "Recording active" : recordingEnabled ? "Recording ready" : "Recording disabled"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {isRecording
                  ? "Your practice is being recorded"
                  : recordingEnabled
                    ? "Recording will start automatically when you begin the exercise"
                    : "Enable to automatically record your practice session"}
              </p>
            </div>

            <Button onClick={handleToggleRecording} variant={recordingEnabled ? "destructive" : "default"} size="sm">
              {recordingEnabled ? (
                <>
                  <MicOff className="w-4 h-4 mr-2" />
                  Disable recording
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 mr-2" />
                  Enable recording
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <MetronomeSettings
        tempo={tempo}
        countInBeats={countInBeats}
        onTempoChange={setTempo}
        onCountInBeatsChange={setCountInBeats}
      />

      <MetronomeControls tempo={tempo} timeSignature={4} isExerciseRunning={exerciseTimer.isRunning} />

      {isResting ? (
        <Card>
          <CardContent className="text-center py-8">
            <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-2xl font-bold mb-2">Rest time</h2>
            <div className="text-6xl font-mono font-bold mb-4">{restTimer.formatTime()}</div>
            <div className="flex gap-2 justify-center">
              <Button onClick={restTimer.start} disabled={restTimer.isRunning}>
                <Play className="w-4 h-4 mr-2" />
                Start rest
              </Button>
              <Button onClick={restTimer.pause} disabled={!restTimer.isRunning}>
                <Pause className="w-4 h-4 mr-2" />
                Pause
              </Button>
              <Button onClick={() => setIsResting(false)} variant="outline">
                Skip rest
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {exercise.name}
                  {exercise.category && <Badge variant="secondary">{exercise.category}</Badge>}
                </CardTitle>
                <p className="text-lg font-normal mt-1">
                  Repetition {currentRep} of {totalReps}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => adjustReps(-1)} disabled={totalReps <= 1}>
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="text-sm font-medium min-w-[60px] text-center">{totalReps} reps</span>
                <Button size="sm" variant="outline" onClick={() => adjustReps(1)}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
            {exercise.description && <p className="text-muted-foreground">{exercise.description}</p>}
          </CardHeader>
          <CardContent className="text-center">
            <div className="text-8xl font-mono font-bold mb-6">{exerciseTimer.formatTime()}</div>

            <div className="flex gap-2 justify-center mb-6">
              <Button
                onClick={handleStartExercise}
                disabled={exerciseTimer.isRunning || exerciseTimer.time === 0}
                size="lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Start
              </Button>
              <Button onClick={exerciseTimer.pause} disabled={!exerciseTimer.isRunning} size="lg">
                <Pause className="w-5 h-5 mr-2" />
                Pause
              </Button>
              <Button onClick={exerciseTimer.reset} variant="outline" size="lg">
                <RotateCcw className="w-5 h-5 mr-2" />
                Reset
              </Button>
              <Button onClick={handleExerciseComplete} variant="outline" size="lg">
                <SkipForward className="w-5 h-5 mr-2" />
                Complete rep
              </Button>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center gap-4 justify-center flex-wrap">
                <div>
                  <Label htmlFor="rest-duration">Rest duration (seconds)</Label>
                  <Input
                    id="rest-duration"
                    type="number"
                    min="0"
                    value={restDuration}
                    onChange={(e) => setRestDuration(Number.parseInt(e.target.value) || 30)}
                    className="w-24 text-center"
                  />
                </div>
                <Button onClick={startRest} variant="outline">
                  Start rest
                </Button>
                <Button onClick={playGuitarChord} variant="outline" size="sm">
                  🎸 Test sound
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {showCountdown && (
        <CountdownTimer
          resetKey={countdownResetKey}
          onComplete={handleCountdownComplete}
          onCancel={handleCountdownCancel}
          exerciseName={exercise.name}
          countInBeats={countInBeats}
          tempo={tempo}
        />
      )}
    </div>
  )
}
