'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { Form, FormItem } from '@/components/ui/Form'
import DatePicker from '@/components/ui/DatePicker'
import Upload from '@/components/ui/Upload'
import {
    BsArrowLeft, BsSave, BsCamera, BsUpload,
    BsTrash, BsShieldCheck, BsShieldX, BsX,
} from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// ─── Validation schema ────────────────────────────────────────────────────────

const memberSchema = z.object({
    firstName:      z.string().min(1, 'First name is required'),
    middleName:     z.string().optional(),
    lastName:       z.string().min(1, 'Last name is required'),
    phonePrimary:   z.string().optional(),
    phoneSecondary: z.string().optional(),
    memberStatusId: z
        .object({ value: z.string(), label: z.string() })
        .nullable()
        .refine((v) => v !== null, { message: 'Status is required' }),
    studentBatchId: z.object({ value: z.string(), label: z.string() }).nullable().optional(),
    membershipDate: z.date().nullable().optional(),
    membershipFee:  z.string().optional(),
    notes:          z.string().optional(),
})

type MemberFormInput = z.input<typeof memberSchema>
type MemberFormValues = z.output<typeof memberSchema>

// ─── Static options ───────────────────────────────────────────────────────────

const memberStatusOptions = [
    { value: '1', label: 'Active' },
    { value: '2', label: 'Inactive' },
    { value: '3', label: 'Suspended' },
]

const studentBatchOptions = [
    { value: '1', label: '2024 — Blue (Max 5 books)' },
    { value: '2', label: '2023 — Green (Max 4 books)' },
    { value: '3', label: '2022 — Red (Max 3 books)' },
    { value: '4', label: '2021 — Yellow (Max 3 books)' },
]

// ─── Section heading ──────────────────────────────────────────────────────────

const SectionHeading = ({ title, sub }: { title: string; sub?: string }) => (
    <div className="mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
        <h6 className="font-semibold text-sm text-gray-700 dark:text-gray-300">{title}</h6>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </div>
)

// ─── Camera modal ─────────────────────────────────────────────────────────────

type CameraModalProps = {
    onCapture: (dataUrl: string) => void
    onClose: () => void
}

const CameraModal = ({ onCapture, onClose }: CameraModalProps) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const [ready, setReady] = useState(false)
    const [error, setError] = useState<string | null>(null)
    useEffect(() => {
        let cancelled = false
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
                })
                if (cancelled) {
                    stream.getTracks().forEach((t) => t.stop())
                    return
                }
                streamRef.current = stream
                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                    videoRef.current.onloadedmetadata = () => {
                        videoRef.current?.play()
                        setReady(true)
                    }
                }
            } catch {
                setError('Camera access denied. Please allow camera permission in your browser and try again.')
            }
        }
        startCamera()
        return () => {
            cancelled = true
            streamRef.current?.getTracks().forEach((t) => t.stop())
        }
    }, [])

    const stopCamera = useCallback(() => {
        streamRef.current?.getTracks().forEach((t) => t.stop())
        streamRef.current = null
    }, [])

    const handleCapture = useCallback(() => {
        if (!videoRef.current || !canvasRef.current) return
        const video = videoRef.current
        const canvas = canvasRef.current
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(video, 0, 0)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
        stopCamera()
        onCapture(dataUrl)
    }, [onCapture, stopCamera])

    const handleClose = useCallback(() => {
        stopCamera()
        onClose()
    }, [stopCamera, onClose])

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                        <BsCamera className="w-4 h-4 text-blue-600" />
                        <span className="font-semibold text-sm">Capture Face Photo</span>
                    </div>
                    <button
                        onClick={handleClose}
                        className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <BsX className="w-5 h-5" />
                    </button>
                </div>

                {/* Camera view */}
                <div className="relative bg-black" style={{ aspectRatio: '4/3' }}>
                    {error ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                            <BsShieldX className="w-12 h-12 text-red-400 mb-3" />
                            <p className="text-sm text-red-400">{error}</p>
                        </div>
                    ) : (
                        <>
                            <video
                                ref={videoRef}
                                className="w-full h-full object-cover"
                                muted
                                playsInline
                            />
                            {/* Face oval guide */}
                            {ready && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div
                                        className="border-2 border-white/80 rounded-full"
                                        style={{ width: '180px', height: '220px' }}
                                    />
                                </div>
                            )}
                            {!ready && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <p className="text-white text-sm animate-pulse">Starting camera…</p>
                                </div>
                            )}
                        </>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                </div>

                {/* Instruction */}
                {!error && (
                    <div className="px-5 py-2.5 bg-blue-50 dark:bg-blue-500/10 text-center">
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                            Centre the member&apos;s face inside the oval, then click Capture
                        </p>
                    </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 px-5 py-4">
                    <Button variant="plain" onClick={handleClose}>Cancel</Button>
                    <Button
                        variant="solid"
                        icon={<BsCamera className="w-4 h-4" />}
                        disabled={!ready || !!error}
                        onClick={handleCapture}
                    >
                        Capture
                    </Button>
                </div>
            </div>
        </div>
    )
}

