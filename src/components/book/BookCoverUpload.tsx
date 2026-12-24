'use client'

// src/components/book/BookCoverUpload.tsx
// No Ecme Dialog — uses inline fixed overlay to avoid portal/ref issues

import { useState, useRef, useEffect } from 'react'
import ReactCrop, { type Crop, centerCrop, makeAspectCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { BsCamera, BsUpload, BsXCircle, BsCheck2, BsArrowCounterclockwise } from 'react-icons/bs'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import apiOrigin from '@/utils/apiOrigin'

interface BookCoverUploadProps {
    currentUrl?: string | null
    onUploadComplete: (url: string) => void
    apiBase?: string
}

function centerAspectCrop(w: number, h: number) {
    return centerCrop(makeAspectCrop({ unit: '%', width: 90 }, 2 / 3, w, h), w, h)
}

async function getCroppedBlob(image: HTMLImageElement, crop: Crop): Promise<Blob> {
    const canvas     = document.createElement('canvas')
    const scaleX     = image.naturalWidth  / image.width
    const scaleY     = image.naturalHeight / image.height
    const pr         = window.devicePixelRatio
    const cw         = (crop.width  / 100) * image.width  * scaleX
    const ch         = (crop.height / 100) * image.height * scaleY
    const cx         = (crop.x      / 100) * image.width  * scaleX
    const cy         = (crop.y      / 100) * image.height * scaleY
    canvas.width     = cw * pr
    canvas.height    = ch * pr
    const ctx        = canvas.getContext('2d')!
    ctx.scale(pr, pr)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, cx, cy, cw, ch, 0, 0, cw, ch)
    return new Promise((res, rej) =>
        canvas.toBlob((b) => (b ? res(b) : rej(new Error('empty'))), 'image/jpeg', 0.92),
    )
}

