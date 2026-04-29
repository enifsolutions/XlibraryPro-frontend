'use client'

import Card from '@/components/ui/Card'
import Table from '@/components/ui/Table'
import {
    BsBook,
    BsPeople,
    BsShield,
    BsExclamationCircle,
    BsClock,
    BsArrowUpRight,
    BsArrowUp,
    BsArrowDown,
} from 'react-icons/bs'

// ─── Static data (replace with API calls once backend is ready) ───────────────

const stats = [
    {
        label: 'Total Books',
        value: '1,248',
        sub: '+12 this month',
        trend: 'up',
        icon: BsBook,
        iconBg: 'bg-blue-100 dark:bg-blue-500/20',
        iconColor: 'text-blue-600 dark:text-blue-400',
    },
    {
        label: 'Active Members',
        value: '342',
        sub: '+8 new this month',
        trend: 'up',
        icon: BsPeople,
        iconBg: 'bg-emerald-100 dark:bg-emerald-500/20',
        iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
        label: 'Active Loans',
        value: '89',
        sub: '7 overdue',
        trend: 'warn',
        icon: BsShield,
        iconBg: 'bg-amber-100 dark:bg-amber-500/20',
        iconColor: 'text-amber-600 dark:text-amber-400',
    },
    {
        label: 'Pending Fines',
        value: 'Rs 4,250',
        sub: '3 unpaid',
        trend: 'down',
        icon: BsExclamationCircle,
        iconBg: 'bg-red-100 dark:bg-red-500/20',
        iconColor: 'text-red-600 dark:text-red-400',
    },
]

const recentLoans = [
    { member: 'Ashan Perera',  book: "Harry Potter & the Sorcerer's Stone", due: '2026-05-01', status: 'Active'   },
    { member: 'Nimasha R.',    book: 'Clean Code',                          due: '2026-04-22', status: 'Overdue'  },
    { member: 'Dilshan K.',    book: 'Atomic Habits',                       due: '2026-05-05', status: 'Active'   },
    { member: 'Sanduni M.',    book: 'The Alchemist',                       due: '2026-04-28', status: 'Active'   },
    { member: 'Kasun A.',      book: 'Rich Dad Poor Dad',                   due: '2026-04-18', status: 'Overdue'  },
    { member: 'Thilini W.',    book: 'Sapiens',                             due: '2026-04-30', status: 'Returned' },
]

const overdueList = [
    { initials: 'NR', name: 'Nimasha R.', book: 'Clean Code',                days: 6  },
    { initials: 'KA', name: 'Kasun A.',   book: 'Rich Dad Poor Dad',         days: 10 },
    { initials: 'PM', name: 'Priya M.',   book: 'Design of Everyday Things', days: 3  },
    { initials: 'TF', name: 'Thilak F.',  book: '1984',                      days: 14 },
    { initials: 'RB', name: 'Ruvini B.',  book: 'The Great Gatsby',          days: 2  },
]

// ─── Status badge ─────────────────────────────────────────────────────────────

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        Active:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        Overdue:  'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
        Returned: 'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
    }
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? styles.Returned}`}>
            {status}
        </span>
    )
}

// ─── Loans table header ───────────────────────────────────────────────────────

const LoansHeader = () => (
    <div className="flex items-center justify-between">
        <span className="font-semibold">Recent Loans</span>
        <a
            href="/loans"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
        >
            All loans <BsArrowUpRight className="w-3 h-3" />
        </a>
    </div>
)

// ─── Overdue list header ──────────────────────────────────────────────────────

const OverdueHeader = () => (
    <div className="flex items-center justify-between">
        <span className="font-semibold">Overdue Now</span>
        <a
            href="/loans/overdue"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
        >
            Manage <BsArrowUpRight className="w-3 h-3" />
        </a>
    </div>
)

// ─── Dashboard page ───────────────────────────────────────────────────────────

const DashboardPage = () => {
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
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {stats.map((s) => (
                    <Card key={s.label}>
                        <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                                    {s.label}
                                </p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                    {s.value}
                                </p>
                                <div className="flex items-center gap-1 mt-1.5">
                                    {s.trend === 'up' && (
                                        <BsArrowUp className="text-emerald-500 w-3 h-3" />
                                    )}
                                    {s.trend === 'down' && (
                                        <BsArrowDown className="text-red-500 w-3 h-3" />
                                    )}
                                    <span
                                        className={`text-xs ${
                                            s.trend === 'up'
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : s.trend === 'down'
                                                ? 'text-red-600 dark:text-red-400'
                                                : 'text-amber-600 dark:text-amber-400'
                                        }`}
                                    >
                                        {s.sub}
                                    </span>
                                </div>
                            </div>
                            <div
                                className={`flex items-center justify-center w-12 h-12 rounded-xl flex-shrink-0 ${s.iconBg}`}
                            >
                                <s.icon className={`w-5 h-5 ${s.iconColor}`} />
                            </div>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Recent loans + overdue */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

                {/* Recent loans — 2/3 */}
                <div className="xl:col-span-2">
                    <Card
                        header={{ content: <LoansHeader /> }}
                        bodyClass="p-0"
                    >
                        <Table>
                            <Table.THead>
                                <Table.Tr>
                                    <Table.Th>Member</Table.Th>
                                    <Table.Th>Book</Table.Th>
                                    <Table.Th>Due Date</Table.Th>
                                    <Table.Th>Status</Table.Th>
                                </Table.Tr>
                            </Table.THead>
                            <Table.TBody>
                                {recentLoans.map((loan, i) => (
                                    <Table.Tr key={i}>
                                        <Table.Td>
                                            <span className="font-medium text-sm">
                                                {loan.member}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-gray-500 dark:text-gray-400 max-w-[180px] truncate block">
                                                {loan.book}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-gray-500 dark:text-gray-400">
                                                {loan.due}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <StatusBadge status={loan.status} />
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.TBody>
                        </Table>
                    </Card>
                </div>

                {/* Overdue — 1/3 */}
                <Card
                    header={{ content: <OverdueHeader /> }}
                    bodyClass="p-0"
                >
                    <div className="divide-y divide-gray-100 dark:divide-gray-700">
                        {overdueList.map((o, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
                            >
                                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                                    <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                                        {o.initials}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{o.book}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">
                                        {o.name}
                                    </p>
                                </div>
                                <div className="flex-shrink-0 flex items-center gap-1 text-red-500 dark:text-red-400">
                                    <BsClock className="w-3 h-3" />
                                    <span className="text-xs font-medium">{o.days}d</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>

            </div>
        </div>
    )
}

export default DashboardPage