'use client'

// Closed days (single dates and weekly days), used on the Master Data and Settings screens

import { useState } from 'react'
import { useForm, Controller, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BsCalendar, BsExclamationTriangle, BsPlus, BsTrash } from 'react-icons/bs'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Table from '@/components/ui/Table'
import { Form, FormItem } from '@/components/ui/Form'
import { useClosedDays, useSaveClosedDay, useDeleteClosedDay } from '@/hooks/use-settings'
import type { ClosedDay } from '@/hooks/use-settings'
import { EditButton, LoadState, dialogSelectProps, notify } from './shared'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const weekdayOptions = weekdays.map((label, value) => ({ label, value: String(value) }))

const kindOptions = [
    { value: 'date',   label: 'One date' },
    { value: 'weekly', label: 'Every week' },
]

const describe = (day: ClosedDay) =>
    day.isRecurring ? `Every ${weekdays[day.recurrenceDay ?? 0]}` : (day.closeDate ?? '')

const schema = z
    .object({
        kind:          z.enum(['date', 'weekly']),
        closeDate:     z.string(),
        recurrenceDay: z.string(),
        reason:        z.string().max(300, 'At most 300 characters'),
    })
    .superRefine((values, context) => {
        if (values.kind === 'date' && !values.closeDate) {
            context.addIssue({ code: 'custom', path: ['closeDate'], message: 'Date is required' })
        }
        if (values.kind === 'weekly' && !values.recurrenceDay) {
            context.addIssue({ code: 'custom', path: ['recurrenceDay'], message: 'Weekday is required' })
        }
    })

type FormValues = z.infer<typeof schema>

const ClosedDayForm = ({ day, onClose }: { day: ClosedDay | null; onClose: () => void }) => {
    const save = useSaveClosedDay()

    const { register, control, handleSubmit, formState: { errors } } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            kind:          day?.isRecurring ? 'weekly' : 'date',
            closeDate:     day?.closeDate ?? '',
            recurrenceDay: day?.recurrenceDay != null ? String(day.recurrenceDay) : '',
            reason:        day?.reason ?? '',
        },
    })
    const kind = useWatch({ control, name: 'kind' })

    const onSubmit = handleSubmit((values) => {
        const weekly = values.kind === 'weekly'
        save.mutate(
            {
                id: day?.closeDayId ?? 0,
                payload: {
                    isRecurring:   weekly,
                    closeDate:     weekly ? undefined : values.closeDate,
                    recurrenceDay: weekly ? Number(values.recurrenceDay) : undefined,
                    reason:        values.reason.trim() || undefined,
                },
            },
            {
                onSuccess: () => {
                    notify('success', 'Closed Day Saved', 'The closed day was saved.')
                    onClose()
                },
                onError: () =>
                    notify('danger', 'Error', 'Could not save. The day may already be listed, and one weekday must stay open.'),
            },
        )
    })

    return (
        <form noValidate className="p-6" onSubmit={onSubmit}>
            <h5 className="font-semibold mb-1">{day ? 'Edit Closed Day' : 'Add Closed Day'}</h5>
            <p className="text-xs text-gray-400 mb-4">Closed days do not count towards loan periods</p>
            <Form containerClassName="flex flex-col gap-2">
                <FormItem label="Repeats">
                    <Controller
                        name="kind"
                        control={control}
                        render={({ field }) => (
                            <Select
                                {...dialogSelectProps()}
                                aria-label="Repeats"
                                options={kindOptions}
                                value={kindOptions.find((o) => o.value === field.value)}
                                onChange={(option) => field.onChange(option?.value ?? 'date')}
                            />
                        )}
                    />
                </FormItem>
                {kind === 'date' ? (
                    <FormItem label="Date" invalid={!!errors.closeDate} errorMessage={errors.closeDate?.message}>
                        <Input type="date" aria-label="Date" {...register('closeDate')} />
                    </FormItem>
                ) : (
                    <FormItem label="Weekday" invalid={!!errors.recurrenceDay} errorMessage={errors.recurrenceDay?.message}>
                        <Controller
                            name="recurrenceDay"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    {...dialogSelectProps()}
                                    aria-label="Weekday"
                                    placeholder="Select weekday"
                                    options={weekdayOptions}
                                    value={weekdayOptions.find((o) => o.value === field.value) ?? null}
                                    onChange={(option) => field.onChange(option?.value ?? '')}
                                />
                            )}
                        />
                    </FormItem>
                )}
                <FormItem label="Reason" invalid={!!errors.reason} errorMessage={errors.reason?.message}>
                    <Input aria-label="Reason" placeholder="e.g. Public Holiday" {...register('reason')} />
                </FormItem>
            </Form>
            <div className="flex justify-end gap-2 mt-6">
                <Button type="button" variant="plain" onClick={onClose}>Cancel</Button>
                <Button type="submit" variant="solid" loading={save.isPending}>{day ? 'Update' : 'Add'}</Button>
            </div>
        </form>
    )
}

