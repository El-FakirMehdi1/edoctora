import { useSearchParams } from 'react-router-dom'
import Layout from '@/components/layout/Layout'
import CalendarFeed from '@/components/DoctoralCalendar'

export default function Calendrier() {
  const [params] = useSearchParams()
  const day = params.get('date') ?? ''
  const valid =
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  return (
    <Layout>
      <div className="doctoral-dates">
        <CalendarFeed campus initial={valid ? day : undefined} key={day} />
      </div>
    </Layout>
  )
}
