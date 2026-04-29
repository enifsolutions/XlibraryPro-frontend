'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Tabs from '@/components/ui/Tabs'
import Dialog from '@/components/ui/Dialog'
import { Form, FormItem } from '@/components/ui/Form'
import Table from '@/components/ui/Table'
import {
    BsPlus, BsPencil, BsTrash, BsSearch,
    BsExclamationTriangle, BsCalendar, BsGear, BsSave,
} from 'react-icons/bs'

// ─── Types ────────────────────────────────────────────────────────────────────

type SimpleItem   = { id: string; name: string }
type AuthorItem   = { id: string; firstName: string; middleName?: string; lastName: string; dates?: string }
type BatchItem    = { id: string; schoolYear: number; colourCode: string; maxBooks: number }
type CloseDayItem = { id: string; closeDate: string; reason: string }

// ─── Mock data ────────────────────────────────────────────────────────────────

const mockData = {
    bookTypes:      [{ id:'1', name:'Fiction' }, { id:'2', name:'Non-Fiction' }, { id:'3', name:'Reference' }, { id:'4', name:'Periodical' }, { id:'5', name:'Textbook' }],
    genres:         [{ id:'1', name:'Science Fiction' }, { id:'2', name:'Mystery' }, { id:'3', name:'Biography' }, { id:'4', name:'Self-Help' }, { id:'5', name:'History' }, { id:'6', name:'Romance' }, { id:'7', name:'Fantasy' }, { id:'8', name:'Technology' }],
    languages:      [{ id:'1', name:'English' }, { id:'2', name:'Sinhala' }, { id:'3', name:'Tamil' }],
    bookStatuses:   [{ id:'1', name:'Available' }, { id:'2', name:'Issued' }, { id:'3', name:'Lost' }, { id:'4', name:'Damaged' }, { id:'5', name:'Under Repair' }],
    shelfTypes:     [{ id:'1', name:'General' }, { id:'2', name:'Reference' }, { id:'3', name:'Periodical' }, { id:'4', name:'Reserved' }],
    memberStatuses: [{ id:'1', name:'Active' }, { id:'2', name:'Inactive' }, { id:'3', name:'Suspended' }],
    loanStatuses:   [{ id:'1', name:'Active' }, { id:'2', name:'Returned' }, { id:'3', name:'Overdue' }, { id:'4', name:'Renewed' }, { id:'5', name:'Lost' }],
    deweyClasses:   [{ id:'1', name:'000 — Computer Science' }, { id:'2', name:'100 — Philosophy' }, { id:'3', name:'200 — Religion' }, { id:'4', name:'300 — Social Sciences' }, { id:'5', name:'400 — Language' }, { id:'6', name:'500 — Science' }, { id:'7', name:'600 — Technology' }, { id:'8', name:'700 — Arts' }, { id:'9', name:'800 — Literature' }, { id:'10', name:'900 — History' }],
    publishers:     [{ id:'1', name:'Pearson Education' }, { id:'2', name:'Oxford University Press' }, { id:'3', name:'McGraw-Hill' }, { id:'4', name:'HarperCollins' }, { id:'5', name:'Penguin Books' }],
    authors: [
        { id:'1', firstName:'Robert C.', lastName:'Martin',  dates:'1952–'     },
        { id:'2', firstName:'Paulo',     lastName:'Coelho',  dates:'1947–'     },
        { id:'3', firstName:'James',     lastName:'Clear',   dates:'1986–'     },
        { id:'4', firstName:'J.K.',      lastName:'Rowling', dates:'1965–'     },
        { id:'5', firstName:'George',    lastName:'Orwell',  dates:'1903–1950' },
    ],
    studentBatches: [
        { id:'1', schoolYear:2024, colourCode:'Blue',   maxBooks:5 },
        { id:'2', schoolYear:2023, colourCode:'Green',  maxBooks:4 },
        { id:'3', schoolYear:2022, colourCode:'Red',    maxBooks:3 },
        { id:'4', schoolYear:2021, colourCode:'Yellow', maxBooks:3 },
    ],
    closeDays: [
        { id:'1', closeDate:'2026-01-01', reason:"New Year's Day"           },
        { id:'2', closeDate:'2026-04-13', reason:'Sinhala & Tamil New Year' },
        { id:'3', closeDate:'2026-04-14', reason:'Sinhala & Tamil New Year' },
        { id:'4', closeDate:'2026-05-01', reason:'Labour Day'               },
        { id:'5', closeDate:'2026-12-25', reason:'Christmas Day'            },
    ],
}

