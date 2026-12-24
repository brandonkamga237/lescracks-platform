import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2 } from '@/components/icons';

import SEO from '@/components/common/SEO';
import { GitHubIcon } from '@/components/icons/BrandIcons';
import AuthSplit from '@/components/site/AuthSplit';
import InsideNow from '@/components/site/InsideNow';
import { Button } from '@/components/ui/button';
import { Notice, PasswordField, TextField } from '@/components/ui/field';
import { useSession } from '@/hooks/useSession';
import { signupContext } from '@/lib/arrival';
import { api } from '@/services/api';
import { safeReturnPath } from '@/services/auth';
import { cn } from '@/lib/utils';
import { ApiError } from '@/services/http';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#EA4335" d="M12 5.04c1.62 0 3.06.56 4.2 1.64l3.12-3.12C17.46 1.8 14.96.72 12 .72 7.44.72 3.58 3.34 1.76 7.28l3.64 2.82C6.24 7.22 8.86 5.04 12 5.04Z" />
      <path fill="#4285F4" d="M23.28 12.26c0-.8-.07-1.55-.2-2.26H12v4.5h6.34c-.29 1.48-1.14 2.73-2.4 3.58l3.62 2.8c2.1-1.94 3.72-4.8 3.72-8.62Z" />
      <path fill="#FBBC05" d="M5.42 14.36A7.2 7.2 0 0 1 5.04 12c0-.82.14-1.62.38-2.36L1.78 6.82A11.28 11.28 0 0 0 .72 12c0 1.82.44 3.54 1.06 5.18l3.64-2.82Z" />
      <path fill="#34A853" d="M12 23.28c2.96 0 5.46-.98 7.28-2.66l-3.62-2.8c-1 .68-2.28 1.08-3.66 1.08-3.14 0-5.76-2.18-6.6-5.06l-3.64 2.82c1.82 3.94 5.68 6.62 10.24 6.62Z" />
    </svg>
  );
}

export function ResetPasswordPage() {
  const location = useLocation();
  const token = new URLSearchParams(location.search).get('token');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!token) return;
    if (password !== confirmation) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setBusy(true);
    try {
      await api.resetPassword(token, password);
      setPassword('');
      setConfirmation('');
      setDone(true);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Impossible de joindre le serveur. Réessaie dans un instant.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthSplit title="Nouveau mot de passe." lead="Choisis-le bien, il te rouvre ton compte.">
      <SEO title="Nouveau mot de passe" description="Choisis un nouveau mot de passe pour ton compte LesCracks." url="/reinitialiser" />
      {done && <Notice tone="info">Ton mot de passe a été mis à jour. Tu peux maintenant te connecter.</Notice>}
      {!done && !token && <Notice tone="error">Ce lien est incomplet. Retourne à la connexion pour demander un nouveau lien.</Notice>}
      {!done && token && (
        <form onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy} className="space-y-5">
            <legend className="sr-only">Nouveau mot de passe</legend>
            <PasswordField id="reset-password" label="Nouveau mot de passe" help="Au moins 10 caractères." autoComplete="new-password" required minLength={10} value={password} onChange={(event) => setPassword(event.target.value)} />
            <PasswordField id="reset-confirmation" label="Confirme ton mot de passe" autoComplete="new-password" required minLength={10} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
            {error && <Notice tone="error">{error}</Notice>}
            <Button type="submit" size="lg" className="w-full font-semibold">{busy ? <><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />Enregistrement…</> : 'Enregistrer mon mot de passe'}</Button>
          </fieldset>
        </form>
      )}
      <p className="mt-8 text-center text-sm"><Link to="/connexion" replace className="font-medium text-gold-ink underline-offset-4 hover:underline">Revenir à la connexion</Link></p>
    </AuthSplit>
  );
}

const PASSWORD_LENGTH = 10;

interface AuthPageProps {
  mode: 'login' | 'register';
}

