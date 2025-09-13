import type { Exercise } from "@/types/practice"

export interface ParsedExercise {
  name: string
  description: string
  duration: number // in seconds
  reps: number
  category: string
}

export function parsePracticeRoutine(text: string): ParsedExercise[] {
  console.log('Parsing text:', text)
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0)
  console.log('Lines to process:', lines)
  const exercises: ParsedExercise[] = []

  for (const line of lines) {
    console.log('Processing line:', line)

    // Skip title lines that don't look like exercises
    if (line.toLowerCase().includes('practice routine') ||
        line.toLowerCase().includes('lesson plan') ||
        line.toLowerCase().includes('guitar lesson') ||
        line.length < 3) {
      console.log('Skipping title line:', line)
      continue
    }

    // Match various exercise formats:
    // - Exercise 1: Basic alternate picking
    // - Exercise 2: Single string exercises
    // - * Exercise item
    // - 1. Numbered item
    const exerciseMatch = line.match(/^exercise\s+\d+:?\s*(.+)/i) ||
                         line.match(/^[\*\-•]\s*(.+)/) ||
                         line.match(/^\d+\.?\s*(.+)/) ||
                         line.match(/^[a-zA-Z]\.\s*(.+)/)

    if (exerciseMatch) {
      const exerciseName = exerciseMatch[1].trim()
      if (exerciseName) {
        console.log('Found exercise:', exerciseName)
        exercises.push(createExerciseFromText(exerciseName))
      }
    } else if (line && !line.includes(':') && line.length > 2 &&
               !line.toLowerCase().includes('for beginners') &&
               !line.toLowerCase().includes('lesson')) {
      // If it's not a bullet but looks like an exercise name
      console.log('Found potential exercise (no bullet):', line)
      exercises.push(createExerciseFromText(line))
    }
  }

  console.log('Final exercises:', exercises)
  return exercises
}

function createExerciseFromText(text: string): ParsedExercise {
  const cleanText = text.trim()

  // Extract duration if mentioned (in minutes, convert to seconds)
  const durationMatch = cleanText.match(/(\d+)\s*(min|minute|minutes)/i)
  const durationMinutes = durationMatch ? parseInt(durationMatch[1]) : 2 // Default 2 minutes
  const duration = durationMinutes * 60 // Convert to seconds

  // Extract reps if mentioned
  const repsMatch = cleanText.match(/(\d+)\s*(rep|reps|repetition|repetitions|time|times)/i)
  const reps = repsMatch ? parseInt(repsMatch[1]) : 3 // Default 3 reps

  // Clean the name by removing extracted info
  let name = cleanText
    .replace(/\d+\s*(min|minute|minutes)/i, '')
    .replace(/\d+\s*(rep|reps|repetition|repetitions|time|times)/i, '')
    .trim()

  // Capitalize first letter
  name = name.charAt(0).toUpperCase() + name.slice(1)

  // Generate description and category based on common practice terms
  const description = generateDescription(name.toLowerCase())
  const category = generateCategory(name.toLowerCase())

  return {
    name,
    description,
    duration,
    reps,
    category
  }
}

