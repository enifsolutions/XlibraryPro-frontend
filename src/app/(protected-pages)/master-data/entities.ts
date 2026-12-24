// The twelve master-data lists. Field keys match the API payloads and responses.

export type FieldDef = {
    key: string
    label: string
    type?: 'text' | 'number' | 'date' | 'colour'
    required?: boolean
    maxLength?: number
    min?: number
    max?: number
}

export type EntityDef = {
    /** Route segment under /api/master */
    resource: string
    tab: string
    label: string
    idKey: string
    fields: FieldDef[]
}

const single = (resource: string, tab: string, label: string, idKey: string, key: string, maxLength: number): EntityDef => ({
    resource, tab, label, idKey,
    fields: [{ key, label, required: true, maxLength }],
})

export const entities: EntityDef[] = [
    single('book-types', 'Book Types', 'Book Type', 'bookTypeId', 'bookType', 100),
    single('genres', 'Genres', 'Genre', 'genreFormId', 'genreFormName', 150),
    single('languages', 'Languages', 'Language', 'languageId', 'language', 100),
    {
        resource: 'dewey-classes', tab: 'Dewey Classes', label: 'Dewey Class', idKey: 'deweyId',
        fields: [
            { key: 'deweyNumber', label: 'Number', required: true, maxLength: 20 },
            { key: 'deweyCaption', label: 'Caption', required: true, maxLength: 200 },
        ],
    },
    single('publishers', 'Publishers', 'Publisher', 'publisherId', 'publisherName', 200),
    {
        resource: 'authors', tab: 'Authors', label: 'Author', idKey: 'authorId',
        fields: [
            { key: 'firstName', label: 'First Name', required: true, maxLength: 100 },
            { key: 'middleName', label: 'Middle Name', maxLength: 100 },
            { key: 'lastName', label: 'Last Name', required: true, maxLength: 100 },
            { key: 'birthDate', label: 'Born', type: 'date' },
            { key: 'deathDate', label: 'Died', type: 'date' },
            { key: 'notes', label: 'Notes' },
        ],
    },
    single('book-statuses', 'Book Statuses', 'Book Status', 'bookStatusId', 'bookStatus', 100),
    single('shelf-types', 'Shelf Types', 'Shelf Type', 'shelfTypeId', 'shelfType', 100),
    single('member-statuses', 'Member Statuses', 'Member Status', 'memberStatusId', 'status', 100),
    single('loan-statuses', 'Loan Statuses', 'Loan Status', 'loanStatusId', 'loanStatus', 100),
    {
        resource: 'student-batches', tab: 'Student Batches', label: 'Batch', idKey: 'studentBatchId',
        fields: [
            { key: 'batchName', label: 'Batch Name', required: true, maxLength: 200 },
            { key: 'schoolYear', label: 'School Year', type: 'number', required: true, min: 1900, max: 2999 },
            { key: 'colourCodeId', label: 'Colour Code', type: 'colour', required: true },
            { key: 'maxBooksAllowed', label: 'Max Books Allowed', type: 'number', required: true, min: 1, max: 50 },
        ],
    },
    {
        resource: 'colour-codes', tab: 'Colour Codes', label: 'Colour Code', idKey: 'colourCodeId',
        fields: [
            { key: 'colour', label: 'Colour', required: true, maxLength: 50 },
            { key: 'rotationalOrder', label: 'Rotation Order', type: 'number', required: true, min: 1, max: 999 },
        ],
    },
]
