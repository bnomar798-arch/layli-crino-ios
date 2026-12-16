import type { Bootstrap } from '../types'
import { relativeTime } from '../api'
import { Empty } from '../ui/kit'
import { AdSlot } from '../ui/AdSlot'
import { Icon } from '../ui/Icon'
import { useT } from '../i18n'

const icons: Record<string, string> = {
  match_new: 'ball',
  match_booked: 'check',
  match_waitlist: 'users',
  match_full: 'users',
  match_promoted: 'spark',
  match_spot: 'ball',
  payment: 'wallet',
  message: 'send',
  role: 'shield',
}

export default function Notifications({ data }: { data: Bootstrap }) {
  const t = useT()
  return (
    <div className="screen">
      <header className="page-head">
        <h1>{t('notices.title')}</h1>
        <p>{t('notices.subtitle')}</p>
      </header>

      <AdSlot slot="notices" />

      <div className="notice-full">
        {data.notifications.map((notice) => (
          <article key={notice.id} className={`notice-item${notice.read ? '' : ' unread'}`}>
            <span className="notice-badge">
              <Icon name={icons[notice.kind] || 'bell'} size={18} />
            </span>
            <div>
              <div className="notice-top">
                <strong>{notice.title}</strong>
                <small>{relativeTime(notice.createdAt)}</small>
              </div>
              {notice.body ? <p>{notice.body}</p> : null}
            </div>
          </article>
        ))}
        {data.notifications.length === 0 ? (
          <Empty icon="bell" title={t('notices.emptyTitle')} body={t('notices.emptyBody')} />
        ) : null}
      </div>
    </div>
  )
}
