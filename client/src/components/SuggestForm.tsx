import { CATEGORIES, KINDS } from "../types/module";
import { CATEGORY_LABELS, KIND_LABELS } from "../labels";

export function SuggestForm() {
  return (
    <form className="form" method="get">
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
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="module-kind">
            Kind
          </label>
          <select className="field__control" id="module-kind" name="kind" required>
            <option value="">Choose a kind</option>
            {KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="form__group">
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
                />
                <label className="choice__label" htmlFor={"category-" + category}>
                  {CATEGORY_LABELS[category]}
                </label>
              </div>
            ))}
          </div>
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
            aria-describedby="module-link-hint"
          />
          <p className="field__hint" id="module-link-hint">
            Must start with https://.
          </p>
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
            aria-describedby="module-description-hint"
          ></textarea>
          <p className="field__hint" id="module-description-hint">
            20–500 characters.
          </p>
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
          />
        </div>
        <div className="choice">
          <input
            className="choice__input"
            type="checkbox"
            id="author-consent"
            name="consent"
            required
          />
          <label className="choice__label" htmlFor="author-consent">
            I agree that my suggestion can be published
          </label>
        </div>
      </fieldset>
      <button className="button" type="submit">
        Send suggestion
      </button>
    </form>
  );
}
