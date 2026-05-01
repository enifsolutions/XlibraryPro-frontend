// src/app/(protected-pages)/books/new/page.tsx

import BookFormPage from '../BookFormPage'

export default function NewBookPage() {
    return <BookFormPage />
}

// 'use client'

// import { useState } from 'react'
// import Card from '@/components/ui/Card'
// import Button from '@/components/ui/Button'
// import Input from '@/components/ui/Input'
// import Select from '@/components/ui/Select'
// import { Form, FormItem, FormContainer } from '@/components/ui/Form'
// import { BsArrowLeft, BsSave } from 'react-icons/bs'
// import { useRouter } from 'next/navigation'
// import { useForm, Controller } from 'react-hook-form'
// import { zodResolver } from '@hookform/resolvers/zod'
// import { z } from 'zod'

// // ─── Validation schema ────────────────────────────────────────────────────────

// const bookSchema = z.object({
//     title:             z.string().min(1, 'Title is required'),
//     isbn:              z.string().optional(),
//     pages:             z.string().optional(),
//     primaryLanguageId: z.object({ value: z.string(), label: z.string() }).nullable(),
//     bookTypeId:        z.object({ value: z.string(), label: z.string() }).nullable(),
//     deweyId:           z.object({ value: z.string(), label: z.string() }).nullable().optional(),
//     publisherId:       z.object({ value: z.string(), label: z.string() }).nullable().optional(),
//     authorIds:         z.array(z.object({ value: z.string(), label: z.string() })).optional(),
//     genreIds:          z.array(z.object({ value: z.string(), label: z.string() })).optional(),
//     placeOfPublication: z.string().optional(),
//     publicationYear:   z.string().optional(),
//     copyrightYear:     z.string().optional(),
//     editionStatement:  z.string().optional(),
//     discription:       z.string().optional(),
//     notes:             z.string().optional(),
// })

// type BookFormValues = z.infer<typeof bookSchema>

// // ─── Static options (replace with API calls) ──────────────────────────────────

// const languageOptions = [
//     { value: '1', label: 'English' },
//     { value: '2', label: 'Sinhala' },
//     { value: '3', label: 'Tamil' },
// ]

// const bookTypeOptions = [
//     { value: '1', label: 'Fiction' },
//     { value: '2', label: 'Non-Fiction' },
//     { value: '3', label: 'Reference' },
//     { value: '4', label: 'Periodical' },
//     { value: '5', label: 'Textbook' },
// ]

// const deweyOptions = [
//     { value: '1', label: '000 - Computer Science' },
//     { value: '2', label: '100 - Philosophy' },
//     { value: '3', label: '200 - Religion' },
//     { value: '4', label: '300 - Social Sciences' },
//     { value: '5', label: '400 - Language' },
//     { value: '6', label: '500 - Science' },
//     { value: '7', label: '600 - Technology' },
//     { value: '8', label: '700 - Arts' },
//     { value: '9', label: '800 - Literature' },
//     { value: '10', label: '900 - History & Geography' },
// ]

// const publisherOptions = [
//     { value: '1', label: 'Pearson Education' },
//     { value: '2', label: 'Oxford University Press' },
//     { value: '3', label: 'McGraw-Hill' },
//     { value: '4', label: 'HarperCollins' },
//     { value: '5', label: 'Penguin Books' },
// ]

// const authorOptions = [
//     { value: '1', label: 'Robert C. Martin' },
//     { value: '2', label: 'Paulo Coelho' },
//     { value: '3', label: 'James Clear' },
//     { value: '4', label: 'J.K. Rowling' },
//     { value: '5', label: 'George Orwell' },
// ]

// const genreOptions = [
//     { value: '1', label: 'Science Fiction' },
//     { value: '2', label: 'Mystery' },
//     { value: '3', label: 'Biography' },
//     { value: '4', label: 'Self-Help' },
//     { value: '5', label: 'History' },
//     { value: '6', label: 'Romance' },
//     { value: '7', label: 'Fantasy' },
//     { value: '8', label: 'Technology' },
// ]

