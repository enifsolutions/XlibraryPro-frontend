'use client'

import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Tabs from '@/components/ui/Tabs'
import Dialog from '@/components/ui/Dialog'
import { Form, FormItem } from '@/components/ui/Form'
import DataTable, { OnSortParam } from '@/components/shared/DataTable'
import {
    BsSearch, BsCurrencyDollar, BsCheckCircle,
    BsClock, BsExclamationTriangle, BsReceipt,
} from 'react-icons/bs'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Types — aligned with tblFine ────────────────────────────────────────────

type Fine = {
    fineId: string
    loanId: string
    entranceId: string
    memberName: string
    memberInitials: string
    bookTitle: string
    barcode: string
    dueDate: string
    daysOverdue: number
    fineAmount: number       // calculated: daysOverdue × fineRate
    amountPaid?: number      // tblFine.amount_paid
    paymentDate?: string     // tblFine.payment_date
    reason?: string          // tblFine.reason
    receiptNumber?: string   // tblFine.receipt_number
    notes?: string           // tblFine.notes
    status: 'Pending' | 'Paid' | 'Waived'
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const FINE_RATE = 50

const mockFines: Fine[] = [
    { fineId:'1', loanId:'2',  entranceId:'2', memberName:'Nimasha R.',  memberInitials:'NR', bookTitle:'Clean Code',                 barcode:'BC002', dueDate:'2026-04-22', daysOverdue:7,  fineAmount:7*FINE_RATE,  status:'Pending' },
    { fineId:'2', loanId:'5',  entranceId:'5', memberName:'Kasun A.',    memberInitials:'KA', bookTitle:'Rich Dad Poor Dad',          barcode:'BC005', dueDate:'2026-04-18', daysOverdue:11, fineAmount:11*FINE_RATE, status:'Pending' },
    { fineId:'3', loanId:'7',  entranceId:'3', memberName:'Priya M.',    memberInitials:'PM', bookTitle:'Design of Everyday Things',  barcode:'BC007', dueDate:'2026-04-15', daysOverdue:14, fineAmount:14*FINE_RATE, status:'Pending' },
    { fineId:'4', loanId:'11', entranceId:'8', memberName:'Sachini L.',  memberInitials:'SL', bookTitle:'Brave New World',            barcode:'BC011', dueDate:'2026-04-28', daysOverdue:1,  fineAmount:1*FINE_RATE,  status:'Pending' },
    { fineId:'5', loanId:'12', entranceId:'9', memberName:'Nuwan S.',    memberInitials:'NS', bookTitle:'Think and Grow Rich',        barcode:'BC012', dueDate:'2026-04-25', daysOverdue:4,  fineAmount:4*FINE_RATE,  status:'Pending' },
    { fineId:'6', loanId:'3',  entranceId:'1', memberName:'Ashan Perera',memberInitials:'AP', bookTitle:'Atomic Habits',              barcode:'BC003', dueDate:'2026-03-10', daysOverdue:5,  fineAmount:5*FINE_RATE,  status:'Paid',   amountPaid:250, paymentDate:'2026-03-16', receiptNumber:'REC-001', reason:'Overdue return' },
    { fineId:'7', loanId:'4',  entranceId:'3', memberName:'Dilshan K.',  memberInitials:'DK', bookTitle:'The Alchemist',              barcode:'BC004', dueDate:'2026-03-01', daysOverdue:3,  fineAmount:3*FINE_RATE,  status:'Paid',   amountPaid:150, paymentDate:'2026-03-05', receiptNumber:'REC-002', reason:'Overdue return' },
    { fineId:'8', loanId:'6',  entranceId:'4', memberName:'Sanduni M.',  memberInitials:'SM', bookTitle:'Sapiens',                   barcode:'BC006', dueDate:'2026-02-20', daysOverdue:2,  fineAmount:2*FINE_RATE,  status:'Waived', reason:'First offence waiver' },
]

const today = new Date().toISOString().split('T')[0]

// ─── Status pill ──────────────────────────────────────────────────────────────

const StatusPill = ({ status }: { status: Fine['status'] }) => {
    const styles = {
        Pending: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
        Paid:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        Waived:  'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
    }
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}>
            {status}
        </span>
    )
}

