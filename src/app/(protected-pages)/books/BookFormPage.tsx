'use client'

// src/app/(protected-pages)/books/BookFormPage.tsx

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BsChevronLeft, BsSave } from 'react-icons/bs'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Form, FormItem } from '@/components/ui/Form'
import { Spinner } from '@/components/ui/Spinner'
import { toast, Notification } from '@/components/ui'
import BookCoverUpload from '@/components/book/BookCoverUpload'
import {
    useBook,
    useCreateBook,
    useUpdateBook,
} from '@/hooks/use-books'
import {
    useBookTypes,
    useGenres,
    useDeweyClasses,
    usePublishers,
    useLanguages,
    useAuthors,
} from '@/hooks/use-master-data'
import apiOrigin from '@/utils/apiOrigin'

// ─── Validation schema ────────────────────────────────────────────────────────
const schema = z.object({
    title:              z.string().min(1, 'Title is required'),
    description:        z.string().optional(),
    isbn:               z.string().optional(),
    pages:              z.coerce.number().int().positive().optional().or(z.literal('')),
    primaryLanguageId:  z.string().min(1, 'Language is required'),
    bookTypeId:         z.string().min(1, 'Book type is required'),
    deweyId:            z.string().optional(),
    publisherId:        z.string().optional(),
    placeOfPublication: z.string().optional(),
    publicationYear:    z.string().optional(),
    copyrightYear:      z.coerce.number().int().min(1000).max(2100).optional().or(z.literal('')),
    editionStatement:   z.string().optional(),
    notes:              z.string().optional(),
    authorIds:          z.array(z.string()).optional().default([]),
    genreIds:           z.array(z.string()).optional().default([]),
})

type FormInput = z.input<typeof schema>
type FormValues = z.output<typeof schema>

interface BookFormPageProps {
    bookId?: string
}

const SectionHeading = ({ title }: { title: string }) => (
    <h6 className="font-semibold text-gray-700 dark:text-gray-300 mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
        {title}
    </h6>
)

