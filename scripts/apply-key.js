const fs = require('fs')
const path = require('path')

const root = path.resolve(__dirname, '..')
const keyFile = path.join(root, 'local-key.txt')
const clear = process.argv.includes('--clear')
const key = clear ? '' : fs.readFileSync(keyFile, 'utf8').trim()

const targets = [
  { file: path.join(root, 'utils', 'config.js'), re: /(const BUILTIN = \{[\s\S]*?apiKey: ')[^']*(')/ },
  { file: path.join(root, 'preview.html'), re: /(var BUILTIN=\{[\s\S]*?apiKey:')[^']*(')/ }
]

for (const t of targets) {
  const src = fs.readFileSync(t.file, 'utf8')
  if (!t.re.test(src)) throw new Error('BUILTIN apiKey not found: ' + t.file)
  fs.writeFileSync(t.file, src.replace(t.re, '$1' + key + '$2'))
}

console.log(clear ? 'cleared' : 'applied')
