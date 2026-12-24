'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { FormItem } from '@/components/ui/Form'
import {
    BsArrowLeft, BsSave, BsUpcScan, BsBook,
    BsExclamationTriangle, BsCheckCircle, BsPersonBadge,
} from 'react-icons/bs'
import { useRouter } from 'next/navigation'
import { notify, reason } from '@/components/library/shared'
import { useFindBorrower, useFindCopy, useIssueLoan, useNewDueDate } from '@/hooks/use-loans'
import type { Borrower } from '@/hooks/use-loans'
import type { BookCopy } from '@/hooks/use-books'

const colourDot: Record<string, string> = {
    Blue: 'bg-blue-500', Green: 'bg-emerald-500', Red: 'bg-red-500', Yellow: 'bg-amber-400',
}

const notFound = (error: unknown) =>
    (error as { response?: { status?: number } })?.response?.status === 404

/** Why this member cannot borrow, or nothing */
const memberProblem = (member: Borrower) => {
    if (member.memberStatus?.toLowerCase() !== 'active') return 'Member is not active — cannot issue loans'
    if (member.openLoans >= member.maxBooks) return 'Member has reached their maximum book limit'
    return ''
}

/** Why this copy cannot go out, or nothing */
const copyProblem = (copy: BookCopy) => {
    if (copy.hasOpenLoan) return 'This copy is already on loan'
    if (copy.bookStatus?.toLowerCase() !== 'available') return 'This copy is not marked Available'
    return ''
}

const SectionHeading = ({ title, sub }: { title: string; sub?: string }) => (
    <div className="mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
        <h6 className="font-semibold text-sm text-gray-700 dark:text-gray-300">{title}</h6>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
)

const ErrorNote = ({ message }: { message: string }) => (
    <div role="alert" className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 mt-3">
        <BsExclamationTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    </div>
)

const resultStyle = (ok: boolean) =>
    ok
        ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20'
        : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20'

const MemberInfoCard = ({ member }: { member: Borrower }) => {
    const problem = memberProblem(member)
    return (
        <div data-testid="member-card" className={`rounded-xl p-4 border mt-3 ${resultStyle(!problem)}`}>
            <p className="font-semibold text-sm">{member.memberName}</p>
            <p className="text-xs text-gray-400 font-mono mt-0.5">{member.entranceId}</p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
                {member.batchName && (
                    <span className="flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${colourDot[member.colour ?? ''] ?? 'bg-gray-400'}`} />
                        {member.batchName} {member.schoolYear}
                    </span>
                )}
                <span>Status: <span className="font-medium">{member.memberStatus ?? 'None'}</span></span>
                <span>Loans: <span className="font-medium">{member.openLoans}/{member.maxBooks}</span></span>
            </div>
            {problem && <ErrorNote message={problem} />}
        </div>
    )
}

const BookInfoCard = ({ copy }: { copy: BookCopy }) => {
    const problem = copyProblem(copy)
    return (
        <div data-testid="copy-card" className={`rounded-xl p-4 border mt-3 ${resultStyle(!problem)}`}>
            <div className="flex items-start gap-3">
                <BsBook className="w-4 h-4 mt-1 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{copy.bookTitle}</p>
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                        <span>Barcode: <span className="font-mono">{copy.barcode}</span></span>
                        {copy.shelfLocation && <span>Shelf: <span className="font-medium">{copy.shelfLocation}</span></span>}
                        <span>Condition: <span className="font-medium">{copy.condition ?? '—'}</span></span>
                        <span>Status: <span className="font-medium">{copy.bookStatus ?? 'None'}</span></span>
                    </div>
                </div>
            </div>
            {problem && <ErrorNote message={problem} />}
        </div>
    )
}