const colourOptions = [
    { value:'Blue', label:'Blue' }, { value:'Green', label:'Green' },
    { value:'Red', label:'Red' }, { value:'Yellow', label:'Yellow' },
    { value:'Purple', label:'Purple' },
]

const colourDot: Record<string, string> = {
    Blue:'bg-blue-500', Green:'bg-emerald-500',
    Red:'bg-red-500', Yellow:'bg-amber-400', Purple:'bg-purple-500',
}

// ─── Confirm delete ───────────────────────────────────────────────────────────

const ConfirmDelete = ({ isOpen, itemName, onConfirm, onClose }: { isOpen:boolean; itemName:string; onConfirm:()=>void; onClose:()=>void }) => (
    <Dialog isOpen={isOpen} onClose={onClose} width={400}>
        <div className="p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                <BsExclamationTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h5 className="font-semibold mb-1">Delete item</h5>
            <p className="text-sm text-gray-500 mb-6">
                Are you sure you want to delete <span className="font-medium text-gray-700 dark:text-gray-300">{itemName}</span>?
            </p>
            <div className="flex gap-2 justify-center">
                <Button variant="plain" onClick={onClose}>Cancel</Button>
                <Button variant="solid" customColorClass={() => 'bg-red-500 hover:bg-red-600 text-white border-red-500'} onClick={() => { onConfirm(); onClose() }}>Delete</Button>
            </div>
        </div>
    </Dialog>
)

// ─── Simple list panel ────────────────────────────────────────────────────────

const SimpleListPanel = ({ items, label }: { items: SimpleItem[]; label: string }) => {
    const [search, setSearch] = useState('')
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editItem, setEditItem] = useState<SimpleItem | null>(null)
    const [nameVal, setNameVal] = useState('')
    const [deleteTarget, setDeleteTarget] = useState<SimpleItem | null>(null)

    const filtered = items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()))
    const openAdd  = () => { setEditItem(null); setNameVal(''); setDialogOpen(true) }
    const openEdit = (item: SimpleItem) => { setEditItem(item); setNameVal(item.name); setDialogOpen(true) }

    return (
        <>
            <Dialog isOpen={dialogOpen} onClose={() => setDialogOpen(false)} width={420}>
                <div className="p-6">
                    <h5 className="font-semibold mb-4">{editItem ? `Edit ${label}` : `Add ${label}`}</h5>
                    <Form><FormItem label={label}><Input placeholder={`Enter ${label.toLowerCase()}`} value={nameVal} onChange={(e) => setNameVal(e.target.value)} /></FormItem></Form>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button variant="plain" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button variant="solid" onClick={() => setDialogOpen(false)}>{editItem ? 'Update' : 'Add'}</Button>
                    </div>
                </div>
            </Dialog>
            <ConfirmDelete isOpen={!!deleteTarget} itemName={deleteTarget?.name ?? ''} onConfirm={() => setDeleteTarget(null)} onClose={() => setDeleteTarget(null)} />
            <div className="flex items-center gap-3 mb-4">
                <Input prefix={<BsSearch className="text-gray-400 w-3.5 h-3.5" />} placeholder={`Search ${label.toLowerCase()}…`} value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
                <Button size="sm" variant="solid" icon={<BsPlus className="w-4 h-4" />} onClick={openAdd}>Add {label}</Button>
            </div>
            <Table>
                <Table.THead><Table.Tr><Table.Th>{label}</Table.Th><Table.Th className="w-20" /></Table.Tr></Table.THead>
                <Table.TBody>
                    {filtered.map((item) => (
                        <Table.Tr key={item.id}>
                            <Table.Td><span className="text-sm font-medium">{item.name}</span></Table.Td>
                            <Table.Td>
                                <div className="flex items-center gap-1 justify-end">
                                    <button className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors" onClick={() => openEdit(item)}><BsPencil className="w-3.5 h-3.5" /></button>
                                    <button className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" onClick={() => setDeleteTarget(item)}><BsTrash className="w-3.5 h-3.5" /></button>
                                </div>
                            </Table.Td>
                        </Table.Tr>
                    ))}
                    {filtered.length === 0 && <Table.Tr><Table.Td colSpan={2}><p className="text-sm text-gray-400 text-center py-4">No items found</p></Table.Td></Table.Tr>}
                </Table.TBody>
            </Table>
        </>
    )
}

