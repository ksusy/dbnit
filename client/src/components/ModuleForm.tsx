import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { ApiError, createModule, isAuthError, SESSION_ERROR_TEXT, updateModule } from "../api";
import { CATEGORIES, KINDS, PLANS, PLATFORMS } from "../types/module";
import type { Module } from "../types/module";
import { CATEGORY_LABELS, KIND_LABELS, PLAN_LABELS, PLATFORM_LABELS } from "../labels";
import { FIELD_MESSAGES, FIELD_ORDER, toFieldName, validateModule } from "../validate";
import type { FieldErrors, FieldName, ModuleFormValues } from "../validate";

const EMPTY_VALUES: ModuleFormValues = {
  slug: "",
  kind: "",
  category: "",
  plan: "",
  summary: "",
  description: "",
  platforms: [],
};

const ADDED_TEXT = "Module added. It is now in the catalog.";
const SAVE_ERROR_TEXT = "Could not save the module. Check your connection and try again.";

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

interface ChoiceGroupProps {
  idPrefix: string;
  legend: string;
  name: FieldName;
  type: "radio" | "checkbox";
  options: { value: string; label: string }[];
  selected: string[];
  error: string | undefined;
  onToggle: (value: string) => void;
}

// Radio buttons (one value) or checkboxes (many) in the form's usual group look
function ChoiceGroup({
  idPrefix,
  legend,
  name,
  type,
  options,
  selected,
  error,
  onToggle,
}: ChoiceGroupProps) {
  const errorId = idPrefix + "-" + name + "-error";
  return (
    <fieldset className="form__group" aria-describedby={describedBy(undefined, errorId, error)}>
      <legend className="form__legend">{legend}</legend>
      <div className="choices">
        {options.map((option) => {
          const id = idPrefix + "-" + name + "-" + option.value;
          return (
            <div className="choice" key={option.value}>
              <input
                className="choice__input"
                type={type}
                id={id}
                name={name}
                value={option.value}
                checked={selected.includes(option.value)}
                onChange={() => onToggle(option.value)}
                aria-invalid={error ? true : undefined}
              />
              <label className="choice__label" htmlFor={id}>
                {option.label}
              </label>
            </div>
          );
        })}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}

function sameSet(a: string[], b: string[]): boolean {
  return [...a].sort().join() === [...b].sort().join();
}

// PATCH sends only what changed, so a stale form cannot overwrite other fields
function changedFields(before: Module, after: Module): Partial<Module> {
  const changes: Partial<Module> = {};
  if (after.kind !== before.kind) changes.kind = after.kind;
  if (after.category !== before.category) changes.category = after.category;
  if (after.plan !== before.plan) changes.plan = after.plan;
  if (after.summary !== before.summary) changes.summary = after.summary;
  if (after.description !== before.description) changes.description = after.description;
  if (!sameSet(after.platforms, before.platforms)) changes.platforms = after.platforms;
  return changes;
}

interface ModuleFormProps {
  // Set: edit this module (slug is read-only). Not set: add a new one.
  module?: Module;
  onSaved: () => void;
  onCancel?: () => void;
}

export function ModuleForm({ module, onSaved, onCancel }: ModuleFormProps) {
  const [values, setValues] = useState<ModuleFormValues>(module ?? EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const noteRef = useRef<HTMLParagraphElement>(null);
  // Two forms can be on the page at once (add + edit dialog), so ids need a unique prefix
  const idPrefix = useId();

  // Screen readers hear the note because focus moves to it
  useEffect(() => {
    if (note) {
      noteRef.current?.focus();
    }
  }, [note]);

  function focusField(name: FieldName): void {
    formRef.current?.querySelector<HTMLElement>('[name="' + name + '"]')?.focus();
  }

  // Errors appear on submit. After that, a field that shows an error is checked again on every change,
  // so the message goes away as soon as the value is fixed. Untouched fields stay quiet.
  function change(patch: Partial<ModuleFormValues>, name: FieldName): void {
    const next = { ...values, ...patch };
    setValues(next);
    setNote("");
    if (errors[name]) {
      const rest = { ...errors };
      delete rest[name];
      const message = validateModule(next).errors[name];
      setErrors(message ? { ...rest, [name]: message } : rest);
    }
  }

  function text(name: "slug" | "summary" | "description") {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change({ [name]: event.target.value }, name);
  }

  function togglePlatform(platform: string): void {
    const platforms = values.platforms.includes(platform)
      ? values.platforms.filter((item) => item !== platform)
      : [...values.platforms, platform];
    change({ platforms }, "platforms");
  }

  // 409 = slug taken, 422 = the server's own check; anything else is a failure to save
  function showFailure(error: unknown): void {
    if (isAuthError(error)) {
      setNote(SESSION_ERROR_TEXT);
      return;
    }
    const found: FieldErrors = {};
    if (error instanceof ApiError && error.status === 409) {
      found.slug = "This slug is taken.";
    } else if (error instanceof ApiError && error.status === 422) {
      for (const problem of error.problems) {
        const field = toFieldName(problem.field.split(".")[0]);
        if (field) {
          found[field] = FIELD_MESSAGES[field];
        }
      }
    }
    const firstInvalid = FIELD_ORDER.find((name) => found[name]);
    if (firstInvalid) {
      setErrors(found);
      focusField(firstInvalid);
      return;
    }
    console.error(error);
    setNote(SAVE_ERROR_TEXT);
  }

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const { errors: found, module: parsed } = validateModule(values);
    setErrors(found);
    if (!parsed) {
      const firstInvalid = FIELD_ORDER.find((name) => found[name]);
      if (firstInvalid) {
        focusField(firstInvalid);
      }
      return;
    }
    // Same order as the checkboxes, so the saved list does not depend on click order
    const valid = { ...parsed, platforms: PLATFORMS.filter((p) => parsed.platforms.includes(p)) };
    setBusy(true);
    try {
      if (module) {
        const changes = changedFields(module, valid);
        if (Object.keys(changes).length > 0) {
          await updateModule(module.slug, changes);
        }
      } else {
        await createModule(valid);
        setValues(EMPTY_VALUES);
        // reset() also clears the browser's "user touched this" marks, so empty fields do not look wrong
        formRef.current?.reset();
        setNote(ADDED_TEXT);
      }
      onSaved();
    } catch (error) {
      showFailure(error);
    } finally {
      setBusy(false);
    }
  }

  const slugErrorId = idPrefix + "-slug-error";
  const kindErrorId = idPrefix + "-kind-error";
  const summaryErrorId = idPrefix + "-summary-error";
  const descriptionErrorId = idPrefix + "-description-error";

  return (
    <>
      <form className="form" noValidate ref={formRef} onSubmit={submit}>
        <fieldset className="form__group">
          <legend className="form__legend">About the module</legend>
          <div className="field">
            <label className="field__label" htmlFor={idPrefix + "-slug"}>
              Slug
            </label>
            <input
              className="field__control"
              type="text"
              id={idPrefix + "-slug"}
              name="slug"
              required
              maxLength={60}
              readOnly={module !== undefined}
              value={values.slug}
              onChange={text("slug")}
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={describedBy(idPrefix + "-slug-hint", slugErrorId, errors.slug)}
            />
            <p className="field__hint" id={idPrefix + "-slug-hint"}>
              {module
                ? "The slug cannot be changed."
                : "Lowercase letters, digits and single hyphens, like no-orphan-tables."}
            </p>
            <FieldError id={slugErrorId} message={errors.slug} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor={idPrefix + "-kind"}>
              Kind
            </label>
            <select
              className="field__control"
              id={idPrefix + "-kind"}
              name="kind"
              required
              value={values.kind}
              onChange={(event) => change({ kind: event.target.value }, "kind")}
              aria-invalid={errors.kind ? true : undefined}
              aria-describedby={describedBy(undefined, kindErrorId, errors.kind)}
            >
              <option value="">Choose a kind</option>
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABELS[kind]}
                </option>
              ))}
            </select>
            <FieldError id={kindErrorId} message={errors.kind} />
          </div>
          <ChoiceGroup
            idPrefix={idPrefix}
            legend="Category"
            name="category"
            type="radio"
            options={CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }))}
            selected={[values.category]}
            error={errors.category}
            onToggle={(category) => change({ category }, "category")}
          />
          <ChoiceGroup
            idPrefix={idPrefix}
            legend="Plan"
            name="plan"
            type="radio"
            options={PLANS.map((value) => ({ value, label: PLAN_LABELS[value] }))}
            selected={[values.plan]}
            error={errors.plan}
            onToggle={(plan) => change({ plan }, "plan")}
          />
          <div className="field">
            <label className="field__label" htmlFor={idPrefix + "-summary"}>
              Summary
            </label>
            <input
              className="field__control"
              type="text"
              id={idPrefix + "-summary"}
              name="summary"
              required
              maxLength={160}
              autoFocus={module !== undefined}
              value={values.summary}
              onChange={text("summary")}
              aria-invalid={errors.summary ? true : undefined}
              aria-describedby={describedBy(
                idPrefix + "-summary-hint",
                summaryErrorId,
                errors.summary,
              )}
            />
            <p className="field__hint" id={idPrefix + "-summary-hint"}>
              One line for the card, up to 160 characters.
            </p>
            <FieldError id={summaryErrorId} message={errors.summary} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor={idPrefix + "-description"}>
              Description
            </label>
            <textarea
              className="field__control field__control--area"
              id={idPrefix + "-description"}
              name="description"
              required
              maxLength={500}
              rows={5}
              value={values.description}
              onChange={text("description")}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={describedBy(
                idPrefix + "-description-hint",
                descriptionErrorId,
                errors.description,
              )}
            ></textarea>
            <p className="field__hint" id={idPrefix + "-description-hint"}>
              Up to 500 characters.
            </p>
            <FieldError id={descriptionErrorId} message={errors.description} />
          </div>
          <ChoiceGroup
            idPrefix={idPrefix}
            legend="Platforms"
            name="platforms"
            type="checkbox"
            options={PLATFORMS.map((value) => ({ value, label: PLATFORM_LABELS[value] }))}
            selected={values.platforms}
            error={errors.platforms}
            onToggle={togglePlatform}
          />
        </fieldset>
        <div className="button-row">
          <button className="button" type="submit" disabled={busy}>
            {module ? "Save changes" : "Add module"}
          </button>
          {onCancel && (
            <button className="button" type="button" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
      {note && (
        <p className="status" role="status" tabIndex={-1} ref={noteRef}>
          {note}
        </p>
      )}
    </>
  );
}
