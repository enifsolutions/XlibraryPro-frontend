'use client'

import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import DataTable from '@/components/shared/DataTable'
import { BsSearch, BsPlus, BsPencil } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import { useDebounce } from 'use-debounce'
import type { ColumnDef } from '@tanstack/react-table'
import { useMembers } from '@/hooks/use-members'
import type { MemberListItem } from '@/hooks/use-members'

// ─── Status badge ─────────────────────────────────────────────────────────────

const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
        Active:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
        Suspended: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
        Inactive:  'bg-gray-100 text-gray-600 dark:bg-gray-500/20 dark:text-gray-400',
    }
    return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] ?? styles.Inactive}`}>
            {status}
        </span>
    )
}

// ─── Colour dot ───────────────────────────────────────────────────────────────

const colourMap: Record<string, string> = {
    Blue:   'bg-blue-500',
    Green:  'bg-emerald-500',
    Red:    'bg-red-500',
    Yellow: 'bg-amber-400',
    Purple: 'bg-purple-500',
}

// ─── Member avatar ────────────────────────────────────────────────────────────

const MemberAvatar = ({ member }: { member: MemberListItem }) => {
    const initials = `${member.firstName[0] ?? ''}${member.lastName[0] ?? ''}`.toUpperCase()
    return (
        <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {initials}
                </span>
            </div>
            <div className="min-w-0">
                <p className="font-medium text-sm text-gray-900 dark:text-gray-100 break-words">
                    {member.firstName} {member.lastName}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                    ID {member.entranceId}
                </p>
            </div>
        </div>
    )
}

// Narrow screens: the hidden columns are repeated inside the member cell.
// Columns: member, phone, batch, membership date, fee, status, edit.
const narrowColumns = [
    '[&_td]:w-auto!',
    'max-md:[&_th:nth-child(2)]:hidden max-md:[&_td:nth-child(2)]:hidden',
    'max-xl:[&_th:nth-child(3)]:hidden max-xl:[&_td:nth-child(3)]:hidden',
    'max-xl:[&_th:nth-child(4)]:hidden max-xl:[&_td:nth-child(4)]:hidden',
    'max-xl:[&_th:nth-child(5)]:hidden max-xl:[&_td:nth-child(5)]:hidden',
    'max-md:[&_th:nth-child(6)]:hidden max-md:[&_td:nth-child(6)]:hidden',
    'max-xl:[&_th]:px-2 max-xl:[&_td]:px-2',
].join(' ')

// ─── Members page ─────────────────────────────────────────────────────────────

const MembersPage = () => {
    const router = useRouter()
    const [search, setSearch] = useState('')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [debouncedSearch] = useDebounce(search.trim(), 400)

    const { data: members = [], isLoading, isError } = useMembers(debouncedSearch)
    const pageRows = members.slice((pageIndex - 1) * pageSize, pageIndex * pageSize)

    const columns: ColumnDef<MemberListItem>[] = [
        {
            header: 'Member',
            id: 'member',
            cell: ({ row }) => (
                <div>
                    <MemberAvatar member={row.original} />
                    <div className="xl:hidden mt-1 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                        <p className="md:hidden">{row.original.phonePrimary}</p>
                        {row.original.batchName && <p>{row.original.batchName} ({row.original.schoolYear})</p>}
                        {row.original.membershipDate && <p>Joined {row.original.membershipDate}</p>}
                        {row.original.membershipFee != null && <p>Fee Rs {row.original.membershipFee.toLocaleString()}</p>}
                        <p className="md:hidden">
                            <StatusBadge status={row.original.memberStatus ?? '—'} />
                        </p>
                    </div>
                </div>
            ),
        },
        {
            header: 'Phone',
            id: 'phone',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                    {row.original.phonePrimary ?? '—'}
                </span>
            ),
        },
        {
            header: 'Batch / Year',
            id: 'batch',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    {row.original.colour && (
                        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${colourMap[row.original.colour] ?? 'bg-gray-400'}`} />
                    )}
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                        {row.original.batchName
                            ? `${row.original.batchName} (${row.original.schoolYear})`
                            : '—'}
                    </span>
                </div>
            ),
        },
        {
            header: 'Membership Date',
            id: 'membershipDate',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                    {row.original.membershipDate ?? '—'}
                </span>
            ),
        },
        {
            header: 'Fee',
            id: 'membershipFee',
            cell: ({ row }) => (
                <span className="text-sm text-gray-600 dark:text-gray-300">
                    {row.original.membershipFee != null
                        ? `Rs ${row.original.membershipFee.toLocaleString()}`
                        : '—'}
                </span>
            ),
        },
        {
            header: 'Status',
            id: 'status',
            cell: ({ row }) => <StatusBadge status={row.original.memberStatus ?? '—'} />,
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-2 justify-end">
                    <button
                        className="p-1.5 rounded-md text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                        onClick={() => router.push(`/members/${row.original.entranceId}/edit`)}
                        title="Edit"
                        aria-label={`Edit ${row.original.firstName} ${row.original.lastName}`}
                    >
                        <BsPencil className="w-4 h-4" />
                    </button>
                </div>
            ),
        },
    ]

    const onPaginationChange = useCallback((page: number) => setPageIndex(page), [])
    const onSelectChange = useCallback((size: number) => { setPageSize(size); setPageIndex(1) }, [])

    return (
        <div className="flex flex-col gap-4">

            {/* Page heading */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="font-semibold text-xl">Members</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                        Manage library members and memberships
                    </p>
                </div>
                <Button
                    variant="solid"
                    icon={<BsPlus className="w-4 h-4" />}
                    onClick={() => router.push('/members/new')}
                >
                    Add Member
                </Button>
            </div>

            {/* Search + table */}
            <Card>
                <div className="mb-4">
                    <Input
                        placeholder="Search by name, phone, email, status or ID…"
                        aria-label="Search members"
                        prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                        className="max-w-sm"
                    />
                </div>
                {isError && (
                    <p role="alert" className="mb-3 text-sm text-red-500">
                        Members could not be loaded. Please try again.
                    </p>
                )}
                <DataTable
                    className={narrowColumns}
                    columns={columns}
                    data={pageRows}
                    loading={isLoading}
                    noData={!isLoading && members.length === 0}
                    pagingData={{ total: members.length, pageIndex, pageSize }}
                    onPaginationChange={onPaginationChange}
                    onSelectChange={onSelectChange}
                />
            </Card>
        </div>
    )
}

export default MembersPage
