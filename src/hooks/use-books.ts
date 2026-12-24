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
    primaryLanguage: string | null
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
    barcodeId: string
    bookStatusId: number
    bookStatus: string
    shelfTypeId: number
    shelfType: string
    shelfLocation: string | null
    acquisitionDate: string | null
    condition: string | null
    notes: string | null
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

export interface CreateBookCopyPayload {
    bookId: number
    barcodeId: string
    bookStatusId: number
    shelfTypeId: number
    shelfLocation?: string
    acquisitionDate?: string
    condition?: string
    notes?: string
}

export type UpdateBookCopyPayload = Partial<Omit<CreateBookCopyPayload, 'bookId'>>

// ─── Query keys ───────────────────────────────────────────────────────────────

export const bookKeys = {
    all:    ['books'] as const,
    lists:  () => [...bookKeys.all, 'list'] as const,
    list:   (params: BooksQueryParams) => [...bookKeys.lists(), params] as const,
    detail: (id: string) => [...bookKeys.all, 'detail', id] as const,
    copies: (id: string) => [...bookKeys.all, 'copies', id] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** Paginated book list with search + filter */
export function useBooks(params: BooksQueryParams = {}) {
    return useQuery<PagedResult<BookListItem>>({
        queryKey: bookKeys.list(params),
        queryFn: async () => {
            const res = await booksApi.getAll(params)
            const raw = res.data as BookListItem[] | Partial<PagedResult<BookListItem>>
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

/** Copies for a specific book */
export function useBookCopies(bookId: string | null | undefined) {
    return useQuery<BookCopy[]>({
        queryKey: bookKeys.copies(bookId!),
        queryFn: async () => {
            const res = await booksApi.getCopies(bookId!)
            const raw = res.data as BookCopy[] | { data?: BookCopy[] }
            return Array.isArray(raw) ? raw : raw?.data ?? []
        },
        enabled: !!bookId,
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

/** Add a copy to a book */
export function useCreateBookCopy() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (payload: CreateBookCopyPayload) => booksApi.createCopy(payload),
        onSuccess: (_data, vars) => {
            qc.invalidateQueries({ queryKey: bookKeys.copies(String(vars.bookId)) })
            qc.invalidateQueries({ queryKey: bookKeys.lists() })
        },
    })
}

/** Update a copy */
export function useUpdateBookCopy(bookId: string) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ copyId, payload }: { copyId: string; payload: UpdateBookCopyPayload }) =>
            booksApi.updateCopy(copyId, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: bookKeys.copies(bookId) })
        },
    })
}

/** Delete a copy */
export function useDeleteBookCopy(bookId: string) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (copyId: string) => booksApi.deleteCopy(copyId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: bookKeys.copies(bookId) })
            qc.invalidateQueries({ queryKey: bookKeys.lists() })
        },
    })
}