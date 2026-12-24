'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import { Form, FormItem } from '@/components/ui/Form'
import DatePicker from '@/components/ui/DatePicker'
import {
    BsArrowLeft, BsSave, BsUpcScan, BsBook,
    BsExclamationTriangle, BsCheckCircle, BsCalendar,
    BsCamera, BsPersonBadge, BsSearch, BsX,
    BsShieldCheck,
} from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// ─── Mock config — loaded from master data API in real app ────────────────────
// GET /master-data/loan-settings → { defaultLoanPeriodDays, fineRatePerDay, maxRenewals }

const DEFAULT_LOAN_PERIOD_DAYS = 14  // from tblLoanSettings.default_loan_period_days

// ─── Mock closed days from tblClose_day ───────────────────────────────────────

const CLOSED_DAYS = ['2026-05-01', '2026-04-13', '2026-04-14']

// ─── Due date calculator — skips closed days ──────────────────────────────────

const calculateDueDate = (fromDate: Date, days: number): Date => {
    const date = new Date(fromDate)
    let added = 0
    while (added < days) {
        date.setDate(date.getDate() + 1)
        const dateStr = date.toISOString().split('T')[0]
        if (!CLOSED_DAYS.includes(dateStr)) added++
    }
    return date
}

// Pre-calculate due date from today on page load
const DEFAULT_DUE_DATE = calculateDueDate(new Date(), DEFAULT_LOAN_PERIOD_DAYS)

// ─── Schema ───────────────────────────────────────────────────────────────────

const loanSchema = z.object({
    barcode:    z.string().min(1, 'Barcode is required'),
    entranceId: z.object({ value: z.string(), label: z.string() }).nullable()
                  .refine((v) => v !== null, { message: 'Member is required' }),
    dueDate:    z.date().nullable().refine((v) => v !== null, { message: 'Due date is required' }),
    notes:      z.string().optional(),
})

type LoanFormInput = z.input<typeof loanSchema>
type LoanFormValues = z.output<typeof loanSchema>

// ─── Mock book copies ─────────────────────────────────────────────────────────

type BookCopyResult = {
    bookCopiesId: string
    barcodeId: string
    bookTitle: string
    authors: string
    isbn: string
    bookType: string
    shelfLocation: string
    condition: string
    status: 'Available' | 'Issued' | 'Damaged'
}

const mockBookLookup: Record<string, BookCopyResult> = {
    'BC001': { bookCopiesId:'1', barcodeId:'BC001', bookTitle:"Harry Potter & the Sorcerer's Stone", authors:'J.K. Rowling',     isbn:'9780439708180', bookType:'Fiction',     shelfLocation:'A-12', condition:'Good', status:'Available' },
    'BC002': { bookCopiesId:'2', barcodeId:'BC002', bookTitle:'Clean Code',                          authors:'Robert C. Martin', isbn:'9780132350884', bookType:'Non-Fiction', shelfLocation:'B-05', condition:'Good', status:'Issued'    },
    'BC003': { bookCopiesId:'3', barcodeId:'BC003', bookTitle:'Atomic Habits',                       authors:'James Clear',      isbn:'9780735211292', bookType:'Non-Fiction', shelfLocation:'C-08', condition:'Good', status:'Available' },
    'BC004': { bookCopiesId:'4', barcodeId:'BC004', bookTitle:'The Alchemist',                       authors:'Paulo Coelho',     isbn:'9780062315007', bookType:'Fiction',     shelfLocation:'A-20', condition:'Fair', status:'Available' },
}

// ─── Mock members ─────────────────────────────────────────────────────────────

type MemberResult = {
    entranceId: string
    memberNumber: string
    name: string
    phone: string
    status: string
    maxBooks: number
    currentLoans: number
    schoolYear: number
    colour: string
    hasFaceId: boolean
}

const mockMembers: MemberResult[] = [
    { entranceId:'1', memberNumber:'MEM-2024-001', name:'Ashan Perera',  phone:'0771234567', status:'Active',    maxBooks:5, currentLoans:1, schoolYear:2024, colour:'Blue',  hasFaceId:true  },
    { entranceId:'2', memberNumber:'MEM-2024-002', name:'Nimasha R.',    phone:'0779876543', status:'Active',    maxBooks:4, currentLoans:2, schoolYear:2023, colour:'Green', hasFaceId:false },
    { entranceId:'3', memberNumber:'MEM-2023-001', name:'Dilshan K.',    phone:'0761122334', status:'Active',    maxBooks:4, currentLoans:1, schoolYear:2023, colour:'Green', hasFaceId:true  },
    { entranceId:'4', memberNumber:'MEM-2022-001', name:'Sanduni M.',    phone:'0754455667', status:'Suspended', maxBooks:3, currentLoans:0, schoolYear:2022, colour:'Red',   hasFaceId:false },
    { entranceId:'5', memberNumber:'MEM-2024-003', name:'Kasun A.',      phone:'0776677889', status:'Active',    maxBooks:5, currentLoans:3, schoolYear:2024, colour:'Blue',  hasFaceId:true  },
]

