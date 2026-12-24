// src/hooks/use-members.ts
// TanStack Query hooks for tblmember

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { membersApi } from '@/services/ApiService'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MemberListItem {
    entranceId: number
    firstName: string
    middleName: string | null
    lastName: string
    phonePrimary: string | null
    memberStatusId: number | null
    memberStatus: string | null
    studentBatchId: number | null
    batchName: string | null
    schoolYear: number | null
    colour: string | null
    maxBooksAllowed: number | null
    membershipDate: string | null
    membershipFee: number | null
    faceVectorStored: boolean
}

export interface MemberDetail extends MemberListItem {
    dateOfBirth: string | null
    gender: string | null
    email: string | null
    address: string | null
    phoneSecondary: string | null
    notes: string | null
}

export interface MemberPayload {
    firstName: string
    middleName?: string
    lastName: string
    dateOfBirth?: string
    gender?: string
    email?: string
    address?: string
    phonePrimary?: string
    phoneSecondary?: string
    memberStatusId: number
    studentBatchId?: number
    membershipDate?: string
    membershipFee?: number
    notes?: string
}

// ─── Query keys ───────────────────────────────────────────────────────────────

export const memberKeys = {
    all:    ['members'] as const,
    lists:  () => [...memberKeys.all, 'list'] as const,
    list:   (term: string) => [...memberKeys.lists(), term] as const,
    detail: (id: string) => [...memberKeys.all, 'detail', id] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** All members, or the ones matching the search term */
export function useMembers(term = '') {
    return useQuery<MemberListItem[]>({
        queryKey: memberKeys.list(term),
        queryFn: async () => {
            const res = term
                ? await membersApi.search(term)
                : await membersApi.getAll()
            return res.data as MemberListItem[]
        },
        placeholderData: (prev) => prev,
    })
}

/** Single member with personal details */
export function useMember(id: string | null | undefined) {
    return useQuery<MemberDetail>({
        queryKey: memberKeys.detail(id!),
        queryFn: async () => {
            const res = await membersApi.getById(id!)
            return res.data as MemberDetail
        },
        enabled: !!id,
    })
}

export function useCreateMember() {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (payload: MemberPayload) => membersApi.create(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.all }),
    })
}

export function useUpdateMember(id: string) {
    const qc = useQueryClient()
    return useMutation({
        mutationFn: (payload: MemberPayload) => membersApi.update(id, payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: memberKeys.all }),
    })
}
