'use client'

import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Dialog from '@/components/ui/Dialog'
import { Form, FormItem } from '@/components/ui/Form'
import DataTable, { OnSortParam } from '@/components/shared/DataTable'
import {
    BsSearch, BsPlus, BsPencil, BsTrash,
    BsUpcScan, BsBookHalf, BsExclamationTriangle,
} from 'react-icons/bs'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Types — aligned with tblbook_copies ─────────────────────────────────────

type BookCopy = {
    bookCopiesId: string
    barcodeId: string          // tblbook_copies.barcode_id
    bookId: string             // FK → tblbook
    bookTitle: string          // populated
    bookType: string           // populated
    bookStatusId: string       // FK → tblBook_status
    bookStatus: string         // populated
    shelfTypeId?: string       // FK → tblShelf_type
    shelfType?: string         // populated
    shelfLocation?: string     // tblbook_copies.shelf_location
    acquisitionDate?: string   // tblbook_copies.acquisition_date
    condition?: string         // tblbook_copies.condition
    notes?: string             // tblbook_copies.notes
}

// ─── Static options (replace with API) ───────────────────────────────────────

const bookOptions = [
    { value:'1', label:"Harry Potter & the Sorcerer's Stone" },
    { value:'2', label:'Clean Code' },
    { value:'3', label:'Atomic Habits' },
    { value:'4', label:'The Alchemist' },
    { value:'5', label:'Sapiens' },
    { value:'6', label:'Rich Dad Poor Dad' },
    { value:'7', label:'1984' },
]

const bookStatusOptions = [
    { value:'1', label:'Available' },
    { value:'2', label:'Issued' },
    { value:'3', label:'Lost' },
    { value:'4', label:'Damaged' },
    { value:'5', label:'Under Repair' },
]

const shelfTypeOptions = [
    { value:'1', label:'General' },
    { value:'2', label:'Reference' },
    { value:'3', label:'Periodical' },
    { value:'4', label:'Reserved' },
]

const conditionOptions = [
    { value:'Good', label:'Good' },
    { value:'Fair', label:'Fair' },
    { value:'Poor', label:'Poor' },
    { value:'Damaged', label:'Damaged' },
]

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockCopies: BookCopy[] = [
    { bookCopiesId:'1',  barcodeId:'BC001', bookId:'1', bookTitle:"Harry Potter & the Sorcerer's Stone", bookType:'Fiction',     bookStatusId:'1', bookStatus:'Available',   shelfTypeId:'1', shelfType:'General',   shelfLocation:'A-12', acquisitionDate:'2024-01-10', condition:'Good' },
    { bookCopiesId:'2',  barcodeId:'BC002', bookId:'2', bookTitle:'Clean Code',                          bookType:'Non-Fiction', bookStatusId:'2', bookStatus:'Issued',      shelfTypeId:'1', shelfType:'General',   shelfLocation:'B-05', acquisitionDate:'2024-01-10', condition:'Good' },
    { bookCopiesId:'3',  barcodeId:'BC003', bookId:'3', bookTitle:'Atomic Habits',                       bookType:'Non-Fiction', bookStatusId:'1', bookStatus:'Available',   shelfTypeId:'1', shelfType:'General',   shelfLocation:'C-08', acquisitionDate:'2024-02-01', condition:'Good' },
    { bookCopiesId:'4',  barcodeId:'BC004', bookId:'4', bookTitle:'The Alchemist',                       bookType:'Fiction',     bookStatusId:'1', bookStatus:'Available',   shelfTypeId:'1', shelfType:'General',   shelfLocation:'A-20', acquisitionDate:'2024-02-01', condition:'Fair' },
    { bookCopiesId:'5',  barcodeId:'BC005', bookId:'6', bookTitle:'Rich Dad Poor Dad',                   bookType:'Non-Fiction', bookStatusId:'2', bookStatus:'Issued',      shelfTypeId:'1', shelfType:'General',   shelfLocation:'D-03', acquisitionDate:'2024-02-15', condition:'Good' },
    { bookCopiesId:'6',  barcodeId:'BC006', bookId:'5', bookTitle:'Sapiens',                             bookType:'Non-Fiction', bookStatusId:'1', bookStatus:'Available',   shelfTypeId:'1', shelfType:'General',   shelfLocation:'C-12', acquisitionDate:'2024-03-01', condition:'Good' },
    { bookCopiesId:'7',  barcodeId:'BC007', bookId:'7', bookTitle:'1984',                                bookType:'Fiction',     bookStatusId:'2', bookStatus:'Issued',      shelfTypeId:'2', shelfType:'Reference', shelfLocation:'E-01', acquisitionDate:'2024-03-01', condition:'Fair' },
    { bookCopiesId:'8',  barcodeId:'BC008', bookId:'1', bookTitle:"Harry Potter & the Sorcerer's Stone", bookType:'Fiction',     bookStatusId:'1', bookStatus:'Available',   shelfTypeId:'1', shelfType:'General',   shelfLocation:'A-13', acquisitionDate:'2024-03-15', condition:'Good' },
    { bookCopiesId:'9',  barcodeId:'BC009', bookId:'3', bookTitle:'Atomic Habits',                       bookType:'Non-Fiction', bookStatusId:'4', bookStatus:'Damaged',     shelfTypeId:'1', shelfType:'General',   shelfLocation:'C-09', acquisitionDate:'2024-04-01', condition:'Poor' },
    { bookCopiesId:'10', barcodeId:'BC010', bookId:'2', bookTitle:'Clean Code',                          bookType:'Non-Fiction', bookStatusId:'5', bookStatus:'Under Repair', shelfTypeId:'1', shelfType:'General',  shelfLocation:'B-06', acquisitionDate:'2024-04-01', condition:'Damaged' },
]

