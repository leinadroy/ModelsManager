// Removes the previous build from ../public_html (app/, assets/, favicon)
// without touching api/, portfolio/, .htaccess or the landing page (index.html).
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const out = fileURLToPath(new URL('../../public_html/', import.meta.url))
for (const name of ['app', 'assets', 'favicon.svg']) {
  rmSync(out + name, { recursive: true, force: true })
}