// ── Simple fixed overlay (avoids Dialog portal issues) ────────────────────────
function Overlay({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', handler)
        return () => window.removeEventListener('keydown', handler)
    }, [onClose])

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
        >
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-md w-full p-6 flex flex-col items-center gap-4">
                {children}
            </div>
        </div>
    )
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function BookCoverUpload({
    currentUrl,
    onUploadComplete,
    apiBase = apiOrigin,
}: BookCoverUploadProps) {
    const [mode, setMode]               = useState<'idle' | 'camera' | 'crop'>('idle')
    const [srcImage, setSrcImage]       = useState<string | null>(null)
    const [crop, setCrop]               = useState<Crop>()
    // const [preview, setPreview]         = useState<string | null>(currentUrl ?? null)
    const [uploading, setUploading]     = useState(false)
    const [cameraErr, setCameraErr]     = useState<string | null>(null)

    const imgRef  = useRef<HTMLImageElement>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const videoRef  = useRef<HTMLVideoElement>(null)
    const streamRef = useRef<MediaStream | null>(null)

    const [uploadedPreview, setUploadedPreview] = useState<string | null>(null)

// Compute preview — uploaded takes priority over existing
    const preview = uploadedPreview ?? (currentUrl ? `${apiBase}${currentUrl}` : null)

    // Stop stream whenever we leave camera mode
    useEffect(() => {
        if (mode !== 'camera') {
            streamRef.current?.getTracks().forEach((t) => t.stop())
            streamRef.current = null
        }
    }, [mode])

    // ── File pick ─────────────────────────────────────────────────────────────
    const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const url = URL.createObjectURL(file)
        setSrcImage(url)
        setMode('crop')
        e.target.value = ''
    }

    // ── Camera ────────────────────────────────────────────────────────────────
    const openCamera = async () => {
        setCameraErr(null)
        setMode('camera')
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 1280 }, height: { ideal: 960 } },
            })
            streamRef.current = stream
            // video element is rendered inline (not in a portal) so ref is available
            if (videoRef.current) {
                videoRef.current.srcObject = stream
            }
        } catch {
            setCameraErr('Cannot access camera. Check browser permissions.')
        }
    }

    const captureFrame = () => {
        const video = videoRef.current
        if (!video) return
        const canvas  = document.createElement('canvas')
        canvas.width  = video.videoWidth
        canvas.height = video.videoHeight
        canvas.getContext('2d')!.drawImage(video, 0, 0)
        setSrcImage(canvas.toDataURL('image/jpeg'))
        setMode('crop')
    }

    // ── Crop ──────────────────────────────────────────────────────────────────
    const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const { width, height } = e.currentTarget
        setCrop(centerAspectCrop(width, height))
    }

    const confirmCrop = async () => {
        if (!imgRef.current || !crop) return
        setUploading(true)
        try {
            const blob = await getCroppedBlob(imgRef.current, crop)
            const form = new FormData()
            form.append('file', blob, 'cover.jpg')
            const res  = await fetch(`${apiBase}/api/upload/image?folder=covers`, { method: 'POST', body: form })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error ?? 'Upload failed')
            const fullUrl = `${apiBase}${data.url}`
            setUploadedPreview(fullUrl)
            console.log('upload response:', data)
            onUploadComplete(`${apiBase}${data.url}`) 
            setMode('idle')
            setSrcImage(null)
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Upload failed')
        } finally {
            setUploading(false)
        }
    }

    const cancel = () => { setSrcImage(null); setMode('idle') }

    // ─── Render ───────────────────────────────────────────────────────────────
    return (
        <>
            <div className="flex flex-col items-center gap-3">
                {/* Preview */}
                <div
                    className="relative w-36 rounded-lg overflow-hidden border-2 border-dashed border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                    style={{ aspectRatio: '2/3' }}
                >
                    {preview ? (
                        <>
                            <img src={preview} alt="Book cover" className="w-full h-full object-cover" />
                            <button
                                className="absolute top-1 right-1 text-white bg-black/50 rounded-full p-0.5 hover:bg-black/70 transition"
                                onClick={() => { setUploadedPreview(null); onUploadComplete('') }}
                            >
                                <BsXCircle className="w-4 h-4" />
                            </button>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2 p-3">
                            <BsUpload className="w-6 h-6" />
                            <span className="text-xs text-center">No cover image</span>
                        </div>
                    )}
                </div>

                {/* Buttons */}
                <div className="flex gap-2">
                    <Button type="button" size="sm" variant="default" icon={<BsUpload />} onClick={() => fileRef.current?.click()}>
                        Upload
                    </Button>
                    <Button type="button" size="sm" variant="default" icon={<BsCamera />} onClick={openCamera}>
                        Camera
                    </Button>
                </div>

                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />

                {/* Camera — rendered inline so videoRef works immediately */}
                {mode === 'camera' && (
                    <Overlay onClose={cancel}>
                        <h5 className="font-semibold text-gray-900 dark:text-white">Capture Book Cover</h5>
                        {cameraErr ? (
                            <p className="text-red-500 text-sm text-center">{cameraErr}</p>
                        ) : (
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="rounded-lg w-full bg-black"
                                style={{ minHeight: 200 }}
                            />
                        )}
                        <div className="flex gap-3">
                            <Button variant="default" onClick={cancel}>Cancel</Button>
                            {!cameraErr && (
                                <Button type="button" variant="solid" icon={<BsCamera />} onClick={captureFrame}>
                                    Capture
                                </Button>
                            )}
                        </div>
                    </Overlay>
                )}

                {/* Crop — also inline */}
                {mode === 'crop' && (
                    <Overlay onClose={cancel}>
                        <h5 className="font-semibold text-gray-900 dark:text-white">Crop Cover Image</h5>
                        <p className="text-sm text-gray-500">Drag to adjust — fixed 2:3 book cover ratio.</p>
                        {srcImage && (
                            <div className="w-full max-w-sm">
                                <ReactCrop crop={crop} onChange={(_, pct) => setCrop(pct)} aspect={2 / 3} minWidth={50}>
                                    <img
                                        ref={imgRef}
                                        src={srcImage}
                                        alt="Crop"
                                        onLoad={onImageLoad}
                                        className="max-w-full rounded"
                                    />
                                </ReactCrop>
                            </div>
                        )}
                        <div className="flex gap-3">
                            <Button type="button" variant="default" icon={<BsArrowCounterclockwise />} onClick={cancel}>
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="solid"
                                icon={uploading ? <Spinner size={16} /> : <BsCheck2 />}
                                loading={uploading}
                                onClick={confirmCrop}
                            >
                                {uploading ? 'Uploading…' : 'Save Cover'}
                            </Button>
                        </div>
                    </Overlay>
                )}
            </div>
        </>
    )
}