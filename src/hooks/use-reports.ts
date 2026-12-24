// src/hooks/use-reports.ts
// TanStack Query hooks for the dashboard and the reports

import { useQuery } from '@tanstack/react-query'
import { dashboardApi, reportsApi } from '@/services/ApiService'
import type { AxiosResponse } from 'axios'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LibrarySummary {
    totalBooks: number
    totalCopies: number
    issuedCopies: number
    totalMembers: number
    activeMembers: number
    activeLoans: number
    overdueLoans: number
    pendingFineAmount: number
    pendingFineCount: number
    loansThisMonth: number
    loansLastMonth: number
    finesCollectedThisMonth: number
    finesCollectedLastMonth: number
}

export interface MonthlyActivity {
    /** First day of the month, yyyy-mm-dd */
    monthStart: string
    loans: number
    returns: number
    finesCollected: number
    finesPending: number
}

export interface BookTypeCount {
    bookType: string
    bookCount: number
}

export interface TopBook {
    bookId: number
    bookTitle: string
    loanCount: number
}

export interface DashboardLoan {
    loanId: number
    memberName: string
    bookTitle: string
    dueDate: string
    loanStatus: 'Active' | 'Overdue' | 'Returned'
    /** Open days since the due date */
    daysOverdue: number
}

export interface Insights {
    source: 'ai' | 'built-in'
    items: string[]
}

/** Short month name of a yyyy-mm-dd date, for chart axes. */
export const monthName = (isoDate: string) => {
    const [year, month] = isoDate.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleString('en-US', { month: 'short' })
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** Loans, returns and fines change these on other screens, so each visit asks again. */
function useReport<T>(name: string, fetch: () => Promise<AxiosResponse<unknown>>) {
    return useQuery<T>({
        queryKey: ['reports', name],
        queryFn: async () => (await fetch()).data as T,
        staleTime: 0,
    })
}

export const useLibrarySummary = () => useReport<LibrarySummary>('summary', dashboardApi.getStats)
export const useRecentLoans = () => useReport<DashboardLoan[]>('recent-loans', dashboardApi.getRecentLoans)
export const useOverdueNow = () => useReport<DashboardLoan[]>('overdue-now', dashboardApi.getOverdue)
export const useInsights = () => useReport<Insights>('insights', dashboardApi.getInsights)
export const useMonthlyActivity = () => useReport<MonthlyActivity[]>('monthly', reportsApi.getMonthly)
export const useBooksByType = () => useReport<BookTypeCount[]>('books-by-type', reportsApi.getBooksByType)
export const useTopBooks = () => useReport<TopBook[]>('top-books', reportsApi.getTopBooks)
