// src/hooks/use-loans.ts
// TanStack Query hooks for tblloan

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { booksApi, finesApi, loansApi } from '@/services/ApiService'
import { bookKeys } from '@/hooks/use-books'
import { fineKeys } from '@/hooks/use-fines'
import type { Fine } from '@/hooks/use-fines'
import type { BookCopy } from '@/hooks/use-books'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Loan {
    loanId: number
    entranceId: number
    memberName: string
    /** Filled in on the overdue list only */
    memberPhone: string | null
    bookCopiesId: number
    barcode: string | null
    bookTitle: string
    issueDate: string
    dueDate: string
    returnDate: string | null
    loanStatus: 'Active' | 'Returned'
    renewalCount: number
    maxRenewals: number
    isOverdue: boolean
    /** Open days since the due date */
    daysOverdue: number
}

export interface Borrower {
    entranceId: number
    memberName: string
    memberStatus: string | null
    batchName: string | null
    schoolYear: number | null
    colour: string | null
    openLoans: number
    maxBooks: number
}

export interface NewDueDate {
    dueDate: string | null
    loanPeriodDays: number
}

export interface IssueLoanPayload {
    entranceId: number
    barcode: string
    notes?: string
}

// ─── Query keys ───────────────────────────────────────────────────────────────

export const loanKeys = {
    all:     ['loans'] as const,
    list:    () => [...loanKeys.all, 'list'] as const,
    overdue: () => [...loanKeys.all, 'overdue'] as const,
    dueDate: () => [...loanKeys.all, 'due-date'] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useLoans() {
    return useQuery<Loan[]>({
        queryKey: loanKeys.list(),
        queryFn: async () => (await loansApi.getAll()).data as Loan[],
    })
}

export function useOverdueLoans() {
    return useQuery<Loan[]>({
        queryKey: loanKeys.overdue(),
        queryFn: async () => (await loansApi.getOverdue()).data as Loan[],
    })
}

/** The due date a loan issued today would get */
export function useNewDueDate() {
    return useQuery<NewDueDate>({
        queryKey: loanKeys.dueDate(),
        queryFn: async () => (await loansApi.getNewDueDate()).data as NewDueDate,
        // Closed days and loan rules are changed on other screens.
        staleTime: 0,
    })
}

/** Looks a member up by membership ID, when the librarian asks */
export function useFindBorrower() {
    return useMutation({
        mutationFn: async (entranceId: string) =>
            (await loansApi.getBorrower(entranceId)).data as Borrower,
    })
}

/** Looks a copy up by its barcode, when the librarian asks */
export function useFindCopy() {
    return useMutation({
        mutationFn: async (barcode: string) =>
            (await booksApi.lookupBarcode(barcode)).data as BookCopy,
    })
}

/** A loan changes copy statuses and availability counts too. */
function useLoanMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn,
        // Also after a refusal: it usually means the screen is out of date.
        onSettled: () => {
            qc.invalidateQueries({ queryKey: loanKeys.all })
            qc.invalidateQueries({ queryKey: bookKeys.all })
            qc.invalidateQueries({ queryKey: fineKeys.all })
        },
    })
}

export function useIssueLoan() {
    return useLoanMutation(async (payload: IssueLoanPayload) =>
        (await loansApi.issue(payload)).data as number)
}

/** `fine` is undefined when it could not be read. */
export type ReturnedLoan = Loan & { fine: Fine | null | undefined }

/** The return is already saved, so a fine that cannot be read must not fail it. */
async function withFine(loan: Loan): Promise<ReturnedLoan> {
    if (!loan.returnDate || loan.returnDate <= loan.dueDate) return { ...loan, fine: null }
    try {
        return { ...loan, fine: (await finesApi.getByLoan(loan.loanId)).data as Fine }
    } catch (error) {
        // 404 when there was nothing to charge.
        const notFound = isAxiosError(error) && error.response?.status === 404
        return { ...loan, fine: notFound ? null : undefined }
    }
}

export function useReturnLoan() {
    return useLoanMutation(async (loanId: number) =>
        withFine((await loansApi.return(String(loanId))).data as Loan))
}

export function useReturnByBarcode() {
    return useLoanMutation(async (barcode: string) =>
        withFine((await loansApi.returnByBarcode(barcode)).data as Loan))
}

export function useRenewLoan() {
    return useLoanMutation(async (loanId: number) =>
        (await loansApi.renew(String(loanId))).data as Loan)
}
