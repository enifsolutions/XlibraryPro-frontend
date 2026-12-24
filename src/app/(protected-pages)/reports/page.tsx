'use client'

import Card from '@/components/ui/Card'
import Chart from '@/components/shared/Chart'
import { LoadState } from '@/components/library/shared'
import { COLORS } from '@/constants/chart.constant'
import { BsArrowUpRight, BsArrowDownRight } from 'react-icons/bs'
import { rupees } from '@/hooks/use-fines'
import plural from '@/utils/plural'
import {
    monthName,
    useBooksByType,
    useLibrarySummary,
    useMonthlyActivity,
    useTopBooks,
} from '@/hooks/use-reports'
import type { LibrarySummary } from '@/hooks/use-reports'

/** Percentage change on last month; nothing to compare with when that was zero. */
const change = (now: number, before: number) =>
    before === 0 ? null : Math.round(((now - before) / before) * 100)

const kpis = (s: LibrarySummary) => [
    {
        label: 'Loans This Month',
        value: String(s.loansThisMonth),
        change: change(s.loansThisMonth, s.loansLastMonth),
        sub: `last month: ${s.loansLastMonth}`,
    },
    {
        label: 'Books Currently Issued',
        value: String(s.issuedCopies),
        change: null,
        sub: `of ${s.totalCopies} total copies`,
    },
    {
        label: 'Overdue Rate',
        value: `${s.activeLoans ? ((s.overdueLoans / s.activeLoans) * 100).toFixed(1) : 0}%`,
        change: null,
        sub: `${s.overdueLoans} of ${s.activeLoans} active loans`,
    },
    {
        label: 'Fines Collected This Month',
        value: rupees(s.finesCollectedThisMonth),
        change: change(s.finesCollectedThisMonth, s.finesCollectedLastMonth),
        sub: `${rupees(s.pendingFineAmount)} still pending`,
    },
]

// ─── Pieces ───────────────────────────────────────────────────────────────────

const SectionHeading = ({ title, sub }: { title: string; sub?: string }) => (
    <div className="mb-0">
        <h6 className="font-semibold text-sm">{title}</h6>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
)

const Empty = ({ text }: { text: string }) => (
    <p className="py-10 text-center text-sm text-gray-400">{text}</p>
)

// ─── Reports page ─────────────────────────────────────────────────────────────