const IssueLoanPage = () => {
    const router = useRouter()
    const [memberInput, setMemberInput] = useState('')
    const [barcodeInput, setBarcodeInput] = useState('')
    const [notes, setNotes] = useState('')

    const findMember = useFindBorrower()
    const findCopy = useFindCopy()
    const issue = useIssueLoan()
    const { data: newDue, isError: dueFailed } = useNewDueDate()

    const member = findMember.data
    const copy = findCopy.data
    const memberId = memberInput.trim()
    const validId = /^\d+$/.test(memberId) && Number.isSafeInteger(Number(memberId))

    const searchMember = (event: React.FormEvent) => {
        event.preventDefault()
        if (validId) findMember.mutate(memberId)
    }

    const searchCopy = (event: React.FormEvent) => {
        event.preventDefault()
        if (barcodeInput.trim()) findCopy.mutate(barcodeInput.trim())
    }

    const canSubmit =
        !!member && !memberProblem(member) &&
        !!copy?.barcode && !copyProblem(copy) &&
        !!newDue?.dueDate && !issue.isSuccess

    const submit = () => {
        if (!canSubmit) return
        issue.mutate(
            { entranceId: member.entranceId, barcode: copy.barcode!, notes: notes.trim() || undefined },
            {
                onSuccess: () => {
                    notify('success', 'Loan Issued', `${copy.bookTitle} was issued to ${member.memberName}.`)
                    router.push('/loans')
                },
                onError: (error) => {
                    notify('danger', 'Not Issued', reason(error, 'Could not issue the loan.'))
                    // Show how things stand now.
                    findMember.mutate(String(member.entranceId))
                    findCopy.mutate(copy.barcode!)
                },
            },
        )
    }

    const steps = [
        { label: 'Member found',  done: !!member },
        { label: 'Book selected', done: !!copy && !copyProblem(copy) },
        { label: 'Due date set',  done: !!newDue?.dueDate },
    ]

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <button type="button" aria-label="Back" onClick={() => router.back()} className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <BsArrowLeft className="w-4 h-4" />
                    </button>
                    <h3 className="font-semibold text-xl">Issue Loan</h3>
                </div>
                <div className="flex gap-2">
                    <Button variant="plain" type="button" onClick={() => router.back()}>Cancel</Button>
                    <Button
                        variant="solid"
                        type="button"
                        icon={<BsSave className="w-4 h-4" />}
                        loading={issue.isPending}
                        disabled={!canSubmit}
                        // The shared Button only styles itself as disabled.
                        aria-disabled={!canSubmit}
                        onClick={submit}
                    >
                        Issue Loan
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 flex flex-col gap-4">
                    <Card>
                        <SectionHeading title="Step 1 — Find Member" sub="Type the membership ID or scan the member card barcode" />
                        <form className="flex gap-2" onSubmit={searchMember}>
                            <Input
                                prefix={<BsPersonBadge className="text-gray-400 w-4 h-4" />}
                                aria-label="Membership ID"
                                placeholder="Membership ID"
                                inputMode="numeric"
                                value={memberInput}
                                onChange={(e) => { setMemberInput(e.target.value); findMember.reset() }}
                                className="flex-1"
                            />
                            <Button type="submit" variant="solid" loading={findMember.isPending} disabled={!validId}>
                                Find
                            </Button>
                        </form>
                        {!!memberId && !validId && <ErrorNote message="A membership ID is a number" />}
                        {findMember.isError && (
                            <ErrorNote message={notFound(findMember.error) ? 'No member has this ID' : 'Could not look the member up'} />
                        )}
                        {member && <MemberInfoCard member={member} />}
                    </Card>

                    <Card>
                        <SectionHeading title="Step 2 — Scan Book Barcode" sub="Enter or scan the barcode printed on the book copy" />
                        <form className="flex gap-2" onSubmit={searchCopy}>
                            <Input
                                prefix={<BsUpcScan className="text-gray-400 w-4 h-4" />}
                                aria-label="Book barcode"
                                placeholder="Book barcode"
                                value={barcodeInput}
                                onChange={(e) => { setBarcodeInput(e.target.value); findCopy.reset() }}
                                className="flex-1"
                            />
                            <Button type="submit" variant="solid" loading={findCopy.isPending}>Look up</Button>
                        </form>
                        {findCopy.isError && (
                            <ErrorNote message={notFound(findCopy.error) ? 'No copy in the catalogue has this barcode' : 'Could not look the copy up'} />
                        )}
                        {copy && <BookInfoCard copy={copy} />}
                    </Card>

                    <Card>
                        <SectionHeading
                            title="Step 3 — Due Date & Notes"
                            sub={newDue ? `${newDue.loanPeriodDays} open days from today; closed days are not counted` : undefined}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <FormItem label="Due Date">
                                <Input readOnly aria-label="Due date" value={newDue?.dueDate ?? ''} />
                            </FormItem>
                            <FormItem label="Notes">
                                <Input
                                    aria-label="Notes"
                                    placeholder="Any loan notes"
                                    maxLength={500}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                />
                            </FormItem>
                        </div>
                        {dueFailed && <ErrorNote message="Could not get the due date. Check that the API is running and the loan settings exist" />}
                        {newDue && !newDue.dueDate && <ErrorNote message="No due date could be found. Check the closed days" />}
                    </Card>
                </div>

                <div>
                    <Card>
                        <SectionHeading title="Loan Summary" />
                        <div className="space-y-3">
                            {steps.map((step) => (
                                <div key={step.label} className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${step.done ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                                    <span className="text-sm text-gray-500 flex-1">{step.label}</span>
                                    {step.done && <BsCheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
                                </div>
                            ))}
                            <div className="border-t border-gray-100 dark:border-gray-700 pt-3 space-y-2">
                                {[
                                    { label: 'Member', value: member?.memberName },
                                    { label: 'Book', value: copy?.bookTitle },
                                    { label: 'Due date', value: newDue?.dueDate },
                                ].filter((line) => line.value).map((line) => (
                                    <div key={line.label} className="flex justify-between gap-3 text-sm">
                                        <span className="text-gray-500">{line.label}</span>
                                        <span className="font-medium text-right truncate">{line.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    )
}

export default IssueLoanPage