// ─── Authors panel ────────────────────────────────────────────────────────────

const AuthorsPanel = () => {
    const [search, setSearch] = useState('')
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editItem, setEditItem] = useState<AuthorItem | null>(null)
    const [form, setForm] = useState({ firstName:'', middleName:'', lastName:'', dates:'' })
    const [deleteTarget, setDeleteTarget] = useState<AuthorItem | null>(null)

    const filtered = mockData.authors.filter((a) => `${a.firstName} ${a.lastName}`.toLowerCase().includes(search.toLowerCase()))
    const openAdd  = () => { setEditItem(null); setForm({ firstName:'', middleName:'', lastName:'', dates:'' }); setDialogOpen(true) }
    const openEdit = (a: AuthorItem) => { setEditItem(a); setForm({ firstName:a.firstName, middleName:a.middleName??'', lastName:a.lastName, dates:a.dates??'' }); setDialogOpen(true) }

    return (
        <>
            <Dialog isOpen={dialogOpen} onClose={() => setDialogOpen(false)} width={480}>
                <div className="p-6">
                    <h5 className="font-semibold mb-4">{editItem ? 'Edit Author' : 'Add Author'}</h5>
                    <Form>
                        <div className="grid grid-cols-3 gap-3 mb-3">
                            <FormItem label="First Name"><Input placeholder="First" value={form.firstName} onChange={(e) => setForm({ ...form, firstName:e.target.value })} /></FormItem>
                            <FormItem label="Middle Name"><Input placeholder="Middle" value={form.middleName} onChange={(e) => setForm({ ...form, middleName:e.target.value })} /></FormItem>
                            <FormItem label="Last Name"><Input placeholder="Last" value={form.lastName} onChange={(e) => setForm({ ...form, lastName:e.target.value })} /></FormItem>
                        </div>
                        <FormItem label="Dates (birth–death)"><Input placeholder="e.g. 1952–" value={form.dates} onChange={(e) => setForm({ ...form, dates:e.target.value })} /></FormItem>
                    </Form>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button variant="plain" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button variant="solid" onClick={() => setDialogOpen(false)}>{editItem ? 'Update' : 'Add'}</Button>
                    </div>
                </div>
            </Dialog>
            <ConfirmDelete isOpen={!!deleteTarget} itemName={deleteTarget ? `${deleteTarget.firstName} ${deleteTarget.lastName}` : ''} onConfirm={() => setDeleteTarget(null)} onClose={() => setDeleteTarget(null)} />
            <div className="flex items-center gap-3 mb-4">
                <Input prefix={<BsSearch className="text-gray-400 w-3.5 h-3.5" />} placeholder="Search authors…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
                <Button size="sm" variant="solid" icon={<BsPlus className="w-4 h-4" />} onClick={openAdd}>Add Author</Button>
            </div>
            <Table>
                <Table.THead><Table.Tr><Table.Th>Name</Table.Th><Table.Th>Dates</Table.Th><Table.Th className="w-20" /></Table.Tr></Table.THead>
                <Table.TBody>
                    {filtered.map((a) => (
                        <Table.Tr key={a.id}>
                            <Table.Td><span className="text-sm font-medium">{a.firstName} {a.lastName}</span></Table.Td>
                            <Table.Td><span className="text-sm text-gray-500">{a.dates ?? '—'}</span></Table.Td>
                            <Table.Td>
                                <div className="flex items-center gap-1 justify-end">
                                    <button className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors" onClick={() => openEdit(a)}><BsPencil className="w-3.5 h-3.5" /></button>
                                    <button className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" onClick={() => setDeleteTarget(a)}><BsTrash className="w-3.5 h-3.5" /></button>
                                </div>
                            </Table.Td>
                        </Table.Tr>
                    ))}
                </Table.TBody>
            </Table>
        </>
    )
}

// ─── Student batches panel ────────────────────────────────────────────────────

