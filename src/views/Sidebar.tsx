import { useState } from 'react'
import { hasQuestions } from '../catalogue/questionBanks'
import type { Section, Topic, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import {
  moduleBankPath,
  sectionPath,
  stepPath,
  topicBankPath,
} from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'

/** Which Topic (if any) the learner is on. */
export interface SidebarCurrent {
  readonly topicId?: string
}

export function Sidebar({ section, current }: { section: Section; current?: SidebarCurrent }) {
  const progress = useProgress()

  const topicLink = (place: TopicPlace) => (
    <TopicLink
      place={place}
      isCurrent={current?.topicId === place.topic.id}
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
                {hasQuestions(module) && (
                  <Link
                    className="sidebar__module-bank"
                    to={moduleBankPath(section, module)}
                    aria-label={`${module.title}: Module Question Bank`}
                  >
                    <Icon name="list-checks" />
                    Module Question Bank
                  </Link>
                )}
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
      <ResetProgress />
    </nav>
  )
}

interface TopicLinkProps {
  readonly place: TopicPlace
  readonly isCurrent: boolean
  readonly isComplete: boolean
}

function TopicLink({ place, isCurrent, isComplete }: TopicLinkProps) {
  const topic: Topic = place.topic
  return (
    <Link
      className="sidebar__topic"
      to={stepPath(place, 1)}
      aria-current={isCurrent ? 'page' : undefined}
      aria-label={isComplete ? `${topic.title} (completed)` : undefined}
      data-complete={isComplete}
    >
      <Icon name={isComplete ? 'circle-check' : 'file'} />
      <span>{topic.title}</span>
    </Link>
  )
}

/** Clearing progress can't be undone, so it asks first. */
function ResetProgress() {
  const { reset } = useProgress()
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <div className="sidebar__footer">
        <button type="button" className="text-button" onClick={() => setConfirming(true)}>
          <Icon name="rotate" />
          Reset progress
        </button>
      </div>
    )
  }
  return (
    <div className="sidebar__footer sidebar__footer--confirm" role="group" aria-label="Reset progress">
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
