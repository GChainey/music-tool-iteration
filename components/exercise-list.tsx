"use client"

import type { Exercise } from "@/types/practice"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, Repeat, Edit, Trash2, Play, BarChart3 } from "lucide-react"

interface ExerciseListProps {
  exercises: Exercise[]
  onEdit: (exercise: Exercise) => void
  onDelete: (id: string) => void
  onStartPractice: (exercises: Exercise[]) => void
  onStartSingleExercise: (exercise: Exercise) => void
  onViewHistory: (exercise: Exercise) => void
}

export function ExerciseList({
  exercises,
  onEdit,
  onDelete,
  onStartPractice,
  onStartSingleExercise,
  onViewHistory,
}: ExerciseListProps) {
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`
  }

  const totalDuration = exercises.reduce((total, exercise) => total + exercise.duration * exercise.reps, 0)

  if (exercises.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground">No exercises yet. Add your first exercise to get started!</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Practice plan ({exercises.length} exercises)</CardTitle>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">Total time: {formatDuration(totalDuration)}</div>
            <Button onClick={() => onStartPractice(exercises)}>Start full practice session</Button>
          </div>
        </CardHeader>
      </Card>

      {exercises.map((exercise) => (
        <Card key={exercise.id}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-semibold">{exercise.name}</h3>
                  {exercise.category && <Badge variant="secondary">{exercise.category}</Badge>}
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {formatDuration(exercise.duration)}
                  </div>
                  <div className="flex items-center gap-1">
                    <Repeat className="w-4 h-4" />
                    {exercise.reps} {exercise.reps === 1 ? "rep" : "reps"}
                  </div>
                </div>

                {exercise.description && <p className="text-sm text-muted-foreground">{exercise.description}</p>}
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => onStartSingleExercise(exercise)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Play className="w-4 h-4 mr-1" />
                  Practice
                </Button>
                <Button size="sm" variant="outline" onClick={() => onViewHistory(exercise)}>
                  <BarChart3 className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => onEdit(exercise)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => onDelete(exercise.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
