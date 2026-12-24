// src/types/index.ts
// TypeScript types matching XlibraryPro PostgreSQL schema
// BIGINT columns are typed as string (JS cannot safely handle 64-bit integers as number)

export type ID = string

// ─── Master Data ──────────────────────────────────────────────────────────────

export interface BookType {
    bookTypeId: ID
    bookType: string
}

export interface Genre {
    genreFormId: ID
    genreFormName: string
}

export interface DeweyClass {
    deweyId: ID
    deweyNumber: string
    deweyCaption: string
}

export interface Publisher {
    publisherId: ID
    publisherName: string
    address?: string
    city?: string
    country?: string
    website?: string
}

export interface Language {
    languageId: ID
    language: string
}

export interface BookStatus {
    bookStatusId: ID
    bookStatus: string
}

export interface ShelfType {
    shelfTypeId: ID
    shelfType: string
}

export interface MemberStatus {
    memberStatusId: ID
    status: string
}

export interface LoanStatus {
    loanStatusId: ID
    loanStatus: string
}

export interface ColourCode {
    colourCodeId: ID
    colour: string
    rotationalOrder: number
}

export interface StudentBatch {
    studentBatchId: ID
    batchName: string
    schoolYear: number
    colourCodeId: ID
    maxBooksAllowed: number
    colourCode?: ColourCode
}

// ─── Authors ──────────────────────────────────────────────────────────────────

export interface Author {
    authorId: ID
    firstName: string
    middleName?: string
    lastName: string
    birthDate?: string
    deathDate?: string
    notes?: string
}

// ─── Books ────────────────────────────────────────────────────────────────────

export interface Book {
    bookId: ID
    title: string
    discription?: string
    isbn?: string
    pages?: number
    primaryLanguageId: ID
    bookTypeId: ID
    deweyId?: ID
    publisherId?: ID
    placeOfPublication?: string
    publicationYear?: string
    copyrightYear?: number
    editionStatement?: string
    notes?: string
    // Populated relations
    primaryLanguage?: Language
    bookType?: BookType
    deweyClass?: DeweyClass
    publisher?: Publisher
    authors?: Author[]
    genres?: Genre[]
    copies?: BookCopy[]
}

export interface BookCopy {
    bookCopiesId: ID
    barcodeId?: string
    bookId: ID
    bookStatusId: ID
    shelfTypeId?: ID
    shelfLocation?: string
    acquisitionDate?: string
    condition?: string
    notes?: string
    // Populated relations
    book?: Book
    bookStatus?: BookStatus
    shelfType?: ShelfType
}

// ─── Members ──────────────────────────────────────────────────────────────────

export interface Member {
    entranceId: ID
    firstName: string
    middleName?: string
    lastName: string
    phonePrimary?: string
    phoneSecondary?: string
    memberStatusId: ID
    studentBatchId?: ID
    membershipDate?: string
    membershipFee?: number
    notes?: string
    // Populated relations
    memberStatus?: MemberStatus
    studentBatch?: StudentBatch
}

// ─── Loans ────────────────────────────────────────────────────────────────────

export interface Loan {
    loanId: ID
    issueDate: string
    dueDate: string
    returnDate?: string
    bookCopiesId: ID
    entranceId: ID
    loanStatusId: ID
    notes?: string
    // Populated relations
    bookCopy?: BookCopy & { book?: Book }
    member?: Member
    loanStatus?: LoanStatus
    fines?: Fine[]
}

// ─── Fines ────────────────────────────────────────────────────────────────────

export interface Fine {
    fineId: ID
    loanId: ID
    entranceId: ID
    amountPaid?: number
    paymentDate?: string
    reason?: string
    receiptNumber?: string
    notes?: string
    // Populated relations
    loan?: Loan
    member?: Member
}

// ─── Close Days ───────────────────────────────────────────────────────────────

export interface CloseDay {
    closeDayId: ID
    closeDate: string
    reason?: string
}

// ─── Librarian ────────────────────────────────────────────────────────────────

export interface Librarian {
    librarianId: ID
    firstName: string
    lastName: string
    email: string
    roleId: ID
    role?: Role
}

export interface Role {
    roleId: ID
    roleName: string
    description?: string
}

// ─── API Response Wrappers ────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
    data: T[]
    total: number
    page: number
    pageSize: number
    totalPages: number
}

export interface ApiResponse<T> {
    success: boolean
    data: T
    message?: string
}

export interface ApiError {
    message: string
    errors?: Record<string, string[]>
    statusCode: number
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface DashboardStats {
    totalBooks: number
    totalCopies: number
    totalMembers: number
    activeLoans: number
    overdueLoans: number
    pendingFines: number
    totalFinesAmount: number
    newMembersThisMonth: number
    booksAddedThisMonth: number
}

// ─── Form Types (React Hook Form) ─────────────────────────────────────────────

export interface BookFormValues {
    title: string
    discription?: string
    isbn?: string
    pages?: number
    primaryLanguageId: ID
    bookTypeId: ID
    deweyId?: ID
    publisherId?: ID
    placeOfPublication?: string
    publicationYear?: string
    copyrightYear?: number
    editionStatement?: string
    notes?: string
    authorIds?: ID[]
    genreIds?: ID[]
}

export interface MemberFormValues {
    firstName: string
    middleName?: string
    lastName: string
    phonePrimary?: string
    phoneSecondary?: string
    memberStatusId: ID
    studentBatchId?: ID
    membershipDate?: string
    membershipFee?: number
    notes?: string
}

export interface LoanIssueFormValues {
    barcodeId: string
    entranceId: ID
    dueDate: string
    notes?: string
}

export interface FinePaymentFormValues {
    amountPaid: number
    receiptNumber: string
    paymentDate: string
    notes?: string
}