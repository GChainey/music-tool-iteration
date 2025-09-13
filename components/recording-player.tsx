"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Play,
  Pause,
  Heart,
  HeartOff,
  Trash2,
  Edit3,
  Check,
  X,
  AlertCircle,
  BarChart3,
  FileText,
  MessageSquare,
  Scissors,
} from "lucide-react"
import type { Recording } from "@/types/practice"
import { AudioVisualizer } from "@/components/audio-visualizer"
import { useToast } from "@/components/ui/use-toast"

interface RecordingPlayerProps {
  recording: Recording
  onToggleFavorite: (id: string) => void
  onDelete: (id: string) => void
  onUpdateTitle: (id: string, title: string) => void
  onUpdateNotes: (id: string, notes: string) => void
  onSaveClip?: (recording: Recording, startTime: number, endTime: number) => void
}

export function RecordingPlayer({
  recording,
  onToggleFavorite,
  onDelete,
  onUpdateTitle,
  onUpdateNotes,
  onSaveClip,
}: RecordingPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(recording.title || "")
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [editNotes, setEditNotes] = useState(recording.notes || "")
  const [audioError, setAudioError] = useState<string | null>(null)
  const [audioReady, setAudioReady] = useState(false)
  const [showVisualizer, setShowVisualizer] = useState(false)
  const [showNotes, setShowNotes] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioUrlRef = useRef<string | null>(null)
  const { toast } = useToast()

  // Set up audio from recording blob
  useEffect(() => {
    const setupAudio = async () => {
      try {
        if (!recording.audioBlob) {
          setAudioError("No audio data available")
          return
        }

        console.log("Setting up audio for recording:", {
          id: recording.id,
          blobSize: recording.audioBlob.size,
          blobType: recording.audioBlob.type,
        })

        // Create object URL from blob
        if (audioUrlRef.current) {
          URL.revokeObjectURL(audioUrlRef.current)
        }

        audioUrlRef.current = URL.createObjectURL(recording.audioBlob)
        console.log("Created audio URL:", audioUrlRef.current)

        // Set up audio element
        if (audioRef.current) {
          audioRef.current.src = audioUrlRef.current
          audioRef.current.load() // Force reload

          // Test if audio can be played
          try {
            await audioRef.current.play()
            await audioRef.current.pause()
            audioRef.current.currentTime = 0
            setAudioReady(true)
            setAudioError(null)
            console.log("Audio setup successful")
          } catch (playError) {
            console.error("Audio play test failed:", playError)
            setAudioError("Audio format not supported or corrupted")
          }
        }
      } catch (error) {
        console.error("Error setting up audio:", error)
        setAudioError("Failed to load audio")
      }
    }

    setupAudio()

    return () => {
      // Cleanup
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current)
        audioUrlRef.current = null
      }
    }
  }, [recording.audioBlob, recording.id])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString() + " " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  }

  const handlePlayPause = async () => {
    if (!audioRef.current || !audioReady) {
      console.error("Audio not ready for playback")
      setAudioError("Audio not ready for playback")
      return
    }

    try {
      if (isPlaying) {
        console.log("Pausing audio")
        audioRef.current.pause()
      } else {
        console.log("Starting audio playback")
        await audioRef.current.play()
      }
    } catch (error) {
      console.error("Error during playback:", error)
      setAudioError("Playback failed. Try refreshing the page.")
    }
  }

  const handleSeek = (time: number) => {
    if (audioRef.current && audioReady) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  const handleSaveClip = async (startTime: number, endTime: number) => {
    if (!onSaveClip) {
      toast({
        title: "Feature not available",
        description: "Clip saving is not available in this context.",
        variant: "destructive",
      })
      return
    }

    try {
      await onSaveClip(recording, startTime, endTime)
      toast({
        title: "Clip saved",
        description: `Saved ${formatTime(endTime - startTime)} clip from ${formatTime(startTime)} to ${formatTime(endTime)}`,
      })
    } catch (error) {
      console.error("Error saving clip:", error)
      toast({
        title: "Error saving clip",
        description: "Could not save the audio clip. Please try again.",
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
    console.log("Audio playback ended")
    setIsPlaying(false)
    setCurrentTime(0)
  }

  const handleAudioError = (e: any) => {
    console.error("Audio element error:", e.target.error)
    setAudioError("Audio playback error occurred")
    setIsPlaying(false)
  }

  const handleLoadedData = () => {
    console.log("Audio data loaded successfully")
    setAudioReady(true)
    setAudioError(null)
  }

  const handleSaveTitle = () => {
    onUpdateTitle(recording.id, editTitle.trim())
    setIsEditing(false)
  }

  const handleCancelEdit = () => {
    setEditTitle(recording.title || "")
    setIsEditing(false)
  }

  const handleSaveNotes = () => {
    onUpdateNotes(recording.id, editNotes.trim())
    setIsEditingNotes(false)
  }

  const handleCancelNotesEdit = () => {
    setEditNotes(recording.notes || "")
    setIsEditingNotes(false)
  }

  const progress = recording.duration > 0 ? (currentTime / recording.duration) * 100 : 0

  const getRecordingTitle = () => {
    if (recording.isClip && recording.parentRecordingId) {
      const clipDuration =
        recording.endTime && recording.startTime
          ? formatTime(recording.endTime - recording.startTime)
          : formatTime(recording.duration)
      return recording.title || `Clip (${clipDuration})`
    }
    return recording.title || `Practice session ${recording.id.slice(-4)}`
  }

  return (
    <Card className={recording.isClip ? "border-purple-200 bg-purple-50" : ""}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            {isEditing ? (
              <div className="flex items-center gap-2">
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Recording title..."
                  className="text-lg font-semibold"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveTitle()
                    if (e.key === "Escape") handleCancelEdit()
                  }}
                />
                <Button size="sm" onClick={handleSaveTitle}>
                  <Check className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  {recording.isClip && <Scissors className="w-4 h-4 text-purple-600" />}
                  {getRecordingTitle()}
                </CardTitle>
                <Button size="sm" variant="ghost" onClick={() => setIsEditing(true)}>
                  <Edit3 className="w-4 h-4" />
                </Button>
              </div>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-muted-foreground">{formatDate(recording.date)}</span>
              <span className="text-sm text-muted-foreground">•</span>
              <span className="text-sm text-muted-foreground">{formatTime(recording.duration)}</span>
              {recording.isFavorite && <Heart className="w-4 h-4 text-red-500 fill-current" />}
              {recording.notes && <MessageSquare className="w-4 h-4 text-blue-500" />}
              {recording.isClip && (
                <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                  Clip
                </Badge>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowVisualizer(!showVisualizer)}
              disabled={!audioReady}
            >
              <BarChart3 className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowNotes(!showNotes)}>
              <FileText className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => onToggleFavorite(recording.id)}>
              {recording.isFavorite ? <HeartOff className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
            </Button>
            <Button size="sm" variant="outline" onClick={() => onDelete(recording.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1">
            {recording.exercises.map((exercise, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {exercise}
              </Badge>
            ))}
          </div>

          {showVisualizer && audioReady && (
            <AudioVisualizer
              audioBlob={recording.audioBlob}
              isPlaying={isPlaying}
              currentTime={currentTime}
              duration={recording.duration}
              onSeek={handleSeek}
              onPlayPause={handlePlayPause}
              onSaveClip={handleSaveClip}
              interactive={true}
              className="mb-4"
            />
          )}

          {showNotes && (
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <Label className="font-semibold">Session notes</Label>
                {!isEditingNotes && (
                  <Button size="sm" variant="ghost" onClick={() => setIsEditingNotes(true)}>
                    <Edit3 className="w-4 h-4" />
                  </Button>
                )}
              </div>

              {isEditingNotes ? (
                <div className="space-y-2">
                  <Textarea
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Add your thoughts about this practice session..."
                    rows={3}
                    className="resize-none"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveNotes}>
                      <Check className="w-4 h-4 mr-2" />
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleCancelNotesEdit}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  {recording.notes ? (
                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{recording.notes}</p>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No notes added yet</p>
                  )}
                </div>
              )}
            </div>
          )}

          {audioError ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <div>
                <p className="text-sm font-medium text-red-800">Audio Error</p>
                <p className="text-sm text-red-600">{audioError}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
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

              {!audioReady && <div className="text-sm text-muted-foreground">Loading audio...</div>}
            </div>
          )}

          <audio
            ref={audioRef}
            onPlay={() => {
              console.log("Audio started playing")
              setIsPlaying(true)
            }}
            onPause={() => {
              console.log("Audio paused")
              setIsPlaying(false)
            }}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
            onError={handleAudioError}
            onLoadedData={handleLoadedData}
            onCanPlay={() => {
              console.log("Audio can play")
              setAudioReady(true)
            }}
            preload="metadata"
          />
        </div>
      </CardContent>
    </Card>
  )
}