const StudentBatchesPanel = () => {
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editItem, setEditItem] = useState<BatchItem | null>(null)
    const [form, setForm] = useState({ schoolYear:'', colourCode: null as { value:string; label:string } | null, maxBooks:'' })
    const [deleteTarget, setDeleteTarget] = useState<BatchItem | null>(null)

    const openAdd  = () => { setEditItem(null); setForm({ schoolYear:'', colourCode:null, maxBooks:'' }); setDialogOpen(true) }
    const openEdit = (b: BatchItem) => { setEditItem(b); setForm({ schoolYear:String(b.schoolYear), colourCode:{ value:b.colourCode, label:b.colourCode }, maxBooks:String(b.maxBooks) }); setDialogOpen(true) }

    return (
        <>
            <Dialog isOpen={dialogOpen} onClose={() => setDialogOpen(false)} width={440}>
                <div className="p-6">
                    <h5 className="font-semibold mb-4">{editItem ? 'Edit Student Batch' : 'Add Student Batch'}</h5>
                    <Form>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                            <FormItem label="School Year"><Input type="number" placeholder="e.g. 2024" value={form.schoolYear} onChange={(e) => setForm({ ...form, schoolYear:e.target.value })} /></FormItem>
                            <FormItem label="Max Books Allowed"><Input type="number" placeholder="e.g. 5" value={form.maxBooks} onChange={(e) => setForm({ ...form, maxBooks:e.target.value })} /></FormItem>
                        </div>
                        <FormItem label="Colour Code"><Select placeholder="Select colour" options={colourOptions} value={form.colourCode} onChange={(v) => setForm({ ...form, colourCode: v as { value:string; label:string } | null })} /></FormItem>
                    </Form>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button variant="plain" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button variant="solid" onClick={() => setDialogOpen(false)}>{editItem ? 'Update' : 'Add'}</Button>
                    </div>
                </div>
            </Dialog>
            <ConfirmDelete isOpen={!!deleteTarget} itemName={deleteTarget ? `${deleteTarget.schoolYear} — ${deleteTarget.colourCode}` : ''} onConfirm={() => setDeleteTarget(null)} onClose={() => setDeleteTarget(null)} />
            <div className="flex justify-end mb-4"><Button size="sm" variant="solid" icon={<BsPlus className="w-4 h-4" />} onClick={openAdd}>Add Batch</Button></div>
            <Table>
                <Table.THead><Table.Tr><Table.Th>School Year</Table.Th><Table.Th>Colour</Table.Th><Table.Th>Max Books</Table.Th><Table.Th className="w-20" /></Table.Tr></Table.THead>
                <Table.TBody>
                    {mockData.studentBatches.map((b) => (
                        <Table.Tr key={b.id}>
                            <Table.Td><span className="text-sm font-medium">{b.schoolYear}</span></Table.Td>
                            <Table.Td><div className="flex items-center gap-2"><span className={`w-3 h-3 rounded-full ${colourDot[b.colourCode] ?? 'bg-gray-400'}`} /><span className="text-sm">{b.colourCode}</span></div></Table.Td>
                            <Table.Td><span className="text-sm">{b.maxBooks} books</span></Table.Td>
                            <Table.Td>
                                <div className="flex items-center gap-1 justify-end">
                                    <button className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors" onClick={() => openEdit(b)}><BsPencil className="w-3.5 h-3.5" /></button>
                                    <button className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" onClick={() => setDeleteTarget(b)}><BsTrash className="w-3.5 h-3.5" /></button>
                                </div>
                            </Table.Td>
                        </Table.Tr>
                    ))}
                </Table.TBody>
            </Table>
        </>
    )
}

// ─── Close days panel ─────────────────────────────────────────────────────────

