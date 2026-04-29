// src/configs/navigation-icon.config.tsx
// Maps icon keys in navigation.config → react-icons components

import { BsGrid, BsBook, BsBookHalf, BsPeople, BsShield, BsExclamationCircle, BsCurrencyDollar, BsDatabase, BsBarChart, BsGear } from 'react-icons/bs'
import type { JSX } from 'react'

export type NavigationIcons = Record<string, JSX.Element>

const navigationIcon: NavigationIcons = {
    dashboard:   <BsGrid />,
    books:       <BsBook />,
    bookCopies:  <BsBookHalf />,
    members:     <BsPeople />,
    loans:       <BsShield />,
    overdue:     <BsExclamationCircle />,
    fines:       <BsCurrencyDollar />,
    masterData:  <BsDatabase />,
    reports:     <BsBarChart />,
    settings:    <BsGear />,
}

export default navigationIcon