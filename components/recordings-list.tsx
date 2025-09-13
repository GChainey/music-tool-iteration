"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RecordingPlayer } from "@/components/recording-player"
import { storage } from "@/lib/storage"
import type { Recording } from "@/types/practice"
import { Music, Heart, Calendar, RefreshCw, Scissors } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"

export function RecordingsList() {
  const [recordings, setRecordings] = useState<Recording[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadRecordings()
  }, [])

  const loadRecordings = async () => {
    try {
      setLoading(true)
      console.log("Loading recordings from IndexedDB...")
      const allRecordings = await storage.getRecordings()
      console.log(
        `Loaded ${allRecordings.length} recordings:`,
        allRecordings.map((r) => ({
          id: r.id,
          date: r.date,
          duration: r.duration,
          blobSize: r.audioBlob?.size || 0,
          hasNotes: !!r.notes,
          isClip: r.isClip,
        })),
      )

      setRecordings(allRecordings.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()))
    } catch (error) {
      console.error("Failed to load recordings:", error)
      toast({
        title: "Error loading recordings",
        description: "There was a problem loading your recordings.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleFavorite = async (id: string) => {
    const recording = recordings.find((r) => r.id === id)
    if (!recording) return

    const updated = { ...recording, isFavorite: !recording.isFavorite }
    try {
      const success = await storage.saveRecording(updated)

      if (success) {
        setRecordings((prev) => prev.map((r) => (r.id === id ? updated : r)))
      } else {
        toast({
          title: "Failed to update",
          description: "Could not update recording favorite status.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating favorite status:", error)
      toast({
        title: "Error",
        description: "There was an error updating the recording.",
        variant: "destructive",
      })
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this recording?")) return

    try {
      const success = await storage.deleteRecording(id)
      if (success) {
        setRecordings((prev) => prev.filter((r) => r.id !== id))
        toast({
          title: "Recording deleted",
          description: "The recording has been deleted successfully.",
        })
      } else {
        toast({
          title: "Failed to delete",
          description: "Could not delete the recording.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error deleting recording:", error)
      toast({
        title: "Error",
        description: "There was an error deleting the recording.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateTitle = async (id: string, title: string) => {
    const recording = recordings.find((r) => r.id === id)
    if (!recording) return

    const updated = { ...recording, title }
    try {
      const success = await storage.saveRecording(updated)

      if (success) {
        setRecordings((prev) => prev.map((r) => (r.id === id ? updated : r)))
      } else {
        toast({
          title: "Failed to update",
          description: "Could not update recording title.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating title:", error)
      toast({
        title: "Error",
        description: "There was an error updating the recording title.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateNotes = async (id: string, notes: string) => {
    const recording = recordings.find((r) => r.id === id)
    if (!recording) return

    const updated = { ...recording, notes: notes || undefined }
    try {
      const success = await storage.saveRecording(updated)

      if (success) {
        setRecordings((prev) => prev.map((r) => (r.id === id ? updated : r)))
        toast({
          title: "Notes updated",
          description: "Your session notes have been saved.",
        })
      } else {
        toast({
          title: "Failed to update",
          description: "Could not update recording notes.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error updating notes:", error)
      toast({
        title: "Error",
        description: "There was an error updating the recording notes.",
        variant: "destructive",
      })
    }
  }

  const handleSaveClip = async (parentRecording: Recording, startTime: number, endTime: number) => {
    try {
      console.log("Creating audio clip:", { startTime, endTime, duration: endTime - startTime })

      // Create audio context for processing
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const arrayBuffer = await parentRecording.audioBlob.arrayBuffer()
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)

      // Calculate sample positions
      const sampleRate = audioBuffer.sampleRate
      const startSample = Math.floor(startTime * sampleRate)
      const endSample = Math.floor(endTime * sampleRate)
      const clipLength = endSample - startSample

      // Create new audio buffer for the clip
      const clipBuffer = audioContext.createBuffer(audioBuffer.numberOfChannels, clipLength, sampleRate)

      // Copy audio data for each channel
      for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
        const originalData = audioBuffer.getChannelData(channel)
        const clipData = clipBuffer.getChannelData(channel)

        for (let i = 0; i < clipLength; i++) {
          clipData[i] = originalData[startSample + i] || 0
        }
      }

      // Convert back to blob
      const clipBlob = await audioBufferToBlob(clipBuffer)

      // Create clip recording
      const clipRecording: Recording = {
        id: `clip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        sessionId: parentRecording.sessionId,
        date: new Date().toISOString(),
        duration: endTime - startTime,
        audioBlob: clipBlob,
        exercises: parentRecording.exercises,
        isFavorite: false,
        isClip: true,
        parentRecordingId: parentRecording.id,
        startTime,
        endTime,
        notes: `Clip from ${formatTime(startTime)} to ${formatTime(endTime)} of original recording`,
      }

      // Save the clip
      const success = await storage.saveRecording(clipRecording)

      if (success) {
        setRecordings((prev) => [clipRecording, ...prev])
        console.log("Clip saved successfully")
      } else {
        throw new Error("Failed to save clip to storage")
      }
    } catch (error) {
      console.error("Error creating clip:", error)
      throw error
    }
  }

  // Helper function to convert AudioBuffer to Blob
  const audioBufferToBlob = async (audioBuffer: AudioBuffer): Promise<Blob> => {
    const numberOfChannels = audioBuffer.numberOfChannels
    const length = audioBuffer.length
    const sampleRate = audioBuffer.sampleRate

    // Create a new audio context for encoding
    const offlineContext = new OfflineAudioContext(numberOfChannels, length, sampleRate)
    const source = offlineContext.createBufferSource()
    source.buffer = audioBuffer
    source.connect(offlineContext.destination)
    source.start()

    const renderedBuffer = await offlineContext.startRendering()

    // Convert to WAV format
    const wavBlob = audioBufferToWav(renderedBuffer)
    return wavBlob
  }

  // Helper function to convert AudioBuffer to WAV Blob
  const audioBufferToWav = (audioBuffer: AudioBuffer): Blob => {
    const numberOfChannels = audioBuffer.numberOfChannels
    const length = audioBuffer.length
    const sampleRate = audioBuffer.sampleRate
    const bytesPerSample = 2 // 16-bit

    const buffer = new ArrayBuffer(44 + length * numberOfChannels * bytesPerSample)
    const view = new DataView(buffer)

    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i))
      }
    }

    writeString(0, "RIFF")
    view.setUint32(4, 36 + length * numberOfChannels * bytesPerSample, true)
    writeString(8, "WAVE")
    writeString(12, "fmt ")
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, numberOfChannels, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * numberOfChannels * bytesPerSample, true)
    view.setUint16(32, numberOfChannels * bytesPerSample, true)
    view.setUint16(34, 8 * bytesPerSample, true)
    writeString(36, "data")
    view.setUint32(40, length * numberOfChannels * bytesPerSample, true)

    // Audio data
    let offset = 44
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(channel)[i]))
        view.setInt16(offset, sample * 0x7fff, true)
        offset += 2
      }
    }

    return new Blob([buffer], { type: "audio/wav" })
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const favoriteRecordings = recordings.filter((r) => r.isFavorite)
  const clipRecordings = recordings.filter((r) => r.isClip)
  const allRecordings = recordings

  if (loading) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <RefreshCw className="w-8 h-8 mx-auto mb-4 text-muted-foreground animate-spin" />
          <p className="text-muted-foreground">Loading recordings...</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Your recordings</h3>
        <Button onClick={loadRecordings} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh recordings
        </Button>
      </div>

      {recordings.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <Music className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No recordings yet</h3>
            <p className="text-muted-foreground">
              Start a practice session and enable recording to capture your practice
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <Music className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                <div className="text-2xl font-bold">{recordings.length}</div>
                <div className="text-sm text-muted-foreground">Total recordings</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 text-center">
                <Heart className="w-8 h-8 mx-auto mb-2 text-red-600" />
                <div className="text-2xl font-bold">{favoriteRecordings.length}</div>
                <div className="text-sm text-muted-foreground">Favorites</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 text-center">
                <Scissors className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                <div className="text-2xl font-bold">{clipRecordings.length}</div>
                <div className="text-sm text-muted-foreground">Practice clips</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 text-center">
                <Calendar className="w-8 h-8 mx-auto mb-2 text-green-600" />
                <div className="text-2xl font-bold">
                  {Math.round(recordings.reduce((sum, r) => sum + r.duration, 0) / 60)}m
                </div>
                <div className="text-sm text-muted-foreground">Total duration</div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">All recordings ({allRecordings.length})</TabsTrigger>
              <TabsTrigger value="favorites">Favorites ({favoriteRecordings.length})</TabsTrigger>
              <TabsTrigger value="clips">Practice clips ({clipRecordings.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4">
              {allRecordings.map((recording) => (
                <RecordingPlayer
                  key={recording.id}
                  recording={recording}
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={handleDelete}
                  onUpdateTitle={handleUpdateTitle}
                  onUpdateNotes={handleUpdateNotes}
                  onSaveClip={handleSaveClip}
                />
              ))}
            </TabsContent>

            <TabsContent value="favorites" className="space-y-4">
              {favoriteRecordings.length > 0 ? (
                favoriteRecordings.map((recording) => (
                  <RecordingPlayer
                    key={recording.id}
                    recording={recording}
                    onToggleFavorite={handleToggleFavorite}
                    onDelete={handleDelete}
                    onUpdateTitle={handleUpdateTitle}
                    onUpdateNotes={handleUpdateNotes}
                    onSaveClip={handleSaveClip}
                  />
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-8">
                    <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">No favorite recordings yet</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="clips" className="space-y-4">
              {clipRecordings.length > 0 ? (
                clipRecordings.map((recording) => (
                  <RecordingPlayer
                    key={recording.id}
                    recording={recording}
                    onToggleFavorite={handleToggleFavorite}
                    onDelete={handleDelete}
                    onUpdateTitle={handleUpdateTitle}
                    onUpdateNotes={handleUpdateNotes}
                    onSaveClip={handleSaveClip}
                  />
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-8">
                    <Scissors className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="text-lg font-semibold mb-2">No practice clips yet</h3>
                    <p className="text-muted-foreground">
                      Select a section of any recording to create practice clips for focused improvement
                    </p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
