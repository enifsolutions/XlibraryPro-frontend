'use client'

import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Tabs from '@/components/ui/Tabs'
import Dialog from '@/components/ui/Dialog'
import DataTable, { OnSortParam } from '@/components/shared/DataTable'
import { BsSearch, BsPlus, BsArrowReturnLeft, BsEye, BsExclamationTriangle } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Types ────────────────────────────────────────────────────────────────────

type Loan = {
    loanId: string
    memberName: string
    bookTitle: string
    barcode: string
    issueDate: string
    dueDate: string
    returnDate?: string
    loanStatus: 'Active' | 'Overdue' | 'Returned' | 'Renewed'
    daysOverdue?: number
    fineAmount?: number
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockLoans: Loan[] = [
    { loanId:'1',  memberName:'Ashan Perera',    bookTitle:"Harry Potter & the Sorcerer's Stone", barcode:'BC001', issueDate:'2026-04-01', dueDate:'2026-05-01', loanStatus:'Active' },
    { loanId:'2',  memberName:'Nimasha R.',       bookTitle:'Clean Code',                          barcode:'BC002', issueDate:'2026-03-22', dueDate:'2026-04-22', loanStatus:'Overdue',  daysOverdue:7,  fineAmount:350 },
    { loanId:'3',  memberName:'Dilshan K.',       bookTitle:'Atomic Habits',                       barcode:'BC003', issueDate:'2026-04-05', dueDate:'2026-05-05', loanStatus:'Active' },
    { loanId:'4',  memberName:'Sanduni M.',       bookTitle:'The Alchemist',                       barcode:'BC004', issueDate:'2026-04-08', dueDate:'2026-04-28', loanStatus:'Active' },
    { loanId:'5',  memberName:'Kasun A.',         bookTitle:'Rich Dad Poor Dad',                   barcode:'BC005', issueDate:'2026-03-18', dueDate:'2026-04-18', loanStatus:'Overdue',  daysOverdue:11, fineAmount:550 },
    { loanId:'6',  memberName:'Thilini W.',       bookTitle:'Sapiens',                             barcode:'BC006', issueDate:'2026-03-10', dueDate:'2026-04-10', loanStatus:'Returned', returnDate:'2026-04-09' },
    { loanId:'7',  memberName:'Priya M.',         bookTitle:'Design of Everyday Things',           barcode:'BC007', issueDate:'2026-03-15', dueDate:'2026-04-15', loanStatus:'Overdue',  daysOverdue:14, fineAmount:700 },
    { loanId:'8',  memberName:'Thilak F.',        bookTitle:'1984',                                barcode:'BC008', issueDate:'2026-04-10', dueDate:'2026-05-10', loanStatus:'Active' },
    { loanId:'9',  memberName:'Ruvini B.',        bookTitle:'The Great Gatsby',                    barcode:'BC009', issueDate:'2026-04-15', dueDate:'2026-05-15', loanStatus:'Renewed' },
    { loanId:'10', memberName:'Janitha D.',       bookTitle:'Think and Grow Rich',                 barcode:'BC010', issueDate:'2026-03-20', dueDate:'2026-04-20', loanStatus:'Returned', returnDate:'2026-04-18' },
]

// ─── Status badge ─────────────────────────────────────────────────────────────

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        Active:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        Overdue:  'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
        Returned: 'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
        Renewed:  'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
    }
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? styles.Active}`}>
            {status}
        </span>
    )
}

// ─── Return confirm dialog ────────────────────────────────────────────────────

const ReturnDialog = ({
    isOpen, loan, onConfirm, onClose,
}: { isOpen: boolean; loan: Loan | null; onConfirm: () => void; onClose: () => void }) => (
    <Dialog isOpen={isOpen} onClose={onClose} width={420}>
        <div className="p-6">
            <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <BsArrowReturnLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <h5 className="font-semibold">Process Return</h5>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        Confirm return of this book
                    </p>
                </div>
            </div>

            {loan && (
                <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 mb-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Book</span>
                        <span className="font-medium text-right max-w-[200px] truncate">{loan.bookTitle}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Member</span>
                        <span className="font-medium">{loan.memberName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Due date</span>
                        <span className="font-medium">{loan.dueDate}</span>
                    </div>
                    {loan.loanStatus === 'Overdue' && (
                        <>
                            <div className="border-t border-gray-200 dark:border-gray-600 my-1" />
                            <div className="flex justify-between text-sm">
                                <span className="text-red-500">Days overdue</span>
                                <span className="font-medium text-red-600">{loan.daysOverdue} days</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-red-500">Fine amount</span>
                                <span className="font-semibold text-red-600">Rs {loan.fineAmount?.toLocaleString()}</span>
                            </div>
                        </>
                    )}
                </div>
            )}

            {loan?.loanStatus === 'Overdue' && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 mb-4">
                    <BsExclamationTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                        A fine record will be created automatically. Collect payment separately.
                    </p>
                </div>
            )}

            <div className="flex justify-end gap-2">
                <Button variant="plain" onClick={onClose}>Cancel</Button>
                <Button variant="solid" onClick={() => { onConfirm(); onClose() }}>
                    Confirm Return
                </Button>
            </div>
        </div>
    </Dialog>
)

// ─── Loans page ───────────────────────────────────────────────────────────────

const LoansPage = () => {
    const router = useRouter()
    const [search, setSearch] = useState('')
    const [activeTab, setActiveTab] = useState('all')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sorting, setSorting] = useState<OnSortParam>({ key: '', order: '' })
    const [returnLoan, setReturnLoan] = useState<Loan | null>(null)

    const tabFilters: Record<string, Loan['loanStatus'][]> = {
        all:      ['Active', 'Overdue', 'Returned', 'Renewed'],
        active:   ['Active', 'Renewed'],
        overdue:  ['Overdue'],
        returned: ['Returned'],
    }

    const filtered = mockLoans.filter((l) => {
        const matchTab = tabFilters[activeTab].includes(l.loanStatus)
        const q = search.toLowerCase()
        const matchSearch =
            l.memberName.toLowerCase().includes(q) ||
            l.bookTitle.toLowerCase().includes(q) ||
            l.barcode.toLowerCase().includes(q)
        return matchTab && matchSearch
    })

    const counts = {
        all:      mockLoans.length,
        active:   mockLoans.filter((l) => l.loanStatus === 'Active' || l.loanStatus === 'Renewed').length,
        overdue:  mockLoans.filter((l) => l.loanStatus === 'Overdue').length,
        returned: mockLoans.filter((l) => l.loanStatus === 'Returned').length,
    }

    const columns: ColumnDef<Loan>[] = [
        {
            header: 'Member',
            accessorKey: 'memberName',
            cell: ({ row }) => (
                <span className="font-medium text-sm">{row.original.memberName}</span>
            ),
        },
        {
            header: 'Book',
            accessorKey: 'bookTitle',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm font-medium truncate max-w-[200px]">{row.original.bookTitle}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{row.original.barcode}</p>
                </div>
            ),
        },
        {
            header: 'Issue Date',
            accessorKey: 'issueDate',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500">{row.original.issueDate}</span>
            ),
        },
        {
            header: 'Due Date',
            accessorKey: 'dueDate',
            cell: ({ row }) => (
                <span className={`text-sm font-medium ${row.original.loanStatus === 'Overdue' ? 'text-red-600 dark:text-red-400' : ''}`}>
                    {row.original.dueDate}
                </span>
            ),
        },
        {
            header: 'Status',
            accessorKey: 'loanStatus',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <StatusBadge status={row.original.loanStatus} />
                    {row.original.loanStatus === 'Overdue' && (
                        <span className="text-xs text-red-500">{row.original.daysOverdue}d late</span>
                    )}
                </div>
            ),
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-1 justify-end">
                    <button
                        className="p-1.5 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                        title="View"
                        onClick={() => router.push(`/loans/${row.original.loanId}`)}
                    >
                        <BsEye className="w-4 h-4" />
                    </button>
                    {(row.original.loanStatus === 'Active' || row.original.loanStatus === 'Overdue' || row.original.loanStatus === 'Renewed') && (
                        <button
                            className="p-1.5 rounded text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                            title="Return"
                            onClick={() => setReturnLoan(row.original)}
                        >
                            <BsArrowReturnLeft className="w-4 h-4" />
                        </button>
                    )}
                </div>
            ),
        },
    ]

    const onPaginationChange = useCallback((page: number) => setPageIndex(page), [])
    const onSelectChange = useCallback((size: number) => { setPageSize(size); setPageIndex(1) }, [])
    const onSort = useCallback((sort: OnSortParam) => setSorting(sort), [])

    return (
        <>
            <ReturnDialog
                isOpen={!!returnLoan}
                loan={returnLoan}
                onConfirm={() => { setReturnLoan(null) }}
                onClose={() => setReturnLoan(null)}
            />

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-semibold text-xl">Loans</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            Track all book loans and returns
                        </p>
                    </div>
                    <Button
                        variant="solid"
                        icon={<BsPlus className="w-4 h-4" />}
                        onClick={() => router.push('/loans/issue')}
                    >
                        Issue Loan
                    </Button>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-4 gap-3">
                    {[
                        { label: 'Total Loans',   value: counts.all,      color: 'text-gray-700 dark:text-gray-200',    bg: 'bg-gray-50 dark:bg-gray-700/30' },
                        { label: 'Active',        value: counts.active,   color: 'text-emerald-700 dark:text-emerald-300', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
                        { label: 'Overdue',       value: counts.overdue,  color: 'text-red-700 dark:text-red-300',       bg: 'bg-red-50 dark:bg-red-500/10' },
                        { label: 'Returned',      value: counts.returned, color: 'text-blue-700 dark:text-blue-300',     bg: 'bg-blue-50 dark:bg-blue-500/10' },
                    ].map((s) => (
                        <div key={s.label} className={`rounded-xl p-4 ${s.bg}`}>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{s.label}</p>
                            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                        </div>
                    ))}
                </div>

                <Card bodyClass="p-0">
                    {/* Tabs */}
                    <Tabs
                        defaultValue="all"
                        onChange={(val) => { setActiveTab(val as string); setPageIndex(1) }}
                    >
                        <div className="border-b border-gray-100 dark:border-gray-700 px-4">
                            <Tabs.TabList>
                                {[
                                    { value:'all',      label:`All (${counts.all})`          },
                                    { value:'active',   label:`Active (${counts.active})`     },
                                    { value:'overdue',  label:`Overdue (${counts.overdue})`   },
                                    { value:'returned', label:`Returned (${counts.returned})` },
                                ].map((t) => (
                                    <Tabs.TabNav key={t.value} value={t.value} className="py-3 px-2 text-sm">
                                        {t.label}
                                    </Tabs.TabNav>
                                ))}
                            </Tabs.TabList>
                        </div>

                        <div className="p-4">
                            {/* Search */}
                            <div className="mb-4">
                                <Input
                                    prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                                    placeholder="Search by member, book or barcode…"
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                                    className="max-w-sm"
                                />
                            </div>

                            {['all','active','overdue','returned'].map((tab) => (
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

export default LoansPage