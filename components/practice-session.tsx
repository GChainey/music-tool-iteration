"use client"

import { useState, useEffect, useRef } from "react"
import type { Exercise } from "@/types/practice"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useTimer } from "@/hooks/use-timer"
import { Play, Pause, SkipForward, RotateCcw, Clock, Mic, MicOff } from "lucide-react"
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

interface PracticeSessionProps {
  exercises: Exercise[]
  onComplete: (session: any) => void
  onExit: () => void
}

export function PracticeSession({ exercises, onComplete, onExit }: PracticeSessionProps) {
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0)
  const [currentRep, setCurrentRep] = useState(1)
  const [isResting, setIsResting] = useState(false)
  const [restDuration, setRestDuration] = useState(30)
  const [sessionStartTime] = useState(Date.now())
  const [sessionId] = useState(`session_${Date.now()}`)
  const [completedExercises, setCompletedExercises] = useState<
    {
      exerciseId: string
      exerciseName: string
      completedReps: number
      totalDuration: number
    }[]
  >([])
  const [recordingEnabled, setRecordingEnabled] = useState(false)
  const [sessionRecording, setSessionRecording] = useState<{ audioBlob: Blob; duration: number } | null>(null)
  const [hasRecordingStarted, setHasRecordingStarted] = useState(false)
  const [isSessionComplete, setIsSessionComplete] = useState(false)
  const [completedSession, setCompletedSession] = useState<any>(null)
  const { toast } = useToast()

  const [showCountdown, setShowCountdown] = useState(false)
  const [countdownExercise, setCountdownExercise] = useState<string>("")
  const [showAddMoreReps, setShowAddMoreReps] = useState(false)
  const [countdownResetKey, setCountdownResetKey] = useState(0)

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

  const currentExercise = exercises[currentExerciseIndex]
  const exerciseTimer = useTimer(0, playGuitarChord)
  const restTimer = useTimer(0, playRestComplete)

  const totalExercises = exercises.reduce((sum, ex) => sum + ex.reps, 0)
  const completedCount = completedExercises.reduce((sum, ex) => sum + ex.completedReps, 0) + (currentRep - 1)
  const progress = (completedCount / totalExercises) * 100

  // Set timer when exercise changes
  useEffect(() => {
    if (currentExercise) {
      exerciseTimer.setTimer(currentExercise.duration)
    }
  }, [currentExerciseIndex, currentRep])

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
        description: "Recording will start automatically when you begin an exercise.",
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

    console.log("Starting recording for session...")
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
    const exerciseId = currentExercise.id
    const existingIndex = completedExercises.findIndex((ex) => ex.exerciseId === exerciseId)

    if (existingIndex >= 0) {
      const updated = [...completedExercises]
      updated[existingIndex].completedReps += 1
      updated[existingIndex].totalDuration += currentExercise.duration
      setCompletedExercises(updated)
    } else {
      setCompletedExercises((prev) => [
        ...prev,
        {
          exerciseId,
          exerciseName: currentExercise.name,
          completedReps: 1,
          totalDuration: currentExercise.duration,
        },
      ])
    }

    if (currentRep < currentExercise.reps) {
      setCurrentRep((prev) => prev + 1)
    } else {
      // Show the "Add More Reps" option instead of immediately moving to next exercise
      setShowAddMoreReps(true)
    }
  }

  const handleAddMoreReps = (additionalReps: number) => {
    // Reset the UI
    setShowAddMoreReps(false)

    // Reset the timer for the next rep
    exerciseTimer.reset()

    // Update the current exercise's total reps
    const updatedExercises = [...exercises]
    updatedExercises[currentExerciseIndex].reps += additionalReps

    // Continue with the next rep
    setCurrentRep((prev) => prev + 1)

    toast({
      title: "Repetitions added",
      description: `Added ${additionalReps} more ${additionalReps === 1 ? "repetition" : "repetitions"} to ${currentExercise.name}`,
    })
  }

  const moveToNextExercise = () => {
    // Reset the UI
    setShowAddMoreReps(false)

    if (currentExerciseIndex < exercises.length - 1) {
      setCurrentExerciseIndex((prev) => prev + 1)
      setCurrentRep(1)
    } else {
      completeSession()
    }
  }

  const completeSession = async () => {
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
      exercises: completedExercises,
      totalDuration: Math.floor((Date.now() - sessionStartTime) / 1000),
      completed: true,
    }

    console.log("Session completed:", session)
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

        // Calculate total completed reps across all exercises
        const totalCompletedReps = sessionWithNotes.exercises.reduce(
          (sum: number, ex: any) => sum + ex.completedReps,
          0,
        )

        const recording: Recording = {
          id: `rec_${sessionId}`,
          sessionId: sessionWithNotes.id,
          date: sessionWithNotes.date,
          duration: sessionRecording.duration,
          audioBlob: sessionRecording.audioBlob,
          exercises: exercises.map((ex) => ex.name),
          exerciseIds: exercises.map((ex) => ex.id), // Track exercise IDs
          isFavorite: false,
          notes: sessionWithNotes.notes,
          completedReps: totalCompletedReps, // Track total reps completed
          sessionType: "full", // Mark as full session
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

  const handleCountdownComplete = () => {
    console.log("PracticeSession: Countdown completed, hiding countdown and starting exercise timer")
    setShowCountdown(false)
    exerciseTimer.start()
  }

  const handleCountdownCancel = () => {
    console.log("PracticeSession: Countdown cancelled")
    setShowCountdown(false)
  }

  const handleStartExercise = () => {
    console.log("PracticeSession: Starting exercise, showing countdown with resetKey:", countdownResetKey + 1)
    setCountdownExercise(currentExercise.name)
    setCountdownResetKey((prev) => prev + 1) // Force countdown reset
    setShowCountdown(true)
  }

  // Show session complete view
  if (isSessionComplete) {
    return (
      <SessionComplete
        session={completedSession}
        recording={sessionRecording}
        exercises={exercises}
        onFinish={handleFinishSession}
      />
    )
  }

  if (!currentExercise) {
    return null
  }

  // Show "Add More Reps" option when all planned reps are completed
  if (showAddMoreReps) {
    return (
      <div className="max-w-[700px] mx-auto space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Practice session</CardTitle>
              <Button variant="outline" onClick={onExit}>
                Exit session
              </Button>
            </div>
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-muted-foreground">
              {completedCount} of {totalExercises} exercises completed
            </p>
          </CardHeader>
        </Card>

        <AddMoreReps
          exerciseName={currentExercise.name}
          onAddMoreReps={handleAddMoreReps}
          onComplete={moveToNextExercise}
        />
      </div>
    )
  }

  return (
    <div className="max-w-[700px] mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Practice session</CardTitle>
            <Button variant="outline" onClick={onExit}>
              Exit session
            </Button>
          </div>
          <Progress value={progress} className="w-full" />
          <p className="text-sm text-muted-foreground">
            {completedCount} of {totalExercises} exercises completed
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
                    ? "Recording will start automatically when you begin an exercise"
                    : "Enable to automatically record your practice sessions"}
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
            <CardTitle className="flex items-center justify-between">
              <span>{currentExercise.name}</span>
              <span className="text-lg font-normal">
                Rep {currentRep} of {currentExercise.reps}
              </span>
            </CardTitle>
            {currentExercise.description && <p className="text-muted-foreground">{currentExercise.description}</p>}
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
                Complete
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
          exerciseName={countdownExercise}
          countInBeats={countInBeats}
          tempo={tempo}
        />
      )}
    </div>
  )
}
