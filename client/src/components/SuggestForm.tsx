import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { CATEGORIES, KINDS } from "../types/module";
import { CATEGORY_LABELS, KIND_LABELS } from "../labels";
import { validateSuggestion } from "../validate";
import type { FieldName, SuggestionValues } from "../validate";

const EMPTY_VALUES: SuggestionValues = {
  name: "",
  kind: "",
  category: "",
  link: "",
  description: "",
  email: "",
  consent: false,
};

// The order of the form, so the first invalid field gets the focus
const FIELD_ORDER: FieldName[] = [
  "name",
  "kind",
  "category",
  "link",
  "description",
  "email",
  "consent",
];

type Errors = Partial<Record<FieldName, string>>;

interface FieldErrorProps {
  id: string;
  message: string | undefined;
}

function FieldError({ id, message }: FieldErrorProps) {
  if (!message) {
    return null;
  }
  return (
    <p className="field__error" id={id}>
      {message}
    </p>
  );
}

// aria-describedby value: the hint (if any) plus the error (if shown)
function describedBy(hintId: string | undefined, errorId: string, message: string | undefined) {
  const ids = [hintId, message ? errorId : undefined].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export function SuggestForm() {
  const [values, setValues] = useState<SuggestionValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const thanksRef = useRef<HTMLParagraphElement>(null);

  // Screen readers hear the thanks because focus moves to it
  useEffect(() => {
    if (sent) {
      thanksRef.current?.focus();
    }
  }, [sent]);

  // Errors appear on submit. After that, a field that shows an error is checked again on every change,
  // so the message goes away as soon as the value is fixed. Untouched fields stay quiet.
  function change(patch: Partial<SuggestionValues>, name: FieldName): void {
    const next = { ...values, ...patch };
    setValues(next);
    setSent(false);
    if (errors[name]) {
      const rest = { ...errors };
      delete rest[name];
      const message = validateSuggestion(next)[name];
      setErrors(message ? { ...rest, [name]: message } : rest);
    }
  }

  function text(name: "name" | "link" | "description" | "email") {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change({ [name]: event.target.value }, name);
  }

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const found = validateSuggestion(values);
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((name) => found[name]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>('[name="' + firstInvalid + '"]')?.focus();
      return;
    }
    setValues(EMPTY_VALUES);
    // reset() also clears the browser's "user touched this" marks, so empty fields do not look wrong
    formRef.current?.reset();
    setSent(true);
  }

  return (
    <>
      <form className="form" noValidate ref={formRef} onSubmit={submit}>
        <fieldset className="form__group">
          <legend className="form__legend">About the module</legend>
          <div className="field">
            <label className="field__label" htmlFor="module-name">
              Module name
            </label>
            <input
              className="field__control"
              type="text"
              id="module-name"
              name="name"
              required
              minLength={3}
              maxLength={60}
              value={values.name}
              onChange={text("name")}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy(undefined, "module-name-error", errors.name)}
            />
            <FieldError id="module-name-error" message={errors.name} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="module-kind">
              Kind
            </label>
            <select
              className="field__control"
              id="module-kind"
              name="kind"
              required
              value={values.kind}
              onChange={(event) => change({ kind: event.target.value }, "kind")}
              aria-invalid={errors.kind ? true : undefined}
              aria-describedby={describedBy(undefined, "module-kind-error", errors.kind)}
            >
              <option value="">Choose a kind</option>
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABELS[kind]}
                </option>
              ))}
            </select>
            <FieldError id="module-kind-error" message={errors.kind} />
          </div>
          <fieldset
            className="form__group"
            aria-describedby={describedBy(undefined, "module-category-error", errors.category)}
          >
            <legend className="form__legend">Category</legend>
            <div className="choices">
              {CATEGORIES.map((category) => (
                <div className="choice" key={category}>
                  <input
                    className="choice__input"
                    type="radio"
                    id={"category-" + category}
                    name="category"
                    value={category}
                    required
                    checked={values.category === category}
                    onChange={() => change({ category }, "category")}
                    aria-invalid={errors.category ? true : undefined}
                  />
                  <label className="choice__label" htmlFor={"category-" + category}>
                    {CATEGORY_LABELS[category]}
                  </label>
                </div>
              ))}
            </div>
            <FieldError id="module-category-error" message={errors.category} />
          </fieldset>
          <div className="field">
            <label className="field__label" htmlFor="module-link">
              Link to source (optional)
            </label>
            <input
              className="field__control"
              type="url"
              id="module-link"
              name="link"
              pattern="https://.*"
              value={values.link}
              onChange={text("link")}
              aria-invalid={errors.link ? true : undefined}
              aria-describedby={describedBy("module-link-hint", "module-link-error", errors.link)}
            />
            <p className="field__hint" id="module-link-hint">
              Must start with https://.
            </p>
            <FieldError id="module-link-error" message={errors.link} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="module-description">
              Describe the module
            </label>
            <textarea
              className="field__control field__control--area"
              id="module-description"
              name="description"
              required
              minLength={20}
              maxLength={500}
              rows={5}
              value={values.description}
              onChange={text("description")}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={describedBy(
                "module-description-hint",
                "module-description-error",
                errors.description,
              )}
            ></textarea>
            <p className="field__hint" id="module-description-hint">
              20–500 characters.
            </p>
            <FieldError id="module-description-error" message={errors.description} />
          </div>
        </fieldset>
        <fieldset className="form__group">
          <legend className="form__legend">About you</legend>
          <div className="field">
            <label className="field__label" htmlFor="author-email">
              Email
            </label>
            <input
              className="field__control"
              type="email"
              id="author-email"
              name="email"
              required
              autoComplete="email"
              value={values.email}
              onChange={text("email")}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy(undefined, "author-email-error", errors.email)}
            />
            <FieldError id="author-email-error" message={errors.email} />
          </div>
          <div className="choice">
            <input
              className="choice__input"
              type="checkbox"
              id="author-consent"
              name="consent"
              required
              checked={values.consent}
              onChange={(event) => change({ consent: event.target.checked }, "consent")}
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={describedBy(undefined, "author-consent-error", errors.consent)}
            />
            <label className="choice__label" htmlFor="author-consent">
              I agree that my suggestion can be published
            </label>
          </div>
          <FieldError id="author-consent-error" message={errors.consent} />
        </fieldset>
        <button className="button" type="submit">
          Send suggestion
        </button>
      </form>
      {sent && (
        <p className="status" role="status" tabIndex={-1} ref={thanksRef}>
          Thanks! Your suggestion is ready. Sending is not available yet.
        </p>
      )}
    </>
  );
}