// ─── Status pill ──────────────────────────────────────────────────────────────

const StatusPill = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        'Available':    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        'Issued':       'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
        'Damaged':      'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
        'Lost':         'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
        'Under Repair': 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    }
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? styles['Lost']}`}>
            {status}
        </span>
    )
}

// ─── Condition pill ───────────────────────────────────────────────────────────

const ConditionPill = ({ condition }: { condition?: string }) => {
    if (!condition) return <span className="text-gray-400 text-sm">—</span>
    const styles: Record<string, string> = {
        'Good':    'text-emerald-600 dark:text-emerald-400',
        'Fair':    'text-amber-600 dark:text-amber-400',
        'Poor':    'text-orange-600 dark:text-orange-400',
        'Damaged': 'text-red-600 dark:text-red-400',
    }
    return (
        <span className={`text-sm font-medium ${styles[condition] ?? 'text-gray-500'}`}>
            {condition}
        </span>
    )
}

// ─── Copy form dialog ─────────────────────────────────────────────────────────

type CopyFormState = {
    bookId: { value: string; label: string } | null
    barcodeId: string
    bookStatusId: { value: string; label: string } | null
    shelfTypeId: { value: string; label: string } | null
    shelfLocation: string
    acquisitionDate: string
    condition: { value: string; label: string } | null
    notes: string
}

const emptyForm: CopyFormState = {
    bookId: null,
    barcodeId: '',
    bookStatusId: { value:'1', label:'Available' },
    shelfTypeId: { value:'1', label:'General' },
    shelfLocation: '',
    acquisitionDate: '',
    condition: { value:'Good', label:'Good' },
    notes: '',
}

const CopyDialog = ({
    isOpen,
    editCopy,
    onClose,
}: {
    isOpen: boolean
    editCopy: BookCopy | null
    onClose: () => void
}) => {
    const isEdit = !!editCopy

    const [form, setForm] = useState<CopyFormState>(() =>
        editCopy ? {
            bookId:          bookOptions.find((o) => o.value === editCopy.bookId)
                                ? { value: editCopy.bookId, label: editCopy.bookTitle }
                                : null,
            barcodeId:       editCopy.barcodeId,
            bookStatusId:    { value: editCopy.bookStatusId, label: editCopy.bookStatus },
            shelfTypeId:     editCopy.shelfTypeId
                                ? { value: editCopy.shelfTypeId, label: editCopy.shelfType ?? '' }
                                : null,
            shelfLocation:   editCopy.shelfLocation ?? '',
            acquisitionDate: editCopy.acquisitionDate ?? '',
            condition:       editCopy.condition
                                ? { value: editCopy.condition, label: editCopy.condition }
                                : null,
            notes:           editCopy.notes ?? '',
        } : emptyForm
    )

    const set = (key: keyof CopyFormState, val: unknown) =>
        setForm((prev) => ({ ...prev, [key]: val }))

    const handleClose = () => {
        setForm(emptyForm)
        onClose()
    }

    return (
        <Dialog isOpen={isOpen} onClose={handleClose} width={520}>
            <div className="p-6 overflow-y-auto max-h-[85vh]">
                {/* Header */}
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                        <BsBookHalf className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                        <h5 className="font-semibold">{isEdit ? 'Edit Book Copy' : 'Add Book Copy'}</h5>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {isEdit ? `Barcode: ${editCopy.barcodeId}` : 'Register a new physical copy'}
                        </p>
                    </div>
                </div>

                <Form>
                    {/* Book */}
                    <FormItem label="Book" className="mb-3">
                        <Select
                            placeholder="Select book"
                            options={bookOptions}
                            value={form.bookId}
                            onChange={(v) => set('bookId', v)}
                            isDisabled={isEdit} // can't change book on existing copy
                        />
                        {isEdit && (
                            <p className="text-xs text-gray-400 mt-1">
                                Book cannot be changed on an existing copy
                            </p>
                        )}
                    </FormItem>

                    {/* Barcode */}
                    <FormItem label="Barcode" className="mb-3">
                        <Input
                            prefix={<BsUpcScan className="text-gray-400 w-4 h-4" />}
                            placeholder="e.g. BC011"
                            value={form.barcodeId}
                            onChange={(e) => set('barcodeId', e.target.value)}
                            disabled={isEdit} // barcode is immutable after creation
                        />
                        {isEdit && (
                            <p className="text-xs text-gray-400 mt-1">
                                Barcode cannot be changed after creation
                            </p>
                        )}
                    </FormItem>

                    {/* Status + Condition */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <FormItem label="Status">
                            <Select
                                placeholder="Select status"
                                options={bookStatusOptions}
                                value={form.bookStatusId}
                                onChange={(v) => set('bookStatusId', v)}
                            />
                        </FormItem>
                        <FormItem label="Condition">
                            <Select
                                placeholder="Select condition"
                                options={conditionOptions}
                                value={form.condition}
                                onChange={(v) => set('condition', v)}
                            />
                        </FormItem>
                    </div>

                    {/* Shelf type + location */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <FormItem label="Shelf Type">
                            <Select
                                placeholder="Select shelf type"
                                options={shelfTypeOptions}
                                value={form.shelfTypeId}
                                onChange={(v) => set('shelfTypeId', v)}
                            />
                        </FormItem>
                        <FormItem label="Shelf Location">
                            <Input
                                placeholder="e.g. A-12"
                                value={form.shelfLocation}
                                onChange={(e) => set('shelfLocation', e.target.value)}
                            />
                        </FormItem>
                    </div>

                    {/* Acquisition date */}
                    <FormItem label="Acquisition Date" className="mb-3">
                        <Input
                            type="date"
                            value={form.acquisitionDate}
                            onChange={(e) => set('acquisitionDate', e.target.value)}
                        />
                    </FormItem>

                    {/* Notes */}
                    <FormItem label="Notes">
                        <Input
                            textArea
                            rows={2}
                            placeholder="Any notes about this copy"
                            value={form.notes}
                            onChange={(e) => set('notes', e.target.value)}
                        />
                    </FormItem>
                </Form>

                <div className="flex justify-end gap-2 mt-5">
                    <Button variant="plain" type="button" onClick={handleClose}>Cancel</Button>
                    <Button variant="solid" type="button" onClick={handleClose}>
                        {isEdit ? 'Update Copy' : 'Add Copy'}
                    </Button>
                </div>
            </div>
        </Dialog>
    )
}

// ─── Confirm delete ───────────────────────────────────────────────────────────

const ConfirmDelete = ({
    isOpen, barcode, onConfirm, onClose,
}: { isOpen: boolean; barcode: string; onConfirm: () => void; onClose: () => void }) => (
    <Dialog isOpen={isOpen} onClose={onClose} width={400}>
        <div className="p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                <BsExclamationTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h5 className="font-semibold mb-1">Delete copy</h5>
            <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete copy&nbsp;
                <span className="font-mono font-medium text-gray-700 dark:text-gray-300">{barcode}</span>?
                This cannot be undone.
            </p>
            <div className="flex gap-2 justify-center">
                <Button variant="plain" onClick={onClose}>Cancel</Button>
                <Button
                    type="button"
                    variant="solid"
                    customColorClass={() => 'bg-red-500 hover:bg-red-600 text-white border-red-500'}
                    onClick={() => { onConfirm(); onClose() }}
                >
                    Delete
                </Button>
            </div>
        </div>
    </Dialog>
)

// ─── Book Copies page ─────────────────────────────────────────────────────────

const BookCopiesPage = () => {
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<{ value: string; label: string } | null>(null)
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sorting, setSorting] = useState<OnSortParam>({ key: '', order: '' })
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editCopy, setEditCopy] = useState<BookCopy | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<BookCopy | null>(null)

    const filtered = mockCopies.filter((c) => {
        const q = search.toLowerCase()
        const matchSearch =
            c.barcodeId.toLowerCase().includes(q) ||
            c.bookTitle.toLowerCase().includes(q) ||
            (c.shelfLocation ?? '').toLowerCase().includes(q)
        const matchStatus = !statusFilter || c.bookStatus === statusFilter.label
        return matchSearch && matchStatus
    })

    // Summary counts
    const counts = {
        total:      mockCopies.length,
        available:  mockCopies.filter((c) => c.bookStatus === 'Available').length,
        issued:     mockCopies.filter((c) => c.bookStatus === 'Issued').length,
        damaged:    mockCopies.filter((c) => c.bookStatus === 'Damaged' || c.bookStatus === 'Under Repair').length,
    }

    const openAdd  = () => { setEditCopy(null); setDialogOpen(true) }
    const openEdit = (copy: BookCopy) => { setEditCopy(copy); setDialogOpen(true) }

    const columns: ColumnDef<BookCopy>[] = [
        {
            header: 'Barcode',
            accessorKey: 'barcodeId',
            cell: ({ row }) => (
                <span className="font-mono text-sm font-medium text-blue-600 dark:text-blue-400">
                    {row.original.barcodeId}
                </span>
            ),
        },
        {
            header: 'Book',
            accessorKey: 'bookTitle',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium truncate max-w-[200px]">
                        {row.original.bookTitle}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{row.original.bookType}</p>
                </div>
            ),
        },
        {
            header: 'Status',
            accessorKey: 'bookStatus',
            cell: ({ row }) => <StatusPill status={row.original.bookStatus} />,
        },
        {
            header: 'Shelf',
            accessorKey: 'shelfLocation',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium">{row.original.shelfLocation ?? '—'}</p>
                    <p className="text-xs text-gray-400">{row.original.shelfType ?? ''}</p>
                </div>
            ),
        },
        {
            header: 'Condition',
            accessorKey: 'condition',
            cell: ({ row }) => <ConditionPill condition={row.original.condition} />,
        },
        {
            header: 'Acquired',
            accessorKey: 'acquisitionDate',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500">
                    {row.original.acquisitionDate ?? '—'}
                </span>
            ),
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-1 justify-end">
                    <button
                        type="button"
                        className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                        title="Edit"
                        onClick={() => openEdit(row.original)}
                    >
                        <BsPencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                        type="button"
                        className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                        title="Delete"
                        onClick={() => setDeleteTarget(row.original)}
                    >
                        <BsTrash className="w-3.5 h-3.5" />
                    </button>
                </div>
            ),
        },
    ]

    const onPaginationChange = useCallback((page: number) => setPageIndex(page), [])
    const onSelectChange     = useCallback((size: number) => { setPageSize(size); setPageIndex(1) }, [])
    const onSort             = useCallback((sort: OnSortParam) => setSorting(sort), [])

    return (
        <>
            <CopyDialog
                isOpen={dialogOpen}
                editCopy={editCopy}
                onClose={() => setDialogOpen(false)}
            />
            <ConfirmDelete
                isOpen={!!deleteTarget}
                barcode={deleteTarget?.barcodeId ?? ''}
                onConfirm={() => setDeleteTarget(null)}
                onClose={() => setDeleteTarget(null)}
            />

            <div className="flex flex-col gap-4">
                {/* Header */}
                <div className="flex items-center justify-between">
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
                        onClick={openAdd}
                    >
                        Add Copy
                    </Button>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-4 gap-3">
                    {[
                        { label:'Total Copies',    value: counts.total,     bg:'bg-gray-50 dark:bg-gray-700/30',           text:'text-gray-700 dark:text-gray-200'           },
                        { label:'Available',       value: counts.available,  bg:'bg-emerald-50 dark:bg-emerald-500/10',     text:'text-emerald-700 dark:text-emerald-300'     },
                        { label:'Issued',          value: counts.issued,     bg:'bg-blue-50 dark:bg-blue-500/10',           text:'text-blue-700 dark:text-blue-300'           },
                        { label:'Damaged / Repair',value: counts.damaged,    bg:'bg-red-50 dark:bg-red-500/10',             text:'text-red-700 dark:text-red-300'             },
                    ].map((s) => (
                        <div key={s.label} className={`rounded-xl p-4 ${s.bg}`}>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{s.label}</p>
                            <p className={`text-2xl font-bold ${s.text}`}>{s.value}</p>
                        </div>
                    ))}
                </div>

                {/* Table */}
                <Card>
                    {/* Filters */}
                    <div className="flex items-center gap-3 mb-4">
                        <Input
                            prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                            placeholder="Search by barcode, book or shelf…"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                            className="max-w-sm"
                        />
                        <Select
                            placeholder="All statuses"
                            options={bookStatusOptions}
                            value={statusFilter}
                            onChange={(v) => {
                                setStatusFilter(v as { value: string; label: string } | null)
                                setPageIndex(1)
                            }}
                            className="w-44"
                        />
                        {statusFilter && (
                            <button
                                type="button"
                                className="text-xs text-primary hover:underline"
                                onClick={() => setStatusFilter(null)}
                            >
                                Clear filter
                            </button>
                        )}
                    </div>

                    <DataTable
                        columns={columns}
                        data={filtered}
                        loading={false}
                        pagingData={{ total: filtered.length, pageIndex, pageSize }}
                        onPaginationChange={onPaginationChange}
                        onSelectChange={onSelectChange}
                        onSort={onSort}
                    />
                </Card>
            </div>
        </>
    )
}

export default BookCopiesPage