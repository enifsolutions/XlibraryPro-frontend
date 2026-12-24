'use client'

// Loan rules form, used on the Master Data and Settings screens

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BsGear, BsSave } from 'react-icons/bs'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { useLoanSettings, useSaveLoanSettings } from '@/hooks/use-settings'
import type { LoanSettings } from '@/hooks/use-settings'
import { LoadState, notify, reason } from './shared'

const whole = (min: number, max: number) =>
    z.string().refine(
        (v) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max,
        `Enter a whole number from ${min} to ${max}`,
    )

const schema = z.object({
    loanPeriodDays: whole(1, 365),
    maxBooks:       whole(1, 50),
    fineRatePerDay: z.string().refine(
        (v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 100000,
        'Enter an amount from 0 to 100000 with up to 2 decimals',
    ),
    maxRenewals:    whole(0, 10),
})

type FormValues = z.infer<typeof schema>

const rows: {
    name: keyof FormValues
    label: string
    sub: string
    prefix?: string
    suffix: string
    step?: string
}[] = [
    {
        name: 'loanPeriodDays', label: 'Default loan period', suffix: 'days',
        sub: 'How long a member can keep a book. Only open days are counted.',
    },
    {
        name: 'maxBooks', label: 'Max books allowed', suffix: 'books',
        sub: 'For members without a student batch. A batch has its own limit.',
    },
    {
        name: 'fineRatePerDay', label: 'Fine rate per day', prefix: 'Rs', suffix: '/ day', step: '0.01',
        sub: 'Charged for each open day a book is overdue.',
    },
    {
        name: 'maxRenewals', label: 'Maximum renewals', suffix: 'times',
        sub: 'How many times one loan can be renewed.',
    },
]

const LoanSettingsForm = ({ settings }: { settings: LoanSettings }) => {
    const save = useSaveLoanSettings()

    // `values` follows later refetches; a field the user has changed keeps their entry.
    const { register, reset, handleSubmit, formState: { errors, dirtyFields } } = useForm<FormValues>({
        resolver: zodResolver(schema),
        values: {
            loanPeriodDays: String(settings.loanPeriodDays),
            maxBooks:       String(settings.maxBooks),
            fineRatePerDay: String(settings.fineRatePerDay),
            maxRenewals:    String(settings.maxRenewals),
        },
        resetOptions: { keepDirtyValues: true },
    })
    // Reading dirtyFields subscribes to it, which keepDirtyValues needs.
    const unsaved = Object.keys(dirtyFields).length > 0

    const onSubmit = handleSubmit((values) => {
        save.mutate(
            {
                loanPeriodDays: Number(values.loanPeriodDays),
                maxBooks:       Number(values.maxBooks),
                fineRatePerDay: Number(values.fineRatePerDay),
                maxRenewals:    Number(values.maxRenewals),
            },
            {
                onSuccess: () => {
                    // Saved entries are no longer edits, so later refetches may replace them.
                    reset(values)
                    notify('success', 'Settings Saved', 'Loan settings saved.')
                },
                onError: (error) => notify('danger', 'Error', reason(error, 'Could not save the loan settings.')),
            },
        )
    })

    return (
        <form noValidate className="max-w-xl" data-unsaved={unsaved} onSubmit={onSubmit}>
            <div className="flex items-center gap-2 mb-5 p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20">
                <BsGear className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <p className="text-xs text-blue-700 dark:text-blue-300">
                    These settings apply to the whole library.
                </p>
            </div>

            <div className="space-y-3">
                {rows.map((row) => (
                    <div key={row.name} className="p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex-1 min-w-48">
                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{row.label}</p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 leading-relaxed">{row.sub}</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                {row.prefix && <span className="text-sm text-gray-500">{row.prefix}</span>}
                                <Input
                                    type="number"
                                    step={row.step}
                                    min="0"
                                    aria-label={row.label}
                                    aria-invalid={!!errors[row.name]}
                                    className="w-24 text-center"
                                    {...register(row.name)}
                                />
                                <span className="text-sm text-gray-500 whitespace-nowrap">{row.suffix}</span>
                            </div>
                        </div>
                        {errors[row.name] && (
                            <p role="alert" className="text-xs text-red-500 mt-2">{errors[row.name]?.message}</p>
                        )}
                    </div>
                ))}
            </div>

            <div className="flex justify-end mt-6">
                <Button type="submit" variant="solid" loading={save.isPending} icon={<BsSave className="w-4 h-4" />}>
                    Save Settings
                </Button>
            </div>
        </form>
    )
}

const LoanSettingsPanel = () => {
    const { data, isLoading } = useLoanSettings()

    return (
        <LoadState loading={isLoading} failed={!data} what="the loan settings">
            {data && <LoanSettingsForm settings={data} />}
        </LoadState>
    )
}

export default LoanSettingsPanel
