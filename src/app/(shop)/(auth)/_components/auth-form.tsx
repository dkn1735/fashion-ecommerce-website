"use client";

import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { AlertCircle, Check, Circle, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export type AuthMode = "sign-in" | "sign-up";

type AuthFormProps = {
  mode: AuthMode;
  /** Already sanitised on the server with `safeRedirect()`. */
  redirectTo: string;
  /** The other auth page (keeps `?next=`), linked from "email already exists". */
  otherHref: string;
};

type FieldName = "name" | "email" | "password";
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;
type Status = "idle" | "submitting" | "redirecting";
type FormError = { message: string; action?: ReactNode };

// Mirrors the server config in src/lib/auth.ts.
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOO_SHORT = `Use at least ${PASSWORD_MIN} characters.`;

function validate(mode: AuthMode, values: Values): Errors {
  const errors: Errors = {};
  if (mode === "sign-up" && !values.name.trim()) {
    errors.name = "Enter your name.";
  }
  const email = values.email.trim();
  if (!email) errors.email = "Enter your email address.";
  else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter an email address like name@example.com.";
  }
  if (!values.password) errors.password = "Enter your password.";
  else if (mode === "sign-up" && values.password.length < PASSWORD_MIN) {
    errors.password = TOO_SHORT;
  } else if (values.password.length > PASSWORD_MAX) {
    errors.password = `Use at most ${PASSWORD_MAX} characters.`;
  }
  return errors;
}

const fieldOrder: FieldName[] = ["name", "email", "password"];

/**
 * Email/password form posting to the rate-limited /api/auth endpoints.
 * Fields validate on blur, then live once touched; the server's answer is
 * shown in a focusable banner (and on the field it concerns).
 */
