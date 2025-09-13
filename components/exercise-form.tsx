"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Exercise } from "@/types/practice"

interface ExerciseFormProps {
  onSave: (exercise: Omit<Exercise, "id">) => void
  onCancel: () => void
  initialData?: Exercise
}

export function ExerciseForm({ onSave, onCancel, initialData }: ExerciseFormProps) {
  const [name, setName] = useState(initialData?.name || "")
  const [minutes, setMinutes] = useState(Math.floor((initialData?.duration || 60) / 60))
  const [seconds, setSeconds] = useState((initialData?.duration || 60) % 60)
  const [reps, setReps] = useState(initialData?.reps || 1)
  const [description, setDescription] = useState(initialData?.description || "")
  const [category, setCategory] = useState(initialData?.category || "")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const totalDuration = minutes * 60 + seconds

    onSave({
      name: name.trim(),
      duration: totalDuration,
      reps,
      description: description.trim(),
      category: category.trim(),
    })
  }

  return (
    <div className="max-w-[700px] mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>{initialData ? "Edit exercise" : "Add new exercise"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Exercise name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Scales, Arpeggios, Sight reading"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="minutes">Minutes</Label>
                <Input
                  id="minutes"
                  type="number"
                  min="0"
                  value={minutes}
                  onChange={(e) => setMinutes(Number.parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="seconds">Seconds</Label>
                <Input
                  id="seconds"
                  type="number"
                  min="0"
                  max="59"
                  value={seconds}
                  onChange={(e) => setSeconds(Number.parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label htmlFor="reps">Repetitions</Label>
                <Input
                  id="reps"
                  type="number"
                  min="1"
                  value={reps}
                  onChange={(e) => setReps(Number.parseInt(e.target.value) || 1)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="category">Category (optional)</Label>
              <Input
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Technique, Theory, Repertoire"
              />
            </div>

            <div>
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes about this exercise..."
                rows={3}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit">{initialData ? "Update" : "Add"} exercise</Button>
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
