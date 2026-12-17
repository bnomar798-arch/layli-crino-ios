import { LOCALES, localeLabel, useI18n } from '../i18n'
import { isNativeApp } from '../native'
import { Icon } from '../ui/Icon'
// بلاصة إعلان فالصفحة العامة: Google كيراجع الصفحات المفتوحة، ماشي اللي ورا الدخول
import { AdSlot } from '../ui/AdSlot'

const CONTACT_EMAIL = 'contact@crino.app'

// الصفحة العامة: كتبان غير للزائر اللي ما عندوش جلسة.
// كل النصوص كتجيو من i18n — ما كاين حتى نص مباشر هنا.
export default function Landing({ onLogin, onCreate }: { onLogin: () => void; onCreate: () => void }) {
  const { t, locale, setLocale } = useI18n()

  const features = [
    {
      icon: 'calendar',
      title: t('landing.feature.matches.title'),
      body: t('landing.feature.matches.body'),
    },
    {
      icon: 'users',
      title: t('landing.feature.bookings.title'),
      body: t('landing.feature.bookings.body'),
    },
    {
      icon: 'wallet',
      title: t('landing.feature.subs.title'),
      body: t('landing.feature.subs.body'),
    },
    {
      icon: 'bell',
      title: t('landing.feature.notifications.title'),
      body: t('landing.feature.notifications.body'),
    },
  ]

  const audience = [
    t('landing.audience.managers'),
    t('landing.audience.players'),
    t('landing.audience.clubs'),
  ]

  const steps = [
    { title: t('landing.how.one.title'), body: t('landing.how.one.body') },
    { title: t('landing.how.two.title'), body: t('landing.how.two.body') },
    { title: t('landing.how.three.title'), body: t('landing.how.three.body') },
  ]

  // محتوى عمومي كيتقرأ بلا تسجيل دخول (Google AdSense كتراجع المحتوى المشهور)
  const faq = [
    { question: t('landing.faq.q1'), answer: t('landing.faq.a1') },
    { question: t('landing.faq.q2'), answer: t('landing.faq.a2') },
    { question: t('landing.faq.q3'), answer: t('landing.faq.a3') },
    { question: t('landing.faq.q4'), answer: t('landing.faq.a4') },
  ]

  return (
    <div className="landing">
      <div className="landing-glow" />

      <header className="landing-top">
        <div className="landing-brand">
          <span className="brand-mark">
            <span className="brand-ball" />
          </span>
          <span className="landing-brand-name">crino</span>
        </div>

        <div className="landing-top-actions">
          <div className="landing-langs" dir="ltr" role="group" aria-label={t('landing.language')}>
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                className={code === locale ? 'active' : undefined}
                onClick={() => setLocale(code)}
                aria-pressed={code === locale}
                title={localeLabel(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onLogin}>
            {t('auth.tabLogin')}
          </button>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="landing-badge">
            <Icon name="ball" size={15} />
            {t('landing.hero.badge')}
          </span>
          <h1>{t('landing.hero.title')}</h1>
          <p>{t('landing.hero.sub')}</p>
          <div className="landing-hero-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={onCreate}>
              <Icon name="users" size={18} />
              {t('landing.createTeam')}
            </button>
            {isNativeApp() ? null : (
              <a className="btn btn-apk btn-lg" href="/crino-android-v1.0.2.apk" download>
                <Icon name="download" size={18} />
                {t('install.apk')}
              </a>
            )}
            <button type="button" className="btn btn-ghost btn-lg" onClick={onLogin}>
              <Icon name="user" size={18} />
              {t('auth.tabLogin')}
            </button>
            <a className="btn btn-ghost btn-lg" href="/privacy">
              {t('landing.footer.privacy')}
            </a>
          </div>
        </div>

        <div className="landing-visual" aria-hidden="true">
          <div className="landing-pitch">
            <span className="landing-pitch-line" />
            <span className="landing-pitch-circle" />
            <span className="landing-pitch-ball">
              <Icon name="ball" size={26} />
            </span>
          </div>
          <span className="landing-float landing-float-a">
            <Icon name="calendar" size={20} />
          </span>
          <span className="landing-float landing-float-b">
            <Icon name="users" size={20} />
          </span>
          <span className="landing-float landing-float-c">
            <Icon name="wallet" size={20} />
          </span>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-section-head">
          <h2>{t('landing.features.title')}</h2>
          <p>{t('landing.features.sub')}</p>
        </div>
        <div className="landing-features">
          {features.map((feature) => (
            <article className="landing-feature" key={feature.title}>
              <span className="landing-icon">
                <Icon name={feature.icon} size={20} />
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <AdSlot slot="home" />

      <section className="landing-section landing-audience">
        <div className="landing-audience-copy">
          <h2>{t('landing.audience.title')}</h2>
          <p>{t('landing.audience.body')}</p>
        </div>
        <ul className="landing-audience-list">
          {audience.map((item) => (
            <li key={item}>
              <Icon name="check" size={16} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="landing-section">
        <div className="landing-section-head">
          <h2>{t('landing.how.title')}</h2>
        </div>
        <ol className="landing-steps">
          {steps.map((step, index) => (
            <li className="landing-step" key={step.title}>
              <span className="landing-step-num">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section">
        <div className="landing-section-head">
          <h2>{t('landing.faq.title')}</h2>
        </div>
        <div className="landing-faq">
          {faq.map((item) => (
            <article className="landing-faq-item" key={item.question}>
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div>
          <h2>{t('landing.cta.title')}</h2>
          <p>{t('landing.cta.body')}</p>
        </div>
        <div className="landing-cta-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={onCreate}>
            {t('landing.createTeam')}
          </button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={onLogin}>
            {t('auth.tabLogin')}
          </button>
        </div>
      </section>

      <footer className="landing-foot">
        <p>{t('landing.footer.tagline')}</p>
        <nav>
          <a href="/privacy">{t('landing.footer.privacy')}</a>
          <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t('landing.contact.subject'))}`}>
            {t('landing.footer.contact')}
          </a>
        </nav>
      </footer>
    </div>
  )
}
