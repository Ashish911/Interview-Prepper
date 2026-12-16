import type { Catalogue, Section } from '../catalogue/types'
import { Link } from '../routing/Link'
import { sectionPath } from '../routing/paths'
import { IsoBlock, IsoGrid, type Tone } from '../visuals/iso'
import { Icon } from './Icon'

const ART_TONES: readonly (readonly Tone[])[] = [
  ['blue', 'green', 'violet'],
  ['orange', 'blue', 'green'],
  ['violet', 'rose', 'orange'],
]

/** A few stacked blocks: decorative, so hidden from assistive tech. */
function SectionArt({ index }: { index: number }) {
  const tones = ART_TONES[index % ART_TONES.length]
  return (
    <div className="section-card__art" aria-hidden="true">
      <svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice">
        <IsoGrid width={300} height={120} id={`art-grid-${index}`} />
        <g transform="translate(120 58)">
          <IsoBlock at={[0, 0, 0]} w={70} d={70} h={22} tone="paper" />
          <IsoBlock at={[8, 8, 22]} w={24} d={24} h={26 + index * 4} tone={tones[0]} />
          <IsoBlock at={[38, 8, 22]} w={24} d={24} h={18} tone={tones[1]} />
          <IsoBlock at={[8, 38, 22]} w={24} d={24} h={22} tone={tones[2]} />
        </g>
      </svg>
    </div>
  )
}

function counts(section: Section) {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
  if (section.kind === 'behavioural') return [plural(section.topics.length, 'Topic')]
  const topics = section.modules.reduce((sum, m) => sum + m.topics.length, 0)
  return [plural(section.modules.length, 'Module'), plural(topics, 'Topic')]
}

export function SectionPicker({ catalogue }: { catalogue: Catalogue }) {
  return (
    <div className="page picker">
      <header className="picker__hero">
        <p className="eyebrow">Interactive revision book</p>
        <h1>
          Revise it, <span className="picker__highlight">watch it move</span>, then answer the Questions.
        </h1>
        <p className="page__lede">
          Step-by-step visual Topics for interview prep. Pick a Section to start.
        </p>
      </header>

      <nav aria-label="Sections" className="picker__grid">
        {catalogue.sections.map((section, i) => (
          <Link key={section.id} to={sectionPath(section)} className="section-card">
            <SectionArt index={i} />
            <h2>{section.title}</h2>
            <p>{section.description}</p>
            <span className="section-card__meta">
              {counts(section).map((count) => (
                <span key={count} className="badge badge--soft">
                  {count}
                </span>
              ))}
            </span>
            <span className="section-card__go" aria-hidden="true">
              <Icon name="arrow-right" />
            </span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