// // ─── Section heading ──────────────────────────────────────────────────────────

// const SectionHeading = ({ title }: { title: string }) => (
//     <div className="mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
//         <h6 className="font-semibold text-sm text-gray-700 dark:text-gray-300">{title}</h6>
//     </div>
// )

// // ─── Book Form page ───────────────────────────────────────────────────────────

// const BookFormPage = () => {
//     const router = useRouter()
//     const [saving, setSaving] = useState(false)

//     const {
//         control,
//         register,
//         handleSubmit,
//         formState: { errors },
//     } = useForm<BookFormValues>({
//         resolver: zodResolver(bookSchema),
//         defaultValues: {
//             title: '',
//             isbn: '',
//             pages: '',
//             primaryLanguageId: null,
//             bookTypeId: null,
//             deweyId: null,
//             publisherId: null,
//             authorIds: [],
//             genreIds: [],
//             placeOfPublication: '',
//             publicationYear: '',
//             copyrightYear: '',
//             editionStatement: '',
//             discription: '',
//             notes: '',
//         },
//     })

//     const onSubmit = async (values: BookFormValues) => {
//         setSaving(true)
//         console.log('Book form values:', values)
//         // TODO: call booksApi.create(values) then router.push('/books')
//         setTimeout(() => {
//             setSaving(false)
//             router.push('/books')
//         }, 800)
//     }

//     return (
//         <div className="flex flex-col gap-4">

//             {/* Header */}
//             <div className="flex items-center justify-between">
//                 <div className="flex items-center gap-3">
//                     <button
//                         onClick={() => router.back()}
//                         className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
//                     >
//                         <BsArrowLeft className="w-4 h-4" />
//                     </button>
//                     <div>
//                         <h3 className="font-semibold text-xl">Add New Book</h3>
//                         <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
//                             Fill in the book details below
//                         </p>
//                     </div>
//                 </div>
//                 <div className="flex gap-2">
//                     <Button variant="plain" onClick={() => router.back()}>
//                         Cancel
//                     </Button>
//                     <Button
//                         variant="solid"
//                         icon={<BsSave className="w-4 h-4" />}
//                         loading={saving}
//                         onClick={handleSubmit(onSubmit)}
//                     >
//                         Save Book
//                     </Button>
//                 </div>
//             </div>

//             <Form>
//                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

//                     {/* Left column — main info */}
//                     <div className="lg:col-span-2 flex flex-col gap-4">

//                         {/* Basic info */}
//                         <Card>
//                             <SectionHeading title="Basic Information" />
//                             <div className="grid grid-cols-1 gap-4">

//                                 <FormItem
//                                     label="Title"
//                                     invalid={!!errors.title}
//                                     errorMessage={errors.title?.message}
//                                 >
//                                     <Input
//                                         placeholder="Enter book title"
//                                         invalid={!!errors.title}
//                                         {...register('title')}
//                                     />
//                                 </FormItem>

//                                 <div className="grid grid-cols-2 gap-4">
//                                     <FormItem label="ISBN">
//                                         <Input
//                                             placeholder="e.g. 9780132350884"
//                                             {...register('isbn')}
//                                         />
//                                     </FormItem>
//                                     <FormItem label="Pages">
//                                         <Input
//                                             type="number"
//                                             placeholder="Number of pages"
//                                             {...register('pages')}
//                                         />
//                                     </FormItem>
//                                 </div>

//                                 <div className="grid grid-cols-2 gap-4">
//                                     <FormItem
//                                         label="Book Type"
//                                         invalid={!!errors.bookTypeId}
//                                         errorMessage={errors.bookTypeId?.message as string}
//                                     >
//                                         <Controller
//                                             name="bookTypeId"
//                                             control={control}
//                                             render={({ field }) => (
//                                                 <Select
//                                                     placeholder="Select type"
//                                                     options={bookTypeOptions}
//                                                     invalid={!!errors.bookTypeId}
//                                                     {...field}
//                                                 />
//                                             )}
//                                         />
//                                     </FormItem>
//                                     <FormItem
//                                         label="Language"
//                                         invalid={!!errors.primaryLanguageId}
//                                         errorMessage={errors.primaryLanguageId?.message as string}
//                                     >
//                                         <Controller
//                                             name="primaryLanguageId"
//                                             control={control}
//                                             render={({ field }) => (
//                                                 <Select
//                                                     placeholder="Select language"
//                                                     options={languageOptions}
//                                                     invalid={!!errors.primaryLanguageId}
//                                                     {...field}
//                                                 />
//                                             )}
//                                         />
//                                     </FormItem>
//                                 </div>

