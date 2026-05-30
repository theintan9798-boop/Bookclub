import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button, TextButton } from '../components/ui/Button';
import { Card, PageContainer, PageHeader } from '../components/ui/Layout';
import { Alert } from '../components/ui/Feedback';
import { FormStack, Input, Label } from '../components/ui/Form';

type Mode = 'signin' | 'signup' | 'reset';

export default function AuthPage() {
  const { user, signIn, signUp, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user && mode !== 'reset') return <Navigate to={from} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    if (mode === 'reset') {
      const err = await resetPassword(email);
      setSubmitting(false);
      if (err) setError(err);
      else setMessage('Check your email for a password reset link.');
      return;
    }

    const err =
      mode === 'signup'
        ? await signUp(email, password, displayName || 'Reader')
        : await signIn(email, password);

    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    navigate(from);
  }

  const title =
    mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Reset password';

  return (
    <PageContainer narrow>
      <PageHeader
        title={title}
        subtitle={
          mode === 'reset'
            ? 'We will email you a link to choose a new password.'
            : 'Email and password — no social login in v1.'
        }
      />

      <Card>
        <FormStack onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <Label>
              Display name
              <Input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How others see you"
                required
              />
            </Label>
          )}
          <Label>
            Email
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </Label>
          {mode !== 'reset' && (
            <Label>
              Password
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                minLength={6}
                required
              />
            </Label>
          )}

          {error && <Alert variant="error">{error}</Alert>}
          {message && <Alert variant="success">{message}</Alert>}

          <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
            {submitting
              ? 'Please wait…'
              : mode === 'signin'
                ? 'Sign in'
                : mode === 'signup'
                  ? 'Sign up'
                  : 'Send reset link'}
          </Button>
        </FormStack>
      </Card>

      <p className="mt-6 text-center text-sm text-zinc-500">
        {mode === 'signin' && (
          <>
            <TextButton onClick={() => setMode('reset')}>Forgot password?</TextButton>
            <span className="mx-2 text-zinc-300">·</span>
            New here? <TextButton onClick={() => setMode('signup')}>Create an account</TextButton>
          </>
        )}
        {mode === 'signup' && (
          <>
            Already have an account?{' '}
            <TextButton onClick={() => setMode('signin')}>Sign in</TextButton>
          </>
        )}
        {mode === 'reset' && (
          <TextButton onClick={() => setMode('signin')}>Back to sign in</TextButton>
        )}
        <span className="mx-2 text-zinc-300">·</span>
        <Link
          to="/"
          className="font-medium text-brand-700 no-underline transition-all duration-200 ease-in-out hover:text-brand-800 hover:underline"
        >
          Back home
        </Link>
      </p>
    </PageContainer>
  );
}