export function AuthForm({ mode, redirectTo, otherHref }: AuthFormProps) {
  const id = useId();
  const signUp = mode === "sign-up";

  const [values, setValues] = useState<Values>({
    name: "",
    email: "",
    password: "",
  });
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>(
    {},
  );
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<FormError>();
  const [status, setStatus] = useState<Status>("idle");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  function focusField(field: FieldName) {
    const ref = { name: nameRef, email: emailRef, password: passwordRef }[
      field
    ];
    ref.current?.focus();
  }

  const clientErrors = validate(mode, values);
  const errorFor = (field: FieldName) =>
    serverErrors[field] ?? (touched[field] ? clientErrors[field] : undefined);
  const busy = status !== "idle";

  // Sign-up shows the length rule as a live checklist item; when that rule is
  // the only problem, flag the rule itself instead of repeating it as an error.
  const passwordError = errorFor("password");
  const lengthMet = values.password.length >= PASSWORD_MIN;
  const lengthIsTheError =
    signUp && !!values.password && passwordError === TOO_SHORT;

  function update(field: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    // A server error is about what was submitted; editing clears it.
    if (serverErrors[field]) {
      setServerErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function trackCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setTouched({ name: true, email: true, password: true });
    setServerErrors({});
    setFormError(undefined);

    const errors = validate(mode, values);
    const firstInvalid = fieldOrder.find((field) => errors[field]);
    if (firstInvalid) {
      focusField(firstInvalid);
      return;
    }

    setStatus("submitting");
    const email = values.email.trim();

    let error: { code?: string; status: number } | null;
    try {
      ({ error } = signUp
        ? await authClient.signUp.email({
            name: values.name.trim(),
            email,
            password: values.password,
          })
        : await authClient.signIn.email({ email, password: values.password }));
    } catch {
      error = { status: 0 };
    }

    if (!error) {
      // The session cookie is set: do a full page load, not router.replace().
      // The client router remembers that /account redirected here while signed
      // out, so a soft navigation can resolve straight back to this page and
      // stall on "Signed in". `location.replace` also swaps this auth page out
      // of history, so Back doesn't return to it signed in (a 307 bounce).
      setStatus("redirecting");
      window.location.replace(redirectTo);
      return;
    }

    setStatus("idle");
    const { banner, fields, focus } = describeError(mode, error, otherHref);
    setFormError(banner);
    setServerErrors(fields);
    if (!signUp && error.status === 401) {
      // Common pattern: keep the email, clear the password, retry from there.
      // Untouch it too, or "Enter your password" would pile onto the banner.
      setValues((prev) => ({ ...prev, password: "" }));
      setTouched((prev) => ({ ...prev, password: false }));
    }
    // Let the banner render, then move focus so screen readers announce it.
    requestAnimationFrame(() => {
      if (focus) focusField(focus);
      else bannerRef.current?.focus();
    });
  }

  const passwordHint = `${id}-password-hint`;
  const capsHint = `${id}-caps`;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-busy={busy}
      aria-describedby={formError ? `${id}-banner` : undefined}
      className="flex flex-col gap-5"
    >
      {formError && (
        <div
          ref={bannerRef}
          id={`${id}-banner`}
          role="alert"
          tabIndex={-1}
          className="flex gap-3 border border-ink bg-surface p-4 text-sm outline-none"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={2}
            aria-hidden
          />
          <div className="flex flex-col gap-1">
            <p className="font-bold">{formError.message}</p>
            {formError.action}
          </div>
        </div>
      )}

      {/* Disabled while submitting so nothing changes under the request. */}
      <fieldset disabled={busy} className="flex flex-col gap-5">
        {signUp && (
          <Field
            id={`${id}-name`}
            label="Full name"
            error={errorFor("name")}
            ref={nameRef}
            name="name"
            type="text"
            autoComplete="name"
            maxLength={100}
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
          />
        )}

        <Field
          id={`${id}-email`}
          label="Email"
          error={errorFor("email")}
          ref={emailRef}
          name="email"
          type="email"
          inputMode="email"
          autoComplete={signUp ? "email" : "username"}
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          value={values.email}
          onChange={(e) => update("email", e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
        />

        <Field
          id={`${id}-password`}
          label="Password"
          error={passwordError}
          hideErrorMessage={lengthIsTheError}
          describedBy={[signUp && passwordHint, capsLock && capsHint]}
          ref={passwordRef}
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete={signUp ? "new-password" : "current-password"}
          maxLength={PASSWORD_MAX}
          value={values.password}
          onChange={(e) => update("password", e.target.value)}
          onBlur={() => {
            setTouched((t) => ({ ...t, password: true }));
            setCapsLock(false);
          }}
          onKeyDown={trackCapsLock}
          onKeyUp={trackCapsLock}
          className="pr-24"
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((show) => !show)}
              aria-pressed={showPassword}
              aria-controls={`${id}-password`}
              className="absolute top-1/2 right-1 flex h-10 -translate-y-1/2 items-center gap-1.5 px-3 text-xs font-bold text-muted transition-colors hover:text-ink"
            >
              {showPassword ? (
                <EyeOff className="size-4" strokeWidth={1.75} aria-hidden />
              ) : (
                <Eye className="size-4" strokeWidth={1.75} aria-hidden />
              )}
              {showPassword ? "Hide" : "Show"}
              <span className="sr-only"> password</span>
            </button>
          }
        />

        {capsLock && (
          <p id={capsHint} className="-mt-3 text-xs font-bold">
            Caps Lock is on.
          </p>
        )}

        {signUp && (
          <p
            id={passwordHint}
            className={cn(
              "-mt-3 flex items-center gap-1.5 text-xs transition-colors",
              lengthMet
                ? "text-success"
                : lengthIsTheError
                  ? "font-bold text-ink"
                  : "text-subtle",
            )}
          >
            {lengthMet ? (
              <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
            ) : lengthIsTheError ? (
              <AlertCircle className="size-3.5" strokeWidth={2.5} aria-hidden />
            ) : (
              <Circle className="size-3.5" strokeWidth={2} aria-hidden />
            )}
            At least {PASSWORD_MIN} characters
            {lengthMet && <span className="sr-only"> (met)</span>}
          </p>
        )}
      </fieldset>

      <Button
        type="submit"
        size="xl"
        fullWidth
        // Stays ink (not the grey disabled style) while busy; onSubmit ignores repeats.
        className={cn("mt-1 text-base", busy && "cursor-wait")}
      >
        {status === "submitting" ? (
          <>
            <Loader2 className="size-5! animate-spin" aria-hidden />
            {signUp ? "Creating your account…" : "Signing in…"}
          </>
        ) : status === "redirecting" ? (
          <>
            <Check className="size-5!" aria-hidden />
            {signUp ? "Account created" : "Signed in"}
          </>
        ) : signUp ? (
          "Create account"
        ) : (
          "Sign in"
        )}
      </Button>
      <p aria-live="polite" className="sr-only">
        {status === "submitting"
          ? signUp
            ? "Creating your account"
            : "Signing in"
          : status === "redirecting"
            ? "Success. Taking you to your account."
            : ""}
      </p>
    </form>
  );
}

