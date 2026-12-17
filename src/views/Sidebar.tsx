import { useState } from 'react'
import { modulePlaces, sectionPlaces } from '../catalogue/places'
import type { Section, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import type { OpenPage } from '../routing/openPage'
import { sectionPath, stepPath, topicBankPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { ModuleBankLink } from './ModuleBankLink'

interface SidebarProps {
  readonly section: Section
  readonly openPage: OpenPage
}

export function Sidebar({ section, openPage }: SidebarProps) {
  const progress = useProgress()

  const topicLink = (place: TopicPlace) => (
    <TopicLink
      place={place}
      openAs={openPage.topic(place.topic)}
      isComplete={progress.topic(place.topic).complete}
    />
  )
  const bankLink = (place: TopicPlace) =>
    place.topic.kind === 'technical' &&
    place.topic.questions.length > 0 && (
      <Link
        className="sidebar__bank"
        to={topicBankPath(place)}
        aria-label={`${place.topic.title}: Question Bank`}
        aria-current={openPage.topic(place.topic) === 'bank' ? 'page' : undefined}
      >
        <Icon name="list-checks" />
        Question Bank
      </Link>
    )

  return (
    <nav className="sidebar" aria-label="Topics">
      <Link className="sidebar__eyebrow" to={sectionPath(section)}>
        <Icon name="folder" />
        <span>{section.title}</span>
      </Link>
      {section.kind === 'technical' ? (
        <ol className="sidebar__modules">
          {section.modules.map((module, i) => {
            const done = progress.completed(module.topics)
            return (
              <li key={module.id} className="sidebar__module">
                <h2 className="sidebar__module-title">
                  <span className="sidebar__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}.</span>
                  <span className="sidebar__module-name">{module.title}</span>
                  <span className="sidebar__count">
                    <span aria-hidden="true">
                      {done}/{module.topics.length}
                    </span>
                    <span className="visually-hidden">
                      {done}/{module.topics.length} Topics completed
                    </span>
                  </span>
                </h2>
                <ul className="sidebar__topics">
                  {modulePlaces(section, module).map((place) => (
                    <li key={place.topic.id}>
                      {topicLink(place)}
                      {bankLink(place)}
                    </li>
                  ))}
                </ul>
                <ModuleBankLink
                  section={section}
                  module={module}
                  className="sidebar__module-bank"
                  isOpen={openPage.isModuleBank(module)}
                />
              </li>
            )
          })}
        </ol>
      ) : (
        <ul className="sidebar__topics sidebar__topics--flat">
          {sectionPlaces(section).map((place) => (
            <li key={place.topic.id}>{topicLink(place)}</li>
          ))}
        </ul>
      )}
      <div className="sidebar__footer">
        <SectionProgress section={section} />
        <ResetProgress />
      </div>
    </nav>
  )
}

interface TopicLinkProps {
  readonly place: TopicPlace
  /** On the Topic's Question Bank, the Topic is where you are but not the page. */
  readonly openAs: 'steps' | 'bank' | null
  readonly isComplete: boolean
}

const ariaCurrent = { steps: 'page', bank: 'true' } as const

function TopicLink({ place, openAs, isComplete }: TopicLinkProps) {
  const { topic } = place
  return (
    <Link
      className="sidebar__topic"
      to={stepPath(place, 1)}
      aria-current={openAs ? ariaCurrent[openAs] : undefined}
      aria-label={isComplete ? `${topic.title} (completed)` : undefined}
      data-complete={isComplete}
    >
      <Icon name={isComplete ? 'circle-check' : 'file'} />
      <span>{topic.title}</span>
    </Link>
  )
}

function SectionProgress({ section }: { section: Section }) {
  const topics = sectionPlaces(section).map((place) => place.topic)
  const done = useProgress().completed(topics)
  return (
    <div className="sidebar__progress">
      <p className="sidebar__progress-text">
        {done} of {topics.length} {topics.length === 1 ? 'Topic' : 'Topics'} completed
      </p>
      <Meter value={done} total={topics.length} />
    </div>
  )
}

/** Clearing progress can't be undone, so it asks first. */
function ResetProgress() {
  const { reset } = useProgress()
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <button type="button" className="text-button" onClick={() => setConfirming(true)}>
        <Icon name="rotate" />
        Reset progress
      </button>
    )
  }
  return (
    <div className="sidebar__confirm" role="group" aria-label="Reset progress">
      <p>Clear every Step reached and every Question result?</p>
      <div className="button-row">
        <button
          type="button"
          className="pop-button pop-button--danger pop-button--small"
          onClick={() => {
            reset()
            setConfirming(false)
          }}
        >
          Yes, reset
        </button>
        <button
          type="button"
          className="pop-button pop-button--small"
          onClick={() => setConfirming(false)}
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
