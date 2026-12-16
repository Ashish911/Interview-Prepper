import { useState } from 'react'
import type { Section, Topic, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import {
  sectionPath,
  stepPath,
  topicBankPath,
} from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { ModuleBankLink } from './ModuleBankLink'

interface SidebarProps {
  readonly section: Section
  /** The Topic the learner is on, if any. */
  readonly currentTopicId?: string
  /** The path of the Question Bank being shown, if any. */
  readonly currentBank?: string
}

export function Sidebar({ section, currentTopicId, currentBank }: SidebarProps) {
  const progress = useProgress()

  const topicLink = (place: TopicPlace) => (
    <TopicLink
      place={place}
      isCurrent={currentTopicId === place.topic.id}
      onItsBank={currentBank === topicBankPath(place)}
      isComplete={progress.isTopicComplete(place.topic)}
    />
  )
  const bankLink = (place: TopicPlace) =>
    place.topic.kind === 'technical' &&
    place.topic.questions.length > 0 && (
      <Link
        className="sidebar__bank"
        to={topicBankPath(place)}
        aria-label={`${place.topic.title}: Question Bank`}
        aria-current={currentBank === topicBankPath(place) ? 'page' : undefined}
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
            const done = module.topics.filter((t) => progress.isTopicComplete(t)).length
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
                  {module.topics.map((topic) => (
                    <li key={topic.id}>
                      {topicLink({ section, module, topic })}
                      {bankLink({ section, module, topic })}
                    </li>
                  ))}
                </ul>
                <ModuleBankLink
                  section={section}
                  module={module}
                  className="sidebar__module-bank"
                  currentBank={currentBank}
                />
              </li>
            )
          })}
        </ol>
      ) : (
        <ul className="sidebar__topics sidebar__topics--flat">
          {section.topics.map((topic) => (
            <li key={topic.id}>{topicLink({ section, module: null, topic })}</li>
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
  readonly isCurrent: boolean
  /** On the Topic's Question Bank, the Topic is where you are but not the page. */
  readonly onItsBank: boolean
  readonly isComplete: boolean
}

function TopicLink({ place, isCurrent, onItsBank, isComplete }: TopicLinkProps) {
  const topic: Topic = place.topic
  return (
    <Link
      className="sidebar__topic"
      to={stepPath(place, 1)}
      aria-current={isCurrent ? (onItsBank ? 'true' : 'page') : undefined}
      aria-label={isComplete ? `${topic.title} (completed)` : undefined}
      data-complete={isComplete}
    >
      <Icon name={isComplete ? 'circle-check' : 'file'} />
      <span>{topic.title}</span>
    </Link>
  )
}

function SectionProgress({ section }: { section: Section }) {
  const progress = useProgress()
  const topics: readonly Topic[] =
    section.kind === 'technical' ? section.modules.flatMap((m) => m.topics) : section.topics
  const done = topics.filter((t) => progress.isTopicComplete(t)).length
  return (
    <div className="sidebar__progress">
      <p className="sidebar__progress-text">
        {done} of {topics.length} {topics.length === 1 ? 'Topic' : 'Topics'} completed
      </p>
      <div className="meter" aria-hidden="true">
        <span className="meter__fill" style={{ width: `${(done / topics.length) * 100}%` }} />
      </div>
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