// ─── Payment dialog ───────────────────────────────────────────────────────────

const PaymentDialog = ({
    isOpen, fine, onClose,
}: { isOpen: boolean; fine: Fine | null; onClose: () => void }) => {
    const [amountPaid, setAmountPaid] = useState('')
    // const [receiptNumber, setReceiptNumber] = useState('')
    const [paymentDate, setPaymentDate] = useState(today)
    const [reason, setReason] = useState('Overdue return')
    const [notes, setNotes] = useState('')
    const [isWaiving, setIsWaiving] = useState(false)
    const [waiveReason, setWaiveReason] = useState('')

    // Pre-fill amount when fine changes
    if (fine && amountPaid === '') setAmountPaid(String(fine.fineAmount))

    const handleClose = () => {
        setAmountPaid('')
        // setReceiptNumber('')
        setPaymentDate(today)
        setReason('Overdue return')
        setNotes('')
        onClose()
        setIsWaiving(false)
        setWaiveReason('')
    }

    if (!fine) return null

    return (
        <Dialog isOpen={isOpen} onClose={handleClose} width={480}>
            <div className="p-6 overflow-y-auto max-h-[85vh]">
                {/* Header */}
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                        <BsCurrencyDollar className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                        <h5 className="font-semibold">Collect Fine Payment</h5>
                        <p className="text-sm text-gray-500 mt-0.5">{fine.bookTitle}</p>
                    </div>
                </div>

                {/* Fine summary */}
                <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 mb-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Member</span>
                        <span className="font-medium">{fine.memberName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Barcode</span>
                        <span className="font-mono text-xs">{fine.barcode}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Due date</span>
                        <span className="font-medium">{fine.dueDate}</span>
                    </div>
                    <div className="border-t border-gray-200 dark:border-gray-600 pt-2 mt-1 space-y-1.5">
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Days overdue</span>
                            <span className="text-red-600 font-medium">{fine.daysOverdue} days</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Rate</span>
                            <span className="text-gray-600">Rs {FINE_RATE} / day</span>
                        </div>
                        <div className="flex justify-between text-sm font-semibold border-t border-gray-200 dark:border-gray-600 pt-1.5">
                            <span className="text-red-600">Total Fine</span>
                            <span className="text-red-600 text-base">Rs {fine.fineAmount.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* Payment form — maps to tblFine columns */}
                <Form>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <FormItem label="Amount Paid (Rs)">
                            <Input
                                type="number"
                                value={amountPaid}
                                onChange={(e) => setAmountPaid(e.target.value)}
                                min="0"
                            />
                        </FormItem>
                        <FormItem label="Receipt Number">
                            <div className="flex items-center gap-2 h-10 px-3 rounded-lg bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600">
                                <BsReceipt className="w-3.5 h-3.5 text-gray-400" />
                                <span className="text-sm text-gray-400 italic">Auto-generated on save</span>
                            </div>
                        </FormItem>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <FormItem label="Payment Date">
                            <Input
                                type="date"
                                value={paymentDate}
                                onChange={(e) => setPaymentDate(e.target.value)}
                            />
                        </FormItem>
                        <FormItem label="Reason">
                            <Input
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                            />
                        </FormItem>
                    </div>
                    <FormItem label="Notes">
                        <Input
                            textArea
                            rows={2}
                            placeholder="Any additional notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </FormItem>
                </Form>

                {/* Waive option */}
                {/* Waive reason — shown only when waiving */}
                {isWaiving && (
                    <FormItem label="Waive Reason" className="mt-3">
                        <Input
                            placeholder="e.g. First offence, librarian discretion…"
                            value={waiveReason}
                            onChange={(e) => setWaiveReason(e.target.value)}
                        />
                    </FormItem>
                )}

                <div className="flex items-center justify-between mt-4">
                    <Button
                        type="button"
                        variant="plain"
                        customColorClass={() => 'text-amber-600 hover:bg-amber-50 border-amber-200 dark:hover:bg-amber-500/10'}
                        onClick={() => setIsWaiving(!isWaiving)}
                    >
                        {isWaiving ? 'Cancel Waive' : 'Waive Fine'}
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="plain" onClick={handleClose}>Cancel</Button>
                        {isWaiving ? (
                            <Button
                                type="button"
                                variant="solid"
                                customColorClass={() => 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500'}
                                onClick={handleClose}
                            >
                                Confirm Waive
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="solid"
                                icon={<BsCheckCircle className="w-4 h-4" />}
                                onClick={handleClose}
                            >
                                Confirm Payment
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </Dialog>
    )
}

// ─── Fines page ───────────────────────────────────────────────────────────────

const FinesPage = () => {
    const [search, setSearch] = useState('')
    const [activeTab, setActiveTab] = useState('all')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sorting, setSorting] = useState<OnSortParam>({ key: '', order: '' })
    const [payFine, setPayFine] = useState<Fine | null>(null)
    
    
    const tabFilters: Record<string, Fine['status'][]> = {
        all:     ['Pending', 'Paid', 'Waived'],
        pending: ['Pending'],
        paid:    ['Paid'],
        waived:  ['Waived'],
    }

    const filtered = mockFines.filter((f) => {
        const matchTab = tabFilters[activeTab].includes(f.status)
        const q = search.toLowerCase()
        const matchSearch =
            f.memberName.toLowerCase().includes(q) ||
            f.bookTitle.toLowerCase().includes(q) ||
            f.barcode.toLowerCase().includes(q) ||
            (f.receiptNumber ?? '').toLowerCase().includes(q)
        return matchTab && matchSearch
    })

    const counts = {
        all:     mockFines.length,
        pending: mockFines.filter((f) => f.status === 'Pending').length,
        paid:    mockFines.filter((f) => f.status === 'Paid').length,
        waived:  mockFines.filter((f) => f.status === 'Waived').length,
    }

    const totalPending = mockFines
        .filter((f) => f.status === 'Pending')
        .reduce((sum, f) => sum + f.fineAmount, 0)

    const totalCollected = mockFines
        .filter((f) => f.status === 'Paid')
        .reduce((sum, f) => sum + (f.amountPaid ?? 0), 0)

    const columns: ColumnDef<Fine>[] = [
        {
            header: 'Member',
            accessorKey: 'memberName',
            cell: ({ row }) => (
                <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-[10px] font-semibold text-red-700 dark:text-red-300">
                            {row.original.memberInitials}
                        </span>
                    </div>
                    <span className="text-sm font-medium">{row.original.memberName}</span>
                </div>
            ),
        },
        {
            header: 'Book',
            accessorKey: 'bookTitle',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm truncate max-w-[160px]">{row.original.bookTitle}</p>
                    <p className="text-xs text-gray-400 font-mono">{row.original.barcode}</p>
                </div>
            ),
        },
        {
            header: 'Due Date',
            accessorKey: 'dueDate',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500">{row.original.dueDate}</span>
            ),
        },
        {
            header: 'Overdue',
            accessorKey: 'daysOverdue',
            cell: ({ row }) => (
                <div className="flex items-center gap-1">
                    <BsClock className="w-3.5 h-3.5 text-red-400" />
                    <span className="text-sm text-red-600 dark:text-red-400 font-medium">
                        {row.original.daysOverdue}d
                    </span>
                </div>
            ),
        },
        {
            header: 'Fine Amount',
            accessorKey: 'fineAmount',
            cell: ({ row }) => (
                <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                    Rs {row.original.fineAmount.toLocaleString()}
                </span>
            ),
        },
        {
            header: 'Paid',
            accessorKey: 'amountPaid',
            cell: ({ row }) => (
                <div>
                    <span className="text-sm font-medium">
                        {row.original.amountPaid != null
                            ? `Rs ${row.original.amountPaid.toLocaleString()}`
                            : '—'}
                    </span>
                    {row.original.receiptNumber && (
                        <p className="text-xs text-gray-400 font-mono mt-0.5">
                            {row.original.receiptNumber}
                        </p>
                    )}
                </div>
            ),
        },
        {
            header: 'Status',
            accessorKey: 'status',
            cell: ({ row }) => <StatusPill status={row.original.status} />,
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => row.original.status === 'Pending' ? (
                <Button
                    size="sm"
                    variant="solid"
                    type="button"
                    icon={<BsCurrencyDollar className="w-3.5 h-3.5" />}
                    onClick={() => setPayFine(row.original)}
                >
                    Collect
                </Button>
            ) : null,
        },
    ]

    const onPaginationChange = useCallback((page: number) => setPageIndex(page), [])
    const onSelectChange = useCallback((size: number) => { setPageSize(size); setPageIndex(1) }, [])
    const onSort = useCallback((sort: OnSortParam) => setSorting(sort), [])
    

    return (
        <>
            <PaymentDialog
                isOpen={!!payFine}
                fine={payFine}
                onClose={() => setPayFine(null)}
            />

            <div className="flex flex-col gap-4">
                <div>
                    <h3 className="font-semibold text-xl">Fines</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                        Manage overdue fines and payment records
                    </p>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20">
                        <div className="flex items-center gap-2 mb-1">
                            <BsCurrencyDollar className="w-4 h-4 text-red-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Pending Fines</span>
                        </div>
                        <p className="text-2xl font-bold text-red-700 dark:text-red-300">
                            Rs {totalPending.toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{counts.pending} unpaid records</p>
                    </div>
                    <div className="rounded-xl p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                        <div className="flex items-center gap-2 mb-1">
                            <BsCheckCircle className="w-4 h-4 text-emerald-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Total Collected</span>
                        </div>
                        <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                            Rs {totalCollected.toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{counts.paid} paid records</p>
                    </div>
                    <div className="rounded-xl p-4 bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2 mb-1">
                            <BsExclamationTriangle className="w-4 h-4 text-gray-400" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Waived</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">
                            {counts.waived}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">fine records waived</p>
                    </div>
                </div>

                {/* Table */}
                <Card bodyClass="p-0">
                    <Tabs
                        defaultValue="all"
                        onChange={(val) => { setActiveTab(val as string); setPageIndex(1) }}
                    >
                        <div className="border-b border-gray-100 dark:border-gray-700 px-4">
                            <Tabs.TabList>
                                {[
                                    { value:'all',     label:`All (${counts.all})`         },
                                    { value:'pending', label:`Pending (${counts.pending})`  },
                                    { value:'paid',    label:`Paid (${counts.paid})`        },
                                    { value:'waived',  label:`Waived (${counts.waived})`    },
                                ].map((t) => (
                                    <Tabs.TabNav key={t.value} value={t.value} className="py-3 px-2 text-sm">
                                        {t.label}
                                    </Tabs.TabNav>
                                ))}
                            </Tabs.TabList>
                        </div>

                        <div className="p-4">
                            <div className="mb-4">
                                <Input
                                    prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                                    placeholder="Search by member, book, barcode or receipt…"
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                                    className="max-w-sm"
                                />
                            </div>
                            {['all','pending','paid','waived'].map((tab) => (
                                <Tabs.TabContent key={tab} value={tab}>
                                    <DataTable
                                        columns={columns}
                                        data={filtered}
                                        loading={false}
                                        pagingData={{ total: filtered.length, pageIndex, pageSize }}
                                        onPaginationChange={onPaginationChange}
                                        onSelectChange={onSelectChange}
                                        onSort={onSort}
                                    />
                                </Tabs.TabContent>
                            ))}
                        </div>
                    </Tabs>
                </Card>
            </div>
        </>
    )
}

export default FinesPage