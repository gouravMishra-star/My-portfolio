import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { renderNoscript, renderRobots, renderSeoHead, renderSitemap } from './src/seo/head.ts'

// Node's fs types are not installed, and tsconfig only loads Vite's client types.
async function writePublicFile(path: string, data: string) {
  const fs = (await new Function('return import("node:fs")')()) as {
    writeFileSync: (file: string, contents: string) => void
  }
  fs.writeFileSync(path, data)
}

function portfolioSeo(): Plugin {
  const syncFiles = () => {
    void writePublicFile('public/robots.txt', renderRobots())
    void writePublicFile('public/sitemap.xml', renderSitemap())
  }
  return {
    name: 'portfolio-seo',
    buildStart: syncFiles,
    configureServer: syncFiles,
    transformIndexHtml(html) {
      return html
        .replace('<!-- seo -->', renderSeoHead())
        .replace('<div id="root"></div>', `${renderNoscript()}\n    <div id="root"></div>`)
    },
  }
}

export default defineConfig({
  plugins: [react(), portfolioSeo()],
  build: {
    target: 'es2022',
    // Cache the renderer independently of project copy and scene edits.
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'three', test: /node_modules\/three\/build\// }] },
      },
    },
    chunkSizeWarningLimit: 1200,
  },
})