const CloseDaysPanel = () => {
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editItem, setEditItem] = useState<CloseDayItem | null>(null)
    const [form, setForm] = useState({ closeDate:'', reason:'' })
    const [deleteTarget, setDeleteTarget] = useState<CloseDayItem | null>(null)

    const openAdd  = () => { setEditItem(null); setForm({ closeDate:'', reason:'' }); setDialogOpen(true) }
    const openEdit = (d: CloseDayItem) => { setEditItem(d); setForm({ closeDate:d.closeDate, reason:d.reason }); setDialogOpen(true) }

    return (
        <>
            <Dialog isOpen={dialogOpen} onClose={() => setDialogOpen(false)} width={440}>
                <div className="p-6">
                    <h5 className="font-semibold mb-1">{editItem ? 'Edit Closed Day' : 'Add Closed Day'}</h5>
                    <p className="text-xs text-gray-400 mb-4">Closed days are skipped when calculating loan due dates</p>
                    <Form>
                        <FormItem label="Date" className="mb-3"><Input type="date" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate:e.target.value })} /></FormItem>
                        <FormItem label="Reason"><Input placeholder="e.g. Public Holiday" value={form.reason} onChange={(e) => setForm({ ...form, reason:e.target.value })} /></FormItem>
                    </Form>
                    <div className="flex justify-end gap-2 mt-6">
                        <Button variant="plain" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button variant="solid" onClick={() => setDialogOpen(false)}>{editItem ? 'Update' : 'Add'}</Button>
                    </div>
                </div>
            </Dialog>
            <ConfirmDelete isOpen={!!deleteTarget} itemName={deleteTarget?.closeDate ?? ''} onConfirm={() => setDeleteTarget(null)} onClose={() => setDeleteTarget(null)} />
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-sm text-amber-600 dark:text-amber-400">
                    <BsCalendar className="w-4 h-4" />
                    <span>These dates are excluded from loan due date calculations</span>
                </div>
                <Button size="sm" variant="solid" icon={<BsPlus className="w-4 h-4" />} onClick={openAdd}>Add Closed Day</Button>
            </div>
            <Table>
                <Table.THead><Table.Tr><Table.Th>Date</Table.Th><Table.Th>Reason</Table.Th><Table.Th className="w-20" /></Table.Tr></Table.THead>
                <Table.TBody>
                    {mockData.closeDays.map((d) => (
                        <Table.Tr key={d.id}>
                            <Table.Td><span className="text-sm font-medium font-mono">{d.closeDate}</span></Table.Td>
                            <Table.Td><span className="text-sm text-gray-500">{d.reason}</span></Table.Td>
                            <Table.Td>
                                <div className="flex items-center gap-1 justify-end">
                                    <button className="p-1.5 rounded text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-500/10 transition-colors" onClick={() => openEdit(d)}><BsPencil className="w-3.5 h-3.5" /></button>
                                    <button className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" onClick={() => setDeleteTarget(d)}><BsTrash className="w-3.5 h-3.5" /></button>
                                </div>
                            </Table.Td>
                        </Table.Tr>
                    ))}
                </Table.TBody>
            </Table>
        </>
    )
}

// ─── Loan Settings panel ──────────────────────────────────────────────────────

