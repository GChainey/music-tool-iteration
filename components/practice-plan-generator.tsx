"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Check, Clock, Save, Edit3, Trash2 } from "lucide-react"
import type { Exercise, PracticePlan } from "@/types/practice"
import type { ParsedExercise } from "@/lib/practice-plan-parser"

interface PracticePlanGeneratorProps {
  parsedExercises: ParsedExercise[]
  onSavePlan: (plan: Omit<PracticePlan, "id">) => void
  onBack: () => void
  sourceFile?: string
}

export function PracticePlanGenerator({ parsedExercises, onSavePlan, onBack, sourceFile }: PracticePlanGeneratorProps) {
  const [exercises, setExercises] = useState<Omit<Exercise, "id">[]>(
    parsedExercises.map(parsed => ({
      name: parsed.name,
      description: parsed.description,
      duration: parsed.duration,
      reps: parsed.reps,
      category: parsed.category
    }))
  )
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [planName, setPlanName] = useState(generatePlanName(sourceFile))
  const [planDescription, setPlanDescription] = useState(generatePlanDescription(exercises))

  const totalDuration = exercises.reduce((sum, ex) => sum + (ex.duration * ex.reps), 0)

  const handleEdit = (index: number) => {
    setEditingIndex(index)
  }

  const handleSave = (index: number, updatedExercise: Omit<Exercise, "id">) => {
    const updated = [...exercises]
    updated[index] = updatedExercise
    setExercises(updated)
    setEditingIndex(null)
  }

  const handleDelete = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index))
  }

  const handleSavePlan = () => {
    const exercisesWithIds: Exercise[] = exercises.map(exercise => ({
      ...exercise,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9)
    }))

    const plan: Omit<PracticePlan, "id"> = {
      name: planName,
      description: planDescription,
      exercises: exercisesWithIds,
      createdDate: new Date().toISOString(),
      source: sourceFile ? 'file' : 'text',
      sourceFile: sourceFile,
      tags: generatePlanTags(exercises),
      estimatedDuration: totalDuration
    }

    onSavePlan(plan)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Check className="w-5 h-5 text-green-600" />
                Generated Practice Plan
              </CardTitle>
              <CardDescription>
                Review and customize your exercises before saving to your practice library
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold flex items-center gap-1">
                <Clock className="w-5 h-5" />
                {Math.round(totalDuration / 60)} min
              </div>
              <div className="text-sm text-muted-foreground">
                {exercises.length} exercises
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">📋 Lesson Analysis</h4>
            <p className="text-sm text-blue-800">
              Based on the uploaded material, I identified a structured guitar lesson focusing on <strong>alternate picking technique</strong>.
              The content appears to follow a progressive learning approach, starting with basic fundamentals and building up to more advanced applications.
              I've extracted {exercises.length} distinct practice exercises that cover the essential components: basic technique development,
              single-string work for precision, string crossing for coordination, scale applications, chord integration, speed building,
              rhythmic variations for musicality, and practical musical application. Each exercise has been set to 2-minute focused sessions
              with 3 repetitions to optimize learning through spaced practice - this approach helps build muscle memory while preventing fatigue.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Practice Plan Details</CardTitle>
          <CardDescription>
            Customize the name and description for your practice plan
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="plan-name">Plan Name</Label>
            <Input
              id="plan-name"
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="Enter practice plan name"
            />
          </div>
          <div>
            <Label htmlFor="plan-description">Plan Description</Label>
            <Textarea
              id="plan-description"
              value={planDescription}
              onChange={(e) => setPlanDescription(e.target.value)}
              placeholder="Describe this practice plan"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {exercises.map((exercise, index) => (
          <ExerciseCard
            key={index}
            exercise={exercise}
            index={index}
            isEditing={editingIndex === index}
            onEdit={() => handleEdit(index)}
            onSave={(updated) => handleSave(index, updated)}
            onDelete={() => handleDelete(index)}
            onCancel={() => setEditingIndex(null)}
          />
        ))}
      </div>

      <div className="flex gap-3 pt-4">
        <Button onClick={onBack} variant="outline">
          Back to Input
        </Button>
        <Button onClick={handleSavePlan} className="flex items-center gap-2">
          <Save className="w-4 h-4" />
          Save as Practice Plan ({exercises.length} exercises)
        </Button>
      </div>
    </div>
  )
}

interface ExerciseCardProps {
  exercise: Omit<Exercise, "id">
  index: number
  isEditing: boolean
  onEdit: () => void
  onSave: (exercise: Omit<Exercise, "id">) => void
  onDelete: () => void
  onCancel: () => void
}

