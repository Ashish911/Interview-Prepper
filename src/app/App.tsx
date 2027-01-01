import { MotionConfig } from 'motion/react'
import { useEffect, useMemo } from 'react'
import { moduleBankItems, topicBankItems } from '../catalogue/questionBanks'
import type { Catalogue, Story, Topic } from '../catalogue/types'
import { visibleCatalogue } from '../catalogue/visible'
import { ProgressProvider } from '../progress/ProgressContext'
import { navigate, useHashPath } from '../routing/hashRoute'
import { afterTopicBank } from '../routing/onward'
import { openPageOf } from '../routing/openPage'
import { modulePath, roomPath } from '../routing/paths'
import { resolveRoute, type View } from '../routing/resolveRoute'
import { ErrorBoundary } from '../views/ErrorBoundary'
import { Layout } from '../views/Layout'
import { ModuleView } from '../views/ModuleView'
import { NotFound, PageFailed } from '../views/NotFound'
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
  const openPage = openPageOf(view)
  const key = viewKey(view, path)

  // A new page starts at the top; moving between Steps of a Topic doesn't.
  useEffect(() => {
    document.documentElement.scrollTo?.({ top: 0 })
  }, [key])

  return (
    // Motion follows the system's reduced-motion setting everywhere.
    <MotionConfig reducedMotion="user">
      <ProgressProvider>
        <Layout openPage={openPage} sections={visible.sections} path={path}>
          {/* A new page replaces the last one at once, as in docs/Design; Steps of one Topic share the page. */}
          <div key={key} className="view">
            <ErrorBoundary resetKey={path} fallback={<PageFailed section={openPage.section} />}>
              <ViewContent view={view} catalogue={visible} />
            </ErrorBoundary>
          </div>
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
          breadcrumb={place}
          items={topicBankItems({ ...place, topic: place.topic })}
          footer={<TopicStrip place={place} current="bank" />}
          onward={afterTopicBank(place)}
        />
      )
    }
    case 'room': {
      const { section, at } = view
      const Room = section.room
      return Room ? <Room section={section} stories={catalogue.stories} at={at} onMove={(to, corrected) => navigate(roomPath(section, to), { replace: corrected })} /> : null
    }
    case 'module-bank':
      return (
        <QuestionBank
          title={view.module.title}
          breadcrumb={{ section: view.section, module: view.module, trail: 'Module Question Bank' }}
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
  if (view.kind === 'step') return `step:${view.place.section.id}:${view.place.topic.id}`
  // The Practice Room moves between its own parts itself, keeping its recordings.
  if (view.kind === 'room') return `room:${view.section.id}`
  return path
}

/** A Behavioural Topic's Stories, in the order it lists them. */
function storiesFor(topic: Topic, catalogue: Catalogue): Story[] {
  if (topic.kind !== 'behavioural') return []
  return topic.storyIds.flatMap((id) => catalogue.stories.filter((story) => story.id === id))
}
