import { MotionConfig, motion } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { hasTopicBank, nextTopic } from '../catalogue/places'
import { moduleBankItems, topicBankItems } from '../catalogue/questionBanks'
import type { Catalogue, Story, Topic, TopicPlace } from '../catalogue/types'
import { visibleCatalogue } from '../catalogue/visible'
import { ProgressProvider } from '../progress/ProgressContext'
import { useHashPath } from '../routing/hashRoute'
import { Link } from '../routing/Link'
import { openPageOf } from '../routing/openPage'
import { modulePath, sectionPath, stepPath } from '../routing/paths'
import { resolveRoute, type View } from '../routing/resolveRoute'
import { Layout } from '../views/Layout'
import { enter } from '../views/motion'
import { ModuleView } from '../views/ModuleView'
import { NotFound } from '../views/NotFound'
import { QuestionBank } from '../views/QuestionBank'
import { SectionPicker } from '../views/SectionPicker'
import { SectionView } from '../views/SectionView'
import { StepPlayer } from '../views/StepPlayer'
import { TopicStrip } from '../views/TopicStrip'

export interface AppProps {
  /** All content. Components never import content directly. */
  readonly catalogue: Catalogue
  /** False on the deployed site: Behavioural is local-only (ADR-0002). */
  readonly showBehavioural: boolean
}

export function App({ catalogue, showBehavioural }: AppProps) {
  const visible = useMemo(
    () => visibleCatalogue(catalogue, showBehavioural),
    [catalogue, showBehavioural],
  )
  const path = useHashPath()
  const view = resolveRoute(visible, path)
  const key = viewKey(view, path)

  // A new page starts at the top; moving between Steps of a Topic doesn't.
  useEffect(() => {
    document.documentElement.scrollTo?.({ top: 0 })
  }, [key])

  return (
    // Motion follows the system's reduced-motion setting everywhere.
    <MotionConfig reducedMotion="user">
      <ProgressProvider>
        <Layout openPage={openPageOf(view)} path={path}>
          {/* Each new page rises in; Steps of one Topic share the page and animate within it. */}
          <motion.div key={key} className="view" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={enter}>
            <ViewContent view={view} catalogue={visible} />
          </motion.div>
        </Layout>
      </ProgressProvider>
    </MotionConfig>
  )
}

function ViewContent({ view, catalogue }: { view: View; catalogue: Catalogue }) {
  switch (view.kind) {
    case 'picker':
      return <SectionPicker catalogue={catalogue} />
    case 'section':
      return <SectionView section={view.section} />
    case 'module':
      return <ModuleView section={view.section} module={view.module} />
    case 'step':
      return (
        <StepPlayer
          place={view.place}
          index={view.index}
          stories={storiesFor(view.place.topic, catalogue)}
        />
      )
    case 'topic-bank': {
      const { place } = view
      if (place.topic.kind !== 'technical') return null
      return (
        <QuestionBank
          title={place.topic.title}
          breadcrumb={
            <>
              <Link to={sectionPath(place.section)}>{place.section.title}</Link>
              {place.module && place.section.kind === 'technical' && (
                <>
                  {' / '}
                  <Link to={modulePath(place.section, place.module)}>{place.module.title}</Link>
                </>
              )}
            </>
          }
          items={topicBankItems({ ...place, topic: place.topic })}
          footer={<TopicStrip place={place} current="bank" />}
          onward={topicBankOnward(place)}
        />
      )
    }
    case 'module-bank':
      return (
        <QuestionBank
          title={view.module.title}
          breadcrumb={
            <>
              <Link to={sectionPath(view.section)}>{view.section.title}</Link>
              {' / '}
              <Link to={modulePath(view.section, view.module)}>{view.module.title}</Link>
              {' / Module Question Bank'}
            </>
          }
          items={moduleBankItems(view.section, view.module)}
          onward={view.module.topicBanks ? { to: modulePath(view.section, view.module), label: `Back to ${view.module.title}` } : undefined}
        />
      )
    case 'not-found':
      return <NotFound section={view.section} />
    default:
      return null
  }
}

/**
 * Steps of one Topic share a key, so the player (and its visual) stays mounted
 * and can animate between Steps; anything else starts fresh.
 */
function viewKey(view: View, path: string) {
  return view.kind === 'step' ? `step:${view.place.section.id}:${view.place.topic.id}` : path
}

/** In a Module with Topic banks, a Topic's bank leads on to the next Topic, or back to the Module. */
function topicBankOnward(place: TopicPlace) {
  const { section, module } = place
  if (!module || !hasTopicBank(place)) return undefined
  const next = nextTopic(place)
  return next
    ? { to: stepPath({ section, module, topic: next }, 1), label: `Next: ${next.title}` }
    : { to: modulePath(section, module), label: `Back to ${module.title}` }
}

/** A Behavioural Topic's Stories, in the order it lists them. */
function storiesFor(topic: Topic, catalogue: Catalogue): Story[] {
  if (topic.kind !== 'behavioural') return []
  return topic.storyIds.flatMap((id) => catalogue.stories.filter((story) => story.id === id))
}
