const result = await Bun.build({
  entrypoints: ['./src/main.tsx'],
  outdir: './dist',
  target: 'browser',
  minify: true,
  sourcemap: 'external',
  splitting: false,
  external: ['react', 'react-dom', 'react-markdown', 'remark-gfm', 'rehype-highlight', 'idb', 'nanoid']
})

if (!result.success) {
  console.error('Build failed')
  for (const msg of result.logs) {
    console.error(msg)
  }
  process.exit(1)
}

// Copy index.html to dist and update script src to point to the built bundle
let html = await Bun.file('./index.html').text()
html = html.replace('src="/src/main.tsx"', 'src="/main.js"')
await Bun.write('./dist/index.html', html)

console.log('Build complete! Output in ./dist')
