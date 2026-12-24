'use client'

import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BsSearch, BsPlus, BsTrash, BsUpcScan, BsBookHalf } from 'react-icons/bs'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Dialog from '@/components/ui/Dialog'
import { Form, FormItem } from '@/components/ui/Form'
import DataTable from '@/components/shared/DataTable'
import { EditButton, dialogSelectProps, notify, reason } from '@/components/library/shared'
import { useBooks, useBookCopies, useSaveBookCopy, useDeleteBookCopy } from '@/hooks/use-books'
import type { BookCopy } from '@/hooks/use-books'
import { useBookStatuses, useShelfTypes } from '@/hooks/use-master-data'
import type { ColumnDef } from '@tanstack/react-table'

type Option = { value: string; label: string }

const conditions = ['New', 'Good', 'Fair', 'Poor', 'Damaged']
const conditionOptions = conditions.map((c) => ({ value: c, label: c }))

const statusStyles: Record<string, string> = {
    Available: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    Issued:    'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
    Damaged:   'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
}

const StatusPill = ({ status }: { status: string | null }) => (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusStyles[status ?? ''] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400'}`}>
        {status ?? 'No status'}
    </span>
)

const conditionStyles: Record<string, string> = {
    New:     'text-emerald-600 dark:text-emerald-400',
    Good:    'text-emerald-600 dark:text-emerald-400',
    Fair:    'text-amber-600 dark:text-amber-400',
    Poor:    'text-orange-600 dark:text-orange-400',
    Damaged: 'text-red-600 dark:text-red-400',
}

// ─── Copy form ────────────────────────────────────────────────────────────────

const today = () => new Date().toLocaleDateString('en-CA')

const copySchema = z.object({
    bookId:          z.string().min(1, 'Book is required'),
    barcode:         z.string().trim().min(1, 'Barcode is required').max(100, 'At most 100 characters'),
    bookStatusId:    z.string().min(1, 'Status is required'),
    condition:       z.string().min(1, 'Condition is required'),
    shelfTypeId:     z.string(),
    shelfLocation:   z.string().max(100, 'At most 100 characters'),
    acquisitionDate: z.string().refine((v) => !v || v <= today(), 'Cannot be in the future'),
    purchasePrice:   z.string().refine(
        (v) => !v || (Number(v) >= 0 && Number(v) <= 99_999_999.99),
        'Enter an amount of 0 or more',
    ),
    notes:           z.string(),
})

type CopyFormValues = z.infer<typeof copySchema>