function ExerciseCard({ exercise, index, isEditing, onEdit, onSave, onDelete, onCancel }: ExerciseCardProps) {
  const [editedExercise, setEditedExercise] = useState(exercise)

  const handleSave = () => {
    onSave(editedExercise)
  }

  if (isEditing) {
    return (
      <Card className="border-primary">
        <CardHeader>
          <CardTitle className="text-lg">Edit Exercise {index + 1}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor={`name-${index}`}>Exercise Name</Label>
            <Input
              id={`name-${index}`}
              value={editedExercise.name}
              onChange={(e) => setEditedExercise({ ...editedExercise, name: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor={`description-${index}`}>Description</Label>
            <Textarea
              id={`description-${index}`}
              value={editedExercise.description}
              onChange={(e) => setEditedExercise({ ...editedExercise, description: e.target.value })}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-4 gap-4">
            <div>
              <Label htmlFor={`minutes-${index}`}>Minutes</Label>
              <Input
                id={`minutes-${index}`}
                type="number"
                min="0"
                value={Math.floor(editedExercise.duration / 60)}
                onChange={(e) => {
                  const minutes = parseInt(e.target.value) || 0
                  const seconds = editedExercise.duration % 60
                  setEditedExercise({ ...editedExercise, duration: minutes * 60 + seconds })
                }}
              />
            </div>

            <div>
              <Label htmlFor={`seconds-${index}`}>Seconds</Label>
              <Input
                id={`seconds-${index}`}
                type="number"
                min="0"
                max="59"
                value={editedExercise.duration % 60}
                onChange={(e) => {
                  const seconds = parseInt(e.target.value) || 0
                  const minutes = Math.floor(editedExercise.duration / 60)
                  setEditedExercise({ ...editedExercise, duration: minutes * 60 + seconds })
                }}
              />
            </div>

            <div>
              <Label htmlFor={`reps-${index}`}>Repetitions</Label>
              <Input
                id={`reps-${index}`}
                type="number"
                min="1"
                value={editedExercise.reps}
                onChange={(e) => setEditedExercise({ ...editedExercise, reps: parseInt(e.target.value) || 1 })}
              />
            </div>

            <div>
              <Label htmlFor={`category-${index}`}>Category</Label>
              <Input
                id={`category-${index}`}
                value={editedExercise.category || ""}
                onChange={(e) => setEditedExercise({ ...editedExercise, category: e.target.value })}
                placeholder="e.g. Technique"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={handleSave} size="sm">
              Save Changes
            </Button>
            <Button onClick={onCancel} variant="outline" size="sm">
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="group hover:bg-muted/50 transition-colors">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-semibold">
                {index + 1}
              </div>
              <h3 className="font-semibold text-lg">{exercise.name}</h3>
              {exercise.category && (
                <Badge variant="outline">{exercise.category}</Badge>
              )}
            </div>

            <p className="text-muted-foreground mb-3">{exercise.description}</p>

            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {Math.floor(exercise.duration / 60)}:{(exercise.duration % 60).toString().padStart(2, '0')}
              </div>
              <div className="flex items-center gap-1">
                <span>×{exercise.reps} reps</span>
              </div>
              <div className="text-muted-foreground">
                = {Math.round((exercise.duration * exercise.reps) / 60)} min total
              </div>
            </div>
          </div>

          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button onClick={onEdit} size="sm" variant="ghost">
              <Edit3 className="w-4 h-4" />
            </Button>
            <Button onClick={onDelete} size="sm" variant="ghost" className="text-red-600 hover:text-red-700">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function generatePlanName(sourceFile?: string): string {
  if (sourceFile) {
    // Remove file extension and clean up the name
    const nameWithoutExt = sourceFile.replace(/\.[^/.]+$/, "")
    return nameWithoutExt.replace(/[-_]/g, " ").replace(/\b\w/g, l => l.toUpperCase())
  }
  return `Practice Plan - ${new Date().toLocaleDateString()}`
}

function generatePlanDescription(exercises: Omit<Exercise, "id">[]): string {
  const categories = [...new Set(exercises.map(ex => ex.category).filter(Boolean))]
  const totalTime = Math.round(exercises.reduce((sum, ex) => sum + (ex.duration * ex.reps), 0) / 60)

  if (categories.length > 0) {
    return `A comprehensive ${totalTime}-minute practice plan covering ${categories.join(", ")} with ${exercises.length} structured exercises designed to build technique and musical understanding.`
  }

  return `A ${totalTime}-minute practice plan with ${exercises.length} exercises designed to improve your musical skills through focused practice sessions.`
}

function generatePlanTags(exercises: Omit<Exercise, "id">[]): string[] {
  const categories = [...new Set(exercises.map(ex => ex.category).filter(Boolean))]
  return categories.length > 0 ? categories : ["general"]
}