const ClosedDaysPanel = () => {
    const { data = [], isLoading, isError } = useClosedDays()
    const remove = useDeleteClosedDay()
    // undefined = closed, null = adding
    const [editing, setEditing] = useState<ClosedDay | null | undefined>(undefined)
    const [removing, setRemoving] = useState<ClosedDay | null>(null)

    const confirmRemove = () => {
        if (!removing) return
        remove.mutate(removing.closeDayId, {
            onSuccess: () => notify('success', 'Closed Day Removed', 'The closed day was removed.'),
            onError: () => notify('danger', 'Error', 'Could not remove the closed day.'),
        })
        setRemoving(null)
    }

    return (
        <>
            <Dialog isOpen={editing !== undefined} onClose={() => setEditing(undefined)} width={440}>
                {editing !== undefined && (
                    <ClosedDayForm
                        key={editing?.closeDayId ?? 'new'}
                        day={editing}
                        onClose={() => setEditing(undefined)}
                    />
                )}
            </Dialog>
            <Dialog isOpen={!!removing} onClose={() => setRemoving(null)} width={400}>
                <div className="p-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                        <BsExclamationTriangle className="w-5 h-5 text-red-600" />
                    </div>
                    <h5 className="font-semibold mb-1">Remove closed day</h5>
                    <p className="text-sm text-gray-500 mb-6">
                        Open the library on <span className="font-medium text-gray-700 dark:text-gray-300">{removing && describe(removing)}</span> again?
                    </p>
                    <div className="flex gap-2 justify-center">
                        <Button variant="plain" onClick={() => setRemoving(null)}>Cancel</Button>
                        <Button variant="solid" customColorClass={() => 'bg-red-500 hover:bg-red-600 text-white border-red-500'} onClick={confirmRemove}>Remove</Button>
                    </div>
                </div>
            </Dialog>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                    <BsCalendar className="w-4 h-4" />
                    <span>These days are left out of loan due dates and fines</span>
                </div>
                <Button size="sm" variant="solid" icon={<BsPlus className="w-4 h-4" />} onClick={() => setEditing(null)}>Add Closed Day</Button>
            </div>
            <LoadState loading={isLoading} failed={isError} what="the closed days">
                <Table>
                    <Table.THead><Table.Tr><Table.Th>Day</Table.Th><Table.Th>Reason</Table.Th><Table.Th className="w-20" /></Table.Tr></Table.THead>
                    <Table.TBody>
                        {data.map((day) => (
                            <Table.Tr key={day.closeDayId}>
                                <Table.Td><span className="text-sm font-medium">{describe(day)}</span></Table.Td>
                                <Table.Td><span className="text-sm text-gray-500">{day.reason ?? '—'}</span></Table.Td>
                                <Table.Td>
                                    <div className="flex items-center gap-1 justify-end">
                                        <EditButton label={`Edit ${describe(day)}`} onClick={() => setEditing(day)} />
                                        <button
                                            type="button"
                                            aria-label={`Remove ${describe(day)}`}
                                            className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                                            onClick={() => setRemoving(day)}
                                        >
                                            <BsTrash className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </Table.Td>
                            </Table.Tr>
                        ))}
                        {data.length === 0 && <Table.Tr><Table.Td colSpan={3}><p className="text-sm text-gray-400 text-center py-4">No closed days</p></Table.Td></Table.Tr>}
                    </Table.TBody>
                </Table>
            </LoadState>
        </>
    )
}

export default ClosedDaysPanel
