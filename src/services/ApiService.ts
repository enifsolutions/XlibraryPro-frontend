// src/services/ApiService.ts
// Follows Ecme's existing ApiService pattern

import BaseService from './axios/AxiosBase'
import type { AxiosRequestConfig, AxiosResponse } from 'axios'

const ApiService = {
    fetchDataWithAxios<Response = unknown, Request = Record<string, unknown>>(
        param: AxiosRequestConfig<Request>,
    ) {
        return BaseService(param).then(
            (response: AxiosResponse<Response>) => response.data,
        )
    },
    fetchData<Response = unknown, Request = Record<string, unknown>>(
        param: AxiosRequestConfig<Request>,
    ) {
        return new Promise<AxiosResponse<Response>>((resolve, reject) => {
            BaseService(param)
                .then((response: AxiosResponse<Response>) => {
                    resolve(response)
                })
                .catch((errors) => {
                    reject(errors)
                })
        })
    },
}

// ─── Books ────────────────────────────────────────────────────────────────────
export const booksApi = {
    getAll:        (params?: object)             => ApiService.fetchData({ url: '/books',                          method: 'get',    params }),
    getById:       (id: string)                  => ApiService.fetchData({ url: `/books/${id}`,                    method: 'get' }),
    getCopies:     (id: string)                  => ApiService.fetchData({ url: `/books/${id}/copies`,             method: 'get' }),
    search:        (q: string)                   => ApiService.fetchData({ url: '/books/search',                   method: 'get',    params: { q } }),
    create:        (data: unknown)               => ApiService.fetchData({ url: '/books',                          method: 'post',   data }),
    update:        (id: string, data: unknown)   => ApiService.fetchData({ url: `/books/${id}`,                    method: 'put',    data }),
    delete:        (id: string)                  => ApiService.fetchData({ url: `/books/${id}`,                    method: 'delete' }),
    // ── Book copies (tblbook_copies)
    getAllCopies:  ()                            => ApiService.fetchData({ url: '/book-copies',                    method: 'get' }),
    createCopy:    (data: unknown)               => ApiService.fetchData({ url: '/book-copies',                    method: 'post',   data }),
    updateCopy:    (id: string, data: unknown)   => ApiService.fetchData({ url: `/book-copies/${id}`,              method: 'put',    data }),
    deleteCopy:    (id: string)                  => ApiService.fetchData({ url: `/book-copies/${id}`,              method: 'delete' }),
    lookupBarcode: (barcode: string)             => ApiService.fetchData({ url: '/book-copies/barcode',            method: 'get',    params: { barcode } }),
}

// ─── Members ──────────────────────────────────────────────────────────────────
export const membersApi = {
    getAll:   (params?: object)           => ApiService.fetchData({ url: '/members',              method: 'get',    params }),
    getById:  (id: string)                => ApiService.fetchData({ url: `/members/${id}`,        method: 'get' }),
    search:   (term: string)              => ApiService.fetchData({ url: '/members/search',       method: 'get',    params: { term } }),
    getLoans: (id: string)                => ApiService.fetchData({ url: `/members/${id}/loans`,  method: 'get' }),
    getFines: (id: string)                => ApiService.fetchData({ url: `/members/${id}/fines`,  method: 'get' }),
    create:   (data: unknown)             => ApiService.fetchData({ url: '/members',              method: 'post',   data }),
    update:   (id: string, data: unknown) => ApiService.fetchData({ url: `/members/${id}`,        method: 'put',    data }),
}

// ─── Loans ────────────────────────────────────────────────────────────────────
export const loansApi = {
    getAll:    (params?: object) => ApiService.fetchData({ url: '/loans',              method: 'get',  params }),
    getById:   (id: string)      => ApiService.fetchData({ url: `/loans/${id}`,        method: 'get' }),
    getOverdue: ()               => ApiService.fetchData({ url: '/loans/overdue',      method: 'get' }),
    issue:     (data: unknown)   => ApiService.fetchData({ url: '/loans',              method: 'post', data }),
    return:    (id: string)      => ApiService.fetchData({ url: `/loans/${id}/return`, method: 'post' }),
    renew:     (id: string)      => ApiService.fetchData({ url: `/loans/${id}/renew`,  method: 'post' }),
    returnByBarcode: (barcode: string) => ApiService.fetchData({ url: '/loans/return',           method: 'post', data: { barcode } }),
    getBorrower:     (id: string)      => ApiService.fetchData({ url: `/loans/borrower/${id}`,   method: 'get' }),
    getNewDueDate:   ()                => ApiService.fetchData({ url: '/loans/due-date',         method: 'get' }),
}