const LoanSettingsPanel = () => {
    const [loanPeriod,  setLoanPeriod]  = useState('14')
    const [fineRate,    setFineRate]    = useState('50')
    const [maxRenewals, setMaxRenewals] = useState('2')
    const [maxBooks,    setMaxBooks]    = useState('3')
    const [saved, setSaved] = useState(false)

    const handleSave = () => {
        console.log('Saving loan settings:', { loanPeriod, fineRate, maxRenewals, maxBooks })
        // TODO: POST /master-data/loan-settings
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
    }

    type SettingRow = {
        label: string
        sub: string
        value: string
        onChange: (v: string) => void
        prefix?: string
        suffix: string
        min?: string
        max?: string
    }

    const settings: SettingRow[] = [
        {
            label:    'Default Loan Period',
            sub:      'Number of days a member can borrow a book. Closed days in tblClose_day are automatically excluded when calculating the due date.',
            value:    loanPeriod,
            onChange: setLoanPeriod,
            suffix:   'days',
            min:      '1',
            max:      '365',
        },
        {
            label:    'Max Books Allowed (Global Default)',
            sub:      'Fallback limit when a member has no student batch assigned. Per-batch limits in tblStudent_batch override this value.',
            value:    maxBooks,
            onChange: setMaxBooks,
            suffix:   'books',
            min:      '1',
            max:      '50',
        },
        {
            label:    'Fine Rate',
            sub:      'Amount charged per overdue day. Used when generating fine records in tblFine.',
            value:    fineRate,
            onChange: setFineRate,
            prefix:   'Rs',
            suffix:   '/ day',
            min:      '0',
        },
        {
            label:    'Maximum Renewals',
            sub:      'How many times a loan can be renewed. Each renewal is recorded in tblRenewal.',
            value:    maxRenewals,
            onChange: setMaxRenewals,
            suffix:   'times',
            min:      '0',
            max:      '10',
        },
    ]

    return (
        <div className="max-w-xl">
            {/* Info banner */}
            <div className="flex items-center gap-2 mb-5 p-3 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20">
                <BsGear className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <p className="text-xs text-blue-700 dark:text-blue-300">
                    These settings apply globally. Changes take effect immediately for new loans.
                </p>
            </div>

            <div className="space-y-3">
                {settings.map((s) => (
                    <div key={s.label} className="flex items-start gap-4 p-4 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600 transition-colors">
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{s.label}</p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 leading-relaxed">{s.sub}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                            {s.prefix && <span className="text-sm text-gray-500">{s.prefix}</span>}
                            <Input
                                type="number"
                                value={s.value}
                                onChange={(e) => s.onChange(e.target.value)}
                                className="w-20 text-center"
                                min={s.min}
                                max={s.max}
                            />
                            <span className="text-sm text-gray-500 whitespace-nowrap">{s.suffix}</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex items-center justify-between mt-6">
                {saved ? (
                    <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Settings saved successfully
                    </span>
                ) : <span />}
                <Button variant="solid" icon={<BsSave className="w-4 h-4" />} onClick={handleSave}>
                    Save Settings
                </Button>
            </div>
        </div>
    )
}

// ─── Tab definitions ──────────────────────────────────────────────────────────

const tabs = [
    { value:'loan-settings',   label:'Loan Settings',   content: <LoanSettingsPanel /> },
    { value:'book-types',      label:'Book Types',       content: <SimpleListPanel items={mockData.bookTypes}      label="Book Type"     /> },
    { value:'genres',          label:'Genres',           content: <SimpleListPanel items={mockData.genres}         label="Genre"         /> },
    { value:'languages',       label:'Languages',        content: <SimpleListPanel items={mockData.languages}      label="Language"      /> },
    { value:'dewey',           label:'Dewey Classes',    content: <SimpleListPanel items={mockData.deweyClasses}   label="Dewey Class"   /> },
    { value:'publishers',      label:'Publishers',       content: <SimpleListPanel items={mockData.publishers}     label="Publisher"     /> },
    { value:'authors',         label:'Authors',          content: <AuthorsPanel /> },
    { value:'book-statuses',   label:'Book Statuses',    content: <SimpleListPanel items={mockData.bookStatuses}   label="Book Status"   /> },
    { value:'shelf-types',     label:'Shelf Types',      content: <SimpleListPanel items={mockData.shelfTypes}     label="Shelf Type"    /> },
    { value:'member-statuses', label:'Member Statuses',  content: <SimpleListPanel items={mockData.memberStatuses} label="Member Status" /> },
    { value:'loan-statuses',   label:'Loan Statuses',    content: <SimpleListPanel items={mockData.loanStatuses}   label="Loan Status"   /> },
    { value:'batches',         label:'Student Batches',  content: <StudentBatchesPanel /> },
    { value:'close-days',      label:'Closed Days',      content: <CloseDaysPanel /> },
]

// ─── Master Data page ─────────────────────────────────────────────────────────

const MasterDataPage = () => (
    <div className="flex flex-col gap-4">
        <div>
            <h3 className="font-semibold text-xl">Master Data</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                Manage all reference data and system-wide settings
            </p>
        </div>
        <Card bodyClass="p-0">
            <Tabs defaultValue="loan-settings">
                <div className="overflow-x-auto border-b border-gray-100 dark:border-gray-700">
                    <Tabs.TabList className="px-4 flex gap-0 min-w-max">
                        {tabs.map((t) => (
                            <Tabs.TabNav key={t.value} value={t.value} className="px-4 py-3 text-sm whitespace-nowrap">
                                {t.label}
                            </Tabs.TabNav>
                        ))}
                    </Tabs.TabList>
                </div>
                <div className="p-5">
                    {tabs.map((t) => (
                        <Tabs.TabContent key={t.value} value={t.value}>
                            {t.content}
                        </Tabs.TabContent>
                    ))}
                </div>
            </Tabs>
        </Card>
    </div>
)

export default MasterDataPage