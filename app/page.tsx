"use client"

import { useState, useEffect } from "react"
import type { Exercise, PracticeSession } from "@/types/practice"
import { storage } from "@/lib/storage"
import { ExerciseForm } from "@/components/exercise-form"
import { ExerciseList } from "@/components/exercise-list"
import { ExerciseHistory } from "@/components/exercise-history"
import { PracticeSession as PracticeSessionComponent } from "@/components/practice-session"
import { SingleExercisePractice } from "@/components/single-exercise-practice"
import { PracticeHistory } from "@/components/practice-history"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Music, History, Play, Headphones } from "lucide-react"
import { RecordingsList } from "@/components/recordings-list"

export default function MusicPracticeTool() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)
  const [practiceSession, setPracticeSession] = useState<Exercise[] | null>(null)
  const [singleExercise, setSingleExercise] = useState<Exercise | null>(null)
  const [viewingHistory, setViewingHistory] = useState<Exercise | null>(null)
  const [activeTab, setActiveTab] = useState("exercises")

  useEffect(() => {
    setExercises(storage.getExercises())
  }, [])

  const handleSaveExercise = (exerciseData: Omit<Exercise, "id">) => {
    if (editingExercise) {
      const updated = exercises.map((ex) =>
        ex.id === editingExercise.id ? { ...exerciseData, id: editingExercise.id } : ex,
      )
      setExercises(updated)
      storage.saveExercises(updated)
      setEditingExercise(null)
    } else {
      const newExercise: Exercise = {
        ...exerciseData,
        id: Date.now().toString(),
      }
      const updated = [...exercises, newExercise]
      setExercises(updated)
      storage.saveExercises(updated)
    }
    setShowForm(false)
  }

  const handleDeleteExercise = (id: string) => {
    const updated = exercises.filter((ex) => ex.id !== id)
    setExercises(updated)
    storage.saveExercises(updated)
  }

  const handleEditExercise = (exercise: Exercise) => {
    setEditingExercise(exercise)
    setShowForm(true)
  }

  const handleStartPractice = (selectedExercises: Exercise[]) => {
    setPracticeSession(selectedExercises)
  }

  const handleStartSingleExercise = (exercise: Exercise) => {
    setSingleExercise(exercise)
  }

  const handleViewHistory = (exercise: Exercise) => {
    setViewingHistory(exercise)
  }

  const handleCompleteSession = (session: PracticeSession) => {
    const sessions = storage.getSessions()
    storage.saveSessions([...sessions, session])
    setPracticeSession(null)
    setSingleExercise(null)
    setActiveTab("history")
  }

  const handleExitSession = () => {
    setPracticeSession(null)
    setSingleExercise(null)
  }

  const handleBackFromHistory = () => {
    setViewingHistory(null)
  }

  // Show exercise history
  if (viewingHistory) {
    return (
      <div className="container mx-auto p-4">
        <ExerciseHistory exercise={viewingHistory} onBack={handleBackFromHistory} />
      </div>
    )
  }

  // Show single exercise practice
  if (singleExercise) {
    return (
      <div className="container mx-auto p-4">
        <SingleExercisePractice
          exercise={singleExercise}
          onComplete={handleCompleteSession}
          onExit={handleExitSession}
        />
      </div>
    )
  }

  // Show full practice session
  if (practiceSession) {
    return (
      <div className="container mx-auto p-4">
        <PracticeSessionComponent
          exercises={practiceSession}
          onComplete={handleCompleteSession}
          onExit={handleExitSession}
        />
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 max-w-[700px]">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Music className="w-8 h-8" />
          Music practice tool
        </h1>
        <p className="text-muted-foreground">
          Organize your practice routine, track your progress, and build consistent habits.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="exercises" className="flex items-center gap-2">
            <Play className="w-4 h-4" />
            exercises
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            history
          </TabsTrigger>
          <TabsTrigger value="recordings" className="flex items-center gap-2">
            <Headphones className="w-4 h-4" />
            recordings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="exercises" className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-semibold">Practice exercises</h2>
            <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add exercise
            </Button>
          </div>

          {showForm && (
            <ExerciseForm
              onSave={handleSaveExercise}
              onCancel={() => {
                setShowForm(false)
                setEditingExercise(null)
              }}
              initialData={editingExercise || undefined}
            />
          )}

          <ExerciseList
            exercises={exercises}
            onEdit={handleEditExercise}
            onDelete={handleDeleteExercise}
            onStartPractice={handleStartPractice}
            onStartSingleExercise={handleStartSingleExercise}
            onViewHistory={handleViewHistory}
          />
        </TabsContent>

        <TabsContent value="history">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold">Practice history</h2>
            <p className="text-muted-foreground">Track your progress and maintain your practice streak.</p>
          </div>
          <PracticeHistory logs={storage.getPracticeLogs()} />
        </TabsContent>

        <TabsContent value="recordings">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold">Practice recordings</h2>
            <p className="text-muted-foreground">Listen to your practice sessions and track your progress.</p>
          </div>
          <RecordingsList />
        </TabsContent>
      </Tabs>
    </div>
  )
}
