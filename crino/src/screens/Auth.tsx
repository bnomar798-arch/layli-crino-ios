import { useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import { solveSetupChallenge } from '../pow'
import { Button, Field } from '../ui/kit'
import { Icon } from '../ui/Icon'
import { useT } from '../i18n'

export default function Auth({
  needsSetup,
  initialMode = 'login',
  onDone,
}: {
  needsSetup: boolean
  initialMode?: 'login' | 'setup'
  onDone: () => void | Promise<void>
}) {
  const t = useT()
  const [mode, setMode] = useState<'login' | 'setup'>(needsSetup ? 'setup' : initialMode)
  const [name, setName] = useState('')
  const [clubName, setClubName] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [trap, setTrap] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'setup') {
        // تحدي الحساب: السيرفر كيعطي معرّف، والمتصفح كيحلو قبل الطلب
        const challenge = await api.setupChallenge()
        const nonce = await solveSetupChallenge(challenge)
        await api.setup({
          name,
          code: code.toUpperCase(),
          password,
          clubName: clubName.trim() || name,
          trap,
          pow: { id: challenge.id, nonce },
        })
      } else {
        await api.login({ code: code.toUpperCase(), password })
      }
      // ننتظرو تحميل البيانات باش أي مشكل فالجلسة يبان فالتطبيق عوض ما يضيع بصمت
      await onDone()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('auth.serverError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth-glow" />
      <header className="brand">
        <div className="brand-mark">
          <span className="brand-ball" />
        </div>
        <h1>crino</h1>
        <p>{t('auth.tagline')}</p>
      </header>

      <form className="auth-card" onSubmit={submit}>
        <div className="auth-tabs">
          {!needsSetup ? (
            <>
              <button
                type="button"
                className={mode === 'login' ? 'active' : ''}
                onClick={() => setMode('login')}
              >
                {t('auth.tabLogin')}
              </button>
              <button
                type="button"
                className={mode === 'setup' ? 'active' : ''}
                onClick={() => setMode('setup')}
              >
                {t('auth.tabSetup')}
              </button>
            </>
          ) : (
            <span className="setup-hint">
              <Icon name="shield" size={16} /> {t('auth.firstTime')}
            </span>
          )}
        </div>

        {mode === 'setup' ? (
          <>
            <Field label={t('auth.fullName')}>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('auth.namePlaceholder')}
                autoComplete="name"
                required
              />
            </Field>
            <Field label={t('auth.clubName')}>
              <input
                value={clubName}
                onChange={(event) => setClubName(event.target.value)}
                placeholder={t('auth.clubName')}
                maxLength={60}
              />
            </Field>
            {/* خانة مخفية: غير البوت كيعمّرها */}
            <input
              value={trap}
              onChange={(event) => setTrap(event.target.value)}
              className="auth-trap"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <Field label={t('auth.yourCode')} hint={t('auth.codeHint')}>
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                placeholder="ADMIN"
                className="ltr"
                autoCapitalize="characters"
                required
              />
            </Field>
          </>
        ) : (
          <Field label={t('auth.code')}>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder={t('auth.codePlaceholder')}
              className="ltr"
              autoCapitalize="characters"
              autoComplete="username"
              required
            />
          </Field>
        )}

        <Field label={t('auth.password')}>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••"
            autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
            required
          />
        </Field>

        {error ? <div className="form-error">{error}</div> : null}

        <Button type="submit" full size="lg" loading={loading} icon={mode === 'setup' ? 'spark' : undefined}>
          {loading && mode === 'setup'
            ? t('auth.verifying')
            : mode === 'setup'
              ? t('auth.submitSetup')
              : t('auth.submitLogin')}
        </Button>

        <p className="auth-note">{mode === 'setup' ? t('auth.noteSetup') : t('auth.noteLogin')}</p>
      </form>

      <footer className="auth-foot">{t('auth.version')}</footer>
    </div>
  )
}
