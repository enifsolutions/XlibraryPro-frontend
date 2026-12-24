// Draws the app icons, logo and sign-in art from the SVG below and writes them as PNG.
// Run by hand after changing the art (once scripts/e2e.zsh has installed the browser):
//     node scripts/make-icons.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The browser lives inside node_modules; this must be set before Playwright is loaded.
process.env.PLAYWRIGHT_BROWSERS_PATH = '0'
const { chromium } = await import('@playwright/test')

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BLUE = '#2a85ff'
const DEEP = '#0f3d8a'
const FONT = "font-family='Helvetica Neue, Helvetica, Arial, sans-serif' font-weight='700'"

/** An open book with a bookmark, drawn on a 100 x 100 grid. */
const book = (page = '#ffffff', ribbon = '#ffc53d') => `
    <path d='M50 30 C40 22 26 21 16 25 L16 72 C26 68 40 69 50 77 Z' fill='${page}'/>
    <path d='M50 30 C60 22 74 21 84 25 L84 72 C74 68 60 69 50 77 Z' fill='${page}' opacity='0.82'/>
    <path d='M64 22.6 L75 22.6 L75 48 L69.5 43 L64 48 Z' fill='${ribbon}'/>`

const svg = (width, height, box, body) =>
    `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='${box}'>${body}</svg>`

const tile = (radius) => `<rect width='100' height='100' rx='${radius}' fill='${BLUE}'/>`

/** `scale` shrinks the book into the safe zone of a maskable icon. */
const icon = (size, radius, scale = 1) =>
    svg(size, size, '0 0 100 100',
        `${tile(radius)}<g transform='translate(50 50) scale(${scale}) translate(-50 -50)'>${book()}</g>`)

const logo = (ink, accent) =>
    svg(360, 120, '0 0 300 100',
        `<g transform='translate(0 10) scale(0.8)'>${tile(22)}${book()}</g>
         <text x='92' y='62' ${FONT} font-size='36' fill='${ink}'>Xlibrary<tspan fill='${accent}'>Pro</tspan></text>`)

/** Shelves of books of different heights: a fixed pattern, so that reruns give the same picture. */
const shelves = () => {
    const colours = ['#ffffff', '#ffc53d', '#8fc0ff', '#ffd9a0', '#cfe2ff']
    let body = `<rect width='720' height='1000' fill='${DEEP}'/>`
    for (let shelf = 0; shelf < 4; shelf++) {
        const floor = 250 + shelf * 220
        let x = 60
        for (let n = 0; x < 620; n++) {
            const width = 26 + ((n * 7 + shelf * 11) % 24)
            const height = 110 + ((n * 37 + shelf * 53) % 70)
            const colour = colours[(n + shelf * 2) % colours.length]
            const lean = (n + shelf) % 9 === 8 ? ` transform='rotate(8 ${x + width} ${floor})'` : ''
            body += `<rect x='${x}' y='${floor - height}' width='${width}' height='${height}' rx='4' fill='${colour}' opacity='0.85'${lean}/>`
            x += width + (lean ? 26 : 6)
        }
        body += `<rect x='40' y='${floor}' width='640' height='12' rx='6' fill='${BLUE}'/>`
    }
    return svg(720, 1000, '0 0 720 1000', body)
}

const browser = await chromium.launch()
const page = await browser.newPage()

const render = async (markup, width, height) => {
    await page.setViewportSize({ width, height })
    await page.setContent(`<body style='margin:0'>${markup}</body>`)
    return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width, height } })
}

const save = async (file, data) => {
    const target = path.join(root, file)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, data)
    console.log(file)
}

const png = async (file, markup, width, height = width) => save(file, await render(markup, width, height))

await png('public/icons/icon-192.png', icon(192, 22), 192)
await png('public/icons/icon-512.png', icon(512, 22), 512)
await png('public/icons/icon-maskable-512.png', icon(512, 0, 0.82), 512)
await png('src/app/apple-icon.png', icon(180, 0, 0.9), 180)
await png('public/img/logo/logo-light-full.png', logo('#111827', BLUE), 360, 120)
await png('public/img/logo/logo-dark-full.png', logo('#f9fafb', '#8fc0ff'), 360, 120)
await png('public/img/logo/logo-light-streamline.png', icon(120, 22), 120)
await png('public/img/logo/logo-dark-streamline.png', icon(120, 22), 120)
await png('public/img/others/auth-side-bg.png', shelves(), 720, 1000)

// An .ico file may simply hold a PNG: a 6 byte header, one 16 byte entry, then the image.
const favicon = await render(icon(48, 22), 48, 48)
const header = Buffer.alloc(22)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
header.writeUInt8(48, 6)
header.writeUInt8(48, 7)
header.writeUInt16LE(1, 10)
header.writeUInt16LE(32, 12)
header.writeUInt32LE(favicon.length, 14)
header.writeUInt32LE(22, 18)
await save('src/app/favicon.ico', Buffer.concat([header, favicon]))

await browser.close()
