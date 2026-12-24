'use client'

import Link from 'next/link'
import Card from '@/components/ui/Card'
import Chart from '@/components/shared/Chart'
import Table from '@/components/ui/Table'
import { LoadState } from '@/components/library/shared'
import { rupees } from '@/hooks/use-fines'
import {
    monthName,
    useInsights,
    useLibrarySummary,
    useMonthlyActivity,
    useOverdueNow,
    useRecentLoans,
} from '@/hooks/use-reports'
import type { DashboardLoan, LibrarySummary } from '@/hooks/use-reports'
import {
    BsBook,
    BsPeople,
    BsShield,
    BsExclamationCircle,
    BsClock,
    BsArrowUpRight,
    BsLightbulb,
} from 'react-icons/bs'

const stats = (s: LibrarySummary) => [
    {
        label: 'Total Books',
        value: s.totalBooks.toLocaleString('en-US'),
        sub: `${s.totalCopies.toLocaleString('en-US')} copies`,
        warn: false,
        icon: BsBook,
        iconBg: 'bg-blue-100 dark:bg-blue-500/20',
        iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
        label: 'Active Members',
        value: s.activeMembers.toLocaleString('en-US'),
        sub: `of ${s.totalMembers.toLocaleString('en-US')} members`,
        warn: false,
        icon: BsPeople,
        iconBg: 'bg-emerald-100 dark:bg-emerald-500/20',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
        label: 'Active Loans',
        value: s.activeLoans.toLocaleString('en-US'),
        sub: `${s.overdueLoans} overdue`,
        warn: s.overdueLoans > 0,
        icon: BsShield,
        iconBg: 'bg-amber-100 dark:bg-amber-500/20',
        iconColor: 'text-amber-600 dark:text-amber-400',
    },
    {
        label: 'Pending Fines',
        value: rupees(s.pendingFineAmount),
        sub: `${s.pendingFineCount} unpaid`,
        warn: s.pendingFineCount > 0,
        icon: BsExclamationCircle,
        iconBg: 'bg-red-100 dark:bg-red-500/20',
        iconColor: 'text-red-600 dark:text-red-400',
    },
]

const statusStyles: Record<DashboardLoan['loanStatus'], string> = {
    Active:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    Overdue:  'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
    Returned: 'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
}

// Narrow screens: the hidden columns are repeated under the member's name.
const narrowColumns = [
    'max-md:[&_th:nth-child(2)]:hidden max-md:[&_td:nth-child(2)]:hidden',
    'max-md:[&_th:nth-child(3)]:hidden max-md:[&_td:nth-child(3)]:hidden',
    'max-md:[&_th]:px-3 max-md:[&_td]:px-3',
].join(' ')

const initials = (name: string) =>
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('')

const CardHeading = ({ title, href, link }: { title: string; href: string; link: string }) => (
    <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{title}</span>
        <Link href={href} className="flex items-center gap-1 text-sm text-primary hover:underline">
            {link} <BsArrowUpRight className="w-3 h-3" />
        </Link>
    </div>
)

const Empty = ({ text }: { text: string }) => (
    <p className="px-4 py-8 text-center text-sm text-gray-400">{text}</p>
)

// ─── Dashboard page ───────────────────────────────────────────────────────────

