"use client"

import type React from "react"

import { useRef, useEffect, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Play, Pause, Scissors, RotateCcw, ZoomIn, ZoomOut } from "lucide-react"

interface AudioVisualizerProps {
  audioBlob: Blob
  isPlaying: boolean
  currentTime: number
  duration: number
  className?: string
  onSeek?: (time: number) => void
  onPlayPause?: () => void
  onSaveClip?: (startTime: number, endTime: number) => void
  interactive?: boolean
}

export function AudioVisualizer({
  audioBlob,
  isPlaying,
  currentTime,
  duration,
  className = "",
  onSeek,
  onPlayPause,
  onSaveClip,
  interactive = false,
}: AudioVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const audioBufferRef = useRef<AudioBuffer | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Interactive controls
  const [selection, setSelection] = useState<{ startTime: number; endTime: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState<{ x: number; time: number } | null>(null)
  const [zoomLevel, setZoomLevel] = useState(1)
  const [viewStart, setViewStart] = useState(0) // Start time of current view
  const [isSelectionPlaying, setIsSelectionPlaying] = useState(false)

  // Initialize audio context and decode audio data
  useEffect(() => {
    const initializeAudio = async () => {
      try {
        setIsLoading(true)
        setError(null)

        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
        }

        const arrayBuffer = await audioBlob.arrayBuffer()
        const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer)
        audioBufferRef.current = audioBuffer

        console.log("Audio decoded for visualization:", {
          duration: audioBuffer.duration,
          sampleRate: audioBuffer.sampleRate,
          channels: audioBuffer.numberOfChannels,
          length: audioBuffer.length,
        })

        setIsLoading(false)
      } catch (error) {
        console.error("Error initializing audio for visualization:", error)
        setError("Failed to load audio for visualization")
        setIsLoading(false)
      }
    }

    if (audioBlob) {
      initializeAudio()
    }

    return () => {
      // Cleanup is handled by the parent component
    }
  }, [audioBlob])

  // Calculate view duration based on zoom
  const getViewDuration = useCallback(() => {
    return duration / zoomLevel
  }, [duration, zoomLevel])

  // Convert time to canvas X coordinate
  const timeToX = useCallback(
    (time: number, canvasWidth: number) => {
      const viewDuration = getViewDuration()
      const relativeTime = time - viewStart
      return (relativeTime / viewDuration) * canvasWidth
    },
    [viewStart, getViewDuration],
  )

  // Convert canvas X coordinate to time
  const xToTime = useCallback(
    (x: number, canvasWidth: number) => {
      const viewDuration = getViewDuration()
      const relativeTime = (x / canvasWidth) * viewDuration
      return viewStart + relativeTime
    },
    [viewStart, getViewDuration],
  )

  // Draw the waveform visualization
  useEffect(() => {
    const drawVisualization = () => {
      const canvas = canvasRef.current
      const audioBuffer = audioBufferRef.current

      if (!canvas || !audioBuffer || isLoading) return

      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const { width, height } = canvas
      const centerY = height / 2

      // Clear canvas
      ctx.clearRect(0, 0, width, height)

      // Get audio data from the first channel
      const channelData = audioBuffer.getChannelData(0)
      const samples = channelData.length

      // Calculate view parameters
      const viewDuration = getViewDuration()
      const viewEnd = Math.min(viewStart + viewDuration, duration)
      const startSample = Math.floor((viewStart / duration) * samples)
      const endSample = Math.floor((viewEnd / duration) * samples)
      const viewSamples = endSample - startSample
      const samplesPerPixel = Math.max(1, Math.floor(viewSamples / width))

      // Apply noise reduction to visible portion
      const visibleData = channelData.slice(startSample, endSample)
      const processedData = applyNoiseReduction(visibleData)

      // Draw background grid
      drawGrid(ctx, width, height, centerY)

      // Draw fishbone waveform
      drawFishboneWaveform(ctx, processedData, width, height, centerY, samplesPerPixel)

      // Draw selection if exists
      if (selection && interactive) {
        drawSelection(ctx, selection.startTime, selection.endTime, width, height)
      }

      // Draw progress indicator
      if (duration > 0) {
        const progressX = timeToX(currentTime, width)
        if (progressX >= 0 && progressX <= width) {
          drawProgressIndicator(ctx, progressX, height, isPlaying)
        }
      }

      // Draw frequency bands (fishbone effect)
      drawFrequencyBands(ctx, processedData, width, height, centerY, samplesPerPixel)

      // Draw time markers
      if (interactive) {
        drawTimeMarkers(ctx, width, height, viewStart, viewEnd)
      }
    }

    drawVisualization()
  }, [audioBlob, currentTime, duration, isPlaying, isLoading, selection, zoomLevel, viewStart, interactive])

  // Apply simple noise reduction
  const applyNoiseReduction = (channelData: Float32Array): Float32Array => {
    const processed = new Float32Array(channelData.length)
    const noiseThreshold = 0.02

    for (let i = 0; i < channelData.length; i++) {
      let sample = channelData[i]

      if (Math.abs(sample) < noiseThreshold) {
        sample = 0
      }

      if (i > 0 && i < channelData.length - 1) {
        sample = (channelData[i - 1] + sample + channelData[i + 1]) / 3
      }

      processed[i] = sample
    }

    return processed
  }

  const drawGrid = (ctx: CanvasRenderingContext2D, width: number, height: number, centerY: number) => {
    ctx.strokeStyle = "rgba(200, 200, 200, 0.2)"
    ctx.lineWidth = 1

    ctx.beginPath()
    ctx.moveTo(0, centerY)
    ctx.lineTo(width, centerY)
    ctx.stroke()

    const gridSpacing = width / 10
    for (let x = gridSpacing; x < width; x += gridSpacing) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
  }

  const drawFishboneWaveform = (
    ctx: CanvasRenderingContext2D,
    data: Float32Array,
    width: number,
    height: number,
    centerY: number,
    samplesPerPixel: number,
  ) => {
    ctx.strokeStyle = "#3b82f6"
    ctx.lineWidth = 1.5

    // Main waveform spine
    ctx.beginPath()
    for (let x = 0; x < width; x++) {
      const startSample = x * samplesPerPixel
      const endSample = Math.min(startSample + samplesPerPixel, data.length)

      let sum = 0
      for (let i = startSample; i < endSample; i++) {
        sum += data[i] * data[i]
      }
      const rms = Math.sqrt(sum / (endSample - startSample))
      const amplitude = rms * height * 0.4

      if (x === 0) {
        ctx.moveTo(x, centerY - amplitude)
      } else {
        ctx.lineTo(x, centerY - amplitude)
      }
    }
    ctx.stroke()

    // Mirror for bottom half
    ctx.beginPath()
    for (let x = 0; x < width; x++) {
      const startSample = x * samplesPerPixel
      const endSample = Math.min(startSample + samplesPerPixel, data.length)

      let sum = 0
      for (let i = startSample; i < endSample; i++) {
        sum += data[i] * data[i]
      }
      const rms = Math.sqrt(sum / (endSample - startSample))
      const amplitude = rms * height * 0.4

      if (x === 0) {
        ctx.moveTo(x, centerY + amplitude)
      } else {
        ctx.lineTo(x, centerY + amplitude)
      }
    }
    ctx.stroke()
  }

  const drawSelection = (
    ctx: CanvasRenderingContext2D,
    startTime: number,
    endTime: number,
    width: number,
    height: number,
  ) => {
    const startX = timeToX(startTime, width)
    const endX = timeToX(endTime, width)

    if (startX < width && endX > 0) {
      const clampedStartX = Math.max(0, startX)
      const clampedEndX = Math.min(width, endX)

      // Selection background
      ctx.fillStyle = "rgba(59, 130, 246, 0.2)"
      ctx.fillRect(clampedStartX, 0, clampedEndX - clampedStartX, height)

      // Selection borders
      ctx.strokeStyle = "#3b82f6"
      ctx.lineWidth = 2

      if (startX >= 0 && startX <= width) {
        ctx.beginPath()
        ctx.moveTo(startX, 0)
        ctx.lineTo(startX, height)
        ctx.stroke()
      }

      if (endX >= 0 && endX <= width) {
        ctx.beginPath()
        ctx.moveTo(endX, 0)
        ctx.lineTo(endX, height)
        ctx.stroke()
      }
    }
  }

  const drawFrequencyBands = (
    ctx: CanvasRenderingContext2D,
    data: Float32Array,
    width: number,
    height: number,
    centerY: number,
    samplesPerPixel: number,
  ) => {
    ctx.strokeStyle = "rgba(59, 130, 246, 0.6)"
    ctx.lineWidth = 1

    const ribSpacing = width / 20

    for (let x = 0; x < width; x += ribSpacing) {
      const startSample = x * samplesPerPixel
      const endSample = Math.min(startSample + samplesPerPixel * ribSpacing, data.length)

      let peak = 0
      for (let i = startSample; i < endSample; i++) {
        peak = Math.max(peak, Math.abs(data[i]))
      }

      const ribHeight = peak * height * 0.3

      ctx.beginPath()
      ctx.moveTo(x, centerY - ribHeight)
      ctx.lineTo(x + ribSpacing * 0.5, centerY)
      ctx.lineTo(x, centerY + ribHeight)
      ctx.stroke()

      if (x + ribSpacing < width) {
        ctx.beginPath()
        ctx.moveTo(x + ribSpacing, centerY - ribHeight)
        ctx.lineTo(x + ribSpacing * 0.5, centerY)
        ctx.lineTo(x + ribSpacing, centerY + ribHeight)
        ctx.stroke()
      }
    }
  }

  const drawProgressIndicator = (
    ctx: CanvasRenderingContext2D,
    progressX: number,
    height: number,
    isPlaying: boolean,
  ) => {
    ctx.strokeStyle = isPlaying ? "#ef4444" : "#f59e0b"
    ctx.lineWidth = 2

    ctx.beginPath()
    ctx.moveTo(progressX, 0)
    ctx.lineTo(progressX, height)
    ctx.stroke()

    ctx.fillStyle = isPlaying ? "#ef4444" : "#f59e0b"
    ctx.beginPath()
    ctx.arc(progressX, height / 2, 4, 0, 2 * Math.PI)
    ctx.fill()
  }

  const drawTimeMarkers = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    viewStart: number,
    viewEnd: number,
  ) => {
    ctx.fillStyle = "rgba(100, 100, 100, 0.7)"
    ctx.font = "10px sans-serif"

    const markerCount = 5
    for (let i = 0; i <= markerCount; i++) {
      const time = viewStart + (viewEnd - viewStart) * (i / markerCount)
      const x = (i / markerCount) * width
      const timeText = formatTime(time)

      ctx.fillText(timeText, x - 15, height - 5)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    const ms = Math.floor((seconds % 1) * 100)
    return `${mins}:${secs.toString().padStart(2, "0")}.${ms.toString().padStart(2, "0")}`
  }

  // Mouse event handlers for interactive mode
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!interactive || !canvasRef.current) return

    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = xToTime(x, canvas.width)

    setIsDragging(true)
    setDragStart({ x, time })
    setSelection({ startTime: time, endTime: time })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!interactive || !isDragging || !dragStart || !canvasRef.current) return

    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = xToTime(x, canvas.width)

    const startTime = Math.min(dragStart.time, time)
    const endTime = Math.max(dragStart.time, time)

    setSelection({ startTime, endTime })
  }

  const handleMouseUp = () => {
    if (!interactive) return
    setIsDragging(false)
    setDragStart(null)
  }

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (!interactive || !onSeek || !canvasRef.current || isDragging) return

    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const time = xToTime(x, canvas.width)

    onSeek(Math.max(0, Math.min(duration, time)))
  }

  // Control handlers
  const handlePlaySelection = () => {
    if (!selection || !onSeek || !onPlayPause) return

    onSeek(selection.startTime)
    if (!isPlaying) {
      onPlayPause()
    }
    setIsSelectionPlaying(true)
  }

  const handleSaveSelection = () => {
    if (!selection || !onSaveClip) return
    onSaveClip(selection.startTime, selection.endTime)
  }

  const handleZoomIn = () => {
    if (zoomLevel < 10) {
      const newZoomLevel = zoomLevel * 2
      const viewDuration = duration / newZoomLevel
      const centerTime = viewStart + duration / zoomLevel / 2
      const newViewStart = Math.max(0, centerTime - viewDuration / 2)

      setZoomLevel(newZoomLevel)
      setViewStart(newViewStart)
    }
  }

  const handleZoomOut = () => {
    if (zoomLevel > 1) {
      const newZoomLevel = zoomLevel / 2
      const viewDuration = duration / newZoomLevel
      const centerTime = viewStart + duration / zoomLevel / 2
      const newViewStart = Math.max(0, centerTime - viewDuration / 2)

      setZoomLevel(newZoomLevel)
      setViewStart(newViewStart)
    }
  }

  const handleResetZoom = () => {
    setZoomLevel(1)
    setViewStart(0)
    setSelection(null)
  }

  // Stop selection playback when reaching end
  useEffect(() => {
    if (isSelectionPlaying && selection && currentTime >= selection.endTime) {
      setIsSelectionPlaying(false)
      if (onPlayPause && isPlaying) {
        onPlayPause()
      }
    }
  }, [currentTime, selection, isSelectionPlaying, isPlaying, onPlayPause])

  if (error) {
    return (
      <div className={`bg-gray-100 rounded-lg p-4 text-center ${className}`}>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className={`bg-gray-100 rounded-lg p-4 text-center ${className}`}>
        <p className="text-sm text-muted-foreground">Loading waveform...</p>
      </div>
    )
  }

  return (
    <div className={`bg-gray-50 rounded-lg p-2 ${className}`}>
      <div ref={containerRef} className="relative">
        <canvas
          ref={canvasRef}
          width={800}
          height={120}
          className={`w-full h-full ${interactive ? "cursor-crosshair" : ""}`}
          style={{ maxHeight: "120px" }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleCanvasClick}
        />

        {interactive && (
          <div className="flex items-center justify-between mt-2 gap-2">
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleZoomIn} disabled={zoomLevel >= 10}>
                <ZoomIn className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleZoomOut} disabled={zoomLevel <= 1}>
                <ZoomOut className="w-4 h-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={handleResetZoom}>
                <RotateCcw className="w-4 h-4" />
              </Button>
              <span className="text-xs text-muted-foreground">Zoom: {zoomLevel}x</span>
            </div>

            {selection && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {formatTime(selection.startTime)} - {formatTime(selection.endTime)}(
                  {formatTime(selection.endTime - selection.startTime)})
                </span>
                <Button size="sm" variant="outline" onClick={handlePlaySelection}>
                  {isSelectionPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <Button size="sm" variant="outline" onClick={handleSaveSelection}>
                  <Scissors className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
