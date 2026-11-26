// Генерує адаптивні зображення з вихідників у src/assets/images-src/
// у форматах AVIF, WebP та JPEG у кількох ширинах: src/assets/images/{name}-{width}.{ext}
// Запуск: npm run images
import { mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SRC_DIR = 'src/assets/images-src'
const OUT_DIR = 'src/assets/images'

// Ширини за базовою назвою (мають відповідати picture у Pug-міксинах).
// Не більше за ширину вихідника, інакше srcset обіцяє більше, ніж є у файлі.
const WIDTHS = {
  hero: [640, 1280, 2520],
  'hero-tablet': [744, 1488],
  'hero-mobile': [320, 640],
  banner: [640, 1280, 1920],
  'product-portable': [320],
  'product-flex': [320],
  'product-color': [320],
  'product-portable-280': [280],
  'product-portable-324': [324],
  'product-portable-392': [392],
  'product-flex-280': [280],
  'product-flex-324': [324],
  'product-flex-392': [392],
  'product-color-280': [280],
  'product-color-324': [324],
  'product-color-392': [392],
  'category-earbuds-wide': [336, 672, 1344],
  'category-speakers-wide': [336, 672, 1344],
  'category-sunglasses-wide': [336, 672, 1280],
  'category-headphones-narrow': [324, 648],
  'category-speakers-narrow': [324, 648],
  'category-sunglasses-narrow': [230, 460],
}

const FORMATS = {
  avif: (img) => img.avif({ quality: 65 }),
  webp: (img) => img.webp({ quality: 85 }),
  jpg: (img) => img.flatten({ background: '#ffffff' }).jpeg({ quality: 88, mozjpeg: true }),
}

await rm(OUT_DIR, { recursive: true, force: true })
await mkdir(OUT_DIR, { recursive: true })

const files = (await readdir(SRC_DIR)).filter((file) => /\.(?:png|webp)$/.test(file))
const names = new Set(files.map((file) => path.parse(file).name))

for (const name of names) {
  // Use lossless Figma exports when available; otherwise keep the existing WebP source.
  const file = files.includes(`${name}.png`) ? `${name}.png` : `${name}.webp`
  const widths = WIDTHS[name]

  if (!widths) {
    console.warn(`Пропущено ${file}: немає налаштованих ширин`)
    continue
  }

  for (const width of widths) {
    const resized = sharp(path.join(SRC_DIR, file)).resize({ width, withoutEnlargement: true })
    // Якщо назва вихідника вже містить цільову ширину, не дублюємо її у файлі.
    const outputName = name.endsWith(`-${width}`) ? name : `${name}-${width}`

    for (const [ext, convert] of Object.entries(FORMATS)) {
      await convert(resized.clone()).toFile(path.join(OUT_DIR, `${outputName}.${ext}`))
    }
  }

  console.log(`✔ ${name}: ${widths.join(', ')}px × ${Object.keys(FORMATS).join(', ')}`)
}
