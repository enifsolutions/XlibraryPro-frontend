// src/services/ApiService.ts
// Follows Ecme's existing ApiService pattern

import BaseService from './axios/AxiosBase'
import type { AxiosRequestConfig, AxiosResponse } from 'axios'

const ApiService = {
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
    getAll:    (params?: object) => ApiService.fetchData({ url: '/books',              method: 'get',    params }),
    getById:   (id: string)      => ApiService.fetchData({ url: `/books/${id}`,        method: 'get' }),
    getCopies: (id: string)      => ApiService.fetchData({ url: `/books/${id}/copies`, method: 'get' }),
    search:    (q: string)       => ApiService.fetchData({ url: '/books/search',       method: 'get',    params: { q } }),
    create:    (data: unknown)   => ApiService.fetchData({ url: '/books',              method: 'post',   data }),
    update:    (id: string, data: unknown) => ApiService.fetchData({ url: `/books/${id}`, method: 'put', data }),
    delete:    (id: string)      => ApiService.fetchData({ url: `/books/${id}`,        method: 'delete' }),
}

// ─── Members ──────────────────────────────────────────────────────────────────
export const membersApi = {
    getAll:   (params?: object) => ApiService.fetchData({ url: '/members',              method: 'get',    params }),
    getById:  (id: string)      => ApiService.fetchData({ url: `/members/${id}`,        method: 'get' }),
    getLoans: (id: string)      => ApiService.fetchData({ url: `/members/${id}/loans`,  method: 'get' }),
    getFines: (id: string)      => ApiService.fetchData({ url: `/members/${id}/fines`,  method: 'get' }),
    create:   (data: unknown)   => ApiService.fetchData({ url: '/members',              method: 'post',   data }),
    update:   (id: string, data: unknown) => ApiService.fetchData({ url: `/members/${id}`, method: 'put', data }),
    delete:   (id: string)      => ApiService.fetchData({ url: `/members/${id}`,        method: 'delete' }),
}

// ─── Loans ────────────────────────────────────────────────────────────────────
export const loansApi = {
    getAll:    (params?: object) => ApiService.fetchData({ url: '/loans',              method: 'get',  params }),
    getById:   (id: string)      => ApiService.fetchData({ url: `/loans/${id}`,        method: 'get' }),
    getOverdue: ()               => ApiService.fetchData({ url: '/loans/overdue',      method: 'get' }),
    issue:     (data: unknown)   => ApiService.fetchData({ url: '/loans',              method: 'post', data }),
    return:    (id: string)      => ApiService.fetchData({ url: `/loans/${id}/return`, method: 'post' }),
    renew:     (id: string)      => ApiService.fetchData({ url: `/loans/${id}/renew`,  method: 'post' }),
}

// ─── Fines ────────────────────────────────────────────────────────────────────
export const finesApi = {
    getAll:    (params?: object) => ApiService.fetchData({ url: '/fines',              method: 'get',  params }),
    getById:   (id: string)      => ApiService.fetchData({ url: `/fines/${id}`,        method: 'get' }),
    getPending: ()               => ApiService.fetchData({ url: '/fines/pending',      method: 'get' }),
    pay:       (id: string, data: unknown) => ApiService.fetchData({ url: `/fines/${id}/pay`, method: 'post', data }),
}

// ─── Master Data ──────────────────────────────────────────────────────────────
export const masterDataApi = {
    getBookTypes:      () => ApiService.fetchData({ url: '/master-data/book-types',      method: 'get' }),
    getGenres:         () => ApiService.fetchData({ url: '/master-data/genres',           method: 'get' }),
    getDeweyClasses:   () => ApiService.fetchData({ url: '/master-data/dewey-classes',   method: 'get' }),
    getPublishers:     () => ApiService.fetchData({ url: '/master-data/publishers',      method: 'get' }),
    getLanguages:      () => ApiService.fetchData({ url: '/master-data/languages',       method: 'get' }),
    getBookStatuses:   () => ApiService.fetchData({ url: '/master-data/book-statuses',   method: 'get' }),
    getShelfTypes:     () => ApiService.fetchData({ url: '/master-data/shelf-types',     method: 'get' }),
    getMemberStatuses: () => ApiService.fetchData({ url: '/master-data/member-statuses', method: 'get' }),
    getStudentBatches: () => ApiService.fetchData({ url: '/master-data/student-batches', method: 'get' }),
    getLoanStatuses:   () => ApiService.fetchData({ url: '/master-data/loan-statuses',   method: 'get' }),
    getColourCodes:    () => ApiService.fetchData({ url: '/master-data/colour-codes',    method: 'get' }),
    getAuthors:        () => ApiService.fetchData({ url: '/master-data/authors',         method: 'get' }),
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardApi = {
    getStats:       () => ApiService.fetchData({ url: '/dashboard/stats',        method: 'get' }),
    getRecentLoans: () => ApiService.fetchData({ url: '/dashboard/recent-loans', method: 'get' }),
}

export default ApiService