const ReportsPage = () => {
    const summary = useLibrarySummary()
    const monthly = useMonthlyActivity()
    const byType = useBooksByType()
    const top = useTopBooks()

    const months = monthly.data ?? []
    const categories = months.map((m) => monthName(m.monthStart))
    const types = byType.data ?? []
    const books = top.data ?? []
    const hasLoans = months.some((m) => m.loans > 0 || m.returns > 0)
    const hasFines = months.some((m) => m.finesCollected > 0 || m.finesPending > 0)

    return (
        <div className="flex flex-col gap-6">
            {/* Page heading */}
            <div>
                <h3 className="font-semibold text-xl">Reports</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                    Library activity overview — last 6 months
                </p>
            </div>

            {/* KPI cards */}
            <LoadState loading={summary.isLoading} failed={summary.isError} what="the summary figures">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {summary.data && kpis(summary.data).map((k) => (
                        <Card key={k.label}>
                            <div data-testid={`kpi-${k.label}`}>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{k.label}</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 break-words">{k.value}</p>
                                <div className="flex flex-wrap items-center gap-1 mt-1.5">
                                    {k.change !== null && (
                                        <>
                                            {k.change >= 0
                                                ? <BsArrowUpRight className="w-3 h-3 text-emerald-500" />
                                                : <BsArrowDownRight className="w-3 h-3 text-red-500" />
                                            }
                                            <span className={`text-xs font-medium mr-1 ${k.change >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                                {`${k.change > 0 ? '+' : ''}${k.change}%`}
                                            </span>
                                        </>
                                    )}
                                    <span className="text-xs text-gray-400">{k.sub}</span>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </LoadState>

            {/* Loans + Books by type */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <Card
                    className="min-w-0 xl:col-span-2"
                    header={{ content: <SectionHeading title="Loans Issued vs Returns" sub="Monthly comparison — last 6 months" /> }}
                >
                    <LoadState loading={monthly.isLoading} failed={monthly.isError} what="the monthly loans">
                        {hasLoans ? (
                            <Chart
                                type="bar"
                                series={[
                                    { name: 'Loans Issued', data: months.map((m) => m.loans) },
                                    { name: 'Returns', data: months.map((m) => m.returns) },
                                ]}
                                xAxis={categories}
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

                <Card
                    className="min-w-0"
                    header={{ content: <SectionHeading title="Books by Type" sub="Titles in the catalogue" /> }}
                >
                    <LoadState loading={byType.isLoading} failed={byType.isError} what="the book types">
                        {types.length ? (
                            <>
                                <Chart
                                    type="donut"
                                    series={types.map((t) => t.bookCount)}
                                    height={220}
                                    customOptions={{ labels: types.map((t) => t.bookType) }}
                                />
                                <div className="mt-3 space-y-1.5 max-h-40 overflow-y-auto">
                                    {types.map((t, i) => (
                                        <div key={t.bookType} className="flex items-center justify-between gap-3 text-xs">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                                <span className="text-gray-600 dark:text-gray-300 truncate">{t.bookType}</span>
                                            </div>
                                            <span className="font-medium text-gray-700 dark:text-gray-200">{t.bookCount}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <Empty text="No books in the catalogue yet." />
                        )}
                    </LoadState>
                </Card>
            </div>

            {/* Fines + Top books */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Card
                    className="min-w-0"
                    header={{ content: <SectionHeading title="Fine Collection" sub="Paid in the month, and still unpaid from that month’s returns (Rs)" /> }}
                >
                    <LoadState loading={monthly.isLoading} failed={monthly.isError} what="the monthly fines">
                        {hasFines ? (
                            <Chart
                                type="area"
                                series={[
                                    { name: 'Collected (Rs)', data: months.map((m) => m.finesCollected) },
                                    { name: 'Pending (Rs)', data: months.map((m) => m.finesPending) },
                                ]}
                                xAxis={categories}
                                height={240}
                                customOptions={{
                                    tooltip: { y: { formatter: (v: number) => rupees(v) } },
                                }}
                            />
                        ) : (
                            <Empty text="No fines in the last 6 months." />
                        )}
                    </LoadState>
                </Card>

                <Card
                    className="min-w-0"
                    header={{ content: <SectionHeading title="Top 5 Most Borrowed" sub="By loans issued — last 6 months" /> }}
                >
                    <LoadState loading={top.isLoading} failed={top.isError} what="the most borrowed books">
                        {books.length ? (
                            <>
                                <Chart
                                    type="bar"
                                    series={[{ name: 'Times Borrowed', data: books.map((b) => b.loanCount) }]}
                                    xAxis={books.map((_, i) => `#${i + 1}`)}
                                    height={240}
                                    customOptions={{
                                        plotOptions: {
                                            bar: { horizontal: true, borderRadius: 4, borderRadiusApplication: 'end' },
                                        },
                                        tooltip: { y: { formatter: (v: number) => plural(v, 'loan') } },
                                    }}
                                />
                                {/* Titles are listed here: on the axis they would be cut off on a phone. */}
                                <ol className="mt-2 space-y-1.5">
                                    {books.map((b, i) => (
                                        <li key={b.bookId} className="flex items-start justify-between gap-3 text-xs">
                                            <span className="min-w-0 break-words text-gray-600 dark:text-gray-300">
                                                #{i + 1} {b.bookTitle}
                                            </span>
                                            <span className="font-medium text-gray-700 dark:text-gray-200">{b.loanCount}</span>
                                        </li>
                                    ))}
                                </ol>
                            </>
                        ) : (
                            <Empty text="No loans in the last 6 months." />
                        )}
                    </LoadState>
                </Card>
            </div>
        </div>
    )
}

export default ReportsPage
