'use client'

import { use } from 'react'
import MemberFormPage from '../../MemberFormPage'

interface Props {
    params: Promise<{ id: string }>
}

export default function EditMemberPage({ params }: Props) {
    const { id } = use(params)
    return <MemberFormPage memberId={id} />
}
