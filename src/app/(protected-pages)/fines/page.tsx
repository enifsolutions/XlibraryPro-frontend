'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Tabs from '@/components/ui/Tabs'
import Dialog from '@/components/ui/Dialog'
import { FormItem } from '@/components/ui/Form'
import DataTable from '@/components/shared/DataTable'
import { notify, reason } from '@/components/library/shared'
import useCurrentSession from '@/utils/hooks/useCurrentSession'
import {
    BsSearch, BsCurrencyDollar, BsCheckCircle,
    BsClock, BsExclamationTriangle, BsReceipt,
} from 'react-icons/bs'
import { receipt, rupees, useFines, usePayFine, useWaiveFine } from '@/hooks/use-fines'
import type { Fine } from '@/hooks/use-fines'
import type { ColumnDef } from '@tanstack/react-table'
import plural from '@/utils/plural'

const tabs: { value: string; label: string; matches: (f: Fine) => boolean }[] = [
    { value: 'all',     label: 'All',     matches: () => true },
    { value: 'pending', label: 'Pending', matches: (f) => f.fineStatus === 'Pending' },
    { value: 'paid',    label: 'Paid',    matches: (f) => f.fineStatus === 'Paid' },
    { value: 'waived',  label: 'Waived',  matches: (f) => f.fineStatus === 'Waived' },
]

const statusStyles: Record<Fine['fineStatus'], string> = {
    Pending: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
    Paid:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    Waived:  'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
}

// Narrow screens: the hidden columns are repeated inside the cells that stay.
// Columns: member, book, due date, overdue, fine, paid, status, actions.
const narrowColumns = [
    'max-2xl:[&_th:nth-child(3)]:hidden max-2xl:[&_td:nth-child(3)]:hidden',
    'max-2xl:[&_th:nth-child(4)]:hidden max-2xl:[&_td:nth-child(4)]:hidden',
    'max-xl:[&_th:nth-child(6)]:hidden max-xl:[&_td:nth-child(6)]:hidden',
    'max-xl:[&_th:nth-child(7)]:hidden max-xl:[&_td:nth-child(7)]:hidden',
    'max-md:[&_th:nth-child(1)]:hidden max-md:[&_td:nth-child(1):not([colspan])]:hidden',
    'max-md:[&_th:nth-child(5)]:hidden max-md:[&_td:nth-child(5)]:hidden',
    'max-2xl:[&_th]:px-3 max-2xl:[&_td]:px-3 max-xl:[&_th]:px-2 max-xl:[&_td]:px-2',
].join(' ')

