"use client"

import type { PracticeLog } from "@/types/practice"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Target } from "lucide-react"

interface PracticeHistoryProps {
  logs: PracticeLog[]
}

export function PracticeHistory({ logs }: PracticeHistoryProps) {
  const generateActivityGrid = () => {
    const today = new Date()
    const startDate = new Date(today)
    startDate.setDate(today.getDate() - 364) // Show last 365 days

    const days = []
    const logMap = new Map(logs.map((log) => [log.date, log.totalMinutes]))

    for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0]
      const minutes = logMap.get(dateStr) || 0
      days.push({
        date: dateStr,
        minutes,
        level: getActivityLevel(minutes),
      })
    }

    return days
  }

  const getActivityLevel = (minutes: number) => {
    if (minutes === 0) return 0
    if (minutes < 15) return 1
    if (minutes < 30) return 2
    if (minutes < 60) return 3
    return 4
  }

  const getActivityColor = (level: number) => {
    const colors = [
      "bg-muted", // 0 minutes
      "bg-green-200", // < 15 minutes
      "bg-green-400", // < 30 minutes
      "bg-green-600", // < 60 minutes
      "bg-green-800", // 60+ minutes
    ]
    return colors[level]
  }

  const activityDays = generateActivityGrid()
  const totalSessions = logs.reduce((sum, log) => sum + log.sessions.length, 0)
  const totalMinutes = logs.reduce((sum, log) => sum + log.totalMinutes, 0)
  const currentStreak = calculateStreak(logs)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Target className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <div className="text-2xl font-bold">{totalSessions}</div>
            <div className="text-sm text-muted-foreground">Total sessions</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 mx-auto mb-2 text-blue-600" />
            <div className="text-2xl font-bold">{Math.round(totalMinutes / 60)}h</div>
            <div className="text-sm text-muted-foreground">Total practice time</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2 text-orange-600" />
            <div className="text-2xl font-bold">{currentStreak}</div>
            <div className="text-sm text-muted-foreground">Day streak</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Practice activity</CardTitle>
          <p className="text-sm text-muted-foreground">Your practice activity over the last year</p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div
              className="inline-grid gap-1 mb-4"
              style={{
                gridTemplateColumns: "repeat(53, minmax(12px, 1fr))",
                gridTemplateRows: "repeat(7, 12px)",
                gridAutoFlow: "column",
              }}
            >
              {activityDays.map((day, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-sm ${getActivityColor(day.level)}`}
                  title={`${day.date}: ${day.minutes} minutes`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div key={level} className={`w-3 h-3 rounded-sm ${getActivityColor(level)}`} />
            ))}
            <span>More</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {logs.slice(0, 10).map((log) => (
              <div key={log.date} className="border-b pb-4 last:border-b-0">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{new Date(log.date).toLocaleDateString()}</h3>
                  <Badge variant="secondary">{log.totalMinutes} minutes</Badge>
                </div>
                <div className="space-y-1">
                  {log.sessions.map((session, index) => (
                    <div key={index} className="text-sm text-muted-foreground">
                      <span className="font-medium">Session {index + 1}:</span>{" "}
                      {session.exercises.map((ex) => ex.exerciseName).join(", ")}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function calculateStreak(logs: PracticeLog[]): number {
  if (logs.length === 0) return 0

  const sortedLogs = logs.sort((a, b) => b.date.localeCompare(a.date))
  const today = new Date().toISOString().split("T")[0]

  let streak = 0
  const currentDate = new Date()

  for (let i = 0; i < 365; i++) {
    const dateStr = currentDate.toISOString().split("T")[0]
    const hasLog = sortedLogs.some((log) => log.date === dateStr)

    if (hasLog) {
      streak++
    } else if (dateStr !== today || i > 0) {
      break
    }

    currentDate.setDate(currentDate.getDate() - 1)
  }

  return streak
}