function generateDescription(exerciseName: string): string {
  const descriptions: Record<string, string> = {
    // Scales and technique
    'scale': 'Practice scales with proper fingering and rhythm',
    'scales': 'Practice various scales with focus on accuracy and speed',
    'pentatonic': 'Work on pentatonic scale patterns across the fretboard',
    'chromatic': 'Practice chromatic exercises for finger dexterity',

    // Chords and harmony
    'chord': 'Practice chord formations and transitions',
    'chords': 'Work on chord progressions and switching between chords',
    'barring': 'Practice barre chord technique and finger strength',
    'barre': 'Practice barre chord technique and finger strength',

    // Rhythm and timing
    'rhythm': 'Focus on rhythmic accuracy and timing',
    'metronome': 'Practice with metronome for steady timing',
    'timing': 'Work on internal timing and rhythmic precision',

    // Lead playing
    'lead': 'Practice lead guitar techniques and solos',
    'solo': 'Work on solo playing and melodic expression',
    'improvise': 'Practice improvisation and creative expression',
    'improvisation': 'Work on spontaneous musical creation',

    // Ear training
    'ear': 'Develop listening skills and musical ear',
    'interval': 'Practice identifying and playing intervals',
    'intervals': 'Work on interval recognition and application',

    // Songs and repertoire
    'song': 'Practice learning and performing songs',
    'songs': 'Work on song repertoire and performance',
    'repertoire': 'Build and maintain song repertoire',

    // Creative work
    'write': 'Focus on composition and songwriting',
    'writing': 'Work on musical composition and creativity',
    'compose': 'Practice writing original music',
    'doodle': 'Free-form playing and musical exploration',

    // Technique
    'picking': 'Practice picking technique and accuracy',
    'fingering': 'Work on proper finger placement and technique',
    'technique': 'Focus on fundamental playing techniques',

    // Warm up
    'warm': 'Gentle exercises to prepare for practice',
    'warmup': 'Prepare hands and mind for practice session',
    'revision': 'Review and reinforce previously learned material'
  }

  // Find matching description
  for (const [key, desc] of Object.entries(descriptions)) {
    if (exerciseName.includes(key)) {
      return desc
    }
  }

  // Default description
  return `Practice ${exerciseName} with focus on technique and musical expression`
}

function generateCategory(exerciseName: string): string {
  const categoryMap: Record<string, string> = {
    // Picking techniques
    'picking': 'Technique',
    'alternate': 'Technique',
    'economy': 'Technique',
    'sweep': 'Technique',
    'fingerpicking': 'Technique',

    // Scales and technique
    'scale': 'Technique',
    'scales': 'Technique',
    'pentatonic': 'Technique',
    'chromatic': 'Technique',
    'arpeggio': 'Technique',
    'fingering': 'Technique',
    'technique': 'Technique',
    'warm': 'Warm-up',
    'warmup': 'Warm-up',
    'single string': 'Technique',
    'string crossing': 'Technique',
    'string': 'Technique',

    // Chords and harmony
    'chord': 'Chords',
    'chords': 'Chords',
    'barring': 'Chords',
    'barre': 'Chords',
    'progression': 'Chords',

    // Rhythm and timing
    'rhythm': 'Rhythm',
    'rhythmic': 'Rhythm',
    'metronome': 'Rhythm',
    'timing': 'Rhythm',
    'speed': 'Technique',
    'building': 'Technique',

    // Lead playing
    'lead': 'Lead',
    'solo': 'Lead',
    'improvise': 'Improvisation',
    'improvisation': 'Improvisation',
    'jam': 'Improvisation',

    // Ear training
    'ear': 'Ear Training',
    'interval': 'Ear Training',
    'intervals': 'Ear Training',

    // Songs and repertoire
    'song': 'Repertoire',
    'songs': 'Repertoire',
    'repertoire': 'Repertoire',
    'musical': 'Repertoire',
    'application': 'Repertoire',

    // Creative work
    'write': 'Composition',
    'writing': 'Composition',
    'compose': 'Composition',
    'doodle': 'Creative',

    // Course work
    'course': 'Study',
    'lesson': 'Study',
    'revision': 'Study',
    'practice': 'General',
    'basic': 'Fundamentals',
    'beginner': 'Fundamentals'
  }

  // Find matching category
  for (const [key, category] of Object.entries(categoryMap)) {
    if (exerciseName.includes(key)) {
      return category
    }
  }

  return 'General'
}

export function convertToExercises(parsedExercises: ParsedExercise[]): Omit<Exercise, "id">[] {
  return parsedExercises.map(parsed => ({
    name: parsed.name,
    description: parsed.description,
    duration: parsed.duration,
    reps: parsed.reps,
    category: parsed.category
  }))
}