export default function BookFormPage({ bookId }: BookFormPageProps) {
    const router = useRouter()
    const isEdit = !!bookId

    // ── Data & mutations
    const { data: existing, isLoading: loadingBook } = useBook(bookId)
    const { data: bookTypes    = [] } = useBookTypes()
    const { data: genres       = [] } = useGenres()
    const { data: deweyClasses = [] } = useDeweyClasses()
    const { data: publishers   = [] } = usePublishers()
    const { data: languages    = [] } = useLanguages()
    const { data: authors      = [] } = useAuthors()
    const createBook = useCreateBook()
    const updateBook = useUpdateBook(bookId ?? '')

    // ── Cover image state (managed outside RHF — it's uploaded separately)
    const [uploadedCoverUrl, setCoverImageUrl] = useState<string | null>(null)
    const coverImageUrl = uploadedCoverUrl ?? existing?.coverImageUrl ?? ''

    // ── Form
    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<FormInput, unknown, FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            title: '', description: '', isbn: '', pages: '',
            primaryLanguageId: '', bookTypeId: '', deweyId: '', publisherId: '',
            placeOfPublication: '', publicationYear: '', copyrightYear: '',
            editionStatement: '', notes: '', authorIds: [], genreIds: [],
        },
    })

    // Pre-fill form on edit
    useEffect(() => {
        if (existing) {
            reset({
                title:              existing.title,
                description:        existing.description ?? '',
                isbn:               existing.isbn ?? '',
                pages:              existing.pages ?? '',
                primaryLanguageId:  String(existing.primaryLanguageId),
                bookTypeId:         String(existing.bookTypeId),
                deweyId:            existing.deweyId ? String(existing.deweyId) : '',
                publisherId:        existing.publisherId ? String(existing.publisherId) : '',
                placeOfPublication: existing.placeOfPublication ?? '',
                publicationYear:    existing.publicationYear ?? '',
                copyrightYear:      existing.copyrightYear ?? '',
                editionStatement:   existing.editionStatement ?? '',
                notes:              existing.notes ?? '',
                authorIds:          (existing.authors ?? []).map((a) => String(a.authorId)),
                genreIds:           (existing.genres ?? []).map((g) => String(g.genreFormId)),
            })
        }
    }, [existing, reset])

    // ── Submit
    const onSubmit = handleSubmit(
        async (values) => {
            const payload = {
                title:              values.title,
                description:        values.description || undefined,
                isbn:               values.isbn || undefined,
                pages:              values.pages !== '' ? Number(values.pages) : undefined,
                primaryLanguageId:  Number(values.primaryLanguageId),
                bookTypeId:         Number(values.bookTypeId),
                deweyId:            values.deweyId ? Number(values.deweyId) : undefined,
                publisherId:        values.publisherId ? Number(values.publisherId) : undefined,
                placeOfPublication: values.placeOfPublication || undefined,
                publicationYear:    values.publicationYear || undefined,
                copyrightYear:      values.copyrightYear !== '' ? Number(values.copyrightYear) : undefined,
                editionStatement:   values.editionStatement || undefined,
                notes:              values.notes || undefined,
                authorIds:          (values.authorIds ?? []).map((id) => Number(id)),
                genreIds:           (values.genreIds ?? []).map((id) => Number(id)),
                coverImageUrl: coverImageUrl ? coverImageUrl.replace(apiOrigin, '') : undefined,
            }

            if (isEdit) {
                updateBook.mutate(
                    { ...payload, id: Number(bookId) },
                    {
                        onSuccess: () => {
                            toast.push(
                                <Notification title="Book Updated" type="success" closable>
                                    Book details saved successfully.
                                </Notification>,
                                { placement: 'top-end' },
                            )
                            router.push('/books')
                        },
                        onError: () =>
                            toast.push(
                                <Notification title="Error" type="danger" closable>
                                    Failed to update book. Please try again.
                                </Notification>,
                                { placement: 'top-end' },
                            ),
                    },
                )
            } else {
                createBook.mutate(payload, {
                    onSuccess: () => {
                        toast.push(
                            <Notification title="Book Added" type="success" closable>
                                Book added to catalogue successfully.
                            </Notification>,
                            { placement: 'top-end' },
                        )
                        router.push('/books')
                    },
                    onError: () =>
                        toast.push(
                            <Notification title="Error" type="danger" closable>
                                Failed to save book. Please try again.
                            </Notification>,
                            { placement: 'top-end' },
                        ),
                })
            }
        },
        () => {
            toast.push(
                <Notification title="Validation Error" type="danger" closable>
                    Please fill in all required fields.
                </Notification>,
                { placement: 'top-end' },
            )
        },
    )

    const isSaving = createBook.isPending || updateBook.isPending

    if (isEdit && loadingBook) {
        return (
            <div className="flex items-center justify-center py-24">
                <Spinner size={32} />
            </div>
        )
    }

    // Select option builders
    const langOptions      = languages.map((l) => ({ value: String(l.languageId),  label: l.language }))
    const typeOptions      = bookTypes.map((t)  => ({ value: String(t.bookTypeId), label: t.bookType }))
    const deweyOptions     = deweyClasses.map((d) => ({ value: String(d.deweyId),  label: `${d.deweyNumber} — ${d.deweyCaption}` }))
    const publisherOptions = publishers.map((p) => ({ value: String(p.publisherId), label: p.publisherName }))
    const authorOptions    = authors.map((a) => ({
        value: String(a.authorId),
        label: [a.firstName, a.middleName, a.lastName].filter(Boolean).join(' '),
    }))
    const genreOptions = genres.map((g) => ({ value: String(g.genreFormId), label: g.genreFormName }))

    return (
        <div>
            {/* Top bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-3 min-w-0 break-words">
                    <Button
                        variant="plain"
                        size="sm"
                        icon={<BsChevronLeft />}
                        aria-label="Back"
                        onClick={() => router.back()}
                    />
                    <div className="min-w-0">
                        <h3 className="text-xl font-semibold">
                            {isEdit ? 'Edit Book' : 'Add New Book'}
                        </h3>
                        {isEdit && existing && (
                            <p className="text-sm text-gray-500 mt-0.5">{existing.title}</p>
                        )}
                    </div>
                </div>
                <div className="flex gap-3">
                    <Button variant="default" onClick={() => router.back()}>
                        Cancel
                    </Button>
                    <Button
                        variant="solid"
                        icon={<BsSave />}
                        loading={isSaving}
                        disabled={isEdit && !isDirty && !coverImageUrl}
                        onClick={() => onSubmit()}
                    >
                        {isEdit ? 'Save Changes' : 'Add Book'}
                    </Button>
                </div>
            </div>

            <Form>
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

                    {/* ── Left + Centre (2/3 width) ── */}
                    <div className="xl:col-span-2 flex flex-col gap-6">

                        {/* Basic Info */}
                        <Card>
                            <SectionHeading title="Basic Information" />
                            <FormItem
                                label="Title"
                                invalid={!!errors.title}
                                errorMessage={errors.title?.message}
                            >
                                <Input placeholder="Book title" {...register('title')} />
                            </FormItem>

                            <FormItem label="Description">
                                <Input
                                    textArea
                                    rows={3}
                                    placeholder="Short description or synopsis"
                                    {...register('description')}
                                />
                            </FormItem>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormItem label="ISBN">
                                    <Input
                                        placeholder="978-3-16-148410-0"
                                        className="font-mono"
                                        {...register('isbn')}
                                    />
                                </FormItem>
                                <FormItem label="Pages">
                                    <Input
                                        type="number"
                                        placeholder="e.g. 320"
                                        {...register('pages')}
                                    />
                                </FormItem>
                            </div>
                        </Card>

                        {/* Classification */}
                        <Card>
                            <SectionHeading title="Classification" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                                <FormItem
                                    label="Book Type"
                                    invalid={!!errors.bookTypeId}
                                    errorMessage={errors.bookTypeId?.message}
                                >
                                    <Controller
                                        name="bookTypeId"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                options={typeOptions}
                                                value={typeOptions.find((o) => o.value === field.value) ?? null}
                                                onChange={(opt) => field.onChange(opt?.value ?? '')}
                                                placeholder="Select type"
                                            />
                                        )}
                                    />
                                </FormItem>

                                <FormItem
                                    label="Language"
                                    invalid={!!errors.primaryLanguageId}
                                    errorMessage={errors.primaryLanguageId?.message}
                                >
                                    <Controller
                                        name="primaryLanguageId"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                options={langOptions}
                                                value={langOptions.find((o) => o.value === field.value) ?? null}
                                                onChange={(opt) => field.onChange(opt?.value ?? '')}
                                                placeholder="Select language"
                                            />
                                        )}
                                    />
                                </FormItem>

                                <FormItem label="Dewey Decimal Class">
                                    <Controller
                                        name="deweyId"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                options={deweyOptions}
                                                value={deweyOptions.find((o) => o.value === field.value) ?? null}
                                                onChange={(opt) => field.onChange(opt?.value ?? '')}
                                                placeholder="Select class"
                                                isClearable
                                            />
                                        )}
                                    />
                                </FormItem>

                                <FormItem label="Publisher">
                                    <Controller
                                        name="publisherId"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                options={publisherOptions}
                                                value={publisherOptions.find((o) => o.value === field.value) ?? null}
                                                onChange={(opt) => field.onChange(opt?.value ?? '')}
                                                placeholder="Select publisher"
                                                isClearable
                                            />
                                        )}
                                    />
                                </FormItem>
                            </div>
                        </Card>

                        {/* Authors & Genres */}
                        <Card>
                            <SectionHeading title="Authors & Genres" />

                            <FormItem label="Authors">
                                <Controller
                                    name="authorIds"
                                    control={control}
                                    render={({ field }) => (
                                        <Select
                                            isMulti
                                            options={authorOptions}
                                            value={authorOptions.filter((o) =>
                                                (field.value ?? []).includes(o.value),
                                            )}
                                            onChange={(opts) =>
                                                field.onChange((opts ?? []).map((o) => o.value))
                                            }
                                            placeholder="Select one or more authors"
                                        />
                                    )}
                                />
                            </FormItem>

                            <FormItem label="Genres / Form">
                                <Controller
                                    name="genreIds"
                                    control={control}
                                    render={({ field }) => (
                                        <Select
                                            isMulti
                                            options={genreOptions}
                                            value={genreOptions.filter((o) =>
                                                (field.value ?? []).includes(o.value),
                                            )}
                                            onChange={(opts) =>
                                                field.onChange((opts ?? []).map((o) => o.value))
                                            }
                                            placeholder="Select genres"
                                        />
                                    )}
                                />
                            </FormItem>
                        </Card>
                    </div>

                    {/* ── Right column (1/3 width) ── */}
                    <div className="flex flex-col gap-6">

                        {/* Cover Image */}
                        <Card>
                            <SectionHeading title="Cover Image" />
                            <BookCoverUpload
                                currentUrl={existing?.coverImageUrl ?? null}
                                onUploadComplete={(url) => setCoverImageUrl(url)}
                            />
                        </Card>

                        {/* Publication Details */}
                        <Card>
                            <SectionHeading title="Publication Details" />

                            <FormItem label="Place of Publication">
                                <Input
                                    placeholder="e.g. New York"
                                    {...register('placeOfPublication')}
                                />
                            </FormItem>

                            <FormItem label="Publication Year">
                                <Input
                                    placeholder="e.g. 2023"
                                    {...register('publicationYear')}
                                />
                            </FormItem>

                            <FormItem label="Copyright Year">
                                <Input
                                    type="number"
                                    placeholder="e.g. 2023"
                                    {...register('copyrightYear')}
                                />
                            </FormItem>

                            <FormItem label="Edition Statement">
                                <Input
                                    placeholder="e.g. 2nd edition"
                                    {...register('editionStatement')}
                                />
                            </FormItem>
                        </Card>

                        {/* Notes */}
                        <Card>
                            <SectionHeading title="Notes" />
                            <FormItem label="Internal Notes">
                                <Input
                                    textArea
                                    rows={5}
                                    placeholder="Any internal notes about this book"
                                    {...register('notes')}
                                />
                            </FormItem>
                        </Card>
                    </div>

                </div>
            </Form>
        </div>
    )
}