const DashboardPage = () => {
    const summary = useLibrarySummary()
    const insights = useInsights()
    const recent = useRecentLoans()
    const overdue = useOverdueNow()
    const monthly = useMonthlyActivity()

    const months = monthly.data ?? []
    const hasLoans = months.some((m) => m.loans > 0 || m.returns > 0)
    const recentLoans = recent.data ?? []
    const overdueLoans = overdue.data ?? []

    return (
        <div className="flex flex-col gap-6">

            {/* Page heading */}
            <div>
                <h3 className="font-semibold text-xl">Dashboard</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                    Welcome back — here&apos;s what&apos;s happening in the library today.
                </p>
            </div>

            {/* Stat cards */}
            <LoadState loading={summary.isLoading} failed={summary.isError} what="the library figures">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {summary.data && stats(summary.data).map((s) => (
                        <Card key={s.label}>
                            <div className="flex items-start justify-between gap-3" data-testid={`stat-${s.label}`}>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{s.label}</p>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 break-words">{s.value}</p>
                                    <p className={`text-xs mt-1.5 ${s.warn ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400'}`}>
                                        {s.sub}
                                    </p>
                                </div>
                                <div className={`flex items-center justify-center w-12 h-12 rounded-xl flex-shrink-0 ${s.iconBg}`}>
                                    <s.icon className={`w-5 h-5 ${s.iconColor}`} />
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </LoadState>

            {/* Loans and returns */}
            <div className="min-w-0" data-testid="loan-activity">
                <Card header={{ content: <span className="font-semibold">Loans vs Returns — last 6 months</span> }}>
                    <LoadState loading={monthly.isLoading} failed={monthly.isError} what="the monthly loans">
                        {hasLoans ? (
                            <Chart
                                type="bar"
                                series={[
                                    { name: 'Loans Issued', data: months.map((m) => m.loans) },
                                    { name: 'Returns', data: months.map((m) => m.returns) },
                                ]}
                                xAxis={months.map((m) => monthName(m.monthStart))}
                                height={260}
                                customOptions={{
                                    plotOptions: {
                                        bar: { horizontal: false, columnWidth: '45%', borderRadius: 4, borderRadiusApplication: 'end' },
                                    },
                                    tooltip: { y: { formatter: (v: number) => `${v}` } },
                                }}
                            />
                        ) : (
                            <Empty text="No loans in the last 6 months." />
                        )}
                    </LoadState>
                </Card>
            </div>

            {/* Insights */}
            <Card
                header={{
                    content: (
                        <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 font-semibold">
                                <BsLightbulb className="w-4 h-4 text-amber-500" /> Insights
                            </span>
                            {insights.data && (
                                <span
                                    data-testid="insight-source"
                                    className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                                >
                                    {insights.data.source === 'ai' ? 'AI-generated' : 'Built-in rules'}
                                </span>
                            )}
                        </div>
                    ),
                }}
            >
                <LoadState loading={insights.isLoading} failed={insights.isError} what="the insights">
                    <ul data-testid="insights" className="list-disc pl-5 space-y-1.5 text-sm">
                        {insights.data?.items.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                </LoadState>
            </Card>

            {/* Recent loans + overdue */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

                {/* Recent loans — 2/3 */}
                <div className="min-w-0 xl:col-span-2" data-testid="recent-loans">
                    <Card
                        header={{ content: <CardHeading title="Recent Loans" href="/loans" link="All loans" /> }}
                        bodyClass="p-0"
                    >
                        <LoadState loading={recent.isLoading} failed={recent.isError} what="the recent loans">
                            {recentLoans.length ? (
                                <Table className={narrowColumns}>
                                    <Table.THead>
                                        <Table.Tr>
                                            <Table.Th>Member</Table.Th>
                                            <Table.Th>Book</Table.Th>
                                            <Table.Th>Due Date</Table.Th>
                                            <Table.Th>Status</Table.Th>
                                        </Table.Tr>
                                    </Table.THead>
                                    <Table.TBody>
                                        {recentLoans.map((loan) => (
                                            <Table.Tr key={loan.loanId}>
                                                <Table.Td>
                                                    <span className="font-medium text-sm break-words">{loan.memberName}</span>
                                                    <div className="md:hidden text-xs text-gray-400 break-words">
                                                        <p>{loan.bookTitle}</p>
                                                        <p>Due {loan.dueDate}</p>
                                                    </div>
                                                </Table.Td>
                                                <Table.Td>
                                                    <span className="text-sm text-gray-500 dark:text-gray-400 max-w-[220px] truncate block">
                                                        {loan.bookTitle}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td>
                                                    <span className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                                                        {loan.dueDate}
                                                    </span>
                                                </Table.Td>
                                                <Table.Td>
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusStyles[loan.loanStatus]}`}>
                                                        {loan.loanStatus}
                                                    </span>
                                                </Table.Td>
                                            </Table.Tr>
                                        ))}
                                    </Table.TBody>
                                </Table>
                            ) : (
                                <Empty text="No loans yet." />
                            )}
                        </LoadState>
                    </Card>
                </div>

                {/* Overdue — 1/3 */}
                <div className="min-w-0" data-testid="overdue-now">
                    <Card
                        header={{ content: <CardHeading title="Overdue Now" href="/loans/overdue" link="Manage" /> }}
                        bodyClass="p-0"
                    >
                        <LoadState loading={overdue.isLoading} failed={overdue.isError} what="the overdue loans">
                            {overdueLoans.length ? (
                                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                                    {overdueLoans.map((o) => (
                                        <div key={o.loanId} className="flex items-center gap-3 px-4 py-3">
                                            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                                                <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                                                    {initials(o.memberName)}
                                                </span>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium break-words">{o.bookTitle}</p>
                                                <p className="text-xs text-gray-400 dark:text-gray-500 break-words">{o.memberName}</p>
                                            </div>
                                            <div
                                                className="flex-shrink-0 flex items-center gap-1 text-red-500 dark:text-red-400"
                                                title="Open days overdue"
                                            >
                                                <BsClock className="w-3 h-3" />
                                                <span className="text-xs font-medium">{o.daysOverdue}d</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Empty text="Nothing is overdue." />
                            )}
                        </LoadState>
                    </Card>
                </div>
            </div>
        </div>
    )
}

export default DashboardPage