const StatusPill = ({ status }: { status: Fine['fineStatus'] }) => (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusStyles[status]}`}>
        {status}
    </span>
)

/** How a fine was closed: the money and receipt, or why it was waived. */
const Outcome = ({ fine }: { fine: Fine }) => {
    if (fine.fineStatus === 'Paid') {
        return (
            <div>
                <p className="text-sm font-medium whitespace-nowrap">{rupees(fine.amountPaid)}</p>
                <p className="text-xs text-gray-400 font-mono whitespace-nowrap">
                    {fine.receiptNumber !== null && receipt(fine.receiptNumber)}
                </p>
                <p className="text-xs text-gray-400 whitespace-nowrap">{fine.paymentDate}</p>
            </div>
        )
    }
    if (fine.fineStatus === 'Waived') {
        return <p className="text-xs text-gray-500 max-w-[180px] break-words">{fine.waiveReason}</p>
    }
    return <span className="text-sm text-gray-400">—</span>
}

const Detail = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between gap-3 text-sm">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-right min-w-0 break-words">{value}</span>
    </div>
)

const Summary = ({ fine }: { fine: Fine }) => (
    <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 mb-4 space-y-2">
        <Detail label="Member" value={fine.memberName} />
        <Detail label="Book" value={fine.bookTitle} />
        <Detail label="Barcode" value={fine.barcode ?? '—'} />
        <Detail label="Due date" value={fine.dueDate} />
        <Detail label="Returned" value={fine.returnDate ?? '—'} />
        {fine.daysOverdue !== null && <Detail label="Days overdue" value={`${fine.daysOverdue} days`} />}
        {fine.ratePerDay !== null && <Detail label="Rate" value={`${rupees(fine.ratePerDay)} / day`} />}
        <div className="flex justify-between text-sm font-semibold border-t border-gray-200 dark:border-gray-600 pt-2">
            <span className="text-red-600">Total Fine</span>
            <span className="text-red-600 text-base">{rupees(fine.fineAmount)}</span>
        </div>
    </div>
)

// ─── Payment and waive dialogs ────────────────────────────────────────────────

// The padding keeps the focus ring of an input from being clipped.
const scrollBody = 'overflow-y-auto max-h-[calc(100dvh-18rem)] px-1'

const PayForm = ({ fine, onClose }: { fine: Fine; onClose: () => void }) => {
    const [notes, setNotes] = useState('')
    const pay = usePayFine()

    const confirm = () =>
        pay.mutate({ fineId: fine.fineId, notes }, {
            onSuccess: (paid) => {
                notify('success', 'Fine Paid', paid.receiptNumber === null
                    ? 'The payment was saved.'
                    : `Receipt ${receipt(paid.receiptNumber)} for ${rupees(paid.amountPaid)}.`)
                onClose()
            },
            onError: (error) => {
                notify('danger', 'Not Paid', reason(error, 'Could not save the payment.'))
                onClose()
            },
        })

    return (
        <div className="p-6">
            <div className="flex items-start gap-3 mb-4 pr-6">
                <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                    <BsCurrencyDollar className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                    <h5 className="font-semibold">Collect Fine Payment</h5>
                    <p className="text-sm text-gray-500 mt-0.5">The full amount is collected</p>
                </div>
            </div>

            {/* Only the part below the heading scrolls, so nothing passes under the close button. */}
            <div data-testid="dialog-scroll" className={scrollBody}>
                <Summary fine={fine} />

                <div className="flex items-center gap-2 mb-3 text-sm text-gray-400">
                    <BsReceipt className="w-3.5 h-3.5" />
                    The receipt number is generated on save
                </div>

                <FormItem label="Notes">
                    <Input
                        textArea
                        rows={2}
                        aria-label="Payment notes"
                        placeholder="Any additional notes"
                        maxLength={500}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                </FormItem>

                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="plain" type="button" onClick={onClose}>Cancel</Button>
                    <Button
                        type="button"
                        variant="solid"
                        icon={<BsCheckCircle className="w-4 h-4" />}
                        loading={pay.isPending}
                        onClick={confirm}
                    >
                        Confirm Payment
                    </Button>
                </div>
            </div>
        </div>
    )
}

const WaiveForm = ({ fine, onClose }: { fine: Fine; onClose: () => void }) => {
    const [waiveReason, setWaiveReason] = useState('')
    const waive = useWaiveFine()

    const confirm = (event: React.FormEvent) => {
        event.preventDefault()
        if (!waiveReason.trim() || waive.isPending) return
        waive.mutate({ fineId: fine.fineId, reason: waiveReason.trim() }, {
            onSuccess: () => {
                notify('success', 'Fine Waived', `The fine for ${fine.bookTitle} was waived.`)
                onClose()
            },
            onError: (error) => {
                notify('danger', 'Not Waived', reason(error, 'Could not waive the fine.'))
                onClose()
            },
        })
    }

    return (
        <form className="p-6" onSubmit={confirm}>
            <div className="flex items-start gap-3 mb-4 pr-6">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                    <BsExclamationTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                    <h5 className="font-semibold">Waive Fine</h5>
                    <p className="text-sm text-gray-500 mt-0.5">This cannot be undone</p>
                </div>
            </div>

            <div className={scrollBody}>
                <Summary fine={fine} />

                <FormItem label="Waive Reason" asterisk>
                    <Input
                        aria-label="Waive reason"
                        placeholder="e.g. First offence"
                        maxLength={300}
                        value={waiveReason}
                        onChange={(e) => setWaiveReason(e.target.value)}
                    />
                </FormItem>

                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="plain" type="button" onClick={onClose}>Cancel</Button>
                    <Button
                        type="submit"
                        variant="solid"
                        loading={waive.isPending}
                        disabled={!waiveReason.trim()}
                    >
                        Confirm Waive
                    </Button>
                </div>
            </div>
        </form>
    )
}

// ─── Fines page ───────────────────────────────────────────────────────────────

const FinesPage = () => {
    const [search, setSearch] = useState('')
    const [activeTab, setActiveTab] = useState('all')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [selected, setSelected] = useState<{ fine: Fine; action: 'pay' | 'waive' } | null>(null)

    const { data: fines = [], isLoading, isError } = useFines()
    // The API refuses anyone else; this only avoids offering what would fail.
    const { session } = useCurrentSession()
    const mayWaive = session?.user?.authority?.includes('waive') ?? false

    const term = search.trim().toLowerCase()
    const tab = tabs.find((t) => t.value === activeTab) ?? tabs[0]
    const filtered = fines.filter((f) =>
        tab.matches(f) &&
        (!term || [f.memberName, f.bookTitle, f.barcode, f.receiptNumber === null ? null : receipt(f.receiptNumber)]
            .some((v) => v?.toLowerCase().includes(term))),
    )
    // Closing a fine can leave the current page past the end.
    const page = Math.min(pageIndex, Math.max(1, Math.ceil(filtered.length / pageSize)))
    const rows = filtered.slice((page - 1) * pageSize, page * pageSize)

    const of = (value: string) => fines.filter(tabs.find((t) => t.value === value)!.matches)
    const totalPending = of('pending').reduce((sum, f) => sum + f.fineAmount, 0)
    const totalCollected = of('paid').reduce((sum, f) => sum + f.amountPaid, 0)

    const columns: ColumnDef<Fine>[] = [
        {
            header: 'Member',
            accessorKey: 'memberName',
            enableSorting: false,
            cell: ({ row }) => <span className="text-sm font-medium">{row.original.memberName}</span>,
        },
        {
            header: 'Book',
            accessorKey: 'bookTitle',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="break-words">
                    <p className="text-sm md:truncate md:max-w-[180px]">{row.original.bookTitle}</p>
                    <p className="text-xs text-gray-400 font-mono">{row.original.barcode}</p>
                    <div className="md:hidden mt-1 space-y-1">
                        <p className="text-xs">{row.original.memberName}</p>
                        <p className="text-sm font-semibold text-red-600">{rupees(row.original.fineAmount)}</p>
                    </div>
                    <div className="2xl:hidden mt-1 text-xs">
                        <p className="text-gray-500">Due {row.original.dueDate}</p>
                        {row.original.daysOverdue !== null && (
                            <p className="text-red-600 dark:text-red-400 font-medium">
                                {row.original.daysOverdue}d overdue
                            </p>
                        )}
                    </div>
                    <div className="xl:hidden mt-1 space-y-1">
                        <StatusPill status={row.original.fineStatus} />
                        {row.original.fineStatus !== 'Pending' && <Outcome fine={row.original} />}
                    </div>
                </div>
            ),
        },
        {
            header: 'Due Date',
            accessorKey: 'dueDate',
            enableSorting: false,
            cell: ({ row }) => <span className="text-sm text-gray-500 whitespace-nowrap">{row.original.dueDate}</span>,
        },
        {
            header: 'Overdue',
            accessorKey: 'daysOverdue',
            enableSorting: false,
            cell: ({ row }) => row.original.daysOverdue !== null && (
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
            enableSorting: false,
            cell: ({ row }) => (
                <span className="text-sm font-semibold text-red-600 dark:text-red-400 whitespace-nowrap">
                    {rupees(row.original.fineAmount)}
                </span>
            ),
        },
        {
            header: 'Paid / Reason',
            id: 'outcome',
            enableSorting: false,
            cell: ({ row }) => <Outcome fine={row.original} />,
        },
        {
            header: 'Status',
            accessorKey: 'fineStatus',
            enableSorting: false,
            cell: ({ row }) => <StatusPill status={row.original.fineStatus} />,
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => {
                const fine = row.original
                if (fine.fineStatus !== 'Pending') return null
                return (
                    <div className="flex flex-col xl:flex-row items-stretch justify-end gap-1">
                        <Button
                            size="sm"
                            variant="solid"
                            type="button"
                            aria-label={`Collect ${fine.barcode}`}
                            onClick={() => setSelected({ fine, action: 'pay' })}
                        >
                            Collect
                        </Button>
                        {mayWaive && (
                            <Button
                                size="sm"
                                variant="plain"
                                type="button"
                                aria-label={`Waive ${fine.barcode}`}
                                onClick={() => setSelected({ fine, action: 'waive' })}
                            >
                                Waive
                            </Button>
                        )}
                    </div>
                )
            },
        },
    ]

    const close = () => setSelected(null)

    return (
        <>
            <Dialog isOpen={!!selected} onClose={close} width={480}>
                {selected?.action === 'pay' && <PayForm fine={selected.fine} onClose={close} />}
                {selected?.action === 'waive' && <WaiveForm fine={selected.fine} onClose={close} />}
            </Dialog>

            <div className="flex flex-col gap-4">
                <div>
                    <h3 className="font-semibold text-xl">Fines</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                        Manage overdue fines and payment records
                    </p>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div data-testid="pending-total" className="rounded-xl p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20">
                        <div className="flex items-center gap-2 mb-1">
                            <BsCurrencyDollar className="w-4 h-4 text-red-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Pending Fines</span>
                        </div>
                        <p className="text-2xl font-bold text-red-700 dark:text-red-300">{rupees(totalPending)}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{plural(of('pending').length, 'unpaid record')}</p>
                    </div>
                    <div className="rounded-xl p-4 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                        <div className="flex items-center gap-2 mb-1">
                            <BsCheckCircle className="w-4 h-4 text-emerald-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Total Collected</span>
                        </div>
                        <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">{rupees(totalCollected)}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{plural(of('paid').length, 'paid record')}</p>
                    </div>
                    <div className="rounded-xl p-4 bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2 mb-1">
                            <BsExclamationTriangle className="w-4 h-4 text-gray-400" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Waived</span>
                        </div>
                        <p className="text-2xl font-bold text-gray-700 dark:text-gray-300">{of('waived').length}</p>
                        <p className="text-xs text-gray-400 mt-0.5">fine records waived</p>
                    </div>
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
                                        {`${t.label} (${of(t.value).length})`}
                                    </Tabs.TabNav>
                                ))}
                            </Tabs.TabList>
                        </div>
                    </Tabs>

                    <div className="p-4">
                        <div className="mb-4">
                            <Input
                                prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                                aria-label="Search fines"
                                placeholder="Search by member, book, barcode or receipt…"
                                value={search}
                                onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                                className="max-w-sm"
                            />
                        </div>

                        {isError ? (
                            <p role="alert" className="py-8 text-center text-sm text-red-500">
                                Could not load the fines. Check that the API is running.
                            </p>
                        ) : (
                            <DataTable
                                className={narrowColumns}
                                columns={columns}
                                data={rows}
                                loading={isLoading}
                                noData={!isLoading && rows.length === 0}
                                pagingData={{ total: filtered.length, pageIndex: page, pageSize }}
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

export default FinesPage
