'use client'

// src/app/(protected-pages)/members/MemberFormPage.tsx

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BsArrowLeft, BsSave, BsShieldCheck, BsShieldX } from 'react-icons/bs'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Spinner from '@/components/ui/Spinner'
import { Form, FormItem } from '@/components/ui/Form'
import { toast, Notification } from '@/components/ui'
import { useMember, useCreateMember, useUpdateMember } from '@/hooks/use-members'
import {
    useMemberStatuses,
    useStudentBatches,
    useColourCodes,
} from '@/hooks/use-master-data'

// ─── Validation schema ────────────────────────────────────────────────────────

const text = (max: number) => z.string().max(max, `At most ${max} characters`)

const memberSchema = z.object({
    firstName:      text(100).trim().min(1, 'First name is required'),
    middleName:     text(100),
    lastName:       text(100).trim().min(1, 'Last name is required'),
    dateOfBirth:    z.string(),
    gender:         text(20),
    email:          z.union([z.literal(''), z.email('Enter a valid email address')]),
    address:        z.string(),
    phonePrimary:   text(30),
    phoneSecondary: text(30),
    memberStatusId: z.string().min(1, 'Status is required'),
    studentBatchId: z.string(),
    membershipDate: z.string(),
    membershipFee:  z.string().refine((v) => v === '' || Number(v) >= 0, 'Fee cannot be negative'),
    notes:          z.string(),
})

type MemberFormValues = z.infer<typeof memberSchema>

const emptyValues: MemberFormValues = {
    firstName: '', middleName: '', lastName: '',
    dateOfBirth: '', gender: '', email: '', address: '',
    phonePrimary: '', phoneSecondary: '',
    memberStatusId: '', studentBatchId: '',
    membershipDate: '', membershipFee: '', notes: '',
}

const colourMap: Record<string, string> = {
    Blue:   'bg-blue-500',
    Green:  'bg-emerald-500',
    Red:    'bg-red-500',
    Yellow: 'bg-amber-400',
    Purple: 'bg-purple-500',
}

const SectionHeading = ({ title, sub }: { title: string; sub?: string }) => (
    <div className="mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
        <h6 className="font-semibold text-sm text-gray-700 dark:text-gray-300">{title}</h6>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </div>
)

