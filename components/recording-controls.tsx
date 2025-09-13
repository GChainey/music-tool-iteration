"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useAudioRecorder } from "@/hooks/use-audio-recorder"
import { Mic, Square } from "lucide-react"

interface RecordingControlsProps {
  onRecordingComplete: (audioBlob: Blob, duration: number) => void
  isSessionActive: boolean
}

export function RecordingControls({ onRecordingComplete, isSessionActive }: RecordingControlsProps) {
  const [showPermissionRequest, setShowPermissionRequest] = useState(false)
  const {
    isRecording,
    recordingDuration,
    hasPermission,
    requestPermission,
    startRecording,
    stopRecording,
    formatDuration,
  } = useAudioRecorder()

  const handleStartRecording = async () => {
    if (hasPermission === null) {
      setShowPermissionRequest(true)
      return
    }

    if (hasPermission === false) {
      const granted = await requestPermission()
      if (!granted) {
        alert("Microphone permission is required to record practice sessions.")
        return
      }
    }

    const success = await startRecording()
    if (!success) {
      alert("Failed to start recording. Please check your microphone.")
    }
  }

  const handleStopRecording = async () => {
    const audioBlob = await stopRecording()
    if (audioBlob) {
      onRecordingComplete(audioBlob, recordingDuration)
    }
  }

  const handleRequestPermission = async () => {
    const granted = await requestPermission()
    setShowPermissionRequest(false)
    if (granted) {
      handleStartRecording()
    } else {
      alert("Microphone permission is required to record practice sessions.")
    }
  }

  if (showPermissionRequest) {
    return (
      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <Mic className="w-6 h-6 text-orange-600" />
            <div className="flex-1">
              <h3 className="font-semibold text-orange-900">Microphone access needed</h3>
              <p className="text-sm text-orange-700">Allow microphone access to record your practice session</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleRequestPermission} size="sm">
                Allow
              </Button>
              <Button onClick={() => setShowPermissionRequest(false)} variant="outline" size="sm">
                Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!isSessionActive) {
    return null
  }

  return (
    <Card className={isRecording ? "border-red-200 bg-red-50" : "border-gray-200"}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {isRecording ? (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="font-mono text-lg">{formatDuration()}</span>
            </div>
          ) : (
            <Mic className="w-6 h-6 text-gray-600" />
          )}

          <div className="flex-1">
            <h3 className="font-semibold">{isRecording ? "Recording in progress" : "Record practice session"}</h3>
            <p className="text-sm text-muted-foreground">
              {isRecording ? "Your practice session is being recorded" : "Capture your practice to review later"}
            </p>
          </div>

          <div className="flex gap-2">
            {isRecording ? (
              <Button onClick={handleStopRecording} variant="destructive" size="sm">
                <Square className="w-4 h-4 mr-2" />
                Stop
              </Button>
            ) : (
              <Button onClick={handleStartRecording} size="sm">
                <Mic className="w-4 h-4 mr-2" />
                Start recording
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
