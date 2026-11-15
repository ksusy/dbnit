import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import { API_MODE, ApiError } from "../api";
import { useAuth } from "../auth";
import { Layout } from "../components/Layout";
import { usePageTitle } from "../usePageTitle";
import { CredentialsSchema } from "../../../server/src/schemas/auth";

type Field = "email" | "password";
type Errors = Partial<Record<Field, string>>;

const FIELDS: Field[] = ["email", "password"];
// What the user sees; the shared schema only decides which field is wrong
const MESSAGES: Record<Field, string> = {
  email: "Enter a valid email address.",
  password: "Use at least 8 characters, up to 72 bytes.",
};
const FAILED_TEXT = "Could not reach the server. Check your connection and try again.";

function toField(name: unknown): Field | undefined {
  return FIELDS.find((field) => field === name);
}

export function LoginPage() {
  usePageTitle("Sign in — dbnit");
  const { signIn, register } = useAuth();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  const idPrefix = useId();

  // Screen readers hear the note because focus moves to it
  useEffect(() => {
    if (note) {
      noteRef.current?.focus();
    }
  }, [note]);

  function focusField(name: Field): void {
    formRef.current?.querySelector<HTMLElement>('[name="' + name + '"]')?.focus();
  }

  function showErrors(found: Errors): void {
    setErrors(found);
    const first = FIELDS.find((name) => found[name]);
    if (first) {
      focusField(first);
    }
  }

  // 401 = wrong pair, 409 = email taken, 422 = the server's own check
  function showFailure(error: unknown): void {
    if (error instanceof ApiError && error.status === 401) {
      setNote("Invalid email or password.");
    } else if (error instanceof ApiError && error.status === 409) {
      showErrors({ email: "This email is already registered." });
    } else if (error instanceof ApiError && error.status === 422) {
      const found: Errors = {};
      for (const problem of error.problems) {
        const field = toField(problem.field);
        if (field) {
          found[field] = MESSAGES[field];
        }
      }
      showErrors(found);
    } else {
      console.error(error);
      setNote(FAILED_TEXT);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setNote("");
    const result = CredentialsSchema.safeParse({ email, password });
    if (!result.success) {
      const found: Errors = {};
      for (const issue of result.error.issues) {
        const field = toField(issue.path[0]);
        if (field) {
          found[field] = MESSAGES[field];
        }
      }
      showErrors(found);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await (creating ? register(result.data) : signIn(result.data));
      void navigate("/catalog");
    } catch (error) {
      showFailure(error);
    } finally {
      setBusy(false);
    }
  }

  if (!API_MODE) {
    return (
      <Layout>
        <h1>Sign in</h1>
        <p>
          This copy of the site is read-only. Sign-in works on the{" "}
          <a href="https://dbnit.netlify.app">live app</a>.
        </p>
      </Layout>
    );
  }

  const emailErrorId = idPrefix + "-email-error";
  const passwordErrorId = idPrefix + "-password-error";

  return (
    <Layout>
      <h1>{creating ? "Create an account" : "Sign in"}</h1>
      <form className="form" noValidate ref={formRef} onSubmit={submit}>
        <div className="field">
          <label className="field__label" htmlFor={idPrefix + "-email"}>
            Email
          </label>
          <input
            className="field__control"
            type="email"
            id={idPrefix + "-email"}
            name="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? emailErrorId : undefined}
          />
          {errors.email && (
            <p className="field__error" id={emailErrorId}>
              {errors.email}
            </p>
          )}
        </div>
        <div className="field">
          <label className="field__label" htmlFor={idPrefix + "-password"}>
            Password
          </label>
          <input
            className="field__control"
            type="password"
            id={idPrefix + "-password"}
            name="password"
            autoComplete={creating ? "new-password" : "current-password"}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? passwordErrorId : undefined}
          />
          {errors.password && (
            <p className="field__error" id={passwordErrorId}>
              {errors.password}
            </p>
          )}
        </div>
        <div className="button-row">
          <button className="button" type="submit" disabled={busy}>
            {creating ? "Create account" : "Sign in"}
          </button>
          <button
            className="button"
            type="button"
            onClick={() => {
              setCreating(!creating);
              setErrors({});
              setNote("");
            }}
          >
            {creating ? "I already have an account" : "Create an account instead"}
          </button>
        </div>
      </form>
      {note && (
        <p className="status" role="status" tabIndex={-1} ref={noteRef}>
          {note}
        </p>
      )}
    </Layout>
  );
}
