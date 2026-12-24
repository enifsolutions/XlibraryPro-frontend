'use client'

// List, search, add and edit for one master-data entity.
// The API has no delete for master data, so there is none here.

import { useMemo, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BsPlus, BsSearch } from 'react-icons/bs'
import Button from '@/components/ui/Button'
import Dialog from '@/components/ui/Dialog'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Table from '@/components/ui/Table'
import { Form, FormItem } from '@/components/ui/Form'
import { EditButton, LoadState, dialogSelectProps, notify } from '@/components/library/shared'
import { useColourCodes, useMasterList, useSaveMaster } from '@/hooks/use-master-data'
import type { MasterRow } from '@/hooks/use-master-data'
import type { EntityDef, FieldDef } from './entities'

const fieldSchema = (field: FieldDef) =>
    z.string().superRefine((value, context) => {
        const fail = (message: string) => context.addIssue({ code: 'custom', message })
        const text = value.trim()

        if (!text) {
            if (field.required) fail(`${field.label} is required`)
            return
        }
        if (field.maxLength && text.length > field.maxLength) {
            fail(`At most ${field.maxLength} characters`)
        }
        if (field.type === 'number') {
            const number = Number(text)
            if (!Number.isInteger(number) || number < field.min! || number > field.max!) {
                fail(`Enter a whole number from ${field.min} to ${field.max}`)
            }
        }
    })

const buildSchema = (entity: EntityDef) =>
    z
        .object(Object.fromEntries(entity.fields.map((f) => [f.key, fieldSchema(f)])))
        .superRefine((values, context) => {
            if (values.birthDate && values.deathDate && values.deathDate < values.birthDate) {
                context.addIssue({ code: 'custom', path: ['deathDate'], message: 'Died cannot be before born' })
            }
        })

const toPayload = (entity: EntityDef, values: Record<string, string>) =>
    Object.fromEntries(
        entity.fields.map((field) => {
            const text = values[field.key].trim()
            if (!text) return [field.key, null]
            const numeric = field.type === 'number' || field.type === 'colour'
            return [field.key, numeric ? Number(text) : text]
        }),
    )

const nameOf = (entity: EntityDef, row: MasterRow) => {
    const keys = entity.resource === 'authors'
        ? ['firstName', 'middleName', 'lastName']
        : [entity.fields[0].key]
    return keys.map((key) => row[key]).filter(Boolean).join(' ')
}

const EntityForm = ({ entity, row, colours, onClose }: {
    entity: EntityDef
    row: MasterRow | null
    colours: { value: string; label: string }[]
    onClose: () => void
}) => {
    const save = useSaveMaster(entity.resource)
    const schema = useMemo(() => buildSchema(entity), [entity])

    const { register, control, handleSubmit, formState: { errors } } = useForm<Record<string, string>>({
        resolver: zodResolver(schema),
        defaultValues: Object.fromEntries(
            entity.fields.map((f) => [f.key, row?.[f.key] != null ? String(row[f.key]) : '']),
        ),
    })

    const onSubmit = handleSubmit((values) => {
        save.mutate(
            { id: row ? Number(row[entity.idKey]) : 0, values: toPayload(entity, values) },
            {
                onSuccess: () => {
                    notify('success', `${entity.label} Saved`, `The ${entity.label.toLowerCase()} was saved.`)
                    onClose()
                },
                onError: () => notify('danger', 'Error', `Could not save the ${entity.label.toLowerCase()}.`),
            },
        )
    })

    return (
        <form noValidate className="p-6" onSubmit={onSubmit}>
            <h5 className="font-semibold mb-4">{row ? `Edit ${entity.label}` : `Add ${entity.label}`}</h5>
            {/* Long forms scroll, so that the buttons stay on screen. */}
            <Form containerClassName={`flex flex-col gap-2 ${entity.fields.length > 4 ? 'max-h-[55vh] overflow-y-auto px-1' : ''}`}>
                {entity.fields.map((field) => (
                    <FormItem
                        key={field.key}
                        label={field.label}
                        asterisk={field.required}
                        invalid={!!errors[field.key]}
                        errorMessage={errors[field.key]?.message}
                    >
                        {field.type === 'colour' ? (
                            <Controller
                                name={field.key}
                                control={control}
                                render={({ field: input }) => (
                                    <Select
                                        {...dialogSelectProps()}
                                        aria-label={field.label}
                                        placeholder="Select colour"
                                        options={colours}
                                        value={colours.find((o) => o.value === input.value) ?? null}
                                        onChange={(option) => input.onChange(option?.value ?? '')}
                                    />
                                )}
                            />
                        ) : (
                            <Input
                                type={field.type ?? 'text'}
                                aria-label={field.label}
                                {...register(field.key)}
                            />
                        )}
                    </FormItem>
                ))}
            </Form>
            <div className="flex justify-end gap-2 mt-6">
                <Button type="button" variant="plain" onClick={onClose}>Cancel</Button>
                <Button type="submit" variant="solid" loading={save.isPending}>{row ? 'Update' : 'Add'}</Button>
            </div>
        </form>
    )
}

