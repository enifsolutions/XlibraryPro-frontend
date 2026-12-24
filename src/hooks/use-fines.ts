// src/hooks/use-fines.ts
// TanStack Query hooks for tblfine

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { finesApi } from '@/services/ApiService'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Fine {
    fineId: number
    loanId: number
    entranceId: number
    memberName: string
    barcode: string | null
    bookTitle: string
    dueDate: string
    returnDate: string | null
    /** Open days charged */
    daysOverdue: number | null
    ratePerDay: number | null
    fineAmount: number
    amountPaid: number
    paymentDate: string | null
    receiptNumber: number | null
    fineStatus: 'Pending' | 'Paid' | 'Waived'
    waiveReason: string | null
    waivedDate: string | null
    notes: string | null
}

/** Whole amounts without decimals, others with two. */
export const rupees = (amount: number) =>
    `Rs ${amount.toLocaleString('en-US', Number.isInteger(amount)
        ? undefined
        : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const receipt = (number: number) => `REC-${String(number).padStart(6, '0')}`

// ─── Query keys ───────────────────────────────────────────────────────────────

export const fineKeys = {
    all:  ['fines'] as const,
    list: () => [...fineKeys.all, 'list'] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useFines() {
    return useQuery<Fine[]>({
        queryKey: fineKeys.list(),
        queryFn: async () => (await finesApi.getAll()).data as Fine[],
    })
}

function useFineMutation<TInput>(mutationFn: (input: TInput) => Promise<Fine>) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn,
        // Also after a refusal: it usually means the screen is out of date.
        onSettled: () => qc.invalidateQueries({ queryKey: fineKeys.all }),
    })
}

/** The whole amount; the API gives the receipt number. */
export function usePayFine() {
    return useFineMutation(async ({ fineId, notes }: { fineId: number; notes: string }) =>
        (await finesApi.pay(String(fineId), { notes })).data as Fine)
}

export function useWaiveFine() {
    return useFineMutation(async ({ fineId, reason }: { fineId: number; reason: string }) =>
        (await finesApi.waive(String(fineId), { reason })).data as Fine)
}
