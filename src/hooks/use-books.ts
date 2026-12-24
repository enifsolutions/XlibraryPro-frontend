// src/hooks/use-books.ts
// TanStack Query hooks for tblbook + tblbook_copies

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { booksApi } from '@/services/ApiService'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BookListItem {
    bookId: number
    title: string
    isbn: string | null
    bookType: string | null
    languageName: string | null
    deweyNumber: string | null
    deweyCaption: string | null
    publicationYear: string | null
    totalCopies: number
    availableCopies: number
}

export interface BookDetail {
    bookId: number
    title: string
    description: string | null
    isbn: string | null
    pages: number | null
    primaryLanguageId: number
    languageName: string | null
    bookTypeId: number
    bookType: string | null
    deweyId: number
    deweyNumber: string | null
    deweyCaption: string | null
    publisherId: number
    publisherName: string | null
    placeOfPublication: string | null
    publicationYear: string | null
    copyrightYear: number | null
    editionStatement: string | null
    notes: string | null
    totalCopies: number
    availableCopies: number
    authors: BookAuthor[]
    genres: BookGenre[]
    coverImageUrl?: string | null
}

export interface BookAuthor {
    authorId: number
    firstName: string
    middleName: string | null
    lastName: string
    role: string | null
}

export interface BookGenre {
    genreFormId: number
    genreFormName: string
}

export interface BookCopy {
    bookCopiesId: number
    barcode: string | null
    bookId: number
    bookTitle: string
    bookType: string | null
    bookStatusId: number | null
    bookStatus: string | null
    shelfTypeId: number | null
    shelfType: string | null
    shelfLocation: string | null
    acquisitionDate: string | null
    purchasePrice: number | null
    condition: string | null
    notes: string | null
    hasOpenLoan: boolean
}

export interface BooksQueryParams {
    page?: number
    pageSize?: number
    search?: string
    bookTypeId?: number
    languageId?: number
}

export interface PagedResult<T> {
    data: T[]
    total: number
    page: number
    pageSize: number
}

export interface CreateBookPayload {
    title: string
    description?: string
    isbn?: string
    pages?: number
    primaryLanguageId: number
    bookTypeId: number
    deweyId?: number
    publisherId?: number
    placeOfPublication?: string
    publicationYear?: string
    copyrightYear?: number
    editionStatement?: string
    notes?: string
    authorIds: number[]
    genreIds: number[]
    coverImageUrl?: string
}

export interface UpdateBookPayload extends CreateBookPayload {
    id: number
}

/** A copy is saved whole. The book and the barcode cannot change after it is added. */
export interface BookCopyPayload {
    bookId: number
    barcode: string
    bookStatusId: number
    shelfTypeId?: number
    shelfLocation?: string
    acquisitionDate?: string
    purchasePrice?: number
    condition: string
    notes?: string
}

// ─── Query keys ───────────────────────────────────────────────────────────────

export const bookKeys = {
    all:    ['books'] as const,
    lists:  () => [...bookKeys.all, 'list'] as const,
    list:   (params: BooksQueryParams) => [...bookKeys.lists(), params] as const,
    detail: (id: string) => [...bookKeys.all, 'detail', id] as const,
    copies: (id: string) => [...bookKeys.all, 'copies', id] as const,
    allCopies: () => [...bookKeys.all, 'copies'] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** Paginated book list with search + filter */
export function useBooks(params: BooksQueryParams = {}) {
    return useQuery<PagedResult<BookListItem>>({
        queryKey: bookKeys.list(params),
        queryFn: async () => {
            // The list endpoint takes no parameters. A search gives the matching IDs (title, ISBN
            // or author); the rows come from the full list, which has the type and copy counts.
            const [res, found] = await Promise.all([
                booksApi.getAll(),
                params.search ? booksApi.search(params.search) : null,
            ])
            let raw = res.data as BookListItem[] | Partial<PagedResult<BookListItem>>
            if (found && Array.isArray(raw)) {
                const ids = new Set((found.data as BookListItem[]).map((b) => b.bookId))
                raw = raw.filter((b) => ids.has(b.bookId))
            }
            if (Array.isArray(raw)) {
                return {
                    data: raw,
                    total: raw.length,
                    page: params.page ?? 1,
                    pageSize: params.pageSize ?? 10,
                }
            }
            return {
                data: raw.data ?? [],
                total: raw.total ?? 0,
                page: raw.page ?? params.page ?? 1,
                pageSize: raw.pageSize ?? params.pageSize ?? 10,
            }
        },
        placeholderData: (prev) => prev,
    })
}

/** Single book detail with authors, genres */
export function useBook(id: string | null | undefined) {
    return useQuery<BookDetail>({
        queryKey: bookKeys.detail(id!),
        queryFn: async () => {
            const res = await booksApi.getById(id!)
            const raw = res.data as BookDetail | { data: BookDetail }
            return 'data' in raw ? raw.data : raw
        },
        enabled: !!id,
    })
}

/** Copies of one book, or of every book when no book is given */
export function useBookCopies(bookId?: string | null) {
    return useQuery<BookCopy[]>({
        queryKey: bookId ? bookKeys.copies(bookId) : bookKeys.allCopies(),
        queryFn: async () => {
            const res = bookId ? await booksApi.getCopies(bookId) : await booksApi.getAllCopies()
            return res.data as BookCopy[]
        },
    })
}

/** Create a new book */
export function useCreateBook() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (payload: CreateBookPayload) => booksApi.create(payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: bookKeys.lists() })
        },
    })
}

/** Update an existing book */
export function useUpdateBook(id: string) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (payload: UpdateBookPayload) => booksApi.update(id, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: bookKeys.lists() })
            qc.invalidateQueries({ queryKey: bookKeys.detail(id) })
        },
    })
}

/** Delete a book */
export function useDeleteBook() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (id: string) => booksApi.delete(id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: bookKeys.lists() })
        },
    })
}

/** Adds a copy (no ID) or updates one. Book counts change too, so all book queries are refreshed. */
export function useSaveBookCopy() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, payload }: { id?: number; payload: BookCopyPayload }) =>
            id ? booksApi.updateCopy(String(id), payload) : booksApi.createCopy(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: bookKeys.all }),
    })
}

/** Withdraw a copy */
export function useDeleteBookCopy() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (copyId: number) => booksApi.deleteCopy(String(copyId)),
        onSuccess: () => qc.invalidateQueries({ queryKey: bookKeys.all }),
    })
}