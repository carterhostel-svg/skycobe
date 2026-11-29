import { isRealUser } from '../lib/auth';
import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "motion/react";
import { Eye, EyeOff, ArrowLeft, GraduationCap, Hotel, Loader2 } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { supabase, getAuthRedirectUrl, isSupabaseConfigured } from "../lib/supabase";
import { toast } from "sonner";
import { useAppContext } from "../context/AppContext";

import { GlassButton } from '../components/GlassButton';
// ─── Zod schemas ──────────────────────────────────────────────────────────────
const signInSchema = z.object({
  emailOrUsername: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
});

const signUpSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
  referralCode: z.string().optional(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type SignInData = z.infer<typeof signInSchema>;
type SignUpData = z.infer<typeof signUpSchema>;

// ─── Divider ──────────────────────────────────────────────────────────────────
function CircuitDivider() {
  return (
    <div className="flex items-center justify-center my-5">
      <span className="text-[var(--color-text-secondary)] text-[14px] px-1">or</span>
    </div>
  );
}

// ─── Logo ─────────────────────────────────────────────────────────────────────
function SkyCobeLogo({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex flex-col items-center text-center mb-7">
      <div className="w-16 h-16 rounded-[var(--radius-card)] flex items-center justify-center bg-[var(--color-accent)] text-[var(--color-on-accent)] mb-4">
        <span className="text-[34px] font-bold leading-none tracking-tighter">S</span>
      </div>
      <h1 className="text-[24px] font-bold tracking-[-0.015em] text-[var(--color-text-primary)]">
        Welcome to SKYCOBE
      </h1>
      <p className="text-[15px] text-[var(--color-text-secondary)] mt-1.5">{subtitle}</p>
    </div>
  );
}

// ─── Labelled input (reference pattern: bold label · red asterisk · 48px field) ─
const AuthInput = React.forwardRef<HTMLInputElement, {
  label: string;
  required?: boolean;
  placeholder: string;
  type?: string;
  trailing?: React.ReactNode;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>>(({
  label,
  required = false,
  placeholder,
  type = "text",
  trailing,
  error,
  id,
  ...rest
}, ref) => {
  const inputId = id || `auth-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div className="mb-4 text-left">
      <label htmlFor={inputId} className="sk-label">
        {label}
        {required && <span className="sk-req">*</span>}
      </label>
      <div className="relative">
        <input
          {...rest}
          id={inputId}
          ref={ref}
          type={type}
          placeholder={placeholder}
          aria-invalid={!!error}
          className={`sk-input ${trailing ? 'pr-12' : ''}`}
        />
        {trailing && <span className="absolute right-3 top-1/2 -translate-y-1/2">{trailing}</span>}
      </div>
      {error && <p className="text-[var(--color-error)] text-[13px] mt-1.5">{error}</p>}
    </div>
  );
});

// ─── Primary CTA button ───────────────────────────────────────────────────────
function PrimaryBtn({ children, loading, className = "", ...rest }: { children: React.ReactNode; loading?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <GlassButton
      {...rest}
      disabled={loading || rest.disabled}
      className={`sk-btn sk-btn-block ${className}`}
    >
      {loading ? (
        <Loader2 size={20} className="animate-spin" aria-label="Loading" />
      ) : children}
    </GlassButton>
  );
}

// ─── Show / hide password toggle ──────────────────────────────────────────────
function EyeToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-2)] cursor-pointer"
    >
      {shown ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );
}

// ─── Google button ────────────────────────────────────────────────────────────
function GoogleBtn({ onClick }: { onClick: () => void }) {
  return (
    <GlassButton
      type="button"
      onClick={onClick}
      className="sk-btn sk-btn-block sk-btn-outline"
    >
      <FcGoogle size={22} />
      Continue with Google
    </GlassButton>
  );
}

// ─── Main Auth Page ───────────────────────────────────────────────────────────

export function SignUp() {
  const location = useLocation();
  const [mode, setMode] = useState<"signin" | "signup">(location.pathname === "/signup" ? "signup" : "signin");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const { user, profile, profileLoading, showToast, loginDemoUser } = useAppContext();

  const [searchParams] = useSearchParams();
  const rawRole = searchParams.get('role') || 'student';
  const initialRole = rawRole === 'manager' ? 'manager' : 'student';
  const [selectedSignupRole, setSelectedSignupRole] = useState<'student' | 'manager'>(initialRole);
  const referralCodeFromUrl = searchParams.get('ref') || '';

  useEffect(() => {
    if (user && isRealUser(user) && !profileLoading) {
      const isHost = 
        profile?.role === 'manager' || 
        profile?.role === 'accommodation_owner' || 
        profile?.role === 'property_owner' ||
        user?.user_metadata?.role === 'manager' ||
        user?.user_metadata?.account_type === 'manager' ||
        (user?.id ? ['manager', 'accommodation_owner', 'property_owner'].includes(localStorage.getItem(`skycobe_role_${user.id}`) || '') : false);
      navigate(isHost ? '/manager/dashboard' : '/student/dashboard', { replace: true });
    }
  }, [user, profile, profileLoading, navigate]);

  // Sign-in form
  const signInForm = useForm<SignInData>({
    resolver: zodResolver(signInSchema),
  });

  // Sign-up form
  const signUpForm = useForm<SignUpData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      referralCode: referralCodeFromUrl,
    }
  });

  const friendlyAuthError = (msg?: string) => {
    if (!isSupabaseConfigured) return 'The site is not connected to its database yet (Supabase keys missing).';
    const m = (msg || '').toLowerCase();
    if (m.includes('failed to fetch') || m.includes('network')) return 'Could not reach the server. Check your internet and try again.';
    if (m.includes('invalid login')) return 'Wrong email or password.';
    if (m.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox (and spam) for the link.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Too many emails were requested. Please wait a few minutes and try again.';
    if (m.includes('already registered')) return 'That email already has an account. Try signing in.';
    return msg || 'Something went wrong. Please try again.';
  };

  const forgotPassword = async () => {
    const email = (signInForm.getValues('emailOrUsername') || '').trim();
    if (!email || !email.includes('@')) { toast.error('Type your email above first, then tap "Forgot password?".'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: getAuthRedirectUrl('/reset-password') });
    if (error) toast.error(friendlyAuthError(error.message));
    else toast.success('If that email has an account, a reset link is on its way. Check your inbox and spam.', { duration: 8000 });
  };

  const resendConfirmation = async (email: string) => {
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: getAuthRedirectUrl('/auth/callback') } });
    if (error) toast.error(friendlyAuthError(error.message));
    else toast.success('Confirmation email sent again. Check your inbox and spam.', { duration: 8000 });
  };

  const onSignIn = async (data: SignInData) => {
    if (!isSupabaseConfigured) { toast.error(friendlyAuthError()); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.emailOrUsername.trim(),
        password: data.password || '',
      });
      if (error) {
        if ((error.message || '').toLowerCase().includes('email not confirmed')) {
          toast.error('Please confirm your email first. Check your inbox and spam.', { duration: 8000 });
          await resendConfirmation(data.emailOrUsername);
        } else {
          toast.error(friendlyAuthError(error.message));
        }
        return;
      }
      try { localStorage.removeItem('skycobe_demo_user'); } catch {}
      toast.success("Logged in successfully!");
      navigate('/student/dashboard', { replace: true });
    } catch (err: any) {
      toast.error(friendlyAuthError(err?.message));
    } finally {
      setLoading(false);
    }
  };

  const onSignUp = async (data: SignUpData) => {
    if (!isSupabaseConfigured) { toast.error(friendlyAuthError()); return; }
    setLoading(true);
    try {
      const isHost = selectedSignupRole === 'manager';
      const redirectDashboard = isHost ? '/manager/dashboard' : '/student/dashboard';

      const { error, data: authData } = await supabase.auth.signUp({
        email: data.email.trim(),
        password: data.password,
        options: {
          emailRedirectTo: getAuthRedirectUrl('/auth/callback'),
          data: {
            first_name: data.fullName.split(" ")[0] || "",
            last_name: data.fullName.split(" ").slice(1).join(" ") || "",
            full_name: data.fullName,
            account_type: selectedSignupRole,
            role: selectedSignupRole,
            referred_by: data.referralCode || null,
          }
        }
      });

      if (error) {
        toast.error(friendlyAuthError(error.message));
        return;
      }
      // Supabase returns a user with no identities when the email is already registered
      if (authData.user && authData.user.identities && authData.user.identities.length === 0) {
        toast.error(friendlyAuthError('already registered'));
        return;
      }

      if (data.referralCode && authData.user) {
        localStorage.setItem(`credits_${authData.user.id}`, '10');
      }
      if (authData.user) {
        localStorage.setItem(`skycobe_onboarding_${authData.user.id}`, 'done');
        localStorage.setItem(`skycobe_role_${authData.user.id}`, selectedSignupRole);
      }

      if (authData.session?.access_token) {
        // Signed in straight away (email confirmation is off)
        try { localStorage.removeItem('skycobe_demo_user'); } catch {}
        toast.success("Account created successfully!");
        navigate(redirectDashboard, { replace: true });
      } else {
        // Email confirmation is on: wait for the user to confirm
        toast.success("Account created! Check your email to confirm it, then sign in.", { duration: 8000 });
        setMode("signin");
      }
    } catch (err: any) {
      toast.error(friendlyAuthError(err?.message));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      if (selectedSignupRole) {
        localStorage.setItem('signupRole', selectedSignupRole);
      }
      
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: getAuthRedirectUrl('/auth/callback')
        }
      });
      if (error) {
        toast.error(error.message);
      }
    } catch (err: any) {
      toast.error("An unexpected error occurred.");
    }
  };

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center bg-[var(--color-bg)] text-[var(--color-text-primary)] py-6 sm:py-10 px-5">
      <div className="relative w-full max-w-md my-auto sk-card px-5 sm:px-8 py-8">

        {/* Back arrow — signup only (plain icon, like the reference header) */}
        <AnimatePresence>
          {mode === "signup" && (
            <motion.button
              type="button"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              onClick={() => setMode("signin")}
              className="sk-iconbtn absolute top-3 left-3 z-20"
              aria-label="Back to sign in"
            >
              <ArrowLeft size={24} strokeWidth={1.9} />
            </motion.button>
          )}
        </AnimatePresence>

        <SkyCobeLogo
          subtitle={mode === "signin" ? "Sign in to find your perfect student room" : "Create your account to get started"}
        />

        <AnimatePresence mode="wait">
          {/* ── SIGN IN ── */}
          {mode === "signin" && (
            <motion.div
              key="signin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <GoogleBtn onClick={handleGoogleAuth} />

              <CircuitDivider />

              <form onSubmit={signInForm.handleSubmit(onSignIn)} noValidate>
                <AuthInput
                  label="Email"
                  required
                  placeholder="e.g. alex@st.ug.edu.gh"
                  autoComplete="email"
                  error={signInForm.formState.errors.emailOrUsername?.message}
                  {...signInForm.register("emailOrUsername")}
                />

                <AuthInput
                  label="Password"
                  required
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  error={signInForm.formState.errors.password?.message}
                  trailing={<EyeToggle shown={showPassword} onToggle={() => setShowPassword(v => !v)} />}
                  {...signInForm.register("password")}
                />

                <div className="flex justify-end -mt-1 mb-1">
                  <button type="button" onClick={forgotPassword} className="text-[13px] font-medium text-[var(--color-accent-ink)] hover:underline">
                    Forgot password?
                  </button>
                </div>

                <PrimaryBtn type="submit" loading={loading} className="mt-2">
                  Continue
                </PrimaryBtn>
              </form>

              <p className="text-center text-[13px] text-[var(--color-text-secondary)] mt-5 leading-relaxed">
                By signing in, you agree to our{" "}
                <a href="#" className="text-[var(--color-accent-ink)] font-medium hover:underline">Terms of Use</a>
                {", "}
                <a href="#" className="text-[var(--color-accent-ink)] font-medium hover:underline">Privacy Policy</a>
                {", and "}
                <a href="#" className="text-[var(--color-accent-ink)] font-medium hover:underline">Cookies Policy</a>.
              </p>

              <p className="text-center text-[var(--color-text-secondary)] text-[15px] mt-5">
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className="text-[var(--color-accent-ink)] font-semibold hover:underline cursor-pointer"
                >
                  Sign up
                </button>
              </p>
            </motion.div>
          )}

          {/* ── SIGN UP ── */}
          {mode === "signup" && (
            <motion.div
              key="signup"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {/* Account type */}
              <fieldset className="mb-5 text-left">
                <legend className="sk-label">Account type<span className="sk-req">*</span></legend>
                <div className="grid grid-cols-2 gap-3" role="radiogroup">
                  {([
                    ['student', 'Student', GraduationCap, 'Browse verified hostels'],
                    ['manager', 'Hostel owner', Hotel, 'List rooms & manage bookings'],
                  ] as const).map(([value, label, Icon, hint]) => {
                    const active = selectedSignupRole === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedSignupRole(value)}
                        className={`p-3.5 rounded-[var(--radius-input)] text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--color-accent-muted)]'
                            : 'bg-[var(--color-surface-2)] hover:bg-[var(--color-surface-hover)]'
                        }`}
                      >
                        <Icon size={22} className={active ? 'text-[var(--color-accent-ink)]' : 'text-[var(--color-text-secondary)]'} />
                        <span className="block text-[15px] font-semibold mt-2">{label}</span>
                        <span className="block text-[12px] text-[var(--color-text-secondary)] mt-0.5 leading-snug">{hint}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <GoogleBtn onClick={handleGoogleAuth} />

              <CircuitDivider />

              <form onSubmit={signUpForm.handleSubmit(onSignUp)} noValidate>
                <AuthInput
                  label="Full name"
                  required
                  placeholder="e.g. Alex Owusu"
                  autoComplete="name"
                  error={signUpForm.formState.errors.fullName?.message}
                  {...signUpForm.register("fullName")}
                />
                <AuthInput
                  label="Email address"
                  required
                  placeholder="e.g. alex@st.ug.edu.gh"
                  type="email"
                  autoComplete="email"
                  error={signUpForm.formState.errors.email?.message}
                  {...signUpForm.register("email")}
                />
                <AuthInput
                  label="Password"
                  required
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  error={signUpForm.formState.errors.password?.message}
                  trailing={<EyeToggle shown={showPassword} onToggle={() => setShowPassword(v => !v)} />}
                  {...signUpForm.register("password")}
                />
                <AuthInput
                  label="Confirm password"
                  required
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  type={showConfirm ? "text" : "password"}
                  error={signUpForm.formState.errors.confirmPassword?.message}
                  trailing={<EyeToggle shown={showConfirm} onToggle={() => setShowConfirm(v => !v)} />}
                  {...signUpForm.register("confirmPassword")}
                />
                <AuthInput
                  label="Referral code"
                  placeholder="Optional"
                  error={signUpForm.formState.errors.referralCode?.message}
                  {...signUpForm.register("referralCode")}
                />

                <div className="pt-2">
                  <PrimaryBtn type="submit" loading={loading}>
                    Create account
                  </PrimaryBtn>
                </div>
              </form>

              <p className="text-center text-[13px] text-[var(--color-text-secondary)] mt-5 leading-relaxed">
                By creating an account, you agree to our{" "}
                <a href="#" className="text-[var(--color-accent-ink)] font-medium hover:underline">Terms of Use</a>
                {" and "}
                <a href="#" className="text-[var(--color-accent-ink)] font-medium hover:underline">Privacy Policy</a>.
              </p>

              <p className="text-center text-[var(--color-text-secondary)] text-[15px] mt-5">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signin")}
                  className="text-[var(--color-accent-ink)] font-semibold hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="text-center text-[13px] text-[var(--color-text-secondary)] mt-6">
          Made in <span aria-label="Ghana">🇬🇭</span> with <span aria-label="love">❤️</span>
        </p>
      </div>
    </div>
  );
}
