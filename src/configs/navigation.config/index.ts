// src/configs/navigation.config/index.ts
// XlibraryPro navigation — replaces Ecme default nav

import { NAV_ITEM_TYPE_TITLE, NAV_ITEM_TYPE_ITEM } from '@/constants/navigation.constant'
import type { NavigationTree } from '@/@types/navigation'

const navigationConfig: NavigationTree[] = [
    // ─── Overview ─────────────────────────────────────────────────────────────
    {
        key: 'dashboard',
        path: '/dashboard',
        title: 'Dashboard',
        translateKey: 'nav.dashboard',
        icon: 'dashboard',
        type: NAV_ITEM_TYPE_ITEM,
        authority: [],
        subMenu: [],
    },

    // ─── Catalogue ────────────────────────────────────────────────────────────
    {
        key: 'catalogue',
        path: '',
        title: 'Catalogue',
        translateKey: 'nav.catalogue',
        icon: '',
        type: NAV_ITEM_TYPE_TITLE,
        authority: [],
        subMenu: [
            {
                key: 'catalogue.books',
                path: '/books',
                title: 'Books',
                translateKey: 'nav.books',
                icon: 'books',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
            {
                key: 'catalogue.copies',
                path: '/books/copies',
                title: 'Book Copies',
                translateKey: 'nav.bookCopies',
                icon: 'bookCopies',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
        ],
    },

    // ─── Circulation ──────────────────────────────────────────────────────────
    {
        key: 'circulation',
        path: '',
        title: 'Circulation',
        translateKey: 'nav.circulation',
        icon: '',
        type: NAV_ITEM_TYPE_TITLE,
        authority: [],
        subMenu: [
            {
                key: 'circulation.members',
                path: '/members',
                title: 'Members',
                translateKey: 'nav.members',
                icon: 'members',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
            {
                key: 'circulation.loans',
                path: '/loans',
                title: 'Loans',
                translateKey: 'nav.loans',
                icon: 'loans',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
            {
                key: 'circulation.overdue',
                path: '/loans/overdue',
                title: 'Overdue',
                translateKey: 'nav.overdue',
                icon: 'overdue',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
            {
                key: 'circulation.fines',
                path: '/fines',
                title: 'Fines',
                translateKey: 'nav.fines',
                icon: 'fines',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
        ],
    },

    // ─── Admin ────────────────────────────────────────────────────────────────
    {
        key: 'admin',
        path: '',
        title: 'Admin',
        translateKey: 'nav.admin',
        icon: '',
        type: NAV_ITEM_TYPE_TITLE,
        authority: [],
        subMenu: [
            {
                key: 'admin.masterData',
                path: '/master-data',
                title: 'Master Data',
                translateKey: 'nav.masterData',
                icon: 'masterData',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
            {
                key: 'admin.reports',
                path: '/reports',
                title: 'Reports',
                translateKey: 'nav.reports',
                icon: 'reports',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
            {
                key: 'admin.settings',
                path: '/settings',
                title: 'Settings',
                translateKey: 'nav.settings',
                icon: 'settings',
                type: NAV_ITEM_TYPE_ITEM,
                authority: [],
                subMenu: [],
            },
        ],
    },
]

export default navigationConfig