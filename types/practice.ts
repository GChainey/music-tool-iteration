export interface Exercise {
  id: string
  name: string
  duration: number // in seconds
  reps: number
  description?: string
  category?: string
}

export interface PracticePlan {
  id: string
  name: string
  description: string
  exercises: Exercise[]
  createdDate: string
  source?: 'text' | 'file' // How this plan was created
  sourceFile?: string // Original filename if created from file
  tags?: string[]
  estimatedDuration: number // Total duration in seconds
}

export interface PracticeSession {
  id: string
  date: string
  exercises: {
    exerciseId: string
    exerciseName: string
    completedReps: number
    totalDuration: number
  }[]
  totalDuration: number
  completed: boolean
  notes?: string
}

export interface PracticeLog {
  date: string
  sessions: PracticeSession[]
  totalMinutes: number
}

export interface Recording {
  id: string
  sessionId: string
  date: string
  duration: number
  audioBlob: Blob
  exercises: string[]
  exerciseIds: string[] // New: Track specific exercise IDs
  isFavorite: boolean
  title?: string
  notes?: string
  isClip?: boolean
  parentRecordingId?: string
  startTime?: number
  endTime?: number
  completedReps?: number // New: Track how many reps were completed
  sessionType?: "full" | "single" // New: Track session type
}

export interface WaveformSelection {
  startTime: number
  endTime: number
  startX: number
  endX: number
}

export interface ExerciseStats {
  exerciseId: string
  exerciseName: string
  totalSessions: number
  totalDuration: number // in seconds
  totalReps: number
  averageSessionDuration: number
  lastPracticed: string
  recordings: Recording[]
  favoriteRecordings: Recording[]
  clips: Recording[]
}
