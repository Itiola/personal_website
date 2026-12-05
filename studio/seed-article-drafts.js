import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2025-02-19'}).withConfig({useCdn: false})
if (client.config().projectId !== 'wsojxy9t' || client.config().dataset !== 'production') {
  throw new Error('Expected the personal website production dataset.')
}

const articles = [
  {
    id: 'strategic-power-of-data',
    title: 'The Strategic Power of Data',
    summary: 'How institutions transform information into strategic advantage.',
    topics: ['Data', 'Strategy'],
    sections: [
      ['Start with a decision', 'A dashboard can tell you that a number moved. It rarely tells you what to do about it. Data becomes strategic when someone can use it to make a specific decision sooner, with greater confidence, or at lower cost. Before asking for another report, name the decision, the person responsible for it, and when it needs to be made.'],
      ['Measure the outcome and its trade-offs', 'Imagine a bank trying to shorten the time it takes to resolve customer complaints. Average resolution time is a useful starting point, but it can improve while customers with complicated cases wait longer. Track the median and the share of cases still open after seven days. Pair those measures with the rate of reopened cases so teams have a reason to solve the underlying problem.'],
      ['Give the evidence a place to go', 'At a weekly review, ask which categories keep recurring and who owns the process behind them. If a particular complaint often follows a failed transfer, the operations team can investigate that handoff, test a change, and compare outcomes. Keep a record of the action and what happened afterward. Over time, that record becomes more useful than a folder of monthly reports.'],
      ['A question for the next dashboard review', 'Pick one recurring decision. Write down what you would do if the metric went up, what you would do if it went down, and what other evidence would change your mind. If neither movement would change an action, reconsider why the metric is there.'],
    ],
  },
  {
    id: 'technology-economic-transformation',
    title: 'Technology and Economic Transformation',
    summary: 'How innovation reshapes institutional competitiveness.',
    topics: ['Technology', 'Economics'],
    sections: [
      ['Look at what becomes cheaper', 'Technology changes an economy when it lowers the cost of doing something valuable. Digital records can make verification faster. Online payments can make it easier for a small business to take orders from customers outside its neighbourhood. The important question is which constraint changes, and for whom.'],
      ['Follow the whole transaction', 'Consider a wholesaler that moves ordering onto a mobile app. Retailers can place an order in minutes, but if inventory records are inaccurate, deliveries may still arrive incomplete. Some retailers will call to confirm each order, adding work on both sides. In this case the next investment may be reliable stock counts and a clear process for substitutions.'],
      ['Treat adoption as part of the investment', 'A successful rollout depends on whether people can use the new process under ordinary conditions. Can a retailer place an order with intermittent internet? Can an employee correct a mistake without waiting for a supervisor? Is there a reliable fallback when something fails? Those details influence which firms benefit and how quickly the gains spread.'],
      ['Measure the change in economic terms', 'Start with one workflow. Record the time, cost, and failure rate before the change. Then check whether the new process saves time end to end, frees working capital, or allows more customers to participate. That evidence is a better guide to the next investment than the number of accounts created.'],
    ],
  },
  {
    id: 'systems-thinking-for-leaders',
    title: 'Systems Thinking for Leaders',
    summary: 'How to spot the feedback loops that keep a problem coming back.',
    topics: ['Leadership', 'Strategy'],
    sections: [
      ['Look for the pattern', 'A missed deadline can have an isolated cause. A series of missed deadlines across several teams deserves a different kind of attention. Compare what happens before the delays. Look at how work enters the queue, who decides priorities, and where people wait for information or approval.'],
      ['Notice what the response reinforces', 'Suppose managers respond to delays by asking teams for daily reports. The reports help managers see what is happening, but preparing them takes time away from resolving the delays. As the backlog grows, managers ask for even more visibility. Each response makes sense on its own. Together, the responses can sustain the problem.'],
      ['Change one condition', 'Try a smaller intervention. Give teams a shared queue with a clear limit on work in progress, and reserve the daily conversation for blockers that need a decision. Track the age of unfinished work and the time people spend reporting. Review both measures after a few weeks so you can see whether the change helped or merely shifted the burden.'],
      ['Make the learning reusable', 'Before the next intervention, write down what you expect to change and what might get worse. Afterward, compare that expectation with what happened. A short account of the experiment helps others understand why a process changed and gives them a starting point if the problem returns.'],
    ],
  },
]

const ids = articles.flatMap(({id}) => [id, 'drafts.' + id])
const existing = await client.fetch('*[_id in $ids]{_id, _rev, body}', {ids}, {perspective: 'raw'})
const transaction = client.transaction()

for (const {id, title, summary, topics, sections} of articles) {
  const published = existing.find((doc) => doc._id === id)
  const draft = existing.find((doc) => doc._id === 'drafts.' + id)
  if (published || draft?.body?.length) throw new Error('Existing article content found for ' + id)
  const body = sections.flatMap(([heading, paragraph], index) =>
    [['h2', heading], ['normal', paragraph]].map(([style, text], position) => ({
      _type: 'block',
      _key: 'block-' + index + '-' + position,
      style,
      markDefs: [],
      children: [{_type: 'span', _key: 'text', text, marks: []}],
    }))
  )
  const fields = {title, summary, topics, featured: true, body, slug: {_type: 'slug', current: id}}
  if (draft) {
    transaction.patch(draft._id, (patch) => patch.ifRevisionId(draft._rev).set(fields))
  } else {
    transaction.create({_id: 'drafts.' + id, _type: 'article', ...fields})
  }
}

await transaction.commit({visibility: 'sync'})
console.log('Saved three personal Thought Leadership drafts.')
