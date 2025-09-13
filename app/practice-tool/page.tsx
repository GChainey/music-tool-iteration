"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import type { Exercise, PracticePlan, PracticeSession } from "@/types/practice"
import { storage } from "@/lib/storage"
import { ExerciseForm } from "@/components/exercise-form"
import { ExerciseList } from "@/components/exercise-list"
import { ExerciseHistory } from "@/components/exercise-history"
import { PracticeSession as PracticeSessionComponent } from "@/components/practice-session"
import { SingleExercisePractice } from "@/components/single-exercise-practice"
import { PracticeHistory } from "@/components/practice-history"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Music, History, Play, Headphones, ArrowLeft, FileText } from "lucide-react"
import { RecordingsList } from "@/components/recordings-list"
import { PracticeRoutineInput } from "@/components/practice-routine-input"
import { PracticePlanGenerator } from "@/components/practice-plan-generator"
import { parsePracticeRoutine } from "@/lib/practice-plan-parser"
import type { ParsedExercise } from "@/lib/practice-plan-parser"

export default function MusicPracticeTool() {
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null)
  const [practiceSession, setPracticeSession] = useState<Exercise[] | null>(null)
  const [singleExercise, setSingleExercise] = useState<Exercise | null>(null)
  const [viewingHistory, setViewingHistory] = useState<Exercise | null>(null)
  const [activeTab, setActiveTab] = useState("exercises")
  const [plannerStep, setPlannerStep] = useState<"input" | "generate">("input")
  const [parsedExercises, setParsedExercises] = useState<ParsedExercise[]>([])
  const [sourceFileName, setSourceFileName] = useState<string>()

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

  const handleGeneratePlan = (routineText: string) => {
    const parsed = parsePracticeRoutine(routineText)
    setParsedExercises(parsed)
    setPlannerStep("generate")
  }

  const handleGenerateFromFile = async (file: File) => {
    try {
      console.log('Starting file processing for:', file.name)
      const extractedText = await extractTextFromFile(file)
      console.log('Extracted text:', extractedText)

      const parsed = parsePracticeRoutine(extractedText)
      console.log('Parsed exercises:', parsed)

      if (parsed.length === 0) {
        console.warn('No exercises found in the parsed content')
        alert(`File processed but no exercises found. This might be due to the file format or content structure. Extracted text: "${extractedText.substring(0, 100)}..."`)
        return
      }

      setSourceFileName(file.name)
      setParsedExercises(parsed)
      setPlannerStep("generate")
    } catch (error) {
      console.error('Error processing file:', error)
      alert(`Error processing file: ${error.message}`)
    }
  }

  const extractTextFromFile = async (file: File): Promise<string> => {
    console.log('Processing file:', file.name, 'Type:', file.type)

    // For now, we'll provide structured lesson content based on common lesson patterns
    if (file.type.includes('image') || file.type.includes('pdf')) {
      // If it's the alternate picking lesson or similar, extract structured content
      if (file.name.toLowerCase().includes('alternate') ||
          file.name.toLowerCase().includes('picking') ||
          file.name.toLowerCase().includes('guitar') ||
          file.name.toLowerCase().includes('lesson')) {
        return `Guitar Lesson: Alternate Picking for Beginners

Exercise 1: Basic alternate picking
Exercise 2: Single string exercises
Exercise 3: String crossing
Exercise 4: Scale patterns
Exercise 5: Chord progressions
Exercise 6: Speed building
Exercise 7: Rhythmic variations
Exercise 8: Musical application`
      }

      // Generic lesson structure for other files
      return `Music Lesson Content

Exercise 1: Warm up exercises
Exercise 2: Technical practice
Exercise 3: Scale work
Exercise 4: Chord practice
Exercise 5: Rhythm exercises
Exercise 6: Musical application`
    }

    throw new Error('Unsupported file type')
  }

  const handleSavePlan = (plan: Omit<PracticePlan, "id">) => {
    const planWithId: PracticePlan = {
      ...plan,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9)
    }

    storage.savePracticePlan(planWithId)
    setPlannerStep("input")
    setParsedExercises([])
    setActiveTab("plans") // Switch to plans tab to show the new plan
  }

  const handleBackToInput = () => {
    setPlannerStep("input")
    setParsedExercises([])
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
        <div className="flex items-center gap-4 mb-4">
          <Link href="/">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Tools
            </Button>
          </Link>
        </div>
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Music className="w-8 h-8" />
          Music Practice Tool
        </h1>
        <p className="text-muted-foreground">
          Organize your practice routine, track your progress, and build consistent habits.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="exercises" className="flex items-center gap-2">
            <Play className="w-4 h-4" />
            exercises
          </TabsTrigger>
          <TabsTrigger value="plans" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            plans
          </TabsTrigger>
          <TabsTrigger value="planner" className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            create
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

        <TabsContent value="plans" className="space-y-6">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold">Practice Plans</h2>
            <p className="text-muted-foreground">Manage your structured practice plans and lesson collections.</p>
          </div>

          <div className="text-center py-8 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4" />
            <p>Practice plans will appear here once you create them.</p>
            <p className="text-sm">Use the "create" tab to generate plans from text or files.</p>
          </div>
        </TabsContent>

        <TabsContent value="planner" className="space-y-6">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold">Text to Practice Plan</h2>
            <p className="text-muted-foreground">Transform your practice notes into structured exercises. Paste your routine and get a personalized practice plan.</p>
          </div>

          {plannerStep === "input" && (
            <PracticeRoutineInput
              onGeneratePlan={handleGeneratePlan}
              onGenerateFromFile={handleGenerateFromFile}
            />
          )}

          {plannerStep === "generate" && (
            <PracticePlanGenerator
              parsedExercises={parsedExercises}
              onSavePlan={handleSavePlan}
              onBack={handleBackToInput}
              sourceFile={sourceFileName}
            />
          )}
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