'use client'

import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import DataTable, { OnSortParam } from '@/components/shared/DataTable'
import { BsSearch, BsPlus, BsPencil, BsTrash, BsEye, BsPerson } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Types ────────────────────────────────────────────────────────────────────

type Member = {
    entranceId: string
    firstName: string
    middleName?: string
    lastName: string
    phonePrimary?: string
    memberStatus: string
    schoolYear?: number
    colour?: string
    membershipDate?: string
    membershipFee?: number
}

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockMembers: Member[] = [
    { entranceId: '1',  firstName: 'Ashan',    lastName: 'Perera',    phonePrimary: '0771234567', memberStatus: 'Active',    schoolYear: 2024, colour: 'Blue',   membershipDate: '2024-01-10', membershipFee: 500 },
    { entranceId: '2',  firstName: 'Nimasha',  lastName: 'Rajapaksa', phonePrimary: '0779876543', memberStatus: 'Active',    schoolYear: 2024, colour: 'Blue',   membershipDate: '2024-01-15', membershipFee: 500 },
    { entranceId: '3',  firstName: 'Dilshan',  lastName: 'Kumara',    phonePrimary: '0761122334', memberStatus: 'Active',    schoolYear: 2023, colour: 'Green',  membershipDate: '2023-02-01', membershipFee: 500 },
    { entranceId: '4',  firstName: 'Sanduni',  lastName: 'Madushani', phonePrimary: '0754455667', memberStatus: 'Suspended', schoolYear: 2023, colour: 'Green',  membershipDate: '2023-03-10', membershipFee: 500 },
    { entranceId: '5',  firstName: 'Kasun',    lastName: 'Alwis',     phonePrimary: '0776677889', memberStatus: 'Active',    schoolYear: 2022, colour: 'Red',    membershipDate: '2022-01-20', membershipFee: 500 },
    { entranceId: '6',  firstName: 'Thilini',  lastName: 'Wickrama',  phonePrimary: '0783344556', memberStatus: 'Active',    schoolYear: 2024, colour: 'Blue',   membershipDate: '2024-02-05', membershipFee: 500 },
    { entranceId: '7',  firstName: 'Priya',    lastName: 'Mendis',    phonePrimary: '0712233445', memberStatus: 'Inactive',  schoolYear: 2021, colour: 'Yellow', membershipDate: '2021-04-12', membershipFee: 500 },
    { entranceId: '8',  firstName: 'Thilak',   lastName: 'Fernando',  phonePrimary: '0775566778', memberStatus: 'Active',    schoolYear: 2023, colour: 'Green',  membershipDate: '2023-05-18', membershipFee: 500 },
    { entranceId: '9',  firstName: 'Ruvini',   lastName: 'Bandara',   phonePrimary: '0768899001', memberStatus: 'Active',    schoolYear: 2024, colour: 'Blue',   membershipDate: '2024-03-22', membershipFee: 500 },
    { entranceId: '10', firstName: 'Janitha',  lastName: 'Dissanayake', phonePrimary: '0741122334', memberStatus: 'Active', schoolYear: 2022, colour: 'Red',   membershipDate: '2022-06-30', membershipFee: 500 },
    { entranceId: '11', firstName: 'Sachini',  lastName: 'Liyanage',  phonePrimary: '0773344556', memberStatus: 'Suspended', schoolYear: 2023, colour: 'Green', membershipDate: '2023-07-14', membershipFee: 500 },
    { entranceId: '12', firstName: 'Nuwan',    lastName: 'Senanayake', phonePrimary: '0784455667', memberStatus: 'Active',   schoolYear: 2024, colour: 'Blue',  membershipDate: '2024-04-01', membershipFee: 500 },
]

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

const MemberAvatar = ({ firstName, lastName }: { firstName: string; lastName: string }) => {
    const initials = `${firstName[0]}${lastName[0]}`.toUpperCase()
    return (
        <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {initials}
                </span>
            </div>
            <div>
                <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                    {firstName} {lastName}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                    {/* member number will come from backend */}
                    ID pending
                </p>
            </div>
        </div>
    )
}

// ─── Members page ─────────────────────────────────────────────────────────────

const MembersPage = () => {
    const router = useRouter()
    const [search, setSearch] = useState('')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sorting, setSorting] = useState<OnSortParam>({ key: '', order: '' })

    const filtered = mockMembers.filter((m) => {
        const fullName = `${m.firstName} ${m.lastName}`.toLowerCase()
        const q = search.toLowerCase()
        return (
            fullName.includes(q) ||
            (m.phonePrimary ?? '').includes(q) ||
            m.memberStatus.toLowerCase().includes(q)
        )
    })

    const columns: ColumnDef<Member>[] = [
        {
            header: 'Member',
            accessorKey: 'firstName',
            cell: ({ row }) => (
                <MemberAvatar
                    firstName={row.original.firstName}
                    lastName={row.original.lastName}
                />
            ),
        },
        {
            header: 'Phone',
            accessorKey: 'phonePrimary',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                    {row.original.phonePrimary ?? '—'}
                </span>
            ),
        },
        {
            header: 'Batch / Year',
            accessorKey: 'schoolYear',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    {row.original.colour && (
                        <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${colourMap[row.original.colour] ?? 'bg-gray-400'}`} />
                    )}
                    <span className="text-sm text-gray-600 dark:text-gray-300">
                        {row.original.schoolYear ?? '—'}
                    </span>
                </div>
            ),
        },
        {
            header: 'Membership Date',
            accessorKey: 'membershipDate',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                    {row.original.membershipDate ?? '—'}
                </span>
            ),
        },
        {
            header: 'Fee',
            accessorKey: 'membershipFee',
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
            accessorKey: 'memberStatus',
            cell: ({ row }) => <StatusBadge status={row.original.memberStatus} />,
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-2 justify-end">
                    <button
                        className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                        onClick={() => router.push(`/members/${row.original.entranceId}`)}
                        title="View"
                    >
                        <BsEye className="w-4 h-4" />
                    </button>
                    <button
                        className="p-1.5 rounded-md text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                        onClick={() => router.push(`/members/${row.original.entranceId}/edit`)}
                        title="Edit"
                    >
                        <BsPencil className="w-4 h-4" />
                    </button>
                    <button
                        className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                        title="Delete"
                    >
                        <BsTrash className="w-4 h-4" />
                    </button>
                </div>
            ),
        },
    ]

    const onPaginationChange = useCallback((page: number) => setPageIndex(page), [])
    const onSelectChange = useCallback((size: number) => { setPageSize(size); setPageIndex(1) }, [])
    const onSort = useCallback((sort: OnSortParam) => setSorting(sort), [])

    return (
        <div className="flex flex-col gap-4">

            {/* Page heading */}
            <div className="flex items-center justify-between">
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
                        placeholder="Search by name, phone or status…"
                        prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPageIndex(1) }}
                        className="max-w-sm"
                    />
                </div>
                <DataTable
                    columns={columns}
                    data={filtered}
                    loading={false}
                    pagingData={{ total: filtered.length, pageIndex, pageSize }}
                    onPaginationChange={onPaginationChange}
                    onSelectChange={onSelectChange}
                    onSort={onSort}
                />
            </Card>
        </div>
    )
}

export default MembersPage