'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Table from '@/components/ui/Table'
import { BsArrowReturnLeft, BsCurrencyDollar, BsExclamationTriangle, BsClock, BsPeople } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import ReturnLoanDialog from '@/components/library/ReturnLoanDialog'
import { LoadState } from '@/components/library/shared'
import { useOverdueLoans } from '@/hooks/use-loans'
import type { Loan } from '@/hooks/use-loans'
import { useLoanSettings } from '@/hooks/use-settings'
import { rupees } from '@/hooks/use-fines'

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
    const { data: loans = [], isLoading, isError } = useOverdueLoans()

    const { data: rules } = useLoanSettings()

    // An estimate at today's rate; the fine itself is raised when the book is returned.
    const fineSoFar = (days: number) => (rules ? days * rules.fineRatePerDay : null)
    const totalFines = fineSoFar(loans.reduce((sum, l) => sum + l.daysOverdue, 0))

    const summary = [
        { label: 'Fines So Far', value: totalFines === null ? '—' : rupees(totalFines), Icon: BsCurrencyDollar, style: 'bg-rose-50 dark:bg-rose-500/10 border-rose-100 dark:border-rose-500/20 text-rose-700 dark:text-rose-300' },
        { label: 'Overdue Books', value: loans.length, Icon: BsClock, style: 'bg-red-50 dark:bg-red-500/10 border-red-100 dark:border-red-500/20 text-red-700 dark:text-red-300' },
        { label: 'Members Concerned', value: new Set(loans.map((l) => l.entranceId)).size, Icon: BsPeople, style: 'bg-amber-50 dark:bg-amber-500/10 border-amber-100 dark:border-amber-500/20 text-amber-700 dark:text-amber-300' },
        { label: 'Max Days Overdue', value: `${Math.max(0, ...loans.map((l) => l.daysOverdue))}d`, Icon: BsExclamationTriangle, style: 'bg-orange-50 dark:bg-orange-500/10 border-orange-100 dark:border-orange-500/20 text-orange-700 dark:text-orange-300' },
    ]

    return (
        <>
            <ReturnLoanDialog loan={selectedLoan} onClose={() => setSelectedLoan(null)} />

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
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

                <LoadState loading={isLoading} failed={isError} what="the overdue loans">
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                        {summary.map(({ label, value, Icon, style }) => (
                            <div key={label} className={`rounded-xl p-4 border ${style}`}>
                                <div className="flex items-center gap-2 mb-2">
                                    <Icon className="w-4 h-4" />
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
                                </div>
                                <p className="text-2xl font-bold">{value}</p>
                            </div>
                        ))}
                    </div>

                    <Card bodyClass="p-0">
                        <Table className={narrowColumns}>
                                <Table.THead>
                                    <Table.Tr>
                                        <Table.Th>Member</Table.Th>
                                        <Table.Th>Book</Table.Th>
                                        <Table.Th>Due Date</Table.Th>
                                        <Table.Th>Days Late</Table.Th>
                                        <Table.Th>Fine So Far</Table.Th>
                                        <Table.Th className="w-32" />
                                    </Table.Tr>
                                </Table.THead>
                                <Table.TBody>
                                    {loans.length === 0 && (
                                        <Table.Tr>
                                            <Table.Td colSpan={6} className="text-center text-sm text-gray-500">
                                                No overdue loans
                                            </Table.Td>
                                        </Table.Tr>
                                    )}
                                    {loans.map((loan) => (
                                        <Table.Tr key={loan.loanId}>
                                            <Table.Td>
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center flex-shrink-0">
                                                        <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                                                            {initials(loan.memberName)}
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium">{loan.memberName}</p>
                                                        <p className="text-xs text-gray-400">{loan.memberPhone}</p>
                                                    </div>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="break-words">
                                                    <p className="text-sm font-medium md:truncate md:max-w-[160px]">{loan.bookTitle}</p>
                                                    <p className="text-xs text-gray-400 font-mono">{loan.barcode}</p>
                                                    <div className="md:hidden mt-1 space-y-1">
                                                        <p className="text-xs">{loan.memberName}</p>
                                                        <p className="text-xs text-gray-400">{loan.memberPhone}</p>
                                                        <p className="text-sm text-red-600 dark:text-red-400 whitespace-nowrap">Due {loan.dueDate}</p>
                                                        <DaysLate days={loan.daysOverdue} />
                                                        <p><FineSoFar amount={fineSoFar(loan.daysOverdue)} /></p>
                                                    </div>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <span className="text-sm text-red-600 dark:text-red-400 font-medium whitespace-nowrap">{loan.dueDate}</span>
                                                <div className="xl:hidden mt-1">
                                                    <DaysLate days={loan.daysOverdue} />
                                                    <p><FineSoFar amount={fineSoFar(loan.daysOverdue)} /></p>
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <DaysLate days={loan.daysOverdue} />
                                            </Table.Td>
                                            <Table.Td>
                                                <FineSoFar amount={fineSoFar(loan.daysOverdue)} />
                                            </Table.Td>
                                            <Table.Td>
                                                <Button
                                                    size="sm"
                                                    type="button"
                                                    variant="solid"
                                                    aria-label={`Return ${loan.barcode}`}
                                                    icon={<BsArrowReturnLeft className="w-3.5 h-3.5" />}
                                                    onClick={() => setSelectedLoan(loan)}
                                                >
                                                    Return
                                                </Button>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.TBody>
                        </Table>
                    </Card>
                </LoadState>
            </div>
        </>
    )
}

export default OverdueLoansPage