const CopyForm = ({ copy, initialBookId, books, statuses, shelfTypes, onClose }: {
    copy: BookCopy | null
    initialBookId: string
    books: Option[]
    statuses: Option[]
    shelfTypes: Option[]
    onClose: () => void
}) => {
    const save = useSaveBookCopy()
    const available = statuses.find((s) => s.label === 'Available')?.value ?? ''
    // Only a loan issues a copy, and the status of a copy on loan is fixed.
    const statusOptions = statuses.filter(
        (s) => s.label !== 'Issued' || s.value === String(copy?.bookStatusId),
    )

    const { register, control, handleSubmit, formState: { errors } } = useForm<CopyFormValues>({
        resolver: zodResolver(copySchema),
        defaultValues: {
            bookId:          copy ? String(copy.bookId) : initialBookId,
            barcode:         copy?.barcode ?? '',
            bookStatusId:    copy ? String(copy.bookStatusId ?? '') : available,
            condition:       copy ? (conditions.includes(copy.condition ?? '') ? copy.condition! : '') : 'Good',
            shelfTypeId:     copy?.shelfTypeId ? String(copy.shelfTypeId) : '',
            shelfLocation:   copy?.shelfLocation ?? '',
            acquisitionDate: copy?.acquisitionDate ?? '',
            purchasePrice:   copy?.purchasePrice != null ? String(copy.purchasePrice) : '',
            notes:           copy?.notes ?? '',
        },
    })

    const onSubmit = handleSubmit((values) => {
        save.mutate(
            {
                id: copy?.bookCopiesId,
                payload: {
                    bookId:          Number(values.bookId),
                    barcode:         values.barcode,
                    bookStatusId:    Number(values.bookStatusId),
                    condition:       values.condition,
                    shelfTypeId:     values.shelfTypeId ? Number(values.shelfTypeId) : undefined,
                    shelfLocation:   values.shelfLocation || undefined,
                    acquisitionDate: values.acquisitionDate || undefined,
                    purchasePrice:   values.purchasePrice ? Number(values.purchasePrice) : undefined,
                    notes:           values.notes || undefined,
                },
            },
            {
                onSuccess: () => {
                    notify('success', copy ? 'Copy Updated' : 'Copy Added', 'The copy was saved.')
                    onClose()
                },
                onError: (error) => notify('danger', 'Error', reason(error, 'Could not save the copy.')),
            },
        )
    })

    const select = (
        name: 'bookId' | 'bookStatusId' | 'condition' | 'shelfTypeId',
        label: string,
        options: Option[],
        props: { isDisabled?: boolean; isClearable?: boolean } = {},
    ) => (
        <Controller
            name={name}
            control={control}
            render={({ field }) => (
                <Select
                    {...dialogSelectProps()}
                    {...props}
                    instanceId={`copy-${name}`}
                    aria-label={label}
                    placeholder={`Select ${label.toLowerCase()}`}
                    options={options}
                    value={options.find((o) => o.value === field.value) ?? null}
                    onChange={(option) => field.onChange(option?.value ?? '')}
                />
            )}
        />
    )

    return (
        <form noValidate className="p-6" onSubmit={onSubmit}>
            <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <BsBookHalf className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                    <h5 className="font-semibold">{copy ? 'Edit Book Copy' : 'Add Book Copy'}</h5>
                    <p className="text-sm text-gray-500 mt-0.5">
                        {copy ? 'The book and the barcode cannot be changed' : 'Register a new physical copy'}
                    </p>
                </div>
            </div>

            <Form containerClassName="flex flex-col gap-1 max-h-[55vh] overflow-y-auto px-1">
                <FormItem label="Book" asterisk invalid={!!errors.bookId} errorMessage={errors.bookId?.message}>
                    {select('bookId', 'Book', books, { isDisabled: !!copy })}
                </FormItem>
                <FormItem label="Barcode" asterisk invalid={!!errors.barcode} errorMessage={errors.barcode?.message}>
                    <Input
                        prefix={<BsUpcScan className="text-gray-400 w-4 h-4" />}
                        aria-label="Barcode"
                        placeholder="Scan or type the barcode"
                        readOnly={!!copy}
                        {...register('barcode')}
                    />
                </FormItem>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
                    <FormItem label="Status" asterisk invalid={!!errors.bookStatusId} errorMessage={errors.bookStatusId?.message}>
                        {select('bookStatusId', 'Status', statusOptions, { isDisabled: copy?.hasOpenLoan })}
                    </FormItem>
                    <FormItem label="Condition" asterisk invalid={!!errors.condition} errorMessage={errors.condition?.message}>
                        {select('condition', 'Condition', conditionOptions)}
                    </FormItem>
                    <FormItem label="Shelf Type">
                        {select('shelfTypeId', 'Shelf type', shelfTypes, { isClearable: true })}
                    </FormItem>
                    <FormItem label="Shelf Location" invalid={!!errors.shelfLocation} errorMessage={errors.shelfLocation?.message}>
                        <Input aria-label="Shelf location" placeholder="e.g. A-12" {...register('shelfLocation')} />
                    </FormItem>
                    <FormItem label="Acquisition Date" invalid={!!errors.acquisitionDate} errorMessage={errors.acquisitionDate?.message}>
                        <Input type="date" aria-label="Acquisition date" max={today()} {...register('acquisitionDate')} />
                    </FormItem>
                    <FormItem label="Purchase Price (Rs)" invalid={!!errors.purchasePrice} errorMessage={errors.purchasePrice?.message}>
                        <Input type="number" min={0} step="0.01" aria-label="Purchase price" {...register('purchasePrice')} />
                    </FormItem>
                </div>
                <FormItem label="Notes">
                    <Input textArea rows={2} aria-label="Notes" placeholder="Any notes about this copy" {...register('notes')} />
                </FormItem>
            </Form>

            <div className="flex justify-end gap-2 mt-5">
                <Button variant="plain" type="button" onClick={onClose}>Cancel</Button>
                <Button variant="solid" type="submit" loading={save.isPending}>
                    {copy ? 'Update Copy' : 'Save Copy'}
                </Button>
            </div>
        </form>
    )
}

// ─── Confirm removal ──────────────────────────────────────────────────────────

const ConfirmDelete = ({ copy, onClose }: { copy: BookCopy; onClose: () => void }) => {
    const remove = useDeleteBookCopy()

    const confirm = () =>
        remove.mutate(copy.bookCopiesId, {
            onSuccess: () => {
                notify('success', 'Copy Removed', 'The copy was removed.')
                onClose()
            },
            onError: (error) => notify('danger', 'Error', reason(error, 'Could not remove the copy.')),
        })

    return (
        <div className="p-6">
            <h5 className="font-semibold mb-2">Remove copy</h5>
            <p className="text-sm text-gray-500 mb-6">
                Remove copy <span className="font-mono font-medium">{copy.barcode}</span> of {copy.bookTitle}?
                Its record is kept and the barcode cannot be used again.
            </p>
            <div className="flex gap-2 justify-end">
                <Button variant="plain" type="button" onClick={onClose}>Cancel</Button>
                <Button
                    type="button"
                    variant="solid"
                    loading={remove.isPending}
                    customColorClass={() => 'bg-red-500 hover:bg-red-600 text-white border-red-500'}
                    onClick={confirm}
                >
                    Remove
                </Button>
            </div>
        </div>
    )
}

