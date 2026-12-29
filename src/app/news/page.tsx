import type { Metadata } from 'next'
import PageHeader  from '@/components/PageHeader'
import NewsContent from '@/components/news/NewsContent'

export const metadata: Metadata = {
  title: 'News — Nazarian Capital',
  description: 'Interviews, podcasts, and press featuring Benjamin Nazarian, founder of Nazarian Capital.',
}

export default function NewsPage() {
  return (
    <>
      <PageHeader
        eyebrow="News"
        headline="In the News"
        subheadline="Interviews, podcasts, and press featuring Benjamin Nazarian."
      />
      <NewsContent />
    </>
  )
}