const colourDot: Record<string, string> = {
    Blue:'bg-blue-500', Green:'bg-emerald-500', Red:'bg-red-500', Yellow:'bg-amber-400',
}

// ─── Section heading ──────────────────────────────────────────────────────────

const SectionHeading = ({ title, sub }: { title: string; sub?: string }) => (
    <div className="mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
        <h6 className="font-semibold text-sm text-gray-700 dark:text-gray-300">{title}</h6>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
)

// ─── Book info card ───────────────────────────────────────────────────────────

const BookInfoCard = ({ book }: { book: BookCopyResult }) => (
    <div className={`rounded-xl p-4 border mt-3 ${
        book.status === 'Available'
            ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20'
            : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'
    }`}>
        <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                book.status === 'Available' ? 'bg-emerald-100 dark:bg-emerald-500/20' : 'bg-red-100 dark:bg-red-500/20'
            }`}>
                <BsBook className={`w-4 h-4 ${book.status === 'Available' ? 'text-emerald-600' : 'text-red-600'}`} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{book.bookTitle}</p>
                <p className="text-xs text-gray-500 mt-0.5">{book.authors}</p>
                <div className="flex flex-wrap gap-3 mt-2">
                    <span className="text-xs text-gray-500">ISBN: <span className="font-mono">{book.isbn}</span></span>
                    <span className="text-xs text-gray-500">Shelf: <span className="font-medium">{book.shelfLocation}</span></span>
                    <span className="text-xs text-gray-500">Condition: <span className="font-medium">{book.condition}</span></span>
                </div>
            </div>
            <span className={`flex-shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                book.status === 'Available'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
            }`}>{book.status}</span>
        </div>
    </div>
)

// ─── Member info card ─────────────────────────────────────────────────────────

const MemberInfoCard = ({ member }: { member: MemberResult }) => {
    const remaining = member.maxBooks - member.currentLoans
    const canBorrow = member.status === 'Active' && remaining > 0
    return (
        <div className={`rounded-xl p-4 border ${
            canBorrow
                ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/20'
                : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'
        }`}>
            <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                        {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </span>
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{member.name}</p>
                        {member.hasFaceId && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                                <BsShieldCheck className="w-3 h-3" /> Face ID
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{member.memberNumber}</p>
                    <div className="flex flex-wrap gap-3 mt-2">
                        <div className="flex items-center gap-1.5">
                            <span className={`w-2.5 h-2.5 rounded-full ${colourDot[member.colour] ?? 'bg-gray-400'}`} />
                            <span className="text-xs text-gray-500">{member.schoolYear} batch</span>
                        </div>
                        <span className="text-xs text-gray-500">
                            Loans: <span className="font-medium">{member.currentLoans}/{member.maxBooks}</span>
                        </span>
                        <span className={`text-xs font-medium ${remaining > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {remaining > 0 ? `${remaining} slot${remaining !== 1 ? 's' : ''} available` : 'No slots available'}
                        </span>
                    </div>
                </div>
            </div>
            {!canBorrow && (
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-red-200 dark:border-red-500/20">
                    <BsExclamationTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                    <p className="text-xs text-red-600 dark:text-red-400">
                        {member.status !== 'Active'
                            ? 'Member is not active — cannot issue loans'
                            : 'Member has reached their maximum book limit'}
                    </p>
                </div>
            )}
        </div>
    )
}

// ─── Face scan modal ──────────────────────────────────────────────────────────

