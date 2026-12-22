const FOCUS_AREAS = [
  {
    title: 'Artificial Intelligence',
    body:  'AI infrastructure, enterprise AI, intelligent agents, and vertical AI applications.',
  },
  {
    title: 'Deep Tech and Physical AI',
    body:  'Robotics, autonomous systems, defense technology, and industrial innovation.',
  },
  {
    title: 'Health and Human Performance',
    body:  'Technologies advancing healthcare, longevity, wellness, and human potential.',
  },
  {
    title: 'Consumer Innovation',
    body:  'Differentiated products, platforms, and brands shaping the future of consumer behavior.',
  },
]

export default function WhereWeInvest() {
  return (
    <section className="border-b border-rule bg-cream">
      <div className="section-wrap py-20">
        <h2 className="eyebrow text-ash mb-4">Where We Invest</h2>
        <span className="gold-rule block mb-10" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FOCUS_AREAS.map(({ title, body }) => (
            <div
              key={title}
              className="bg-white rounded-[4px] border border-rule p-8 hover:border-navy/30 transition-colors duration-200"
            >
              <p className="text-[13px] font-semibold text-charcoal uppercase tracking-[0.08em] mb-3">{title}</p>
              <p className="text-[13px] text-smoke leading-[1.75]">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
