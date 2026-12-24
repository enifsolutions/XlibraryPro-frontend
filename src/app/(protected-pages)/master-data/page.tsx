'use client'

import Card from '@/components/ui/Card'
import Tabs from '@/components/ui/Tabs'
import LoanSettingsPanel from '@/components/library/LoanSettingsPanel'
import ClosedDaysPanel from '@/components/library/ClosedDaysPanel'
import EntityPanel from './EntityPanel'
import { entities } from './entities'

const tabs = [
    { value: 'loan-settings', label: 'Loan Settings', content: <LoanSettingsPanel /> },
    ...entities.map((entity) => ({
        value: entity.resource,
        label: entity.tab,
        content: <EntityPanel key={entity.resource} entity={entity} />,
    })),
    { value: 'close-days', label: 'Closed Days', content: <ClosedDaysPanel /> },
]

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