// Narrow screens: the hidden columns are repeated under the barcode.
// Columns: barcode, book, status, shelf, condition, acquired, actions.
const narrowColumns = [
    '[&_td]:w-auto!',
    'max-md:[&_th:nth-child(2)]:hidden max-md:[&_td:nth-child(2)]:hidden',
    'max-md:[&_th:nth-child(3)]:hidden max-md:[&_td:nth-child(3)]:hidden',
    'max-xl:[&_th:nth-child(4)]:hidden max-xl:[&_td:nth-child(4)]:hidden',
    'max-xl:[&_th:nth-child(5)]:hidden max-xl:[&_td:nth-child(5)]:hidden',
    'max-xl:[&_th:nth-child(6)]:hidden max-xl:[&_td:nth-child(6)]:hidden',
    'max-xl:[&_th]:px-2 max-xl:[&_td]:px-2',
].join(' ')

// ─── Page ─────────────────────────────────────────────────────────────────────

const BookCopiesPage = () => {
    const [search, setSearch] = useState('')
    const [bookFilter, setBookFilter] = useState('')
    const [statusFilter, setStatusFilter] = useState('')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    // undefined = closed, null = adding
    const [editing, setEditing] = useState<BookCopy | null | undefined>(undefined)
    const [removing, setRemoving] = useState<BookCopy | null>(null)

    const { data: copies = [], isLoading, isError } = useBookCopies(bookFilter)
    const { data: bookList } = useBooks()
    const { data: statusList = [] } = useBookStatuses()
    const { data: shelfTypeList = [] } = useShelfTypes()

    const books = (bookList?.data ?? []).map((b) => ({
        value: String(b.bookId),
        label: b.isbn ? `${b.title} (${b.isbn})` : b.title,
    }))
    const statuses = statusList.map((s) => ({ value: String(s.bookStatusId), label: s.bookStatus }))
    const shelfTypes = shelfTypeList.map((s) => ({ value: String(s.shelfTypeId), label: s.shelfType }))
    const statusNames = [...new Set(statuses.map((s) => s.label))].map((n) => ({ value: n, label: n }))

    const term = search.trim().toLowerCase()
    const filtered = copies.filter((c) =>
        (!statusFilter || c.bookStatus === statusFilter) &&
        (!term || [c.barcode, c.bookTitle, c.shelfLocation].some((v) => v?.toLowerCase().includes(term))),
    )
    // Removing rows can leave the current page past the end.
    const page = Math.min(pageIndex, Math.max(1, Math.ceil(filtered.length / pageSize)))
    const rows = filtered.slice((page - 1) * pageSize, page * pageSize)

    const count = (status: string) => copies.filter((c) => c.bookStatus === status).length
    const summary = [
        { label: 'Total Copies', value: copies.length,      style: 'bg-gray-50 dark:bg-gray-700/30 text-gray-700 dark:text-gray-200' },
        { label: 'Available',    value: count('Available'), style: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
        { label: 'Issued',       value: count('Issued'),    style: 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300' },
        { label: 'Damaged',      value: count('Damaged'),   style: 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300' },
    ]

    const columns: ColumnDef<BookCopy>[] = [
        {
            header: 'Barcode',
            accessorKey: 'barcode',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="break-all">
                    <span className="font-mono text-sm font-medium text-blue-600 dark:text-blue-400">
                        {row.original.barcode ?? '—'}
                    </span>
                    <div className="xl:hidden mt-1 space-y-1 break-words text-xs text-gray-500 dark:text-gray-400">
                        {row.original.acquisitionDate && <p>Acquired {row.original.acquisitionDate}</p>}
                        {row.original.purchasePrice != null && <p>Rs {row.original.purchasePrice.toFixed(2)}</p>}
                        <p className="md:hidden text-sm text-gray-700 dark:text-gray-200">{row.original.bookTitle}</p>
                        <p>
                            {[row.original.shelfLocation, row.original.shelfType, row.original.condition]
                                .filter(Boolean)
                                .join(' · ')}
                        </p>
                        <p className="md:hidden">
                            <StatusPill status={row.original.bookStatus} />
                        </p>
                    </div>
                </div>
            ),
        },
        {
            header: 'Book',
            accessorKey: 'bookTitle',
            enableSorting: false,
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium truncate max-w-[200px]">{row.original.bookTitle}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{row.original.bookType}</p>
                </div>
            ),
        },
        {
            header: 'Status',
            accessorKey: 'bookStatus',
            enableSorting: false,
            cell: ({ row }) => <StatusPill status={row.original.bookStatus} />,
        },
        {
            header: 'Shelf',
            accessorKey: 'shelfLocation',
            enableSorting: false,
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium">{row.original.shelfLocation ?? '—'}</p>
                    <p className="text-xs text-gray-400">{row.original.shelfType}</p>
                </div>
            ),
        },
        {
            header: 'Condition',
            accessorKey: 'condition',
            enableSorting: false,
            cell: ({ row }) => (
                <span className={`text-sm font-medium ${conditionStyles[row.original.condition ?? ''] ?? 'text-gray-500'}`}>
                    {row.original.condition ?? '—'}
                </span>
            ),
        },
        {
            header: 'Acquired',
            accessorKey: 'acquisitionDate',
            enableSorting: false,
            cell: ({ row }) => (
                <div>
                    <p className="text-sm text-gray-500">{row.original.acquisitionDate ?? '—'}</p>
                    {row.original.purchasePrice != null && (
                        <p className="text-xs text-gray-400">Rs {row.original.purchasePrice.toFixed(2)}</p>
                    )}
                </div>
            ),
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-1 justify-end">
                    <EditButton label={`Edit copy ${row.original.barcode}`} onClick={() => setEditing(row.original)} />
                    <button
                        type="button"
                        aria-label={`Remove copy ${row.original.barcode}`}
                        title={row.original.hasOpenLoan ? 'On loan' : 'Remove'}
                        disabled={row.original.hasOpenLoan}
                        className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                        onClick={() => setRemoving(row.original)}
                    >
                        <BsTrash className="w-3.5 h-3.5" />
                    </button>
                </div>
            ),
        },
    ]

    return (
        <>
            <Dialog isOpen={editing !== undefined} onClose={() => setEditing(undefined)} width={520}>
                {editing !== undefined && (
                    <CopyForm
                        key={editing?.bookCopiesId ?? 'new'}
                        copy={editing}
                        initialBookId={bookFilter}
                        books={books}
                        statuses={statuses}
                        shelfTypes={shelfTypes}
                        onClose={() => setEditing(undefined)}
                    />
                )}
            </Dialog>
            <Dialog isOpen={!!removing} onClose={() => setRemoving(null)} width={420}>
                {removing && <ConfirmDelete copy={removing} onClose={() => setRemoving(null)} />}
            </Dialog>

            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="font-semibold text-xl">Book Copies</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            Manage all physical book copies and their locations
                        </p>
                    </div>
                    <Button
                        variant="solid"
                        type="button"
                        icon={<BsPlus className="w-4 h-4" />}
                        disabled={statuses.length === 0}
                        onClick={() => setEditing(null)}
                    >
                        Add Copy
                    </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {summary.map((s) => (
                        <div key={s.label} className={`rounded-xl p-4 ${s.style}`}>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{s.label}</p>
                            <p className="text-2xl font-bold">{s.value}</p>
                        </div>
                    ))}
                </div>

                <Card>
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                        <Input
                            prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                            aria-label="Search copies"
                            placeholder="Search by barcode, book or shelf…"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                            className="max-w-sm"
                        />
                        <Select
                            instanceId="book-filter"
                            aria-label="Filter by book"
                            placeholder="All books"
                            isClearable
                            options={books}
                            value={books.find((o) => o.value === bookFilter) ?? null}
                            onChange={(o) => { setBookFilter(o?.value ?? ''); setPageIndex(1) }}
                            className="w-64"
                        />
                        <Select
                            instanceId="status-filter"
                            aria-label="Filter by status"
                            placeholder="All statuses"
                            isClearable
                            options={statusNames}
                            value={statusNames.find((o) => o.value === statusFilter) ?? null}
                            onChange={(o) => { setStatusFilter(o?.value ?? ''); setPageIndex(1) }}
                            className="w-44"
                        />
                    </div>

                    {isError ? (
                        <p role="alert" className="py-8 text-center text-sm text-red-500">
                            Could not load the copies. Check that the API is running.
                        </p>
                    ) : (
                        <DataTable
                            className={narrowColumns}
                            columns={columns}
                            data={rows}
                            loading={isLoading}
                            noData={!isLoading && rows.length === 0}
                            pagingData={{ total: filtered.length, pageIndex: page, pageSize }}
                            onPaginationChange={setPageIndex}
                            onSelectChange={(size) => { setPageSize(size); setPageIndex(1) }}
                        />
                    )}
                </Card>
            </div>
        </>
    )
}

export default BookCopiesPage
