'use client'

// Pieces shared by the Master Data and Settings screens

import type { ReactNode } from 'react'
import { BsPencil } from 'react-icons/bs'
import Spinner from '@/components/ui/Spinner'
import { toast, Notification } from '@/components/ui'

export const notify = (type: 'success' | 'danger', title: string, message: string) =>
    toast.push(
        <Notification title={title} type={type} closable>
            {message}
        </Notification>,
        { placement: 'top-end' },
    )

/** The API says why it refused; anything else gets a general message. */
export const reason = (error: unknown, fallback: string) => {
    const errors = (error as { response?: { data?: { errors?: Record<string, string[]> } } })
        ?.response?.data?.errors
    return errors ? Object.values(errors).flat().join(' ') : fallback
}

/**
 * Props for a Select inside a Dialog. The menu is drawn on the body, above the overlay,
 * and opens upwards when there is no room below. Only call once the dialog is open.
 */
export const dialogSelectProps = () => ({
    menuPortalTarget: document.body,
    menuPlacement: 'auto' as const,
    styles: { menuPortal: (base: object) => ({ ...base, zIndex: 100 }) },
})

/** Shows a spinner or an error until the data is there. */
export const LoadState = ({ loading, failed, what, children }: {
    loading: boolean
    failed: boolean
    what: string
    children: ReactNode
}) => {
    if (loading) {
        return (
            <div className="flex items-center justify-center py-10">
                <Spinner size={28} />
            </div>
        )
    }

    if (failed) {
        return (
            <p role="alert" className="py-8 text-center text-sm text-red-500">
                Could not load {what}. Check that the API is running.
            </p>
        )
    }

    return <>{children}</>
}

export const EditButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
    <button
        type="button"
        aria-label={label}
        className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors"
        onClick={onClick}
    >
        <BsPencil className="w-3.5 h-3.5" />
    </button>
)
