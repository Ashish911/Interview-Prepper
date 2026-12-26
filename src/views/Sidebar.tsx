import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { modulePlaces, sectionPlaces } from '../catalogue/places'
import type { Module, Section, TopicPlace } from '../catalogue/types'
import { useProgress } from '../progress/ProgressContext'
import type { OpenPage, TopicOnPage } from '../routing/openPage'
import { modulePath, roomPath, sectionPath, stepPath } from '../routing/paths'
import { Link } from '../routing/Link'
import { plural, twoDigits } from './format'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { ModuleBankLink } from './ModuleBankLink'
import { enter, leave } from './motion'

interface SidebarProps {
  /** The page on screen, inside one of a Section's pages. */
  readonly openPage: OpenPage & { readonly section: Section }
  /** The other technical Section, which the heading offers a way across to, as in docs/Design. */
  readonly other: Section | null
}

export function Sidebar({ openPage, other }: SidebarProps) {
  const { section } = openPage
  const progress = useProgress()
  // Only the Module the open page sits in starts unfolded; the learner can
  // fold any Module either way for this visit.
  const [folded, setFolded] = useState<ReadonlyMap<string, boolean>>(() => new Map())
  const isOpen = (module: Module) => folded.get(module.id) ?? module.id === openPage.module?.id
  const toggle = (module: Module) =>
    setFolded((was) => new Map(was).set(module.id, !isOpen(module)))

  const topicLink = (place: TopicPlace) => (
    <TopicLink
      place={place}
      openAs={openPage.topic(place.topic)}
      isComplete={progress.topic(place.topic).complete}
    />
  )

  // The open Topic or Module is scrolled into the sidebar's view, as in docs/Design.
  const nav = useRef<HTMLElement>(null)
  const here = openPage.module?.id
  useEffect(() => {
    const current = nav.current?.querySelector('[aria-current]')
    current?.scrollIntoView?.({ block: 'nearest' })
  }, [here])

  return (
    <nav className="sidebar" aria-label="Topics" ref={nav}>
      <div className="sidebar__head">
        <Link className="sidebar__section" to={sectionPath(section)}>
          {section.title}
        </Link>
        {other && (
          <Link className="sidebar__other" to={sectionPath(other)}>
            {other.title}
          </Link>
        )}
      </div>
      {section.kind === 'technical' ? (
        <ol className="sidebar__modules">
          {section.modules.map((module, i) => {
            const { done, total } = progress.completed(module)
            const open = isOpen(module)
            const bodyId = `sidebar-module-${module.id}`
            return (
              <li key={module.id} className="sidebar__module" data-here={module.id === openPage.module?.id}>
                <h2 className="sidebar__module-title">
                  <Link
                    className="sidebar__module-link"
                    to={modulePath(section, module)}
                    aria-current={openPage.isModulePage(module) ? 'page' : undefined}
                    aria-label={`${module.title}, ${done} of ${total} Topics completed`}
                  >
                    <span className="sidebar__index" aria-hidden="true">{twoDigits(i + 1)}</span>
                    <span className="sidebar__module-name">{module.title}</span>
                    <span className="sidebar__count">
                      {done}/{total}
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="sidebar__module-toggle"
                    aria-expanded={open}
                    aria-controls={bodyId}
                    aria-label={`${module.title} Topics`}
                    onClick={() => toggle(module)}
                  >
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
        <>
          {section.room && <RoomLinks section={section} at={openPage.room} />}
          {groupedPlaces(section).map(([heading, places]) => (
            <div key={heading} className="sidebar__group">
              {heading && <h2 className="sidebar__group-title">{heading}</h2>}
              <ul className="sidebar__topics sidebar__topics--flat">
                {places.map((place) => (
                  <li key={place.topic.id}>{topicLink(place)}</li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
      <div className="sidebar__footer">
        <SectionProgress section={section} />
        <ResetProgress />
      </div>
    </nav>
  )
}

/** A Behavioural Section's Topics under their headings, in order; Topics with none come first. */
function groupedPlaces(section: Section): [string, TopicPlace[]][] {
  const groups: [string, TopicPlace[]][] = []
  for (const place of sectionPlaces(section)) {
    const heading = (place.topic.kind === 'behavioural' && place.topic.group) || ''
    const group = groups.find(([h]) => h === heading)
    if (group) group[1].push(place)
    else groups.push([heading, [place]])
  }
  return groups
}

/** The Practice Room's own pages: practising, the ways to answer, and your Stories (docs/Design). */
function RoomLinks({ section, at }: { section: Section; at: string | null }) {
  const pages: [string, string, boolean][] = [
    ['Practise', '', at === '' || at === 'review' || at === 'interview'],
    ['Ways to answer', 'methods', at?.startsWith('methods') ?? false],
    ['My stories', 'stories', at?.startsWith('stories') ?? false],
  ]
  return (
    <ul className="sidebar__topics sidebar__topics--flat sidebar__room">
      {pages.map(([label, page, here]) => (
        <li key={label}>
          <Link className="sidebar__topic" to={roomPath(section, page)} aria-current={here ? 'page' : undefined}>
            <Icon name={page === 'stories' ? 'user' : page === 'methods' ? 'grid' : 'arrow-right'} />
            <span>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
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
  // A room question goes by its short name, as in the design's room.
  const name = topic.kind === 'behavioural' && topic.room ? topic.room.n : topic.title
  return (
    <Link
      className="sidebar__topic"
      to={stepPath(place, 1)}
      aria-current={openAs ? ariaCurrent[openAs] : undefined}
      aria-label={isComplete ? `${name} (completed)` : undefined}
      data-complete={isComplete}
    >
      <Icon name={isComplete ? 'circle-check' : 'file'} />
      <span>{name}</span>
    </Link>
  )
}

function SectionProgress({ section }: { section: Section }) {
  const { done, total } = useProgress().completed(section)
  return (
    <div className="sidebar__progress">
      <p className="sidebar__progress-text">
        {done} of {plural(total, 'Topic')} completed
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