const FaceScanModal = ({ onFound, onClose }: { onFound: (m: MemberResult) => void; onClose: () => void }) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const [ready, setReady] = useState(false)
    const [scanning, setScanning] = useState(false)
    const [error, setError] = useState<string | null>(null)
    useEffect(() => {
        let cancelled = false
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
                if (cancelled) {
                    stream.getTracks().forEach((t) => t.stop())
                    return
                }
                streamRef.current = stream
                if (videoRef.current) {
                    videoRef.current.srcObject = stream
                    videoRef.current.onloadedmetadata = () => { videoRef.current?.play(); setReady(true) }
                }
            } catch { setError('Camera access denied.') }
        }
        startCamera()
        return () => {
            cancelled = true
            streamRef.current?.getTracks().forEach((t) => t.stop())
        }
    }, [])

    const stopCamera = useCallback(() => { streamRef.current?.getTracks().forEach((t) => t.stop()) }, [])

    const handleScan = useCallback(() => {
        setScanning(true)
        setTimeout(() => {
            stopCamera()
            const found = mockMembers.find((m) => m.hasFaceId && m.status === 'Active')
            if (found) onFound(found)
            else setError('No matching member found')
            setScanning(false)
        }, 2000)
    }, [onFound, stopCamera])

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                        <BsCamera className="w-4 h-4 text-purple-600" />
                        <span className="font-semibold text-sm">Face ID — Member Search</span>
                    </div>
                    <button onClick={() => { stopCamera(); onClose() }} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <BsX className="w-5 h-5" />
                    </button>
                </div>
                <div className="relative bg-black" style={{ aspectRatio: '4/3' }}>
                    {error ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                            <BsExclamationTriangle className="w-10 h-10 text-red-400 mb-3" />
                            <p className="text-sm text-red-400">{error}</p>
                        </div>
                    ) : (
                        <>
                            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                            {ready && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className={`border-2 rounded-full transition-colors ${scanning ? 'border-purple-400' : 'border-white/80'}`} style={{ width:'180px', height:'220px' }} />
                                </div>
                            )}
                            {scanning && <div className="absolute inset-0 flex items-center justify-center bg-purple-500/10"><p className="text-white text-sm font-medium animate-pulse">Scanning…</p></div>}
                            {!ready && !error && <div className="absolute inset-0 flex items-center justify-center"><p className="text-white text-sm animate-pulse">Starting camera…</p></div>}
                        </>
                    )}
                </div>
                {!error && <div className="px-5 py-2.5 bg-purple-50 dark:bg-purple-500/10 text-center"><p className="text-xs text-purple-700 dark:text-purple-300">Position member&apos;s face inside the oval and click Scan</p></div>}
                <div className="flex items-center justify-end gap-2 px-5 py-4">
                    <Button variant="plain" onClick={() => { stopCamera(); onClose() }}>Cancel</Button>
                    <Button variant="solid" icon={<BsCamera className="w-4 h-4" />} disabled={!ready || !!error || scanning} loading={scanning} onClick={handleScan}>
                        {scanning ? 'Scanning…' : 'Scan Face'}
                    </Button>
                </div>
            </div>
        </div>
    )
}

// ─── Member search ────────────────────────────────────────────────────────────

type SearchMethod = 'memberid' | 'barcode' | 'faceid'

const MemberSearch = ({ onMemberFound }: { onMemberFound: (m: MemberResult) => void }) => {
    const [method, setMethod] = useState<SearchMethod>('memberid')
    const [input, setInput] = useState('')
    const [searchError, setSearchError] = useState<string | null>(null)
    const [showCamera, setShowCamera] = useState(false)

    const handleSearch = () => {
        setSearchError(null)
        const found = mockMembers.find((m) =>
            method === 'memberid'
                ? m.memberNumber.toLowerCase() === input.toLowerCase() || m.entranceId === input
                : m.memberNumber === input || m.entranceId === input
        )
        if (found) onMemberFound(found)
        else setSearchError(`No member found for "${input}"`)
    }

    const methods: { key: SearchMethod; label: string; Icon: typeof BsPersonBadge }[] = [
        { key:'memberid', label:'Membership ID', Icon: BsPersonBadge },
        { key:'barcode',  label:'Barcode',        Icon: BsUpcScan    },
        { key:'faceid',   label:'Face ID',         Icon: BsCamera     },
    ]

    return (
        <>
            {showCamera && <FaceScanModal onFound={(m) => { setShowCamera(false); onMemberFound(m) }} onClose={() => setShowCamera(false)} />}

            {/* Toggle */}
            <div className="flex rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden mb-3">
                {methods.map(({ key, label, Icon }) => {
                    const active = method === key
                    return (
                        <button key={key} type="button"
                            onClick={() => { setMethod(key); setInput(''); setSearchError(null) }}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors border-r last:border-r-0 border-gray-200 dark:border-gray-600 ${
                                active ? 'bg-primary text-white' : 'bg-white dark:bg-gray-800 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700'
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5" />{label}
                        </button>
                    )
                })}
            </div>

            {/* Input */}
            {method === 'faceid' ? (
                <button type="button" onClick={() => setShowCamera(true)}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-purple-300 dark:border-purple-500/40 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-500/20 transition-colors"
                >
                    <BsCamera className="w-5 h-5" />
                    <span className="font-medium text-sm">Open Camera to Scan Face</span>
                </button>
            ) : (
                <div className="flex gap-2">
                    <Input
                        prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                        placeholder={method === 'memberid' ? 'e.g. MEM-2024-001' : 'Scan member card barcode…'}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleSearch() }}
                        className="flex-1"
                    />
                    <Button type="button" variant="solid" onClick={handleSearch}>Find</Button>
                </div>
            )}

            {searchError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 mt-2">
                    <BsExclamationTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <p className="text-sm text-red-600 dark:text-red-400">{searchError}</p>
                </div>
            )}
            <p className="text-xs text-gray-400 mt-2">Try: <span className="font-mono">MEM-2024-001</span>, <span className="font-mono">MEM-2023-001</span>, <span className="font-mono">MEM-2024-003</span></p>
        </>
    )
}

