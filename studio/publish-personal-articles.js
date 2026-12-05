import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'}).withConfig({useCdn: false})
if (client.config().projectId !== 'wsojxy9t' || client.config().dataset !== 'production') {
  throw new Error('Expected the personal website production dataset.')
}

const ids = ['strategic-power-of-data', 'technology-economic-transformation', 'systems-thinking-for-leaders']
const drafts = await client.fetch(
  '*[_id in $ids && _type == "article" && defined(slug.current) && count(body) > 0]{_id, _rev}',
  {ids: ids.map((id) => 'drafts.' + id)},
  {perspective: 'raw'}
)
if (drafts.length !== ids.length) throw new Error('Expected three complete drafts.')

await client.action(drafts.map((draft) => ({
  actionType: 'sanity.action.document.publish',
  draftId: draft._id,
  publishedId: draft._id.slice('drafts.'.length),
  ifDraftRevisionId: draft._rev,
})))
