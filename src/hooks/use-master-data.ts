// src/hooks/use-master-data.ts
// TanStack Query hooks for all master-data lookups used in book/member/loan forms

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { masterDataApi } from '@/services/ApiService'

// ─── Types ────────────────────────────────────────────────────────────────────
export interface BookTypeOption   { bookTypeId: string;   bookType: string }
export interface GenreOption      { genreFormId: string;  genreFormName: string }
export interface DeweyOption      { deweyId: string;      deweyNumber: string; deweyCaption: string }
export interface PublisherOption  { publisherId: string;  publisherName: string }
export interface LanguageOption   { languageId: string;   language: string }
export interface AuthorOption     { authorId: string;     firstName: string; middleName?: string; lastName: string }
export interface BookStatusOption { bookStatusId: string; bookStatus: string }
export interface ShelfTypeOption  { shelfTypeId: string;  shelfType: string }
export interface MemberStatusOption { memberStatusId: string; status: string }
export interface LoanStatusOption   { loanStatusId: string;  loanStatus: string }
export interface StudentBatchOption {
    studentBatchId: string
    batchName: string
    schoolYear: number
    colourCodeId: string
    maxBooksAllowed: number
}
export interface ColourCodeOption { colourCodeId: string; colour: string; rotationalOrder: number }

// ─── Helper: build react-select options ───────────────────────────────────────
export const toSelectOptions = <T>(
    items: T[],
    valueKey: keyof T,
    labelKey: keyof T,
) => items.map((i) => ({ value: String(i[valueKey]), label: String(i[labelKey]) }))

// ─── Hooks ────────────────────────────────────────────────────────────────────

export type MasterRow = Record<string, string | number | null>

/** One master-data list for the maintenance screen. Shares its cache with the lookups below. */
export function useMasterList(resource: string) {
    return useQuery<MasterRow[]>({
        queryKey: ['master', resource],
        queryFn: async () => {
            const res = await masterDataApi.list(resource)
            return res.data as MasterRow[]
        },
    })
}

/** Adds (id 0) or updates one master-data row. */
export function useSaveMaster(resource: string) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, values }: { id: number; values: Record<string, unknown> }) =>
            masterDataApi.save(resource, { ...values, id, vAction: id ? 'UPDATE' : 'ADD' }),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['master', resource] }),
    })
}

export function useBookTypes() {
    return useQuery<BookTypeOption[]>({
        queryKey: ['master', 'book-types'],
        queryFn: async () => {
            const res = await masterDataApi.getBookTypes()
            return res.data as BookTypeOption[]
            // return (res.data as { data: BookTypeOption[] }).data
        },
        staleTime: 10 * 60 * 1000, // master data rarely changes — 10 min cache
    })
}

export function useGenres() {
    return useQuery<GenreOption[]>({
        queryKey: ['master', 'genres'],
        queryFn: async () => {
            const res = await masterDataApi.getGenres()
            return res.data as GenreOption[]
            // return (res.data as { data: GenreOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useDeweyClasses() {
    return useQuery<DeweyOption[]>({
        queryKey: ['master', 'dewey-classes'],
        queryFn: async () => {
            const res = await masterDataApi.getDeweyClasses()
            return res.data as DeweyOption[]
            // return (res.data as { data: DeweyOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function usePublishers() {
    return useQuery<PublisherOption[]>({
        queryKey: ['master', 'publishers'],
        queryFn: async () => {
            const res = await masterDataApi.getPublishers()
            return res.data as PublisherOption[]
            // return (res.data as { data: PublisherOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useLanguages() {
    return useQuery<LanguageOption[]>({
        queryKey: ['master', 'languages'],
        queryFn: async () => {
            const res = await masterDataApi.getLanguages()
            return res.data as LanguageOption[]
            // return (res.data as { data: LanguageOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useAuthors() {
    return useQuery<AuthorOption[]>({
        queryKey: ['master', 'authors'],
        queryFn: async () => {
            const res = await masterDataApi.getAuthors()
            return res.data as AuthorOption[]
            // return (res.data as { data: AuthorOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useBookStatuses() {
    return useQuery<BookStatusOption[]>({
        queryKey: ['master', 'book-statuses'],
        queryFn: async () => {
            const res = await masterDataApi.getBookStatuses()
            return res.data as BookStatusOption[]
            // return (res.data as { data: BookStatusOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useShelfTypes() {
    return useQuery<ShelfTypeOption[]>({
        queryKey: ['master', 'shelf-types'],
        queryFn: async () => {
            const res = await masterDataApi.getShelfTypes()
            return res.data as ShelfTypeOption[]
            // return (res.data as { data: ShelfTypeOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useMemberStatuses() {
    return useQuery<MemberStatusOption[]>({
        queryKey: ['master', 'member-statuses'],
        queryFn: async () => {
            const res = await masterDataApi.getMemberStatuses()
            return res.data as MemberStatusOption[]
            // return (res.data as { data: MemberStatusOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useLoanStatuses() {
    return useQuery<LoanStatusOption[]>({
        queryKey: ['master', 'loan-statuses'],
        queryFn: async () => {
            const res = await masterDataApi.getLoanStatuses()
            return res.data as LoanStatusOption[]
            // return (res.data as { data: LoanStatusOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useStudentBatches() {
    return useQuery<StudentBatchOption[]>({
        queryKey: ['master', 'student-batches'],
        queryFn: async () => {
            const res = await masterDataApi.getStudentBatches()
            return res.data as StudentBatchOption[]
            // return (res.data as { data: StudentBatchOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}

export function useColourCodes() {
    return useQuery<ColourCodeOption[]>({
        queryKey: ['master', 'colour-codes'],
        queryFn: async () => {
            const res = await masterDataApi.getColourCodes()
            return res.data as ColourCodeOption[]
            // return (res.data as { data: ColourCodeOption[] }).data
        },
        staleTime: 10 * 60 * 1000,
    })
}