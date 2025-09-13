"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Minus, Check, RefreshCw } from "lucide-react"

interface AddMoreRepsProps {
  exerciseName: string
  onAddMoreReps: (additionalReps: number) => void
  onComplete: () => void
}

export function AddMoreReps({ exerciseName, onAddMoreReps, onComplete }: AddMoreRepsProps) {
  const [additionalReps, setAdditionalReps] = useState(1)

  const adjustReps = (delta: number) => {
    const newReps = Math.max(1, additionalReps + delta)
    setAdditionalReps(newReps)
  }

  return (
    <Card className="border-green-200 bg-green-50">
      <CardContent className="p-6">
        <div className="text-center space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-2">Exercise completed!</h2>
            <p className="text-muted-foreground">
              You've completed all repetitions of <span className="font-medium">{exerciseName}</span>
            </p>
          </div>

          <div className="bg-white rounded-lg p-4 shadow-sm">
            <h3 className="font-medium mb-3">Would you like to add more repetitions?</h3>

            <div className="flex items-center justify-center gap-4 mb-4">
              <Button size="sm" variant="outline" onClick={() => adjustReps(-1)} disabled={additionalReps <= 1}>
                <Minus className="w-4 h-4" />
              </Button>
              <div className="text-2xl font-bold min-w-[60px] text-center">{additionalReps}</div>
              <Button size="sm" variant="outline" onClick={() => adjustReps(1)}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex gap-3 justify-center">
              <Button onClick={() => onAddMoreReps(additionalReps)} className="bg-green-600 hover:bg-green-700">
                <RefreshCw className="w-4 h-4 mr-2" />
                Add {additionalReps} more {additionalReps === 1 ? "rep" : "reps"}
              </Button>
              <Button onClick={onComplete} variant="outline">
                <Check className="w-4 h-4 mr-2" />
                Complete exercise
              </Button>
            </div>
          </div>

          <p className="text-sm text-muted-foreground">Adding more repetitions will extend your practice session</p>
        </div>
      </CardContent>
    </Card>
  )
}