export default function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, createAccount, socialSignIn, isSignedIn, isLoading, isAdmin, error: sessionError } = useSession();
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [busy, setBusy] = useState<'submit' | 'forgot' | 'google' | 'github' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [newsletter, setNewsletter] = useState(false);
  const state = location.state as { from?: string; expired?: boolean } | null;
  const returnTo = safeReturnPath(new URLSearchParams(location.search).get('retour') ?? state?.from);
  // Whoever runs the back office goes there, unless they were stopped on one of its pages.
  const landing = (admin: boolean) => (admin && !/^\/admin(?:\/|$)/.test(returnTo) ? '/admin' : returnTo);
  const registering = mode === 'register';

  function report(cause: unknown) {
    setError(cause instanceof Error && !(cause instanceof TypeError) ? cause.message : 'Impossible de joindre le serveur. Réessaie dans un instant.');
    setFields(cause instanceof ApiError ? cause.fields ?? {} : {});
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy('submit');
    setError('');
    setNotice('');
    setFields({});
    try {
      let admin = false;
      if (registering) {
        // Signed in straight away: the welcome questions come next, and confirming the
        // address is asked by a banner instead of blocking the way in.
        await createAccount({ ...form, email: form.email.trim(), firstName: form.firstName.trim(), lastName: form.lastName.trim(), newsletter, context: signupContext() });
      } else {
        admin = await login(form.email.trim(), form.password);
      }
      navigate(landing(admin), { replace: true });
    } catch (cause) {
      report(cause);
    } finally {
      setBusy(null);
    }
  }

  async function forgot() {
    const emailInput = document.getElementById('auth-email') as HTMLInputElement | null;
    if (!emailInput?.reportValidity()) return;
    setBusy('forgot');
    setError('');
    setNotice('');
    try {
      await api.forgotPassword(form.email.trim());
      setNotice('Si un compte correspond à cette adresse, tu recevras un lien de réinitialisation. Pense à vérifier tes indésirables.');
    } catch (cause) {
      report(cause);
    } finally {
      setBusy(null);
    }
  }

  async function social(provider: 'google' | 'github') {
    setBusy(provider);
    setError('');
    try {
      await socialSignIn(provider, returnTo);
    } catch (cause) {
      report(cause);
      setBusy(null);
    }
  }

  if (!isLoading && isSignedIn && !sessionError && !busy) return <Navigate to={landing(isAdmin)} replace />;

  const query = `?retour=${encodeURIComponent(returnTo)}`;
  const long = form.password.length >= PASSWORD_LENGTH;

  return (
    <AuthSplit
      title={registering ? 'Installe-toi.' : 'Te revoilà.'}
      lead={registering ? 'Un compte pour réserver ta place aux rendez-vous, passer les examens et garder tes attestations.' : 'Tes rendez-vous, tes examens et tes attestations sont là où tu les as laissés.'}
      aside={<InsideNow />}
    >
      <SEO title={registering ? 'Créer ton compte' : 'Connexion'} description="Retrouve ton espace LesCracks et continue à apprendre la tech." url={registering ? '/inscription' : '/connexion'} />

      <nav aria-label="Connexion ou inscription" className="mb-7 grid grid-cols-2 rounded-card bg-tint/[0.06] p-1">
        {([['login', '/connexion', 'Se connecter'], ['register', '/inscription', 'Créer un compte']] as const).map(([key, to, label]) => (
          <Link key={key} to={`${to}${query}`} replace aria-current={mode === key ? 'page' : undefined}
            className={cn('flex min-h-11 items-center justify-center rounded-control text-[15px] font-medium transition-colors', mode === key ? 'bg-t1 text-page' : 'text-t3 hover:text-t1')}>{label}</Link>
        ))}
      </nav>

      {state?.expired && <Notice tone="info" className="mb-6">Connecte-toi pour accéder à cette page. Si ta session a expiré, tu reprendras là où tu en étais.</Notice>}
      {sessionError && <Notice tone="error" className="mb-6">{sessionError.message}</Notice>}

      <div className="grid grid-cols-2 gap-3">
        <Button type="button" size="lg" variant="secondary" disabled={Boolean(busy) || isLoading} onClick={() => void social('google')} aria-label="Continuer avec Google" className="px-4 text-[15px]"><GoogleIcon />{busy === 'google' ? 'Redirection…' : 'Google'}</Button>
        <Button type="button" size="lg" variant="secondary" disabled={Boolean(busy) || isLoading} onClick={() => void social('github')} aria-label="Continuer avec GitHub" className="px-4 text-[15px]"><GitHubIcon className="h-4 w-4" />{busy === 'github' ? 'Redirection…' : 'GitHub'}</Button>
      </div>
      <p className="my-6 text-center text-sm text-t4">ou avec ton adresse email</p>

      <form onSubmit={submit} aria-busy={Boolean(busy)}>
        <fieldset disabled={Boolean(busy)} className="space-y-5">
          <legend className="sr-only">Tes identifiants</legend>
          {registering && (
            <div className="grid grid-cols-2 gap-3">
              <TextField id="auth-firstName" label="Prénom" autoComplete="given-name" required value={form.firstName} error={fields.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} />
              <TextField id="auth-lastName" label="Nom" autoComplete="family-name" required value={form.lastName} error={fields.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} />
            </div>
          )}
          <TextField id="auth-email" label="Adresse email" type="email" autoComplete="email" required value={form.email} error={fields.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <PasswordField id="auth-password" label="Mot de passe" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? PASSWORD_LENGTH : undefined} value={form.password} error={fields.password}
            help={!registering ? undefined : long ? 'C’est bon, il est assez long.' : `Au moins ${PASSWORD_LENGTH} caractères${form.password ? `, encore ${PASSWORD_LENGTH - form.password.length}` : ''}.`}
            aside={registering ? undefined : <button type="button" onClick={() => void forgot()} className="min-h-10 text-sm text-t3 underline-offset-4 transition-colors hover:text-gold-ink hover:underline">{busy === 'forgot' ? 'Envoi du lien…' : 'Mot de passe oublié ?'}</button>}
            onChange={(event) => setForm({ ...form, password: event.target.value })} />
          {registering && (
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-t3">
              <input type="checkbox" checked={newsletter} onChange={(event) => setNewsletter(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-gold-400" />
              <span>M’envoyer les nouveaux articles et les prochains ateliers par email. Je peux arrêter quand je veux.</span>
            </label>
          )}
          {error && <Notice tone="error">{error}</Notice>}
          {notice && <Notice tone="info">{notice}</Notice>}
          <Button type="submit" size="lg" className="w-full font-semibold">
            {busy === 'submit'
              ? <><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />{registering ? 'Création de ton compte…' : 'Connexion en cours…'}</>
              : <>{registering ? 'Créer mon compte' : 'Me connecter'}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></>}
          </Button>
        </fieldset>
      </form>
      <p className="mt-6 text-center text-sm text-t4">Pour lire, pas besoin de compte. <Link to="/blog" className="font-medium text-t2 underline-offset-4 hover:text-t1 hover:underline">Va sur le blog</Link></p>

      {(busy === 'google' || busy === 'github') && (
        <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-page/95">
          <Loader2 className="h-10 w-10 animate-spin text-gold-ink motion-reduce:animate-none" aria-hidden="true" />
          <div className="text-center">
            <p className="text-2xl font-semibold tracking-tight">On prépare ton espace.</p>
            <p className="mt-2 text-sm text-t3">Connexion {busy === 'google' ? 'Google' : 'GitHub'} en cours…</p>
          </div>
        </div>
      )}
    </AuthSplit>
  );
}
