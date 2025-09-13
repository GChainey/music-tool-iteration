"use client"

import { useState, useRef, useCallback } from "react"

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const recordingStartTimeRef = useRef<number>(0)

  const requestPermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
          channelCount: 1, // Mono recording for better noise reduction
        },
      })
      setHasPermission(true)
      // Stop the stream immediately after getting permission
      stream.getTracks().forEach((track) => track.stop())
      return true
    } catch (error) {
      console.error("Microphone permission denied:", error)
      setHasPermission(false)
      return false
    }
  }, [])

  const startRecording = useCallback(async () => {
    try {
      if (!hasPermission) {
        const granted = await requestPermission()
        if (!granted) return false
      }

      console.log("Starting recording with noise reduction...")

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
          channelCount: 1, // Mono for better processing
        },
      })

      streamRef.current = stream
      chunksRef.current = []
      recordingStartTimeRef.current = Date.now()

      // Apply additional noise reduction using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const source = audioContext.createMediaStreamSource(stream)

      // Create a gain node for volume control
      const gainNode = audioContext.createGain()
      gainNode.gain.value = 1.2 // Slight boost

      // Create a compressor for dynamic range control
      const compressor = audioContext.createDynamicsCompressor()
      compressor.threshold.value = -24
      compressor.knee.value = 30
      compressor.ratio.value = 12
      compressor.attack.value = 0.003
      compressor.release.value = 0.25

      // Create a high-pass filter to remove low-frequency noise
      const highPassFilter = audioContext.createBiquadFilter()
      highPassFilter.type = "highpass"
      highPassFilter.frequency.value = 80 // Remove frequencies below 80Hz

      // Connect the audio processing chain
      source.connect(highPassFilter)
      highPassFilter.connect(compressor)
      compressor.connect(gainNode)

      // Create a destination for the processed audio
      const destination = audioContext.createMediaStreamDestination()
      gainNode.connect(destination)

      // Use the processed stream for recording
      const processedStream = destination.stream

      // Try different MIME types for better compatibility
      let mimeType = "audio/webm;codecs=opus"
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/webm"
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = "audio/mp4"
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = "audio/ogg;codecs=opus"
            if (!MediaRecorder.isTypeSupported(mimeType)) {
              mimeType = "" // Let browser choose
            }
          }
        }
      }

      console.log(`Using MIME type: ${mimeType || "browser default"}`)

      const options: MediaRecorderOptions = {
        audioBitsPerSecond: 128000, // Higher quality
      }
      if (mimeType) {
        options.mimeType = mimeType
      }

      const mediaRecorder = new MediaRecorder(processedStream, options)
      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          console.log(`Received processed audio chunk: ${event.data.size} bytes, type: ${event.data.type}`)
          chunksRef.current.push(event.data)
        } else {
          console.warn("Received empty audio chunk")
        }
      }

      mediaRecorder.onerror = (event) => {
        console.error("MediaRecorder error:", event)
      }

      // Start recording with smaller intervals for better data collection
      mediaRecorder.start(250) // Collect data every 250ms
      setIsRecording(true)
      setRecordingDuration(0)

      // Start duration counter
      durationIntervalRef.current = setInterval(() => {
        const newDuration = Math.floor((Date.now() - recordingStartTimeRef.current) / 1000)
        setRecordingDuration(newDuration)
      }, 1000)

      console.log("Recording started successfully with noise reduction")
      return true
    } catch (error) {
      console.error("Failed to start recording:", error)
      return false
    }
  }, [hasPermission, requestPermission])

  const stopRecording = useCallback((): Promise<Blob | null> => {
    return new Promise((resolve) => {
      if (!mediaRecorderRef.current || !isRecording) {
        console.log("Cannot stop recording: No active recorder or not recording")
        resolve(null)
        return
      }

      console.log("Stopping recording...")

      const mediaRecorder = mediaRecorderRef.current

      // Set up the stop handler
      mediaRecorder.onstop = () => {
        console.log(`Recording stopped. Collected ${chunksRef.current.length} chunks`)

        if (chunksRef.current.length === 0) {
          console.error("No audio chunks collected during recording")
          resolve(null)
          return
        }

        // Log chunk details
        chunksRef.current.forEach((chunk, index) => {
          console.log(`Chunk ${index}: ${chunk.size} bytes, type: ${chunk.type}`)
        })

        // Create blob with explicit type
        const mimeType = mediaRecorder.mimeType || "audio/webm"
        const audioBlob = new Blob(chunksRef.current, { type: mimeType })

        console.log("Created processed audio blob:", {
          size: audioBlob.size,
          type: audioBlob.type,
          chunks: chunksRef.current.length,
          duration: recordingDuration,
        })

        if (audioBlob.size === 0) {
          console.error("Created audio blob is empty")
          resolve(null)
        } else {
          resolve(audioBlob)
        }
      }

      // Stop the media recorder
      try {
        mediaRecorder.stop()
      } catch (error) {
        console.error("Error stopping media recorder:", error)
        resolve(null)
      }

      // Clean up
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }

      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current)
        durationIntervalRef.current = null
      }

      setIsRecording(false)
      mediaRecorderRef.current = null
    })
  }, [isRecording, recordingDuration])

  const formatDuration = useCallback(
    (seconds?: number) => {
      const duration = seconds !== undefined ? seconds : recordingDuration
      const mins = Math.floor(duration / 60)
      const secs = duration % 60
      return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
    },
    [recordingDuration],
  )

  return {
    isRecording,
    recordingDuration,
    hasPermission,
    requestPermission,
    startRecording,
    stopRecording,
    formatDuration,
  }
}
