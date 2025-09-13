"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RecordingPlayer } from "@/components/recording-player"
import { storage } from "@/lib/storage"
import type { Exercise, ExerciseStats } from "@/types/practice"
import {
  Calendar,
  Clock,
  Target,
  TrendingUp,
  Music,
  Heart,
  Scissors,
  ArrowLeft,
  RefreshCw,
  BarChart3,
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

interface ExerciseHistoryProps {
  exercise: Exercise
  onBack: () => void
}

export function ExerciseHistory({ exercise, onBack }: ExerciseHistoryProps) {
  const [stats, setStats] = useState<ExerciseStats | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadExerciseStats()
  }, [exercise.id])

  const loadExerciseStats = async () => {
    try {
      setLoading(true)
      console.log("Loading stats for exercise:", exercise.id)
      const exerciseStats = await storage.getExerciseStats(exercise.id)
      console.log("Exercise stats loaded:", exerciseStats)
      setStats(exerciseStats)
    } catch (error) {
      console.error("Failed to load exercise stats:", error)
      toast({
        title: "Error loading exercise history",
        description: "There was a problem loading the exercise statistics.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleFavorite = async (id: string) => {
    if (!stats) return

    const recording = stats.recordings.find((r) => r.id === id)
    if (!recording) return

    const updated = { ...recording, isFavorite: !recording.isFavorite }
    try {
      const success = await storage.saveRecording(updated)

      if (success) {
        // Update local state
        setStats((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            recordings: prev.recordings.map((r) => (r.id === id ? updated : r)),
            favoriteRecordings: updated.isFavorite
              ? [...prev.favoriteRecordings, updated]
              : prev.favoriteRecordings.filter((r) => r.id !== id),
          }
        })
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
        // Update local state
        setStats((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            recordings: prev.recordings.filter((r) => r.id !== id),
            favoriteRecordings: prev.favoriteRecordings.filter((r) => r.id !== id),
            clips: prev.clips.filter((r) => r.id !== id),
          }
        })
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
    if (!stats) return

    const recording = stats.recordings.find((r) => r.id === id)
    if (!recording) return

    const updated = { ...recording, title }
    try {
      const success = await storage.saveRecording(updated)

      if (success) {
        setStats((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            recordings: prev.recordings.map((r) => (r.id === id ? updated : r)),
            favoriteRecordings: prev.favoriteRecordings.map((r) => (r.id === id ? updated : r)),
            clips: prev.clips.map((r) => (r.id === id ? updated : r)),
          }
        })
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
    if (!stats) return

    const recording = stats.recordings.find((r) => r.id === id)
    if (!recording) return

    const updated = { ...recording, notes: notes || undefined }
    try {
      const success = await storage.saveRecording(updated)

      if (success) {
        setStats((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            recordings: prev.recordings.map((r) => (r.id === id ? updated : r)),
            favoriteRecordings: prev.favoriteRecordings.map((r) => (r.id === id ? updated : r)),
            clips: prev.clips.map((r) => (r.id === id ? updated : r)),
          }
        })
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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`
    const mins = Math.floor(seconds / 60)
    const remainingSecs = seconds % 60
    return remainingSecs > 0 ? `${mins}m ${remainingSecs}s` : `${mins}m`
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 1) return "Today"
    if (diffDays === 2) return "Yesterday"
    if (diffDays <= 7) return `${diffDays - 1} days ago`
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <div className="max-w-[700px] mx-auto space-y-6">
        <Card>
          <CardContent className="text-center py-8">
            <RefreshCw className="w-8 h-8 mx-auto mb-4 text-muted-foreground animate-spin" />
            <p className="text-muted-foreground">Loading exercise history...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="max-w-[700px] mx-auto space-y-6">
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">Could not load exercise statistics.</p>
            <Button onClick={onBack} className="mt-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to exercises
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-[700px] mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to exercises
              </Button>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-6 h-6" />
                  {exercise.name} History
                </CardTitle>
                {exercise.category && (
                  <Badge variant="secondary" className="mt-1">
                    {exercise.category}
                  </Badge>
                )}
              </div>
            </div>
            <Button onClick={loadExerciseStats} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Target className="w-8 h-8 mx-auto mb-2 text-blue-600" />
            <div className="text-2xl font-bold">{stats.totalSessions}</div>
            <div className="text-sm text-muted-foreground">Total sessions</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <div className="text-2xl font-bold">{formatDuration(stats.totalDuration)}</div>
            <div className="text-sm text-muted-foreground">Total practice time</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 text-purple-600" />
            <div className="text-2xl font-bold">{stats.totalReps}</div>
            <div className="text-sm text-muted-foreground">Total repetitions</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2 text-orange-600" />
            <div className="text-2xl font-bold">{stats.lastPracticed ? formatDate(stats.lastPracticed) : "Never"}</div>
            <div className="text-sm text-muted-foreground">Last practiced</div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Practice insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-lg font-semibold">{formatDuration(stats.averageSessionDuration)}</div>
              <div className="text-sm text-muted-foreground">Average session duration</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold">{stats.recordings.length}</div>
              <div className="text-sm text-muted-foreground">Total recordings</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold">{stats.favoriteRecordings.length}</div>
              <div className="text-sm text-muted-foreground">Favorite recordings</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recordings */}
      {stats.recordings.length > 0 ? (
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all">All recordings ({stats.recordings.length})</TabsTrigger>
            <TabsTrigger value="favorites">Favorites ({stats.favoriteRecordings.length})</TabsTrigger>
            <TabsTrigger value="clips">Practice clips ({stats.clips.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {stats.recordings.map((recording) => (
              <RecordingPlayer
                key={recording.id}
                recording={recording}
                onToggleFavorite={handleToggleFavorite}
                onDelete={handleDelete}
                onUpdateTitle={handleUpdateTitle}
                onUpdateNotes={handleUpdateNotes}
              />
            ))}
          </TabsContent>

          <TabsContent value="favorites" className="space-y-4">
            {stats.favoriteRecordings.length > 0 ? (
              stats.favoriteRecordings.map((recording) => (
                <RecordingPlayer
                  key={recording.id}
                  recording={recording}
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={handleDelete}
                  onUpdateTitle={handleUpdateTitle}
                  onUpdateNotes={handleUpdateNotes}
                />
              ))
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <Heart className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No favorite recordings for this exercise yet</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="clips" className="space-y-4">
            {stats.clips.length > 0 ? (
              stats.clips.map((recording) => (
                <RecordingPlayer
                  key={recording.id}
                  recording={recording}
                  onToggleFavorite={handleToggleFavorite}
                  onDelete={handleDelete}
                  onUpdateTitle={handleUpdateTitle}
                  onUpdateNotes={handleUpdateNotes}
                />
              ))
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <Scissors className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No practice clips yet</h3>
                  <p className="text-muted-foreground">
                    Create clips from your recordings to focus on specific sections for improvement
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <Music className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No recordings yet</h3>
            <p className="text-muted-foreground">
              Start practicing this exercise with recording enabled to build your practice history
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
