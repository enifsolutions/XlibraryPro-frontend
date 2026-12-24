'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import DataTable from '@/components/shared/DataTable'
import { BsArrowReturnLeft, BsCurrencyDollar, BsExclamationTriangle, BsClock, BsPeople, BsSearch } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import { useDebounce } from 'use-debounce'
import ReturnLoanDialog from '@/components/library/ReturnLoanDialog'
import { useLoanSummary, useOverdueLoans } from '@/hooks/use-loans'
import type { Loan } from '@/hooks/use-loans'
import { useLoanSettings } from '@/hooks/use-settings'
import { rupees } from '@/hooks/use-fines'
import type { ColumnDef } from '@tanstack/react-table'

const initials = (name: string) =>
    name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()

// Narrow screens: the hidden columns are repeated inside the cells that stay.
// Columns: member, book, due date, days late, fine, return.
const narrowColumns = [
    'max-xl:[&_th:nth-child(4)]:hidden max-xl:[&_td:nth-child(4)]:hidden',
    'max-xl:[&_th:nth-child(5)]:hidden max-xl:[&_td:nth-child(5)]:hidden',
    'max-md:[&_th:nth-child(1)]:hidden max-md:[&_td:nth-child(1):not([colspan])]:hidden',
    'max-md:[&_th:nth-child(3)]:hidden max-md:[&_td:nth-child(3)]:hidden',
    'max-xl:[&_th]:px-2 max-xl:[&_td]:px-2',
].join(' ')

const DaysLate = ({ days }: { days: number }) => (
    <span className="text-sm font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">{days} days</span>
)

const FineSoFar = ({ amount }: { amount: number | null }) => (
    <span className="text-sm font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
        {amount === null ? '—' : rupees(amount)}
    </span>
)

const OverdueLoansPage = () => {
    const router = useRouter()
    const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null)
    const [search, setSearch] = useState('')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [debouncedSearch] = useDebounce(search.trim(), 400)

    const { data, isLoading, isError } = useOverdueLoans({
        search: debouncedSearch || undefined,
        page: pageIndex,
        pageSize,
    })
    const { data: totals } = useLoanSummary()
    const { data: rules } = useLoanSettings()

    const rows = data?.loans ?? []
    const total = data?.total ?? 0
    // Returning a book can leave the current page past the end; the API then gives the last one.
    const page = Math.min(pageIndex, Math.max(1, Math.ceil(total / pageSize)))

    // An estimate at today's rate; the fine itself is raised when the book is returned.
    const fineSoFar = (days: number) => (rules ? days * rules.fineRatePerDay : null)
    const totalFines = totals ? fineSoFar(totals.overdueDays) : null

    const summary = [
        { label: 'Fines So Far', value: totalFines === null ? '—' : rupees(totalFines), Icon: BsCurrencyDollar, style: 'bg-rose-50 dark:bg-rose-500/10 border-rose-100 dark:border-rose-500/20 text-rose-700 dark:text-rose-300' },
        { label: 'Overdue Books', value: totals?.overdueLoans ?? '—', Icon: BsClock, style: 'bg-red-50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20 text-red-700 dark:text-red-300' },
        { label: 'Members Concerned', value: totals?.overdueMembers ?? '—', Icon: BsPeople, style: 'bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20 text-amber-700 dark:text-amber-300' },
        { label: 'Max Days Overdue', value: totals ? `${totals.maxDaysOverdue}d` : '—', Icon: BsExclamationTriangle, style: 'bg-orange-50 dark:bg-orange-500/10 border-orange-100 dark:border-orange-500/20 text-orange-700 dark:text-orange-300' },
    ]

    const columns: ColumnDef<Loan>[] = [
        {
            header: 'Member',
            id: 'member',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                            {initials(row.original.memberName)}
                        </span>
                    </div>
                    <div className="break-words">
                        <p className="text-sm font-medium">{row.original.memberName}</p>
                        <p className="text-xs text-gray-400">{row.original.memberPhone}</p>
                    </div>
                </div>
            ),
        },
        {
            header: 'Book',
            id: 'book',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="break-words">
                    <p className="text-sm font-medium md:truncate md:max-w-[160px]">{row.original.bookTitle}</p>
                    <p className="text-xs text-gray-400 font-mono">{row.original.barcode}</p>
                    <div className="md:hidden mt-1 space-y-1">
                        <p className="text-xs">{row.original.memberName}</p>
                        <p className="text-xs text-gray-400">{row.original.memberPhone}</p>
                        <p className="text-sm text-red-600 dark:text-red-400 whitespace-nowrap">Due {row.original.dueDate}</p>
                        <DaysLate days={row.original.daysOverdue} />
                        <p><FineSoFar amount={fineSoFar(row.original.daysOverdue)} /></p>
                    </div>
                </div>
            ),
        },
        {
            header: 'Due Date',
            id: 'due',
            enableSorting: false,
            cell: ({ row }) => (
                <>
                    <span className="text-sm text-red-600 dark:text-red-400 font-medium whitespace-nowrap">{row.original.dueDate}</span>
                    <div className="xl:hidden mt-1">
                        <DaysLate days={row.original.daysOverdue} />
                        <p><FineSoFar amount={fineSoFar(row.original.daysOverdue)} /></p>
                    </div>
                </>
            ),
        },
        {
            header: 'Days Late',
            id: 'days',
            enableSorting: false,
            cell: ({ row }) => <DaysLate days={row.original.daysOverdue} />,
        },
        {
            header: 'Fine So Far',
            id: 'fine',
            enableSorting: false,
            cell: ({ row }) => <FineSoFar amount={fineSoFar(row.original.daysOverdue)} />,
        },
        {
            header: '',
            id: 'actions',
            enableSorting: false,
            cell: ({ row }) => (
                <Button
                    size="sm"
                    type="button"
                    variant="solid"
                    aria-label={`Return ${row.original.barcode}`}
                    icon={<BsArrowReturnLeft className="w-3.5 h-3.5" />}
                    onClick={() => setSelectedLoan(row.original)}
                >
                    Return
                </Button>
            ),
        },
    ]

    return (
        <>
            <ReturnLoanDialog loan={selectedLoan} onClose={() => setSelectedLoan(null)} />

            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="font-semibold text-xl">Overdue Loans</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            Books past their due date. Days late counts open days only; the fine is raised on return.
                        </p>
                    </div>
                    <Button variant="default" type="button" onClick={() => router.push('/loans')}>
                        All Loans
                    </Button>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                    {summary.map(({ label, value, Icon, style }) => (
                        <div key={label} className={`rounded-xl p-4 border ${style}`}>
                            <div className="flex items-center gap-2 mb-2">
                                <Icon className="w-4 h-4" />
                                <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
                            </div>
                            <p className="text-2xl font-bold break-words">{value}</p>
                        </div>
                    ))}
                </div>

                <Card>
                    <div className="mb-4">
                        <Input
                            prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                            aria-label="Search overdue loans"
                            placeholder="Search by member, book or barcode…"
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                            className="max-w-sm"
                        />
                    </div>
                    {isError ? (
                        <p role="alert" className="py-8 text-center text-sm text-red-500">
                            Could not load the overdue loans. Check that the API is running.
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
                </Card>
            </div>
        </>
    )
}

export default OverdueLoansPage
