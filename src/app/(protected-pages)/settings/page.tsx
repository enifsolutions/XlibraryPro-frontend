'use client'

import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Switcher from '@/components/ui/Switcher'
import { Form, FormItem } from '@/components/ui/Form'
import LoanSettingsPanel from '@/components/library/LoanSettingsPanel'
import ClosedDaysPanel from '@/components/library/ClosedDaysPanel'
import useCurrentSession from '@/utils/hooks/useCurrentSession'
import { useLoanSettings } from '@/hooks/use-settings'
import {
    BsPerson, BsShieldLock, BsBell, BsDatabase,
    BsSliders, BsCalendar,
} from 'react-icons/bs'

// ─── Section heading ──────────────────────────────────────────────────────────

const SectionHeading = ({ icon: Icon, title, sub }: {
    icon: React.ElementType
    title: string
    sub?: string
}) => (
    <div className="flex items-start gap-3 mb-5 pb-4 border-b border-gray-100 dark:border-gray-700">
        <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center flex-shrink-0">
            <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
            <h6 className="font-semibold text-sm text-gray-800 dark:text-gray-200">{title}</h6>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
    </div>
)

const NotAvailable = ({ children }: { children: string }) => (
    <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">{children}</p>
)

const notifications = [
    { label: 'Overdue alerts', sub: 'Notify when a loan becomes overdue' },
    { label: 'New member registrations', sub: 'Notify when a new member is added' },
    { label: 'Fine payments', sub: 'Notify when a fine is collected or waived' },
]

// ─── Settings page ────────────────────────────────────────────────────────────

const SettingsPage = () => {
    const { session } = useCurrentSession()
    // The loan settings request doubles as the check that the API can read its database.
    const { isSuccess, isError } = useLoanSettings()

    const database = isError
        ? { text: 'Unavailable', tone: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' }
        : isSuccess
          ? { text: 'Connected', tone: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' }
          : { text: 'Checking', tone: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-400' }

    return (
        <div className="flex flex-col gap-4 max-w-2xl">
            <div>
                <h3 className="font-semibold text-xl">Settings</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                    Manage your account and system preferences
                </p>
            </div>

            {/* Loan rules */}
            <Card>
                <SectionHeading icon={BsSliders} title="Loan Rules" sub="Used when books are lent and returned" />
                <LoanSettingsPanel />
            </Card>

            {/* Closed days */}
            <Card>
                <SectionHeading icon={BsCalendar} title="Closed Days" sub="Holidays and weekly days off" />
                <ClosedDaysPanel />
            </Card>

            {/* Profile */}
            <Card>
                <SectionHeading icon={BsPerson} title="Profile" sub="The signed-in librarian" />
                <NotAvailable>Editing the profile is not available yet.</NotAvailable>
                <Form>
                    <FormItem label="Name">
                        <Input aria-label="Name" readOnly value={session?.user?.name ?? ''} />
                    </FormItem>
                    <FormItem label="Email Address">
                        <Input aria-label="Email Address" readOnly value={session?.user?.email ?? ''} />
                    </FormItem>
                </Form>
            </Card>

            {/* Password */}
            <Card>
                <SectionHeading icon={BsShieldLock} title="Change Password" />
                <NotAvailable>Changing the password is not available yet.</NotAvailable>
            </Card>

            {/* Notifications */}
            <Card>
                <SectionHeading icon={BsBell} title="Notifications" sub="In-app notifications" />
                <NotAvailable>Notifications are not available yet.</NotAvailable>
                <div className="space-y-4">
                    {notifications.map((item) => (
                        <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-700/50 last:border-0">
                            <div>
                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{item.label}</p>
                                <p className="text-xs text-gray-400 mt-0.5">{item.sub}</p>
                            </div>
                            <Switcher checked={false} disabled />
                        </div>
                    ))}
                </div>
            </Card>

            {/* System info */}
            <Card>
                <SectionHeading
                    icon={BsDatabase}
                    title="System Information"
                    sub="Current application and database status"
                />
                <div className="space-y-3">
                    {[
                        { label: 'Application', value: 'XlibraryPro' },
                        { label: 'Version',     value: '1.0.0' },
                        { label: 'Frontend',    value: 'Next.js 16 + Ecme' },
                        { label: 'Backend',     value: 'ASP.NET Core 10' },
                        { label: 'Database',    value: 'PostgreSQL' },
                        { label: 'API URL',     value: process.env.NEXT_PUBLIC_API_URL ?? 'Not configured' },
                    ].map((row) => (
                        <div key={row.label} className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-gray-700/50 last:border-0">
                            <span className="text-sm text-gray-500 dark:text-gray-400">{row.label}</span>
                            <span className="text-sm font-medium font-mono text-gray-700 dark:text-gray-300">{row.value}</span>
                        </div>
                    ))}
                    <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Database Status</span>
                        <span data-testid="database-status" className={`inline-flex items-center gap-1.5 text-sm font-medium ${database.tone}`}>
                            <span className={`w-2 h-2 rounded-full ${database.dot}`} />
                            {database.text}
                        </span>
                    </div>
                </div>
            </Card>
        </div>
    )
}

export default SettingsPage