// ─── Fines ────────────────────────────────────────────────────────────────────
export const finesApi = {
    getAll:    (params?: object)           => ApiService.fetchData({ url: '/fines',                method: 'get',  params }),
    getById:   (id: string)                => ApiService.fetchData({ url: `/fines/${id}`,          method: 'get' }),
    getByLoan: (loanId: number)            => ApiService.fetchData({ url: `/fines/loan/${loanId}`, method: 'get' }),
    pay:       (id: string, data: unknown) => ApiService.fetchData({ url: `/fines/${id}/pay`,      method: 'post', data }),
    waive:     (id: string, data: unknown) => ApiService.fetchData({ url: `/fines/${id}/waive`,    method: 'post', data }),
}

// ─── Master Data ──────────────────────────────────────────────────────────────
export const masterDataApi = {
    getBookTypes:      () => ApiService.fetchData({ url: '/master/book-types',      method: 'get' }),
    getGenres:         () => ApiService.fetchData({ url: '/master/genres',          method: 'get' }),
    getDeweyClasses:   () => ApiService.fetchData({ url: '/master/dewey-classes',   method: 'get' }),
    getPublishers:     () => ApiService.fetchData({ url: '/master/publishers',      method: 'get' }),
    getLanguages:      () => ApiService.fetchData({ url: '/master/languages',       method: 'get' }),
    getBookStatuses:   () => ApiService.fetchData({ url: '/master/book-statuses',   method: 'get' }),
    getShelfTypes:     () => ApiService.fetchData({ url: '/master/shelf-types',     method: 'get' }),
    getMemberStatuses: () => ApiService.fetchData({ url: '/master/member-statuses', method: 'get' }),
    getStudentBatches: () => ApiService.fetchData({ url: '/master/student-batches', method: 'get' }),
    getLoanStatuses:   () => ApiService.fetchData({ url: '/master/loan-statuses',   method: 'get' }),
    getColourCodes:    () => ApiService.fetchData({ url: '/master/colour-codes',    method: 'get' }),
    getAuthors:        () => ApiService.fetchData({ url: '/master/authors',         method: 'get' }),
    // Every master-data list reads and writes the same way; `resource` is the route segment.
    list:              (resource: string)                => ApiService.fetchData({ url: `/master/${resource}`, method: 'get' }),
    save:              (resource: string, data: unknown) => ApiService.fetchData({ url: `/master/${resource}`, method: 'post', data }),
}

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settingsApi = {
    getLoan:         ()                            => ApiService.fetchData({ url: '/settings/loan',               method: 'get' }),
    updateLoan:      (data: unknown)               => ApiService.fetchData({ url: '/settings/loan',               method: 'put',    data }),
    getClosedDays:   ()                            => ApiService.fetchData({ url: '/settings/closed-days',        method: 'get' }),
    createClosedDay: (data: unknown)               => ApiService.fetchData({ url: '/settings/closed-days',        method: 'post',   data }),
    updateClosedDay: (id: number, data: unknown)   => ApiService.fetchData({ url: `/settings/closed-days/${id}`,  method: 'put',    data }),
    deleteClosedDay: (id: number)                  => ApiService.fetchData({ url: `/settings/closed-days/${id}`,  method: 'delete' }),
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardApi = {
    getStats:       () => ApiService.fetchData({ url: '/dashboard/stats',        method: 'get' }),
    getRecentLoans: () => ApiService.fetchData({ url: '/dashboard/recent-loans', method: 'get' }),
    getOverdue:     () => ApiService.fetchData({ url: '/dashboard/overdue',      method: 'get' }),
    getInsights:    () => ApiService.fetchData({ url: '/dashboard/insights',     method: 'get' }),
}

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reportsApi = {
    getMonthly:     () => ApiService.fetchData({ url: '/reports/monthly',        method: 'get' }),
    getBooksByType: () => ApiService.fetchData({ url: '/reports/books-by-type',  method: 'get' }),
    getTopBooks:    () => ApiService.fetchData({ url: '/reports/top-books',      method: 'get' }),
}

// Add this to src/services/ApiService.ts after dashboardApi

// ─── Upload ───────────────────────────────────────────────────────────────────
export const uploadApi = {
    image: (file: File | Blob, folder = 'images', filename?: string) => {
        const formData = new FormData()
        formData.append('file', file)
        const params = new URLSearchParams({ folder })
        if (filename) params.set('filename', filename)
        return ApiService.fetchData({
            url:     `/upload/image?${params}`,
            method:  'post',
            data:    formData,
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
    file: (file: File | Blob, folder = 'documents', filename?: string) => {
        const formData = new FormData()
        formData.append('file', file)
        const params = new URLSearchParams({ folder })
        if (filename) params.set('filename', filename)
        return ApiService.fetchData({
            url:     `/upload/file?${params}`,
            method:  'post',
            data:    formData,
            headers: { 'Content-Type': 'multipart/form-data' },
        })
    },
}

export default ApiService