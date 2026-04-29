'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import Input from '@/components/ui/Input'
import { Form, FormItem } from '@/components/ui/Form'
import Table from '@/components/ui/Table'
import { BsArrowReturnLeft, BsCurrencyDollar, BsExclamationTriangle, BsClock } from 'react-icons/bs'
import { useRouter } from 'next/navigation'

// ─── Types ────────────────────────────────────────────────────────────────────

type OverdueLoan = {
    loanId: string
    memberName: string
    memberInitials: string
    bookTitle: string
    barcode: string
    dueDate: string
    daysOverdue: number
    finePerDay: number
    fineAmount: number
    memberPhone: string
}

// ─── Mock data (fine rate = Rs 50/day) ───────────────────────────────────────

const FINE_RATE = 50

const mockOverdue: OverdueLoan[] = [
    { loanId:'2', memberName:'Nimasha R.',  memberInitials:'NR', bookTitle:'Clean Code',                 barcode:'BC002', dueDate:'2026-04-22', daysOverdue:7,  finePerDay:FINE_RATE, fineAmount:7*FINE_RATE,  memberPhone:'0779876543' },
    { loanId:'5', memberName:'Kasun A.',    memberInitials:'KA', bookTitle:'Rich Dad Poor Dad',          barcode:'BC005', dueDate:'2026-04-18', daysOverdue:11, finePerDay:FINE_RATE, fineAmount:11*FINE_RATE, memberPhone:'0776677889' },
    { loanId:'7', memberName:'Priya M.',    memberInitials:'PM', bookTitle:'Design of Everyday Things',  barcode:'BC007', dueDate:'2026-04-15', daysOverdue:14, finePerDay:FINE_RATE, fineAmount:14*FINE_RATE, memberPhone:'0712233445' },
    { loanId:'11', memberName:'Sachini L.', memberInitials:'SL', bookTitle:'Brave New World',            barcode:'BC011', dueDate:'2026-04-28', daysOverdue:1,  finePerDay:FINE_RATE, fineAmount:1*FINE_RATE,  memberPhone:'0773344556' },
    { loanId:'12', memberName:'Nuwan S.',   memberInitials:'NS', bookTitle:'Think and Grow Rich',        barcode:'BC012', dueDate:'2026-04-25', daysOverdue:4,  finePerDay:FINE_RATE, fineAmount:4*FINE_RATE,  memberPhone:'0784455667' },
]

const totalFines = mockOverdue.reduce((sum, l) => sum + l.fineAmount, 0)

// ─── Return + fine collection dialog ─────────────────────────────────────────

