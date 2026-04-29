'use client'

import { useState, useCallback } from 'react'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import DataTable, { OnSortParam } from '@/components/shared/DataTable'
import { BsSearch, BsPlus, BsPencil, BsTrash, BsEye } from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Types ────────────────────────────────────────────────────────────────────

type Book = {
    bookId: string
    title: string
    authors: string
    isbn: string
    bookType: string
    language: string
    copies: number
    availableCopies: number
}

// ─── Static data (replace with API call) ─────────────────────────────────────

const mockBooks: Book[] = [
    { bookId: '1', title: 'Clean Code',                          authors: 'Robert C. Martin',    isbn: '9780132350884', bookType: 'Non-Fiction', language: 'English', copies: 3, availableCopies: 2 },
    { bookId: '2', title: 'The Alchemist',                       authors: 'Paulo Coelho',         isbn: '9780062315007', bookType: 'Fiction',     language: 'English', copies: 2, availableCopies: 2 },
    { bookId: '3', title: 'Atomic Habits',                       authors: 'James Clear',          isbn: '9780735211292', bookType: 'Non-Fiction', language: 'English', copies: 4, availableCopies: 3 },
    { bookId: '4', title: 'Rich Dad Poor Dad',                   authors: 'Robert T. Kiyosaki',   isbn: '9781612680194', bookType: 'Non-Fiction', language: 'English', copies: 2, availableCopies: 0 },
    { bookId: '5', title: 'Harry Potter & the Sorcerer\'s Stone', authors: 'J.K. Rowling',        isbn: '9780439708180', bookType: 'Fiction',     language: 'English', copies: 5, availableCopies: 4 },
    { bookId: '6', title: 'Sapiens',                             authors: 'Yuval Noah Harari',    isbn: '9780062316097', bookType: 'Non-Fiction', language: 'English', copies: 2, availableCopies: 1 },
    { bookId: '7', title: '1984',                                authors: 'George Orwell',        isbn: '9780451524935', bookType: 'Fiction',     language: 'English', copies: 3, availableCopies: 2 },
    { bookId: '8', title: 'The Great Gatsby',                    authors: 'F. Scott Fitzgerald',  isbn: '9780743273565', bookType: 'Fiction',     language: 'English', copies: 2, availableCopies: 1 },
    { bookId: '9', title: 'Design of Everyday Things',           authors: 'Don Norman',           isbn: '9780465050659', bookType: 'Non-Fiction', language: 'English', copies: 1, availableCopies: 0 },
    { bookId: '10', title: 'Think and Grow Rich',                authors: 'Napoleon Hill',        isbn: '9781585424337', bookType: 'Non-Fiction', language: 'English', copies: 2, availableCopies: 2 },
]

// ─── Availability badge ───────────────────────────────────────────────────────

const AvailabilityBadge = ({ available, total }: { available: number; total: number }) => {
    if (available === 0) {
        return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300">
                All Issued
            </span>
        )
    }
    if (available < total) {
        return (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                {available}/{total} Available
            </span>
        )
    }
    return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            {available}/{total} Available
        </span>
    )
}

// ─── Books page ───────────────────────────────────────────────────────────────

const BooksPage = () => {
    const router = useRouter()
    const [search, setSearch] = useState('')
    const [pageIndex, setPageIndex] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [sorting, setSorting] = useState<OnSortParam>({ key: '', order: '' })

    // Filter by search
    const filtered = mockBooks.filter(
        (b) =>
            b.title.toLowerCase().includes(search.toLowerCase()) ||
            b.authors.toLowerCase().includes(search.toLowerCase()) ||
            b.isbn.includes(search),
    )

    // Table columns
    const columns: ColumnDef<Book>[] = [
        {
            header: 'Title',
            accessorKey: 'title',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                        {row.original.title}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                        {row.original.authors}
                    </p>
                </div>
            ),
        },
        {
            header: 'ISBN',
            accessorKey: 'isbn',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                    {row.original.isbn}
                </span>
            ),
        },
        {
            header: 'Type',
            accessorKey: 'bookType',
            cell: ({ row }) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                    {row.original.bookType}
                </span>
            ),
        },
        {
            header: 'Language',
            accessorKey: 'language',
            cell: ({ row }) => (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                    {row.original.language}
                </span>
            ),
        },
        {
            header: 'Availability',
            accessorKey: 'availableCopies',
            cell: ({ row }) => (
                <AvailabilityBadge
                    available={row.original.availableCopies}
                    total={row.original.copies}
                />
            ),
        },
        {
            header: '',
            id: 'actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-2 justify-end">
                    <button
                        className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 transition-colors"
                        onClick={() => router.push(`/books/${row.original.bookId}`)}
                        title="View"
                    >
                        <BsEye className="w-4 h-4" />
                    </button>
                    <button
                        className="p-1.5 rounded-md text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
                        onClick={() => router.push(`/books/${row.original.bookId}/edit`)}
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

    const onPaginationChange = useCallback((page: number) => {
        setPageIndex(page)
    }, [])

    const onSelectChange = useCallback((size: number) => {
        setPageSize(size)
        setPageIndex(1)
    }, [])

    const onSort = useCallback((sort: OnSortParam) => {
        setSorting(sort)
    }, [])

    return (
        <div className="flex flex-col gap-4">

            {/* Page heading */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-semibold text-xl">Books</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                        Manage your library catalogue
                    </p>
                </div>
                <Button
                    variant="solid"
                    icon={<BsPlus className="w-4 h-4" />}
                    onClick={() => router.push('/books/new')}
                >
                    Add Book
                </Button>
            </div>

            {/* Search + table */}
            <Card>
                {/* Search bar */}
                <div className="mb-4">
                    <Input
                        placeholder="Search by title, author or ISBN…"
                        prefix={<BsSearch className="text-gray-400 w-4 h-4" />}
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value)
                            setPageIndex(1)
                        }}
                        className="max-w-sm"
                    />
                </div>

                {/* DataTable */}
                <DataTable
                    columns={columns}
                    data={filtered}
                    loading={false}
                    pagingData={{
                        total: filtered.length,
                        pageIndex,
                        pageSize,
                    }}
                    onPaginationChange={onPaginationChange}
                    onSelectChange={onSelectChange}
                    onSort={onSort}
                />
            </Card>
        </div>
    )
}

export default BooksPage