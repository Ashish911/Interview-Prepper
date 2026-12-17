import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { modulePlaces, sectionPlaces } from '../catalogue/places'
import type { Section, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import type { OpenPage, TopicOnPage } from '../routing/openPage'
import { sectionPath, stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { ModuleBankLink } from './ModuleBankLink'
import { enter, leave } from './motion'

interface SidebarProps {
  /** The page on screen, inside one of a Section's pages. */
  readonly openPage: OpenPage & { readonly section: Section }
}

export function Sidebar({ openPage }: SidebarProps) {
  const { section } = openPage
  const progress = useProgress()
  // Modules the learner has folded away, for this visit.
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set())
  const toggle = (id: string) =>
    setCollapsed((was) => {
      const now = new Set(was)
      if (!now.delete(id)) now.add(id)
      return now
    })

  const topicLink = (place: TopicPlace) => (
    <TopicLink
      place={place}
      openAs={openPage.topic(place.topic)}
      isComplete={progress.topic(place.topic).complete}
    />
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
            const { done, total } = progress.completed(module)
            const open = !collapsed.has(module.id)
            const bodyId = `sidebar-module-${module.id}`
            return (
              <li key={module.id} className="sidebar__module">
                <h2 className="sidebar__module-title">
                  <button
                    type="button"
                    className="sidebar__module-toggle"
                    aria-expanded={open}
                    aria-controls={bodyId}
                    onClick={() => toggle(module.id)}
                  >
                    <span className="sidebar__index" aria-hidden="true">{String(i + 1).padStart(2, '0')}.</span>
                    <span className="sidebar__module-name">{module.title}</span>
                    <span className="sidebar__count">
                      <span aria-hidden="true">
                        {done}/{total}
                      </span>
                      <span className="visually-hidden">
                        {done}/{total} Topics completed
                      </span>
                    </span>
                    <Icon name="chevron-down" className="sidebar__chevron" />
                  </button>
                </h2>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      id={bodyId}
                      className="sidebar__module-body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1, transition: enter }}
                      exit={{ height: 0, opacity: 0, transition: leave }}
                    >
                      <ul className="sidebar__topics">
                        {modulePlaces(section, module).map((place) => (
                          <li key={place.topic.id}>{topicLink(place)}</li>
                        ))}
                      </ul>
                      <ModuleBankLink
                        section={section}
                        module={module}
                        className="sidebar__module-bank"
                        isOpen={openPage.isModuleBank(module)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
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
  /** A Topic's Question Bank is its last stop, so the Topic stays marked there. */
  readonly openAs: TopicOnPage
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
  const { done, total } = useProgress().completed(section)
  return (
    <div className="sidebar__progress">
      <p className="sidebar__progress-text">
        {done} of {total} {total === 1 ? 'Topic' : 'Topics'} completed
      </p>
      <Meter value={done} total={total} />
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