// ─── Issue Loan page ──────────────────────────────────────────────────────────

const IssueLoanPage = () => {
    const router = useRouter()
    const [saving, setSaving] = useState(false)
    const [barcodeInput, setBarcodeInput] = useState('')
    const [bookResult, setBookResult] = useState<BookCopyResult | null>(null)
    const [bookError, setBookError] = useState<string | null>(null)
    const [selectedMember, setSelectedMember] = useState<MemberResult | null>(null)

    const {
        control,
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors },
    } = useForm<LoanFormInput, unknown, LoanFormValues>({
        resolver: zodResolver(loanSchema),
        defaultValues: {
            barcode: '',
            entranceId: null,
            // ✅ Due date pre-filled on page load: today + default loan period skipping closed days
            dueDate: DEFAULT_DUE_DATE,
            notes: '',
        },
    })

    const handleBarcodeLookup = () => {
        setBookError(null)
        setBookResult(null)
        const result = mockBookLookup[barcodeInput.trim().toUpperCase()]
        if (!result) {
            setBookError(`No book copy found for barcode "${barcodeInput}"`)
        } else {
            setBookResult(result)
            setValue('barcode', result.barcodeId)
        }
    }

    const handleMemberFound = useCallback((member: MemberResult) => {
        setSelectedMember(member)
        setValue('entranceId', { value: member.entranceId, label: member.name })
    }, [setValue])

    const onSubmit = async (values: LoanFormValues) => {
        setSaving(true)
        console.log('Issue loan payload:', values)
        // TODO: loansApi.issue(values)
        setTimeout(() => { setSaving(false); router.push('/loans') }, 800)
    }

    const canSubmit =
        bookResult?.status === 'Available' &&
        selectedMember?.status === 'Active' &&
        (selectedMember.maxBooks - selectedMember.currentLoans) > 0

    const watchedDueDate = watch('dueDate')

    return (
        <div className="flex flex-col gap-4">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button onClick={() => router.back()} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <BsArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <h3 className="font-semibold text-xl">Issue Loan</h3>
                        {/* <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            Default loan period:&nbsp;
                            <span className="font-medium text-primary">{DEFAULT_LOAN_PERIOD_DAYS} days</span>
                            &nbsp;·&nbsp;
                            <span className="font-medium">Due: {DEFAULT_DUE_DATE.toISOString().split('T')[0]}</span>
                        </p> */}
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="plain" onClick={() => router.back()}>Cancel</Button>
                    <Button variant="solid" icon={<BsSave className="w-4 h-4" />} loading={saving} disabled={!canSubmit} onClick={handleSubmit(onSubmit)}>
                        Issue Loan
                    </Button>
                </div>
            </div>

            <Form>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                    {/* Left — 3 steps */}
                    <div className="lg:col-span-2 flex flex-col gap-4">

                        {/* Step 1 */}
                        <Card>
                            <SectionHeading title="Step 1 — Find Member" sub="Search by Membership ID, member card barcode, or Face ID" />
                            <MemberSearch key="member-search" onMemberFound={handleMemberFound} />
                            {selectedMember && (
                                <div className="mt-3">
                                    <MemberInfoCard member={selectedMember} />
                                </div>
                            )}
                        </Card>

                        {/* Step 2 */}
                        <Card>
                            <SectionHeading title="Step 2 — Scan Book Barcode" sub="Enter or scan the barcode printed on the book copy" />
                            <div className="flex gap-2">
                                <Input
                                    prefix={<BsUpcScan className="text-gray-400 w-4 h-4" />}
                                    placeholder="e.g. BC001"
                                    value={barcodeInput}
                                    onChange={(e) => setBarcodeInput(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleBarcodeLookup() }}
                                    className="flex-1"
                                />
                                <Button type="button" variant="solid" onClick={handleBarcodeLookup}>Look up</Button>
                            </div>
                            <p className="text-xs text-gray-400 mt-2">
                                Available: <span className="font-mono">BC001</span>, <span className="font-mono">BC003</span>, <span className="font-mono">BC004</span>&nbsp;&nbsp;|&nbsp;&nbsp;Issued: <span className="font-mono">BC002</span>
                            </p>
                            {bookError && (
                                <div className="mt-3 flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
                                    <BsExclamationTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                                    <p className="text-sm text-red-600">{bookError}</p>
                                </div>
                            )}
                            {bookResult && <BookInfoCard book={bookResult} />}
                            
                            
                        </Card>

                        {/* Step 3 */}
                        <Card>
                            <SectionHeading
                                title="Step 3 — Due Date & Notes"
                                sub={`Pre-filled using default loan period (${DEFAULT_LOAN_PERIOD_DAYS} days from today, closed days excluded)`}
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <FormItem
                                    label="Due Date"
                                    extra={
                                        <span className="ml-1.5 text-[10px] font-normal text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                                            auto-filled
                                        </span>
                                    }
                                    invalid={!!errors.dueDate}
                                    errorMessage={errors.dueDate?.message as string}
                                >
                                    <Controller
                                        name="dueDate"
                                        control={control}
                                        render={({ field }) => (
                                            <DatePicker
                                                placeholder="Select due date"
                                                value={field.value}
                                                onChange={(d) => field.onChange(d)}
                                                inputFormat="YYYY-MM-DD"
                                            />
                                        )}
                                    />
                                </FormItem>
                                <FormItem label="Notes">
                                    <Input placeholder="Any loan notes" {...register('notes')} />
                                </FormItem>
                            </div>

                            {/* Closed days notice */}
                            <div className="mt-3 flex items-center gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20">
                                <BsCalendar className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                                <p className="text-xs text-amber-700 dark:text-amber-300">
                                    Closed days excluded from calculation:&nbsp;
                                    <span className="font-medium">{CLOSED_DAYS.join(', ')}</span>
                                </p>
                            </div>
                        </Card>
                    </div>

                    {/* Right — summary */}
                    <div>
                        <Card>
                            <SectionHeading title="Loan Summary" />
                            <div className="space-y-3">
                                {[
                                    { label:'Book selected',  done: !!bookResult && bookResult.status === 'Available' },
                                    { label:'Member found',   done: !!selectedMember },
                                    { label:'Due date set',   done: !!watchedDueDate },
                                ].map((step) => (
                                    <div key={step.label} className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${step.done ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                                        <span className="text-sm text-gray-500 flex-1">{step.label}</span>
                                        {step.done && <BsCheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                                    </div>
                                ))}

                                <div className="border-t border-gray-100 dark:border-gray-700 pt-3 space-y-2">
                                    {bookResult && (
                                        <>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-500">Book</span>
                                                <span className="font-medium text-right max-w-[140px] truncate">{bookResult.bookTitle}</span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-500">Barcode</span>
                                                <span className="font-mono text-xs">{bookResult.barcodeId}</span>
                                            </div>
                                        </>
                                    )}
                                    {selectedMember && (
                                        <>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-500">Member</span>
                                                <span className="font-medium">{selectedMember.name}</span>
                                            </div>
                                            <div className="flex justify-between text-sm">
                                                <span className="text-gray-500">Member ID</span>
                                                <span className="font-mono text-xs">{selectedMember.memberNumber}</span>
                                            </div>
                                        </>
                                    )}
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Due date</span>
                                        <span className="font-medium">
                                            {watchedDueDate instanceof Date
                                                ? watchedDueDate.toISOString().split('T')[0]
                                                : DEFAULT_DUE_DATE.toISOString().split('T')[0]}
                                        </span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Loan period</span>
                                        <span className="font-medium text-primary">{DEFAULT_LOAN_PERIOD_DAYS} days</span>
                                    </div>
                                </div>

                                {!canSubmit && bookResult && selectedMember && (
                                    <div className="p-2 rounded-lg bg-red-50 dark:bg-red-500/10">
                                        <p className="text-xs text-red-600 dark:text-red-400 text-center">
                                            Cannot issue — check availability and member status
                                        </p>
                                    </div>
                                )}
                            </div>
                        </Card>
                    </div>
                </div>
            </Form>
        </div>
    )
}

export default IssueLoanPage