// Stays at the right edge of a wide table, so that editing needs no sideways scrolling.
const actionColumn = 'w-20 sticky right-0 bg-white dark:bg-gray-800'

const EntityPanel = ({ entity }: { entity: EntityDef }) => {
    const { data = [], isLoading, isError } = useMasterList(entity.resource)
    const { data: colourCodes = [] } = useColourCodes()
    const [search, setSearch] = useState('')
    // undefined = closed, null = adding
    const [editing, setEditing] = useState<MasterRow | null | undefined>(undefined)

    const colours = colourCodes.map((c) => ({ value: String(c.colourCodeId), label: c.colour }))
    const display = (field: FieldDef, row: MasterRow) => {
        const value = row[field.key]
        if (field.type === 'colour') return colours.find((c) => c.value === String(value))?.label ?? '—'
        return value ?? '—'
    }

    const term = search.trim().toLowerCase()
    const rows = data.filter((row) =>
        !term || entity.fields.map((f) => display(f, row)).join(' ').toLowerCase().includes(term),
    )
    const columns = entity.fields.filter((f) => f.key !== 'notes')

    return (
        <>
            <Dialog isOpen={editing !== undefined} onClose={() => setEditing(undefined)} width={460}>
                {editing !== undefined && (
                    <EntityForm
                        key={String(editing?.[entity.idKey] ?? 'new')}
                        entity={entity}
                        row={editing}
                        colours={colours}
                        onClose={() => setEditing(undefined)}
                    />
                )}
            </Dialog>
            <div className="flex flex-wrap items-center gap-3 mb-4">
                <Input
                    prefix={<BsSearch className="text-gray-400 w-3.5 h-3.5" />}
                    aria-label={`Search ${entity.tab.toLowerCase()}`}
                    placeholder={`Search ${entity.tab.toLowerCase()}…`}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="max-w-xs"
                />
                <Button size="sm" variant="solid" icon={<BsPlus className="w-4 h-4" />} onClick={() => setEditing(null)}>
                    Add {entity.label}
                </Button>
            </div>
            <LoadState loading={isLoading} failed={isError} what={entity.tab.toLowerCase()}>
                <Table>
                    <Table.THead>
                        <Table.Tr>
                            {columns.map((f) => <Table.Th key={f.key}>{f.label}</Table.Th>)}
                            <Table.Th className={actionColumn} />
                        </Table.Tr>
                    </Table.THead>
                    <Table.TBody>
                        {rows.map((row) => (
                            <Table.Tr key={String(row[entity.idKey])}>
                                {columns.map((f) => (
                                    <Table.Td key={f.key}><span className="text-sm">{display(f, row)}</span></Table.Td>
                                ))}
                                <Table.Td className={actionColumn}>
                                    <div className="flex justify-end">
                                        <EditButton label={`Edit ${nameOf(entity, row)}`} onClick={() => setEditing(row)} />
                                    </div>
                                </Table.Td>
                            </Table.Tr>
                        ))}
                        {rows.length === 0 && (
                            <Table.Tr>
                                <Table.Td colSpan={columns.length + 1}>
                                    <p className="text-sm text-gray-400 text-center py-4">No items found</p>
                                </Table.Td>
                            </Table.Tr>
                        )}
                    </Table.TBody>
                </Table>
            </LoadState>
        </>
    )
}

export default EntityPanel
