import { Metadata } from 'next'
import { APP_NAME } from '@/constants/app.constant'

// The icons come from the file conventions in src/app (favicon.ico, apple-icon.png).
const pageMeta: Metadata = {
    title: APP_NAME,
    applicationName: APP_NAME,
    description: 'School library system for librarians',
    appleWebApp: { capable: true, title: APP_NAME },
}

export default pageMeta
