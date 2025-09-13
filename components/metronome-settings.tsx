"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAudio } from "@/hooks/use-audio"
import { Play, Settings } from "lucide-react"

interface MetronomeSettingsProps {
  tempo: number
  countInBeats: number
  onTempoChange: (tempo: number) => void
  onCountInBeatsChange: (beats: number) => void
  className?: string
}

export function MetronomeSettings({
  tempo,
  countInBeats,
  onTempoChange,
  onCountInBeatsChange,
  className = "",
}: MetronomeSettingsProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { playMetronomeClick } = useAudio()

  const handleTempoChange = (value: string) => {
    const newTempo = Number.parseInt(value) || 120
    if (newTempo >= 40 && newTempo <= 200) {
      onTempoChange(newTempo)
    }
  }

  const handleCountInChange = (value: string) => {
    const beats = Number.parseInt(value)
    onCountInBeatsChange(beats)
  }

  const testMetronome = () => {
    playMetronomeClick(true) // Play accent click
  }

  const getTempoDescription = (bpm: number) => {
    if (bpm < 60) return "Very Slow"
    if (bpm < 80) return "Slow"
    if (bpm < 100) return "Moderate"
    if (bpm < 120) return "Medium"
    if (bpm < 140) return "Fast"
    if (bpm < 160) return "Very Fast"
    return "Extremely Fast"
  }

  if (!isExpanded) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-muted-foreground" />
              <div>
                <div className="font-medium">Count-in: {tempo} BPM</div>
                <div className="text-sm text-muted-foreground">
                  {countInBeats} beats • {getTempoDescription(tempo)}
                </div>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => setIsExpanded(true)}>
              Adjust
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Metronome Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="tempo">Tempo (BPM)</Label>
            <Input
              id="tempo"
              type="number"
              min="40"
              max="200"
              value={tempo}
              onChange={(e) => handleTempoChange(e.target.value)}
              className="text-center"
            />
            <p className="text-xs text-muted-foreground mt-1">{getTempoDescription(tempo)}</p>
          </div>

          <div>
            <Label htmlFor="count-in">Count-in beats</Label>
            <Select value={countInBeats.toString()} onValueChange={handleCountInChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2">2 beats</SelectItem>
                <SelectItem value="4">4 beats</SelectItem>
                <SelectItem value="8">8 beats</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={testMetronome} variant="outline" size="sm">
            <Play className="w-4 h-4 mr-2" />
            Test click
          </Button>
          <Button onClick={() => setIsExpanded(false)} variant="outline" size="sm">
            Done
          </Button>
        </div>

        <div className="text-xs text-muted-foreground">
          The metronome will count you in before starting each exercise. The first beat will be accented.
        </div>
      </CardContent>
    </Card>
  )
}