// ─── Face auth card ───────────────────────────────────────────────────────────

type FaceAuthCardProps = {
    facePhoto: string | null
    onPhotoChange: (photo: string | null) => void
}

const FaceAuthCard = ({ facePhoto, onPhotoChange }: FaceAuthCardProps) => {
    const [enabled, setEnabled] = useState(false)
    const [showCamera, setShowCamera] = useState(false)

    const handleUpload = (files: File[]) => {
        if (!files[0]) return
        const reader = new FileReader()
        reader.onload = (e) => {
            const result = e.target?.result
            if (typeof result === 'string') onPhotoChange(result)
        }
        reader.readAsDataURL(files[0])
    }

    const handleToggle = () => {
        const next = !enabled
        setEnabled(next)
        if (!next) onPhotoChange(null)
    }

    return (
        <>
            {showCamera && (
                <CameraModal
                    onCapture={(dataUrl) => { onPhotoChange(dataUrl); setShowCamera(false) }}
                    onClose={() => setShowCamera(false)}
                />
            )}

            <Card>
                <SectionHeading
                    title="Face Authentication"
                    sub="Optional — member can always log in without this"
                />

                {/* Opt-in toggle */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700/30 mb-4">
                    <div className="flex items-center gap-2.5">
                        {enabled
                            ? <BsShieldCheck className="w-4 h-4 text-emerald-500" />
                            : <BsShieldX className="w-4 h-4 text-gray-400" />
                        }
                        <div>
                            <p className="text-sm font-medium leading-none">
                                {enabled ? 'Face login enabled' : 'Face login disabled'}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                {enabled
                                    ? 'Face vector will be encrypted before storage'
                                    : 'Enable to capture face for this member'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleToggle}
                        className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none ${
                            enabled ? 'bg-emerald-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                    >
                        <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                                enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                        />
                    </button>
                </div>

                {/* Photo capture area */}
                {enabled && (
                    <div className="space-y-3">
                        {facePhoto ? (
                            /* Preview */
                            <div className="relative rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-700">
                                <img
                                    src={facePhoto}
                                    alt="Captured face"
                                    className="w-full object-cover"
                                    style={{ maxHeight: '220px' }}
                                />
                                <div className="absolute bottom-2 left-2">
                                    <span className="inline-flex items-center gap-1 bg-emerald-500 text-white text-xs font-medium px-2 py-1 rounded-full">
                                        <BsShieldCheck className="w-3 h-3" />
                                        Face captured
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onPhotoChange(null)}
                                    className="absolute top-2 right-2 p-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full transition-colors"
                                    title="Remove photo"
                                >
                                    <BsTrash className="w-3 h-3" />
                                </button>
                            </div>
                        ) : (
                            /* Capture options */
                            <div className="space-y-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCamera(true)}
                                    className="w-full flex items-center justify-center gap-2 py-5 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
                                >
                                    <BsCamera className="w-5 h-5" />
                                    <span className="font-medium text-sm">Open Camera</span>
                                </button>

                                <div className="flex items-center gap-3">
                                    <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                                    <span className="text-xs text-gray-400">or upload a photo</span>
                                    <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                                </div>

                                <Upload
                                    accept="image/jpeg,image/png,image/webp"
                                    showList={false}
                                    draggable
                                    onChange={handleUpload}
                                >
                                    <div className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-600 dark:hover:border-gray-500 dark:hover:text-gray-300 transition-colors cursor-pointer">
                                        <BsUpload className="w-4 h-4" />
                                        <span className="text-sm">Click or drag photo here</span>
                                    </div>
                                </Upload>
                            </div>
                        )}

                        {/* Privacy notice */}
                        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                            <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                                <span className="font-semibold">Privacy notice:</span> The raw photo
                                is never stored. Only an encrypted face vector is saved to the
                                database. The member can opt out at any time.
                            </p>
                        </div>
                    </div>
                )}
            </Card>
        </>
    )
}

// ─── Main page ────────────────────────────────────────────────────────────────

const MemberFormPage = () => {
    const router = useRouter()
    const [saving, setSaving] = useState(false)
    const [facePhoto, setFacePhoto] = useState<string | null>(null)

    const {
        control,
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<MemberFormInput, unknown, MemberFormValues>({
        resolver: zodResolver(memberSchema),
        defaultValues: {
            firstName: '', middleName: '', lastName: '',
            phonePrimary: '', phoneSecondary: '',
            memberStatusId: null, studentBatchId: null,
            membershipDate: null, membershipFee: '', notes: '',
        },
    })

    const onSubmit = async (values: MemberFormValues) => {
        setSaving(true)
        const payload = {
            ...values,
            // base64 photo — backend extracts face vector, encrypts, discards raw image
            facePhoto: facePhoto ?? null,
        }
        console.log('Member payload:', payload)
        // TODO: replace with membersApi.create(payload)
        setTimeout(() => { setSaving(false); router.push('/members') }, 800)
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <BsArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <h3 className="font-semibold text-xl">Add New Member</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Register a new library member</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="plain" onClick={() => router.back()}>Cancel</Button>
                    <Button
                        variant="solid"
                        icon={<BsSave className="w-4 h-4" />}
                        loading={saving}
                        onClick={handleSubmit(onSubmit)}
                    >
                        Save Member
                    </Button>
                </div>
            </div>

            <Form>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                    {/* Left */}
                    <div className="lg:col-span-2 flex flex-col gap-4">
                        <Card>
                            <SectionHeading title="Personal Information" sub="Full name and contact details" />
                            <div className="grid grid-cols-1 gap-4">
                                <div className="grid grid-cols-3 gap-4">
                                    <FormItem label="First Name" invalid={!!errors.firstName} errorMessage={errors.firstName?.message}>
                                        <Input placeholder="First name" invalid={!!errors.firstName} {...register('firstName')} />
                                    </FormItem>
                                    <FormItem label="Middle Name">
                                        <Input placeholder="Middle name" {...register('middleName')} />
                                    </FormItem>
                                    <FormItem label="Last Name" invalid={!!errors.lastName} errorMessage={errors.lastName?.message}>
                                        <Input placeholder="Last name" invalid={!!errors.lastName} {...register('lastName')} />
                                    </FormItem>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <FormItem label="Primary Phone">
                                        <Input placeholder="e.g. 0771234567" {...register('phonePrimary')} />
                                    </FormItem>
                                    <FormItem label="Secondary Phone">
                                        <Input placeholder="e.g. 0112345678" {...register('phoneSecondary')} />
                                    </FormItem>
                                </div>
                            </div>
                        </Card>

                        <Card>
                            <SectionHeading title="Membership Details" sub="Status, batch year and fee" />
                            <div className="grid grid-cols-1 gap-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <FormItem label="Member Status" invalid={!!errors.memberStatusId} errorMessage={errors.memberStatusId?.message as string}>
                                        <Controller name="memberStatusId" control={control} render={({ field }) => (
                                            <Select placeholder="Select status" options={memberStatusOptions} invalid={!!errors.memberStatusId} {...field} />
                                        )} />
                                    </FormItem>
                                    <FormItem label="Student Batch" extra={<span className="text-xs text-gray-400">Sets max books allowed</span>}>
                                        <Controller name="studentBatchId" control={control} render={({ field }) => (
                                            <Select placeholder="Select batch" options={studentBatchOptions} {...field} />
                                        )} />
                                    </FormItem>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <FormItem label="Membership Date">
                                        <Controller name="membershipDate" control={control} render={({ field }) => (
                                            <DatePicker placeholder="Select date" value={field.value} onChange={(d) => field.onChange(d)} />
                                        )} />
                                    </FormItem>
                                    <FormItem label="Membership Fee (Rs)">
                                        <Input type="number" placeholder="e.g. 500" {...register('membershipFee')} />
                                    </FormItem>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Right */}
                    <div className="flex flex-col gap-4">
                        <FaceAuthCard facePhoto={facePhoto} onPhotoChange={setFacePhoto} />

                        <Card>
                            <SectionHeading title="Batch Colour Guide" />
                            <div className="space-y-2">
                                {[
                                    { bg: 'bg-blue-500',    text: 'Blue — 2024, max 5 books'   },
                                    { bg: 'bg-emerald-500', text: 'Green — 2023, max 4 books'  },
                                    { bg: 'bg-red-500',     text: 'Red — 2022, max 3 books'    },
                                    { bg: 'bg-amber-400',   text: 'Yellow — 2021, max 3 books' },
                                ].map((b) => (
                                    <div key={b.text} className="flex items-center gap-2">
                                        <span className={`w-3 h-3 rounded-full flex-shrink-0 ${b.bg}`} />
                                        <span className="text-xs text-gray-500 dark:text-gray-400">{b.text}</span>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <Card>
                            <SectionHeading title="Notes" />
                            <FormItem label="Internal Notes">
                                <Input textArea rows={4} placeholder="Any notes about this member" {...register('notes')} />
                            </FormItem>
                        </Card>
                    </div>

                </div>
            </Form>
        </div>
    )
}

export default MemberFormPage