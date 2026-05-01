'use client'

import { use } from 'react'
import BookFormPage from '../../BookFormPage'

interface Props {
    params: Promise<{ id: string }>
}

export default function EditBookPage({ params }: Props) {
    const { id } = use(params)
    return <BookFormPage bookId={id} />
}