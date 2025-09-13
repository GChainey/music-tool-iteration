"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Sparkles, Upload, Image, FileIcon } from "lucide-react"

interface PracticeRoutineInputProps {
  onGeneratePlan: (routineText: string) => void
  onGenerateFromFile: (file: File) => void
  isGenerating?: boolean
}

export function PracticeRoutineInput({ onGeneratePlan, onGenerateFromFile, isGenerating = false }: PracticeRoutineInputProps) {
  console.log('PracticeRoutineInput component initialized', { onGeneratePlan, onGenerateFromFile, isGenerating })

  const [routineText, setRoutineText] = useState("")
  const [dragActive, setDragActive] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const exampleText = `Practice Routine

* Revision from fret jam
* Lead course on fret jam
* Improvise on c pentatonic
* Scale practice
* Practice barring
* Song practice
* Write music
* Doodle
* Ear training
* Interval practice`

  const handleLoadExample = () => {
    setRoutineText(exampleText)
  }

  const handleGenerate = () => {
    if (routineText.trim()) {
      onGeneratePlan(routineText)
    }
  }

  const handleFileUpload = (file: File) => {
    console.log('handleFileUpload called with:', file.name, file.type)
    setUploadedFile(file)
    onGenerateFromFile(file)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('handleFileSelect called')
    const file = e.target.files?.[0]
    console.log('Selected file:', file)
    if (file) {
      handleFileUpload(file)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    console.log('handleDrop called')
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files[0]
    console.log('Dropped file:', file)
    if (file && (file.type.includes('pdf') || file.type.includes('image'))) {
      handleFileUpload(file)
    } else {
      console.log('File type not supported:', file?.type)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
  }

  const openFileDialog = () => {
    console.log('openFileDialog called')
    fileInputRef.current?.click()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Create Practice Plan
        </CardTitle>
        <CardDescription>
          Transform your practice notes into structured exercises from text or upload lesson materials.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="text" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="text" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Text Input
            </TabsTrigger>
            <TabsTrigger value="upload" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Upload File
            </TabsTrigger>
          </TabsList>

          <TabsContent value="text" className="space-y-4">
            <div className="relative">
              <Textarea
                placeholder="Enter your practice routine here...

Examples:
* Warm up exercises
* Scale practice
* Chord progressions
* Song practice
* Improvisation"
                value={routineText}
                onChange={(e) => setRoutineText(e.target.value)}
                className="min-h-[200px] resize-none"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              <Button
                onClick={handleLoadExample}
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
              >
                Load Example
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={!routineText.trim() || isGenerating}
                className="flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {isGenerating ? "Generating..." : "Generate Practice Plan"}
              </Button>
            </div>

            <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
              <strong>Tip:</strong> Use bullet points (*), dashes (-), or numbered lists (1.) to organize your routine.
              Each item will become an exercise with a default 2-minute duration that you can customize later.
            </div>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive
                  ? 'border-primary bg-primary/5'
                  : 'border-muted-foreground/25 hover:border-primary/50'
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileSelect}
                className="hidden"
              />

              {uploadedFile ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-center">
                    {uploadedFile.type.includes('pdf') ? (
                      <FileIcon className="w-12 h-12 text-red-500" />
                    ) : (
                      <Image className="w-12 h-12 text-blue-500" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium">{uploadedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <Button
                    onClick={openFileDialog}
                    variant="outline"
                    size="sm"
                  >
                    Choose Different File
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-center">
                    <Upload className="w-12 h-12 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-lg font-medium">Drop lesson materials here</p>
                    <p className="text-sm text-muted-foreground">
                      or{" "}
                      <button
                        onClick={openFileDialog}
                        className="text-primary hover:underline"
                      >
                        browse files
                      </button>
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Supports PDF, PNG, JPG files
                  </p>
                </div>
              )}
            </div>

            <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
              <strong>AI-Powered Extraction:</strong> Upload lesson PDFs, sheet music, or guitar tabs.
              We'll analyze the content and automatically create structured practice exercises from sections, exercises, and techniques mentioned in your materials.
            </div>

          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}