const notify = (type: 'success' | 'danger', title: string, message: string) =>
    toast.push(
        <Notification title={title} type={type} closable>
            {message}
        </Notification>,
        { placement: 'top-end' },
    )

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MemberFormPage({ memberId }: { memberId?: string }) {
    const router = useRouter()
    const isEdit = !!memberId

    // ── Data & mutations
    const { data: existing, isLoading: loadingMember, isError } = useMember(memberId)
    const { data: statuses = [] } = useMemberStatuses()
    const { data: batches  = [] } = useStudentBatches()
    const { data: colours  = [] } = useColourCodes()
    const createMember = useCreateMember()
    const updateMember = useUpdateMember(memberId ?? '')

    // ── Form
    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<MemberFormValues>({
        resolver: zodResolver(memberSchema),
        defaultValues: emptyValues,
    })

    // Pre-fill form on edit
    useEffect(() => {
        if (existing) {
            reset({
                firstName:      existing.firstName,
                middleName:     existing.middleName ?? '',
                lastName:       existing.lastName,
                dateOfBirth:    existing.dateOfBirth ?? '',
                gender:         existing.gender ?? '',
                email:          existing.email ?? '',
                address:        existing.address ?? '',
                phonePrimary:   existing.phonePrimary ?? '',
                phoneSecondary: existing.phoneSecondary ?? '',
                memberStatusId: existing.memberStatusId ? String(existing.memberStatusId) : '',
                studentBatchId: existing.studentBatchId ? String(existing.studentBatchId) : '',
                membershipDate: existing.membershipDate ?? '',
                membershipFee:  existing.membershipFee != null ? String(existing.membershipFee) : '',
                notes:          existing.notes ?? '',
            })
        }
    }, [existing, reset])

    // ── Submit
    const onSubmit = handleSubmit((values) => {
        const payload = {
            firstName:      values.firstName,
            middleName:     values.middleName || undefined,
            lastName:       values.lastName,
            dateOfBirth:    values.dateOfBirth || undefined,
            gender:         values.gender || undefined,
            email:          values.email || undefined,
            address:        values.address || undefined,
            phonePrimary:   values.phonePrimary || undefined,
            phoneSecondary: values.phoneSecondary || undefined,
            memberStatusId: Number(values.memberStatusId),
            studentBatchId: values.studentBatchId ? Number(values.studentBatchId) : undefined,
            membershipDate: values.membershipDate || undefined,
            membershipFee:  values.membershipFee ? Number(values.membershipFee) : undefined,
            notes:          values.notes || undefined,
        }

        const mutation = isEdit ? updateMember : createMember
        mutation.mutate(payload, {
            onSuccess: () => {
                notify('success', isEdit ? 'Member Updated' : 'Member Added', 'Member saved successfully.')
                router.push('/members')
            },
            onError: () => notify('danger', 'Error', 'Failed to save member. Please try again.'),
        })
    })

    if (isEdit && loadingMember) {
        return (
            <div className="flex items-center justify-center py-24">
                <Spinner size={32} />
            </div>
        )
    }

    if (isEdit && isError && !existing) {
        return (
            <p role="alert" className="py-12 text-center text-sm text-red-500">
                This member could not be loaded.
            </p>
        )
    }

    // Select option builders
    const statusOptions = statuses.map((s) => ({ value: String(s.memberStatusId), label: s.status }))
    const colourName = (id: string) => colours.find((c) => String(c.colourCodeId) === String(id))?.colour
    const batchOptions = batches.map((b) => ({
        value: String(b.studentBatchId),
        label: `${b.batchName} — ${b.schoolYear} (max ${b.maxBooksAllowed} books)`,
    }))

    return (
        <div className="flex flex-col gap-4">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        aria-label="Back"
                        className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <BsArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <h3 className="font-semibold text-xl">{isEdit ? 'Edit Member' : 'Add New Member'}</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            {isEdit ? `ID ${memberId}` : 'Register a new library member'}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="plain" onClick={() => router.back()}>Cancel</Button>
                    <Button
                        variant="solid"
                        icon={<BsSave className="w-4 h-4" />}
                        loading={createMember.isPending || updateMember.isPending}
                        onClick={() => onSubmit()}
                    >
                        {isEdit ? 'Save Changes' : 'Save Member'}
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
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <FormItem label="First Name" invalid={!!errors.firstName} errorMessage={errors.firstName?.message}>
                                        <Input placeholder="First name" aria-label="First name" invalid={!!errors.firstName} {...register('firstName')} />
                                    </FormItem>
                                    <FormItem label="Middle Name" invalid={!!errors.middleName} errorMessage={errors.middleName?.message}>
                                        <Input placeholder="Middle name" aria-label="Middle name" {...register('middleName')} />
                                    </FormItem>
                                    <FormItem label="Last Name" invalid={!!errors.lastName} errorMessage={errors.lastName?.message}>
                                        <Input placeholder="Last name" aria-label="Last name" invalid={!!errors.lastName} {...register('lastName')} />
                                    </FormItem>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormItem label="Date of Birth">
                                        <Input type="date" aria-label="Date of birth" {...register('dateOfBirth')} />
                                    </FormItem>
                                    <FormItem label="Gender" invalid={!!errors.gender} errorMessage={errors.gender?.message}>
                                        <Input placeholder="Gender" aria-label="Gender" {...register('gender')} />
                                    </FormItem>
                                    <FormItem label="Primary Phone" invalid={!!errors.phonePrimary} errorMessage={errors.phonePrimary?.message}>
                                        <Input placeholder="e.g. 0771234567" aria-label="Primary phone" {...register('phonePrimary')} />
                                    </FormItem>
                                    <FormItem label="Secondary Phone" invalid={!!errors.phoneSecondary} errorMessage={errors.phoneSecondary?.message}>
                                        <Input placeholder="e.g. 0112345678" aria-label="Secondary phone" {...register('phoneSecondary')} />
                                    </FormItem>
                                </div>
                                <FormItem label="Email" invalid={!!errors.email} errorMessage={errors.email?.message}>
                                    <Input placeholder="name@example.com" aria-label="Email" {...register('email')} />
                                </FormItem>
                                <FormItem label="Address">
                                    <Input textArea rows={2} placeholder="Home address" aria-label="Address" {...register('address')} />
                                </FormItem>
                            </div>
                        </Card>

                        <Card>
                            <SectionHeading title="Membership Details" sub="Status, batch year and fee" />
                            <div className="grid grid-cols-1 gap-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormItem label="Member Status" invalid={!!errors.memberStatusId} errorMessage={errors.memberStatusId?.message}>
                                        <Controller name="memberStatusId" control={control} render={({ field }) => (
                                            <Select
                                                instanceId="member-status"
                                                aria-label="Member status"
                                                placeholder="Select status"
                                                options={statusOptions}
                                                value={statusOptions.find((o) => o.value === field.value) ?? null}
                                                onChange={(opt) => field.onChange(opt?.value ?? '')}
                                            />
                                        )} />
                                    </FormItem>
                                    <FormItem label="Student Batch" extra={<span className="text-xs text-gray-400">Sets max books allowed</span>}>
                                        <Controller name="studentBatchId" control={control} render={({ field }) => (
                                            <Select
                                                instanceId="student-batch"
                                                aria-label="Student batch"
                                                placeholder="Select batch"
                                                isClearable
                                                options={batchOptions}
                                                value={batchOptions.find((o) => o.value === field.value) ?? null}
                                                onChange={(opt) => field.onChange(opt?.value ?? '')}
                                            />
                                        )} />
                                    </FormItem>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FormItem label="Membership Date">
                                        <Input type="date" aria-label="Membership date" {...register('membershipDate')} />
                                    </FormItem>
                                    <FormItem label="Membership Fee (Rs)" invalid={!!errors.membershipFee} errorMessage={errors.membershipFee?.message}>
                                        <Input type="number" min={0} step="0.01" placeholder="e.g. 500" aria-label="Membership fee" {...register('membershipFee')} />
                                    </FormItem>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Right */}
                    <div className="flex flex-col gap-4">
                        <Card>
                            <SectionHeading title="Face Authentication" sub="Optional — face enrolment is not available yet" />
                            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/30">
                                {existing?.faceVectorStored
                                    ? <BsShieldCheck className="w-4 h-4 text-emerald-500" />
                                    : <BsShieldX className="w-4 h-4 text-gray-400" />
                                }
                                <p className="text-sm font-medium">
                                    {existing?.faceVectorStored ? 'Face vector stored' : 'No face vector stored'}
                                </p>
                            </div>
                        </Card>

                        {batches.length > 0 && (
                            <Card>
                                <SectionHeading title="Batch Colour Guide" />
                                <div className="space-y-2">
                                    {batches.map((b) => (
                                        <div key={b.studentBatchId} className="flex items-center gap-2">
                                            <span className={`w-3 h-3 rounded-full flex-shrink-0 ${colourMap[colourName(b.colourCodeId) ?? ''] ?? 'bg-gray-400'}`} />
                                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                                {colourName(b.colourCodeId) ?? 'No colour'} — {b.batchName}, max {b.maxBooksAllowed} books
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        )}

                        <Card>
                            <SectionHeading title="Notes" />
                            <FormItem label="Internal Notes">
                                <Input textArea rows={4} placeholder="Any notes about this member" aria-label="Notes" {...register('notes')} />
                            </FormItem>
                        </Card>
                    </div>

                </div>
            </Form>
        </div>
    )
}
