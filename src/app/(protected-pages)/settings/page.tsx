'use client'

import { useState } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Switcher from '@/components/ui/Switcher'
import { Form, FormItem } from '@/components/ui/Form'
import {
    BsPerson, BsShieldLock, BsBell, BsDatabase,
    BsSave, BsCheckCircle, BsXCircle,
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

// ─── Save feedback ────────────────────────────────────────────────────────────

const SaveFeedback = ({ saved }: { saved: boolean }) =>
    saved ? (
        <span className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
            <BsCheckCircle className="w-3.5 h-3.5" /> Saved successfully
        </span>
    ) : <span />

// ─── Settings page ────────────────────────────────────────────────────────────

const SettingsPage = () => {
    // Profile
    const [firstName, setFirstName]     = useState('Admin')
    const [lastName, setLastName]       = useState('Librarian')
    const [email, setEmail]             = useState('admin@xlibrary.pro')
    const [profileSaved, setProfileSaved] = useState(false)

    // Password
    const [currentPwd, setCurrentPwd]   = useState('')
    const [newPwd, setNewPwd]           = useState('')
    const [confirmPwd, setConfirmPwd]   = useState('')
    const [pwdError, setPwdError]       = useState<string | null>(null)
    const [pwdSaved, setPwdSaved]       = useState(false)

    // Notifications
    const [notifyOverdue, setNotifyOverdue]   = useState(true)
    const [notifyNewMember, setNotifyNewMember] = useState(true)
    const [notifyFines, setNotifyFines]       = useState(false)
    const [notifySaved, setNotifySaved]       = useState(false)

    const saveWithFeedback = (setter: (v: boolean) => void) => {
        setter(true)
        setTimeout(() => setter(false), 2500)
    }

    const handleSaveProfile = () => {
        // TODO: authApi.updateProfile({ firstName, lastName, email })
        saveWithFeedback(setProfileSaved)
    }

    const handleSavePassword = () => {
        setPwdError(null)
        if (!currentPwd) { setPwdError('Current password is required'); return }
        if (newPwd.length < 8) { setPwdError('New password must be at least 8 characters'); return }
        if (newPwd !== confirmPwd) { setPwdError('Passwords do not match'); return }
        // TODO: authApi.changePassword({ currentPwd, newPwd })
        setCurrentPwd(''); setNewPwd(''); setConfirmPwd('')
        saveWithFeedback(setPwdSaved)
    }

    const handleSaveNotifications = () => {
        // TODO: authApi.updateNotificationPrefs({ notifyOverdue, notifyNewMember, notifyFines })
        saveWithFeedback(setNotifySaved)
    }

    return (
        <div className="flex flex-col gap-4 max-w-2xl">
            <div>
                <h3 className="font-semibold text-xl">Settings</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
                    Manage your account and system preferences
                </p>
            </div>

            {/* Profile */}
            <Card>
                <SectionHeading
                    icon={BsPerson}
                    title="Profile"
                    sub="Update your display name and email address"
                />
                <Form>
                    <div className="grid grid-cols-2 gap-4 mb-3">
                        <FormItem label="First Name">
                            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                        </FormItem>
                        <FormItem label="Last Name">
                            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
                        </FormItem>
                    </div>
                    <FormItem label="Email Address">
                        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </FormItem>
                </Form>
                <div className="flex items-center justify-between mt-5">
                    <SaveFeedback saved={profileSaved} />
                    <Button
                        type="button"
                        variant="solid"
                        icon={<BsSave className="w-4 h-4" />}
                        onClick={handleSaveProfile}
                    >
                        Save Profile
                    </Button>
                </div>
            </Card>

            {/* Password */}
            <Card>
                <SectionHeading
                    icon={BsShieldLock}
                    title="Change Password"
                    sub="Use a strong password of at least 8 characters"
                />
                <Form>
                    <FormItem label="Current Password" className="mb-3">
                        <Input
                            type="password"
                            placeholder="Enter current password"
                            value={currentPwd}
                            onChange={(e) => setCurrentPwd(e.target.value)}
                        />
                    </FormItem>
                    <div className="grid grid-cols-2 gap-4 mb-3">
                        <FormItem label="New Password">
                            <Input
                                type="password"
                                placeholder="Min 8 characters"
                                value={newPwd}
                                onChange={(e) => setNewPwd(e.target.value)}
                            />
                        </FormItem>
                        <FormItem label="Confirm Password">
                            <Input
                                type="password"
                                placeholder="Repeat new password"
                                value={confirmPwd}
                                onChange={(e) => setConfirmPwd(e.target.value)}
                            />
                        </FormItem>
                    </div>
                    {pwdError && (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 mb-3">
                            <BsXCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                            <p className="text-xs text-red-600 dark:text-red-400">{pwdError}</p>
                        </div>
                    )}
                </Form>
                <div className="flex items-center justify-between mt-5">
                    <SaveFeedback saved={pwdSaved} />
                    <Button
                        type="button"
                        variant="solid"
                        icon={<BsSave className="w-4 h-4" />}
                        onClick={handleSavePassword}
                    >
                        Update Password
                    </Button>
                </div>
            </Card>

            {/* Notifications */}
            <Card>
                <SectionHeading
                    icon={BsBell}
                    title="Notifications"
                    sub="Choose which events trigger in-app notifications"
                />
                <div className="space-y-4">
                    {[
                        {
                            label: 'Overdue alerts',
                            sub: 'Notify when a loan becomes overdue',
                            checked: notifyOverdue,
                            onChange: setNotifyOverdue,
                        },
                        {
                            label: 'New member registrations',
                            sub: 'Notify when a new member is added',
                            checked: notifyNewMember,
                            onChange: setNotifyNewMember,
                        },
                        {
                            label: 'Fine payments',
                            sub: 'Notify when a fine is collected or waived',
                            checked: notifyFines,
                            onChange: setNotifyFines,
                        },
                    ].map((item) => (
                        <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-700/50 last:border-0">
                            <div>
                                <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{item.label}</p>
                                <p className="text-xs text-gray-400 mt-0.5">{item.sub}</p>
                            </div>
                            <Switcher
                                checked={item.checked}
                                onChange={(checked) => item.onChange(checked)}
                            />
                        </div>
                    ))}
                </div>
                <div className="flex items-center justify-between mt-5">
                    <SaveFeedback saved={notifySaved} />
                    <Button
                        type="button"
                        variant="solid"
                        icon={<BsSave className="w-4 h-4" />}
                        onClick={handleSaveNotifications}
                    >
                        Save Preferences
                    </Button>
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
                        { label: 'Application',      value: 'XlibraryPro'          },
                        { label: 'Version',           value: '1.0.0'                },
                        { label: 'Frontend',          value: 'Next.js 16 + Ecme'    },
                        { label: 'Backend',           value: 'ASP.NET Core 8'       },
                        { label: 'Database',          value: 'PostgreSQL @ 192.168.8.135' },
                        { label: 'DB Name',           value: 'lms'                  },
                        { label: 'API URL',           value: process.env.NEXT_PUBLIC_API_URL ?? 'Not configured' },
                    ].map((row) => (
                        <div key={row.label} className="flex justify-between items-center py-2 border-b border-gray-50 dark:border-gray-700/50 last:border-0">
                            <span className="text-sm text-gray-500 dark:text-gray-400">{row.label}</span>
                            <span className="text-sm font-medium font-mono text-gray-700 dark:text-gray-300">{row.value}</span>
                        </div>
                    ))}
                    {/* DB status indicator */}
                    <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Database Status</span>
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-600 dark:text-amber-400">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            Pending API connection
                        </span>
                    </div>
                </div>
            </Card>
        </div>
    )
}

export default SettingsPage