/** Maps a Better Auth error to banner copy and the field it concerns. */
function describeError(
  mode: AuthMode,
  error: { code?: string; status: number },
  otherHref: string,
): { banner: FormError; fields: Errors; focus?: FieldName } {
  if (error.status === 0) {
    return {
      banner: {
        message: "We couldn’t reach the store.",
        action: <p>Check your connection and try again.</p>,
      },
      fields: {},
    };
  }
  if (error.status === 429) {
    return {
      banner: {
        message: "Too many attempts.",
        action: (
          <p>For your security, please wait a minute before trying again.</p>
        ),
      },
      fields: {},
    };
  }

  if (mode === "sign-in") {
    // One message for every failure, so it doesn't reveal which emails exist.
    return error.status === 401 || error.status === 400
      ? {
          banner: {
            message: "That email and password don’t match.",
            action: (
              <p>Check both and try again. Passwords are case-sensitive.</p>
            ),
          },
          fields: {},
          focus: "password",
        }
      : genericError();
  }

  switch (error.code) {
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return {
        banner: {
          message: "There’s already an account with this email.",
          action: (
            <p>
              <Link
                href={otherHref}
                replace
                className="font-bold underline underline-offset-3"
              >
                Sign in instead
              </Link>{" "}
              or use a different email.
            </p>
          ),
        },
        fields: { email: "This email is already registered." },
      };
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
      return {
        banner: { message: "Choose a different password." },
        fields: {
          password:
            error.code === "PASSWORD_TOO_SHORT"
              ? `Use at least ${PASSWORD_MIN} characters.`
              : `Use at most ${PASSWORD_MAX} characters.`,
        },
        focus: "password",
      };
    case "INVALID_EMAIL":
      return {
        banner: { message: "Check your email address." },
        fields: { email: "Enter an email address like name@example.com." },
        focus: "email",
      };
    default:
      return genericError();
  }
}

function genericError() {
  return {
    banner: {
      message: "Something went wrong on our side.",
      action: <p>Please try again in a moment.</p>,
    },
    fields: {},
  };
}

type FieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  error?: string;
  /** Extra hint ids, falsy entries ignored. */
  describedBy?: (string | false | undefined)[];
  /** Absolutely positioned control inside the input (show password). */
  trailing?: ReactNode;
  /** Mark the field invalid but let a hint (in describedBy) carry the message. */
  hideErrorMessage?: boolean;
};

/** Label, input and inline error, wired up with aria-invalid / aria-describedby. */
function Field({
  id,
  label,
  error,
  describedBy = [],
  trailing,
  hideErrorMessage = false,
  className,
  ...input
}: FieldProps) {
  const errorId = `${id}-error`;
  const describedByIds =
    [error && !hideErrorMessage && errorId, ...describedBy]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByIds}
          className={cn(
            "h-12 w-full rounded-none border border-line-strong bg-white px-3.5 text-base transition-colors placeholder:text-subtle hover:border-ink focus-visible:border-ink",
            "disabled:bg-surface disabled:text-muted",
            // Errors use weight, not colour: `sale` is reserved for prices.
            "aria-invalid:border-ink aria-invalid:shadow-[inset_0_0_0_1px_var(--color-ink)]",
            className,
          )}
        />
        {trailing}
      </div>
      {error && !hideErrorMessage && (
        <p id={errorId} className="flex items-center gap-1.5 text-xs font-bold">
          <AlertCircle
            className="size-3.5 shrink-0"
            strokeWidth={2.5}
            aria-hidden
          />
          {error}
        </p>
      )}
    </div>
  );
}
