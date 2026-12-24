// src/hooks/use-settings.ts
// TanStack Query hooks for loan rules and closed days

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { settingsApi } from '@/services/ApiService'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LoanSettings {
    loanPeriodDays: number
    maxBooks: number
    fineRatePerDay: number
    maxRenewals: number
}

export interface ClosedDayPayload {
    closeDate?: string
    reason?: string
    isRecurring: boolean
    /** 0 = Sunday */
    recurrenceDay?: number
}

export interface ClosedDay {
    closeDayId: number
    closeDate: string | null
    reason: string | null
    isRecurring: boolean
    recurrenceDay: number | null
}

// ─── Query keys ───────────────────────────────────────────────────────────────

export const settingsKeys = {
    loan:       ['settings', 'loan'] as const,
    closedDays: ['settings', 'closed-days'] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useLoanSettings() {
    return useQuery<LoanSettings>({
        queryKey: settingsKeys.loan,
        queryFn: async () => (await settingsApi.getLoan()).data as LoanSettings,
    })
}

export function useSaveLoanSettings() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (payload: LoanSettings) => settingsApi.updateLoan(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: settingsKeys.loan }),
    })
}

export function useClosedDays() {
    return useQuery<ClosedDay[]>({
        queryKey: settingsKeys.closedDays,
        queryFn: async () => (await settingsApi.getClosedDays()).data as ClosedDay[],
    })
}

/** Adds (id 0) or updates a closed day. */
export function useSaveClosedDay() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: ({ id, payload }: { id: number; payload: ClosedDayPayload }) =>
            id
                ? settingsApi.updateClosedDay(id, payload)
                : settingsApi.createClosedDay(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: settingsKeys.closedDays }),
    })
}

export function useDeleteClosedDay() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (id: number) => settingsApi.deleteClosedDay(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: settingsKeys.closedDays }),
    })
}
