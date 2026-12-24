'use client'

import { useRef, useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Tabs from '@/components/ui/Tabs'
import DataTable from '@/components/shared/DataTable'
import { BsSearch, BsPlus, BsArrowReturnLeft, BsArrowRepeat, BsUpcScan } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import { useDebounce } from 'use-debounce'
import ReturnLoanDialog, { fineNotice } from '@/components/library/ReturnLoanDialog'
import { notify, reason } from '@/components/library/shared'
import { useLoans, useLoanSummary, useRenewLoan, useReturnByBarcode } from '@/hooks/use-loans'
import type { Loan } from '@/hooks/use-loans'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Status badge ─────────────────────────────────────────────────────────────

type Status = 'Active' | 'Overdue' | 'Returned'

const statusOf = (loan: Loan): Status => (loan.isOverdue ? 'Overdue' : loan.loanStatus)

const statusStyles: Record<Status, string> = {
    Active:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    Overdue:  'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
    Returned: 'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
}

const tabs = [
    { value: 'all',      label: 'All',      status: undefined,  count: 'totalLoans' },
    { value: 'active',   label: 'Active',   status: 'active',   count: 'activeLoans' },
    { value: 'overdue',  label: 'Overdue',  status: 'overdue',  count: 'overdueLoans' },
    { value: 'returned', label: 'Returned', status: 'returned', count: 'returnedLoans' },
] as const

const summaryStyles: Record<string, string> = {
    all:      'bg-gray-50 dark:bg-gray-700/30 text-gray-700 dark:text-gray-200',
    active:   'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    overdue:  'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300',
    returned: 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300',
}

// Narrow screens: the hidden columns are repeated inside the cells that stay.
// Columns: member, book, issue date, due date, status, actions.
const narrowColumns = [
    'max-xl:[&_th:nth-child(3)]:hidden max-xl:[&_td:nth-child(3)]:hidden',
    'max-xl:[&_th:nth-child(5)]:hidden max-xl:[&_td:nth-child(5)]:hidden',
    'max-md:[&_th:nth-child(1)]:hidden max-md:[&_td:nth-child(1):not([colspan])]:hidden',
    'max-md:[&_th:nth-child(4)]:hidden max-md:[&_td:nth-child(4)]:hidden',
    'max-2xl:[&_th]:px-3 max-2xl:[&_td]:px-3 max-xl:[&_th]:px-2 max-xl:[&_td]:px-2',
].join(' ')

const StatusBadge = ({ loan }: { loan: Loan }) => (
    <div className="flex flex-wrap items-center gap-x-2">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusStyles[statusOf(loan)]}`}>
            {statusOf(loan)}
        </span>
        {loan.isOverdue && (
            <span className="text-xs text-red-500 whitespace-nowrap">{loan.daysOverdue}d late</span>
        )}
    </div>
)

const DueDate = ({ loan }: { loan: Loan }) => (
    <>
        <p className={`text-sm font-medium whitespace-nowrap ${loan.isOverdue ? 'text-red-600 dark:text-red-400' : ''}`}>
            {loan.dueDate}
        </p>
        {loan.returnDate && (
            <p className="text-xs text-gray-400 whitespace-nowrap">Returned {loan.returnDate}</p>
        )}
    </>
)

// ─── Return by scanning ───────────────────────────────────────────────────────

const ScanReturn = () => {
    const [barcode, setBarcode] = useState('')
    const giveBack = useReturnByBarcode()
    const input = useRef<HTMLInputElement>(null)

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        if (!barcode.trim() || giveBack.isPending) return
        giveBack.mutate(barcode.trim(), {
            onSuccess: (loan) => {
                notify('success', 'Book Returned', `${loan.bookTitle} was returned by ${loan.memberName}.${fineNotice(loan.fine)}`)
                setBarcode('')
            },
            onError: (error) => {
                notify('danger', 'Not Returned', reason(error, 'Could not return the book.'))
                // Selected, so that the next scan replaces it.
                input.current?.focus()
                input.current?.select()
            },
        })
    }

    return (
        <form className="flex gap-2 w-full sm:w-auto" onSubmit={submit}>
            <Input
                ref={input}
                prefix={<BsUpcScan className="text-gray-400 w-4 h-4" />}
                aria-label="Return barcode"
                placeholder="Scan a barcode to return"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
            />
            <Button type="submit" loading={giveBack.isPending}>Return</Button>
        </form>
    )
}

// ─── Loans page ───────────────────────────────────────────────────────────────

const LoansPage = () => {
    const router = useRouter()
    const [search, setSearch] = useState('')
    const [activeTab, setActiveTab] = useState('all')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [returnLoan, setReturnLoan] = useState<Loan | null>(null)

    const [debouncedSearch] = useDebounce(search.trim(), 400)
    const tab = tabs.find((t) => t.value === activeTab) ?? tabs[0]
    const { data, isLoading, isError } = useLoans({
        status: tab.status,
        search: debouncedSearch || undefined,
        page: pageIndex,
        pageSize,
    })
    const { data: summary } = useLoanSummary()
    const renew = useRenewLoan()

    const rows = data?.loans ?? []
    const total = data?.total ?? 0
    // Returning a book can leave the current page past the end; the API then gives the last one.
    const page = Math.min(pageIndex, Math.max(1, Math.ceil(total / pageSize)))
    const count = (value: string) => summary?.[tabs.find((t) => t.value === value)!.count] ?? '–'

    const renewLoan = (loan: Loan) =>
        renew.mutate(loan.loanId, {
            onSuccess: (renewed) =>
                notify('success', 'Loan Renewed', `${renewed.bookTitle} is now due on ${renewed.dueDate}.`),
            onError: (error) => notify('danger', 'Not Renewed', reason(error, 'Could not renew the loan.')),
        })

    const columns: ColumnDef<Loan>[] = [
        {
            header: 'Member',
            accessorKey: 'memberName',
            enableSorting: false,
            cell: ({ row }) => <span className="font-medium text-sm">{row.original.memberName}</span>,
        },
        {
            header: 'Book',
            accessorKey: 'bookTitle',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="break-words">
                    <p className="text-sm font-medium md:truncate md:max-w-[200px]">{row.original.bookTitle}</p>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">{row.original.barcode}</p>
                    <div className="md:hidden mt-1 space-y-1">
                        <p className="text-xs">{row.original.memberName}</p>
                        <DueDate loan={row.original} />
                        <StatusBadge loan={row.original} />
                    </div>
                </div>
            ),
        },
        {
            header: 'Issue Date',
            accessorKey: 'issueDate',
            enableSorting: false,
            cell: ({ row }) => <span className="text-sm text-gray-500 whitespace-nowrap">{row.original.issueDate}</span>,
        },
        {
            header: 'Due Date',
            accessorKey: 'dueDate',
            enableSorting: false,
            cell: ({ row }) => (
                <div>
                    <DueDate loan={row.original} />
                    <div className="hidden md:block xl:hidden mt-1">
                        <StatusBadge loan={row.original} />
                    </div>
                </div>
            ),
        },
        {
            header: 'Status',
            id: 'status',
            enableSorting: false,
            cell: ({ row }) => <StatusBadge loan={row.original} />,
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => {
                const loan = row.original
                if (loan.loanStatus === 'Returned') return null
                const blocked = loan.isOverdue
                    ? 'Overdue loans cannot be renewed'
                    : loan.renewalCount >= loan.maxRenewals ? 'No renewals left' : ''
                return (
                    <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-1 justify-end">
                            {/* The title is on a wrapper: a disabled button shows no tooltip. */}
                            <span title={blocked || `Renew (${loan.renewalCount} of ${loan.maxRenewals} used)`}>
                                <button
                                    type="button"
                                    aria-label={`Renew ${loan.barcode}`}
                                    disabled={!!blocked || renew.isPending}
                                    className="p-1.5 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                                    onClick={() => renewLoan(loan)}
                                >
                                    <BsArrowRepeat className="w-4 h-4" />
                                </button>
                            </span>
                            <button
                                type="button"
                                aria-label={`Return ${loan.barcode}`}
                                title="Return"
                                className="p-1.5 rounded text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                                onClick={() => setReturnLoan(loan)}
                            >
                                <BsArrowReturnLeft className="w-4 h-4" />
                            </button>
                        </div>
                        {/* Written out as well: a touch screen has no tooltips. */}
                        {blocked && (
                            <p data-testid="renew-reason" className="max-w-[7rem] text-right text-xs text-gray-500 dark:text-gray-400">
                                {blocked}
                            </p>
                        )}
                    </div>
                )
            },
        },
    ]

    return (
        <>
            <ReturnLoanDialog loan={returnLoan} onClose={() => setReturnLoan(null)} />

            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="font-semibold text-xl">Loans</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            Track all book loans and returns
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <ScanReturn />
                        <Button
                            variant="solid"
                            type="button"
                            icon={<BsPlus className="w-4 h-4" />}
                            onClick={() => router.push('/loans/issue')}
                        >
                            Issue Loan
                        </Button>
                    </div>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {tabs.map((t) => (
                        <div key={t.value} className={`rounded-xl p-4 ${summaryStyles[t.value]}`}>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                {t.value === 'all' ? 'Total Loans' : t.label}
                            </p>
                            <p className="text-2xl font-bold">{count(t.value)}</p>
                        </div>
                    ))}
                </div>

                <Card bodyClass="p-0">
                    <Tabs
                        value={activeTab}
                        onChange={(value) => { setActiveTab(value as string); setPageIndex(1) }}
                    >
                        <div className="border-b border-gray-100 dark:border-gray-700 px-4">
                            <Tabs.TabList>
                                {tabs.map((t) => (
                                    <Tabs.TabNav key={t.value} value={t.value} className="py-3 px-2 text-sm">
                                        {`${t.label} (${count(t.value)})`}
                                    </Tabs.TabNav>
                                ))}
                            </Tabs.TabList>
                        </div>
                    </Tabs>

                    <div className="p-4">
                        <div className="mb-4">
                            <Input
                                prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                                aria-label="Search loans"
                                placeholder="Search by member, book or barcode…"
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                                className="max-w-sm"
                            />
                        </div>

                        {isError ? (
                            <p role="alert" className="py-8 text-center text-sm text-red-500">
                                Could not load the loans. Check that the API is running.
                            </p>
                        ) : (
                            <DataTable
                                className={narrowColumns}
                                columns={columns}
                                data={rows}
                                loading={isLoading}
                                noData={!isLoading && rows.length === 0}
                                pagingData={{ total, pageIndex: page, pageSize }}
                                onPaginationChange={setPageIndex}
                                onSelectChange={(size) => { setPageSize(size); setPageIndex(1) }}
                            />
                        )}
                    </div>
                </Card>
            </div>
        </>
    )
}

export default LoansPage
