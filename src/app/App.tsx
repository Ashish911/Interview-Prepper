import { useEffect, useMemo } from 'react'
import { moduleBankItems, topicBankItems } from '../catalogue/questionBanks'
import type { Catalogue, Story, Topic } from '../catalogue/types'
import { visibleCatalogue } from '../catalogue/visible'
import { ProgressProvider } from '../progress/ProgressContext'
import { moduleBankPath, topicBankPath } from '../routing/paths'
import { useHashPath } from '../routing/hashRoute'
import { resolveRoute, type View } from '../routing/resolveRoute'
import { Layout } from '../views/Layout'
import { NotFound } from '../views/NotFound'
import { QuestionBank } from '../views/QuestionBank'
import { SectionPicker } from '../views/SectionPicker'
import { SectionView } from '../views/SectionView'
import { StepPlayer } from '../views/StepPlayer'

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
    <ProgressProvider>
      <Layout
        section={sectionOf(view)}
        currentTopicId={topicIdOf(view)}
        currentBank={bankPathOf(view)}
        onPicker={view.kind === 'picker'}
        path={path}
      >
        <ViewContent key={key} view={view} catalogue={visible} />
      </Layout>
    </ProgressProvider>
  )
}

function ViewContent({ view, catalogue }: { view: View; catalogue: Catalogue }) {
  switch (view.kind) {
    case 'picker':
      return <SectionPicker catalogue={catalogue} />
    case 'section':
      return <SectionView section={view.section} />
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
          breadcrumb={crumbs(place.section.title, place.module?.title)}
          items={topicBankItems({ ...place, topic: place.topic })}
        />
      )
    }
    case 'module-bank':
      return (
        <QuestionBank
          title={view.module.title}
          breadcrumb={crumbs(view.section.title, 'Module Question Bank')}
          items={moduleBankItems(view.section, view.module)}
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

/** A Behavioural Topic's Stories, in the order it lists them. */
function storiesFor(topic: Topic, catalogue: Catalogue): Story[] {
  if (topic.kind !== 'behavioural') return []
  return topic.storyIds.flatMap((id) => catalogue.stories.filter((story) => story.id === id))
}

const crumbs = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' / ')

function sectionOf(view: View) {
  switch (view.kind) {
    case 'picker':
      return null
    case 'step':
    case 'topic-bank':
      return view.place.section
    default:
      return view.section
  }
}

function topicIdOf(view: View) {
  return view.kind === 'step' || view.kind === 'topic-bank' ? view.place.topic.id : undefined
}

/** The canonical path of the Question Bank being shown, if any. */
function bankPathOf(view: View) {
  if (view.kind === 'topic-bank') return topicBankPath(view.place)
  if (view.kind === 'module-bank') return moduleBankPath(view.section, view.module)
  return undefined
}