const ReturnFineDialog = ({
    isOpen, loan, onClose,
}: { isOpen: boolean; loan: OverdueLoan | null; onClose: () => void }) => {
    const [receiptNumber, setReceiptNumber] = useState('')
    const [amountPaid, setAmountPaid] = useState('')

    if (!loan) return null

    return (
        <Dialog isOpen={isOpen} onClose={onClose} width={460}>
            <div className="p-6">
                <div className="flex items-start gap-3 mb-5">
                    <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                        <BsArrowReturnLeft className="w-4 h-4 text-amber-600" />
                    </div>
                    <div>
                        <h5 className="font-semibold">Return & Collect Fine</h5>
                        <p className="text-sm text-gray-500 mt-0.5">{loan.bookTitle}</p>
                    </div>
                </div>

                {/* Loan details */}
                <div className="bg-gray-50 dark:bg-gray-700/30 rounded-xl p-4 mb-4 space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Member</span>
                        <span className="font-medium">{loan.memberName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Barcode</span>
                        <span className="font-mono">{loan.barcode}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Due date</span>
                        <span className="font-medium">{loan.dueDate}</span>
                    </div>
                    <div className="border-t border-gray-200 dark:border-gray-600 my-1" />
                    <div className="flex justify-between text-sm">
                        <span className="text-red-500">Days overdue</span>
                        <span className="font-medium text-red-600">{loan.daysOverdue} days</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-red-500">Rate</span>
                        <span className="text-red-600">Rs {loan.finePerDay}/day</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold border-t border-gray-200 dark:border-gray-600 pt-2 mt-1">
                        <span className="text-red-600">Total Fine</span>
                        <span className="text-red-600 text-base">Rs {loan.fineAmount.toLocaleString()}</span>
                    </div>
                </div>

                {/* Fine collection form */}
                <Form>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                        <FormItem label="Amount Paid (Rs)">
                            <Input
                                type="number"
                                placeholder={String(loan.fineAmount)}
                                value={amountPaid}
                                onChange={(e) => setAmountPaid(e.target.value)}
                            />
                        </FormItem>
                        <FormItem label="Receipt Number">
                            <Input
                                placeholder="e.g. REC-001"
                                value={receiptNumber}
                                onChange={(e) => setReceiptNumber(e.target.value)}
                            />
                        </FormItem>
                    </div>
                </Form>

                <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 mb-4">
                    <BsCurrencyDollar className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    <p className="text-xs text-blue-700 dark:text-blue-300">
                        A fine record will be created in <span className="font-medium">tblFine</span> with the payment details
                    </p>
                </div>

                <div className="flex justify-end gap-2">
                    <Button variant="plain" onClick={onClose}>Cancel</Button>
                    <Button variant="solid" onClick={onClose}>
                        Confirm Return & Payment
                    </Button>
                </div>
            </div>
        </Dialog>
    )
}

// ─── Overdue loans page ───────────────────────────────────────────────────────

const OverdueLoansPage = () => {
    const router = useRouter()
    const [selectedLoan, setSelectedLoan] = useState<OverdueLoan | null>(null)

    return (
        <>
            <ReturnFineDialog
                isOpen={!!selectedLoan}
                loan={selectedLoan}
                onClose={() => setSelectedLoan(null)}
            />

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-semibold text-xl">Overdue Loans</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                            Books past their due date — fines accruing at Rs {FINE_RATE}/day
                        </p>
                    </div>
                    <Button variant="default" onClick={() => router.push('/loans')}>
                        All Loans
                    </Button>
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20">
                        <div className="flex items-center gap-2 mb-2">
                            <BsClock className="w-4 h-4 text-red-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Overdue Books</span>
                        </div>
                        <p className="text-2xl font-bold text-red-700 dark:text-red-300">{mockOverdue.length}</p>
                    </div>
                    <div className="rounded-xl p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20">
                        <div className="flex items-center gap-2 mb-2">
                            <BsCurrencyDollar className="w-4 h-4 text-amber-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Total Fines Due</span>
                        </div>
                        <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">Rs {totalFines.toLocaleString()}</p>
                    </div>
                    <div className="rounded-xl p-4 bg-orange-50 dark:bg-orange-500/10 border border-orange-100 dark:border-orange-500/20">
                        <div className="flex items-center gap-2 mb-2">
                            <BsExclamationTriangle className="w-4 h-4 text-orange-500" />
                            <span className="text-xs text-gray-500 dark:text-gray-400">Max Days Overdue</span>
                        </div>
                        <p className="text-2xl font-bold text-orange-700 dark:text-orange-300">
                            {Math.max(...mockOverdue.map((l) => l.daysOverdue))}d
                        </p>
                    </div>
                </div>

                {/* Overdue table */}
                <Card bodyClass="p-0">
                    <Table>
                        <Table.THead>
                            <Table.Tr>
                                <Table.Th>Member</Table.Th>
                                <Table.Th>Book</Table.Th>
                                <Table.Th>Due Date</Table.Th>
                                <Table.Th>Days Late</Table.Th>
                                <Table.Th>Fine</Table.Th>
                                <Table.Th className="w-32" />
                            </Table.Tr>
                        </Table.THead>
                        <Table.TBody>
                            {mockOverdue
                                .sort((a, b) => b.daysOverdue - a.daysOverdue)
                                .map((loan) => (
                                    <Table.Tr key={loan.loanId}>
                                        <Table.Td>
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center flex-shrink-0">
                                                    <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                                                        {loan.memberInitials}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium">{loan.memberName}</p>
                                                    <p className="text-xs text-gray-400">{loan.memberPhone}</p>
                                                </div>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <p className="text-sm font-medium truncate max-w-[160px]">{loan.bookTitle}</p>
                                            <p className="text-xs text-gray-400 font-mono">{loan.barcode}</p>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm text-red-600 dark:text-red-400 font-medium">{loan.dueDate}</span>
                                        </Table.Td>
                                        <Table.Td>
                                            <div className="flex items-center gap-1.5">
                                                <BsClock className="w-3.5 h-3.5 text-red-500" />
                                                <span className={`text-sm font-semibold ${
                                                    loan.daysOverdue >= 10 ? 'text-red-600' :
                                                    loan.daysOverdue >= 5  ? 'text-orange-500' : 'text-amber-500'
                                                }`}>
                                                    {loan.daysOverdue} days
                                                </span>
                                            </div>
                                        </Table.Td>
                                        <Table.Td>
                                            <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                                                Rs {loan.fineAmount.toLocaleString()}
                                            </span>
                                        </Table.Td>
                                        <Table.Td>
                                            <Button
                                                size="sm"
                                                variant="solid"
                                                icon={<BsArrowReturnLeft className="w-3.5 h-3.5" />}
                                                onClick={() => setSelectedLoan(loan)}
                                                customColorClass={() => 'bg-red-500 hover:bg-red-600 text-white border-red-500'}
                                            >
                                                Return
                                            </Button>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                        </Table.TBody>
                    </Table>
                </Card>
            </div>
        </>
    )
}

export default OverdueLoansPage