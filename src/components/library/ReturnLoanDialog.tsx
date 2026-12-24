'use client'

import { BsArrowReturnLeft } from 'react-icons/bs'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import { notify, reason } from '@/components/library/shared'
import { useReturnLoan } from '@/hooks/use-loans'
import type { Loan } from '@/hooks/use-loans'
import { useLoanSettings } from '@/hooks/use-settings'
import { rupees } from '@/hooks/use-fines'
import type { Fine } from '@/hooks/use-fines'

/** Added to the "returned" message when the return raised a fine, or it could not be read. */
export const fineNotice = (fine: Fine | null | undefined) => {
    if (fine === undefined) return ' The fine could not be checked; look on the Fines page.'
    return fine ? ` A fine of ${rupees(fine.fineAmount)} is due; collect it on the Fines page.` : ''
}

const Detail = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between gap-3 text-sm">
        <span className="text-gray-500">{label}</span>
        <span className="font-medium text-right min-w-0 break-words">{value}</span>
    </div>
)

const Confirm = ({ loan, onClose }: { loan: Loan; onClose: () => void }) => {
    const giveBack = useReturnLoan()
    const { data: rules } = useLoanSettings()
    const estimate = rules ? loan.daysOverdue * rules.fineRatePerDay : 0

    const confirm = () =>
        giveBack.mutate(loan.loanId, {
            onSuccess: ({ fine }) => {
                notify('success', 'Book Returned', `${loan.bookTitle} was returned.${fineNotice(fine)}`)
                onClose()
            },
            onError: (error) => {
                notify('danger', 'Not Returned', reason(error, 'Could not return the book.'))
                onClose()
            },
        })

    return (
        <div className="p-6">
            <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                    <BsArrowReturnLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                    <h5 className="font-semibold">Process Return</h5>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Confirm return of this book</p>
                </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 mb-4 space-y-2">
                <Detail label="Book" value={loan.bookTitle} />
                <Detail label="Barcode" value={loan.barcode ?? '—'} />
                <Detail label="Member" value={loan.memberName} />
                <Detail label="Due date" value={loan.dueDate} />
                {loan.isOverdue && <Detail label="Days overdue" value={`${loan.daysOverdue} days`} />}
                {loan.isOverdue && estimate > 0 && <Detail label="Fine on return" value={rupees(estimate)} />}
            </div>

            <div className="flex justify-end gap-2">
                <Button variant="plain" type="button" onClick={onClose}>Cancel</Button>
                <Button variant="solid" type="button" loading={giveBack.isPending} onClick={confirm}>
                    Confirm Return
                </Button>
            </div>
        </div>
    )
}

/** Asks before a loan is closed. Open while <c>loan</c> is set. */
const ReturnLoanDialog = ({ loan, onClose }: { loan: Loan | null; onClose: () => void }) => (
    <Dialog isOpen={!!loan} onClose={onClose} width={420}>
        {loan && <Confirm loan={loan} onClose={onClose} />}
    </Dialog>
)

export default ReturnLoanDialog
