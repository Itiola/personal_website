import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {article} from './article.js'

export default defineConfig({
  title: 'Fortune Itiola',
  projectId: 'wsojxy9t',
  dataset: 'production',
  plugins: [structureTool()],
  schema: {types: [article]},
})