//                                 <FormItem label="Dewey Classification">
//                                     <Controller
//                                         name="deweyId"
//                                         control={control}
//                                         render={({ field }) => (
//                                             <Select
//                                                 placeholder="Select Dewey class"
//                                                 options={deweyOptions}
//                                                 {...field}
//                                             />
//                                         )}
//                                     />
//                                 </FormItem>

//                                 <FormItem label="Authors">
//                                     <Controller
//                                         name="authorIds"
//                                         control={control}
//                                         render={({ field }) => (
//                                             <Select
//                                                 isMulti
//                                                 placeholder="Select authors"
//                                                 options={authorOptions}
//                                                 {...field}
//                                             />
//                                         )}
//                                     />
//                                 </FormItem>

//                                 <FormItem label="Genres">
//                                     <Controller
//                                         name="genreIds"
//                                         control={control}
//                                         render={({ field }) => (
//                                             <Select
//                                                 isMulti
//                                                 placeholder="Select genres"
//                                                 options={genreOptions}
//                                                 {...field}
//                                             />
//                                         )}
//                                     />
//                                 </FormItem>

//                                 <FormItem label="Description">
//                                     <Input
//                                         textArea
//                                         rows={3}
//                                         placeholder="Brief description of the book"
//                                         {...register('discription')}
//                                     />
//                                 </FormItem>

//                             </div>
//                         </Card>

//                         {/* Publication info */}
//                         <Card>
//                             <SectionHeading title="Publication Details" />
//                             <div className="grid grid-cols-1 gap-4">

//                                 <FormItem label="Publisher">
//                                     <Controller
//                                         name="publisherId"
//                                         control={control}
//                                         render={({ field }) => (
//                                             <Select
//                                                 placeholder="Select publisher"
//                                                 options={publisherOptions}
//                                                 {...field}
//                                             />
//                                         )}
//                                     />
//                                 </FormItem>

//                                 <div className="grid grid-cols-2 gap-4">
//                                     <FormItem label="Place of Publication">
//                                         <Input
//                                             placeholder="e.g. New York"
//                                             {...register('placeOfPublication')}
//                                         />
//                                     </FormItem>
//                                     <FormItem label="Publication Year">
//                                         <Input
//                                             placeholder="e.g. 2024"
//                                             {...register('publicationYear')}
//                                         />
//                                     </FormItem>
//                                 </div>

//                                 <div className="grid grid-cols-2 gap-4">
//                                     <FormItem label="Copyright Year">
//                                         <Input
//                                             placeholder="e.g. 2024"
//                                             {...register('copyrightYear')}
//                                         />
//                                     </FormItem>
//                                     <FormItem label="Edition Statement">
//                                         <Input
//                                             placeholder="e.g. 2nd edition"
//                                             {...register('editionStatement')}
//                                         />
//                                     </FormItem>
//                                 </div>

//                             </div>
//                         </Card>
//                     </div>

//                     {/* Right column — notes */}
//                     <div className="flex flex-col gap-4">
//                         <Card>
//                             <SectionHeading title="Notes" />
//                             <FormItem label="Internal Notes">
//                                 <Input
//                                     textArea
//                                     rows={6}
//                                     placeholder="Any internal notes about this book"
//                                     {...register('notes')}
//                                 />
//                             </FormItem>
//                         </Card>
//                     </div>

//                 </div>
//             </Form>
//         </div>
//     )
// }

// export default BookFormPage