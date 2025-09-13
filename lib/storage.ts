import type { Exercise, PracticePlan, PracticeSession, PracticeLog, Recording, ExerciseStats } from "@/types/practice"

const EXERCISES_KEY = "music-practice-exercises"
const PRACTICE_PLANS_KEY = "music-practice-plans"
const SESSIONS_KEY = "music-practice-sessions"
const DB_NAME = "MusicPracticeDB"
const DB_VERSION = 1
const RECORDINGS_STORE = "recordings"

// Helper function to open the database
const openDatabase = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("IndexedDB not available in this environment"))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = (event) => {
      console.error("Database error:", (event.target as IDBRequest).error)
      reject(new Error("Could not open database"))
    }

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      resolve(db)
    }

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result

      // Create object store for recordings if it doesn't exist
      if (!db.objectStoreNames.contains(RECORDINGS_STORE)) {
        db.createObjectStore(RECORDINGS_STORE, { keyPath: "id" })
        console.log("Created recordings object store")
      }
    }
  })
}

export const storage = {
  // Exercises
  getExercises(): Exercise[] {
    if (typeof window === "undefined") return []
    const stored = localStorage.getItem(EXERCISES_KEY)
    return stored ? JSON.parse(stored) : []
  },

  saveExercises(exercises: Exercise[]): void {
    if (typeof window === "undefined") return
    localStorage.setItem(EXERCISES_KEY, JSON.stringify(exercises))
  },

  // Practice Plans
  getPracticePlans(): PracticePlan[] {
    if (typeof window === "undefined") return []
    const stored = localStorage.getItem(PRACTICE_PLANS_KEY)
    return stored ? JSON.parse(stored) : []
  },

  savePracticePlans(plans: PracticePlan[]): void {
    if (typeof window === "undefined") return
    localStorage.setItem(PRACTICE_PLANS_KEY, JSON.stringify(plans))
  },

  savePracticePlan(plan: PracticePlan): void {
    const plans = this.getPracticePlans()
    const existingIndex = plans.findIndex(p => p.id === plan.id)
    if (existingIndex >= 0) {
      plans[existingIndex] = plan
    } else {
      plans.push(plan)
    }
    this.savePracticePlans(plans)
  },

  deletePracticePlan(id: string): void {
    const plans = this.getPracticePlans().filter(p => p.id !== id)
    this.savePracticePlans(plans)
  },

  // Sessions
  getSessions(): PracticeSession[] {
    if (typeof window === "undefined") return []
    const stored = localStorage.getItem(SESSIONS_KEY)
    return stored ? JSON.parse(stored) : []
  },

  saveSessions(sessions: PracticeSession[]): void {
    if (typeof window === "undefined") return
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions))
  },

  // Recordings
  async getRecordings(): Promise<Recording[]> {
    try {
      console.log("Opening IndexedDB to get recordings...")
      const db = await openDatabase()

      return new Promise((resolve, reject) => {
        if (!db.objectStoreNames.contains(RECORDINGS_STORE)) {
          console.log("Recordings store doesn't exist yet, creating it...")
          // Close the database so we can upgrade it
          db.close()

          // Reopen with a version upgrade to create the store
          const openRequest = indexedDB.open(DB_NAME, DB_VERSION + 1)

          openRequest.onupgradeneeded = (event) => {
            const upgradeDb = (event.target as IDBOpenDBRequest).result
            if (!upgradeDb.objectStoreNames.contains(RECORDINGS_STORE)) {
              upgradeDb.createObjectStore(RECORDINGS_STORE, { keyPath: "id" })
              console.log("Created recordings object store during recovery")
            }
          }

          openRequest.onsuccess = () => {
            console.log("Database upgraded and reopened")
            openRequest.result.close()
            resolve([])
          }

          openRequest.onerror = (event) => {
            console.error("Error upgrading database:", (event.target as IDBRequest).error)
            resolve([])
          }

          return
        }

        const transaction = db.transaction([RECORDINGS_STORE], "readonly")

        // Add transaction error handler
        transaction.onerror = (event) => {
          console.error("Transaction error:", (event.target as IDBRequest).error)
          reject(new Error("Transaction failed"))
        }

        const store = transaction.objectStore(RECORDINGS_STORE)
        const request = store.getAll()

        request.onsuccess = () => {
          const recordings = request.result || []
          console.log(`Retrieved ${recordings.length} recordings from IndexedDB`)

          // Validate each recording
          const validRecordings = recordings.filter((r) => {
            const isValid = r && r.audioBlob && r.audioBlob.size > 0
            if (!isValid) {
              console.warn("Found invalid recording:", r?.id)
            }
            return isValid
          })

          if (validRecordings.length !== recordings.length) {
            console.warn(`Filtered out ${recordings.length - validRecordings.length} invalid recordings`)
          }

          resolve(validRecordings)
        }

        request.onerror = (event) => {
          console.error("Error getting recordings:", (event.target as IDBRequest).error)
          reject(new Error("Failed to get recordings"))
        }
      })
    } catch (error) {
      console.error("Failed to open database:", error)
      return []
    }
  },

  async getRecordingsByExercise(exerciseId: string): Promise<Recording[]> {
    try {
      const allRecordings = await this.getRecordings()
      return allRecordings
        .filter((recording) => recording.exerciseIds && recording.exerciseIds.includes(exerciseId))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    } catch (error) {
      console.error("Failed to get recordings by exercise:", error)
      return []
    }
  },

  async saveRecording(recording: Recording): Promise<boolean> {
    try {
      if (!recording.audioBlob || recording.audioBlob.size === 0) {
        console.error("Cannot save recording: Audio blob is missing or empty")
        return false
      }

      console.log("Saving recording to IndexedDB:", {
        id: recording.id,
        duration: recording.duration,
        size: recording.audioBlob.size,
        type: recording.audioBlob.type,
        date: recording.date,
        exerciseIds: recording.exerciseIds,
        sessionType: recording.sessionType,
      })

      const db = await openDatabase()

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([RECORDINGS_STORE], "readwrite")
        const store = transaction.objectStore(RECORDINGS_STORE)

        // Add transaction error handler
        transaction.onerror = (event) => {
          console.error("Transaction error:", (event.target as IDBRequest).error)
          reject(new Error("Transaction failed"))
        }

        const request = store.put(recording)

        request.onsuccess = () => {
          console.log("Recording saved successfully to IndexedDB:", recording.id)
          resolve(true)
        }

        request.onerror = (event) => {
          console.error("Error saving recording:", (event.target as IDBRequest).error)
          reject(new Error("Failed to save recording"))
        }
      })
    } catch (error) {
      console.error("Failed to save recording:", error)
      return false
    }
  },

  async deleteRecording(id: string): Promise<boolean> {
    try {
      const db = await openDatabase()

      return new Promise((resolve, reject) => {
        const transaction = db.transaction([RECORDINGS_STORE], "readwrite")
        const store = transaction.objectStore(RECORDINGS_STORE)
        const request = store.delete(id)

        request.onsuccess = () => {
          console.log("Recording deleted successfully:", id)
          resolve(true)
        }

        request.onerror = () => {
          console.error("Error deleting recording:", request.error)
          reject(new Error("Failed to delete recording"))
        }
      })
    } catch (error) {
      console.error("Failed to delete recording:", error)
      return false
    }
  },

  // Exercise Statistics
  async getExerciseStats(exerciseId: string): Promise<ExerciseStats | null> {
    try {
      const exercises = this.getExercises()
      const exercise = exercises.find((ex) => ex.id === exerciseId)
      if (!exercise) return null

      const sessions = this.getSessions()
      const recordings = await this.getRecordingsByExercise(exerciseId)

      // Filter sessions that include this exercise
      const exerciseSessions = sessions.filter((session) =>
        session.exercises.some((ex) => ex.exerciseId === exerciseId),
      )

      // Calculate stats
      const totalSessions = exerciseSessions.length
      const totalDuration = exerciseSessions.reduce((sum, session) => {
        const exerciseData = session.exercises.find((ex) => ex.exerciseId === exerciseId)
        return sum + (exerciseData?.totalDuration || 0)
      }, 0)

      const totalReps = exerciseSessions.reduce((sum, session) => {
        const exerciseData = session.exercises.find((ex) => ex.exerciseId === exerciseId)
        return sum + (exerciseData?.completedReps || 0)
      }, 0)

      const averageSessionDuration = totalSessions > 0 ? totalDuration / totalSessions : 0
      const lastPracticed =
        exerciseSessions.length > 0
          ? exerciseSessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date
          : ""

      const favoriteRecordings = recordings.filter((r) => r.isFavorite)
      const clips = recordings.filter((r) => r.isClip)

      return {
        exerciseId,
        exerciseName: exercise.name,
        totalSessions,
        totalDuration,
        totalReps,
        averageSessionDuration,
        lastPracticed,
        recordings,
        favoriteRecordings,
        clips,
      }
    } catch (error) {
      console.error("Failed to get exercise stats:", error)
      return null
    }
  },

  async getAllExerciseStats(): Promise<ExerciseStats[]> {
    try {
      const exercises = this.getExercises()
      const stats = await Promise.all(exercises.map((exercise) => this.getExerciseStats(exercise.id)))
      return stats.filter((stat): stat is ExerciseStats => stat !== null)
    } catch (error) {
      console.error("Failed to get all exercise stats:", error)
      return []
    }
  },

  // Practice logs grouped by date
  getPracticeLogs(): PracticeLog[] {
    const sessions = this.getSessions()
    const logMap = new Map<string, PracticeLog>()

    sessions.forEach((session) => {
      const date = session.date.split("T")[0] // Get just the date part

      if (!logMap.has(date)) {
        logMap.set(date, {
          date,
          sessions: [],
          totalMinutes: 0,
        })
      }

      const log = logMap.get(date)!
      log.sessions.push(session)
      log.totalMinutes += Math.round(session.totalDuration / 60)
    })

    return Array.from(logMap.values()).sort((a, b) => b.date.localeCompare(a.date))
  },
}
