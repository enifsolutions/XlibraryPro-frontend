'use client'

import Card from '@/components/ui/Card'
import Chart from '@/components/shared/Chart'
import { BsBook, BsArrowUpRight, BsArrowDownRight } from 'react-icons/bs'

// ─── Mock data ────────────────────────────────────────────────────────────────

const monthLabels = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr']

// Loans issued per month
const loansPerMonth = {
    series: [
        { name: 'Loans Issued', data: [32, 28, 45, 38, 51, 43] },
        { name: 'Returns',      data: [28, 25, 40, 35, 47, 39] },
    ],
    categories: monthLabels,
}

// Books by type — donut
const booksByType = {
    series: [38, 29, 18, 10, 5],
    labels: ['Fiction', 'Non-Fiction', 'Reference', 'Textbook', 'Periodical'],
}

// Fines collected vs pending per month — area
const finesData = {
    series: [
        { name: 'Collected (Rs)', data: [1200, 850, 1500, 950, 1100, 400] },
        { name: 'Pending (Rs)',   data: [300, 500, 200, 700, 450, 1850] },
    ],
    categories: monthLabels,
}

// Top 5 borrowed books — horizontal bar
const topBooks = {
    series: [{ name: 'Times Borrowed', data: [24, 19, 16, 14, 11] }],
    categories: [
        'Atomic Habits',
        'Harry Potter',
        'Clean Code',
        'The Alchemist',
        'Sapiens',
    ],
}

// Summary KPIs
const kpis = [
    {
        label: 'Total Loans This Month',
        value: '43',
        change: '+16%',
        up: true,
        sub: 'vs last month (37)',
    },
    {
        label: 'Books Currently Issued',
        value: '89',
        change: '+8%',
        up: true,
        sub: 'of 248 total copies',
    },
    {
        label: 'Overdue Rate',
        value: '7.9%',
        change: '-2.1%',
        up: false,
        sub: '7 of 89 active loans',
    },
    {
        label: 'Fines Collected',
        value: 'Rs 400',
        change: '-64%',
        up: false,
        sub: 'Rs 1,850 still pending',
    },
]

// ─── Section heading ──────────────────────────────────────────────────────────

const SectionHeading = ({ title, sub }: { title: string; sub?: string }) => (
    <div className="mb-0">
        <h6 className="font-semibold text-sm">{title}</h6>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
)

// ─── Reports page ─────────────────────────────────────────────────────────────

const ReportsPage = () => {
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
            <div className="grid grid-cols-4 gap-4">
                {kpis.map((k) => (
                    <Card key={k.label}>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{k.label}</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{k.value}</p>
                        <div className="flex items-center gap-1 mt-1.5">
                            {k.up
                                ? <BsArrowUpRight className="w-3 h-3 text-emerald-500" />
                                : <BsArrowDownRight className="w-3 h-3 text-red-500" />
                            }
                            <span className={`text-xs font-medium ${k.up ? 'text-emerald-600' : 'text-red-600'}`}>
                                {k.change}
                            </span>
                            <span className="text-xs text-gray-400 ml-1">{k.sub}</span>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Loans + Books by type */}
            <div className="grid grid-cols-3 gap-4">
                {/* Loans issued — bar — 2 cols */}
                <Card
                    className="col-span-2"
                    header={{ content: <SectionHeading title="Loans Issued vs Returns" sub="Monthly comparison — last 6 months" /> }}
                >
                    <Chart
                        type="bar"
                        series={loansPerMonth.series}
                        xAxis={loansPerMonth.categories}
                        height={260}
                        customOptions={{
                            plotOptions: {
                                bar: { horizontal: false, columnWidth: '45%', borderRadius: 4, borderRadiusApplication: 'end' },
                            },
                            tooltip: { y: { formatter: (v: number) => `${v} loans` } },
                        }}
                    />
                </Card>

                {/* Books by type — donut — 1 col */}
                <Card header={{ content: <SectionHeading title="Books by Type" sub="Distribution across all catalogue" /> }}>
                    <Chart
                        type="donut"
                        series={booksByType.series}
                        height={220}
                        customOptions={{ labels: booksByType.labels }}
                    />
                    {/* Legend */}
                    <div className="mt-3 space-y-1.5">
                        {booksByType.labels.map((label, i) => {
                            const colors = ['#3B82F6','#10B981','#F59E0B','#EF4444','#8B5CF6']
                            return (
                                <div key={label} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: colors[i] }} />
                                        <span className="text-gray-600 dark:text-gray-300">{label}</span>
                                    </div>
                                    <span className="font-medium text-gray-700 dark:text-gray-200">
                                        {booksByType.series[i]}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                </Card>
            </div>

            {/* Fines + Top books */}
            <div className="grid grid-cols-2 gap-4">
                {/* Fines area */}
                <Card header={{ content: <SectionHeading title="Fine Collection" sub="Collected vs pending — last 6 months (Rs)" /> }}>
                    <Chart
                        type="area"
                        series={finesData.series}
                        xAxis={finesData.categories}
                        height={240}
                        customOptions={{
                            tooltip: { y: { formatter: (v: number) => `Rs ${v.toLocaleString()}` } },
                        }}
                    />
                </Card>

                {/* Top borrowed books — horizontal bar */}
                <Card header={{ content: <SectionHeading title="Top 5 Most Borrowed" sub="By number of loans issued" /> }}>
                    <Chart
                        type="bar"
                        series={topBooks.series}
                        xAxis={topBooks.categories}
                        height={240}
                        customOptions={{
                            plotOptions: {
                                bar: { horizontal: true, borderRadius: 4, borderRadiusApplication: 'end' },
                            },
                            tooltip: { y: { formatter: (v: number) => `${v} loans` } },
                        }}
                    />
                </Card>
            </div>

            {/* Note */}
            <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20">
                <BsBook className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <p className="text-xs text-blue-700 dark:text-blue-300">
                    All figures are based on mock data. Once the API is connected, charts will reflect real library activity from the database.
                </p>
            </div>
        </div>
    )
}

export default ReportsPage