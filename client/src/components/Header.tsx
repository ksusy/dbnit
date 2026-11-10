import { Link, NavLink } from "react-router";
import { API_MODE } from "../api";
import { useAuth } from "../auth";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  const { user, checking, signOut } = useAuth();
  return (
    <header className="site-header">
      <Link className="site-header__logo" to="/" aria-label="dbnit home">
        <svg viewBox="0 0 120 32" width="120" height="32" aria-hidden="true" focusable="false">
          <g fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 8v16c0 2.2 4.5 4 10 4s10-1.8 10-4V8" />
            <ellipse cx="14" cy="8" rx="10" ry="4" />
            <path d="M4 16c0 2.2 4.5 4 10 4s10-1.8 10-4" />
          </g>
          <text
            x="32"
            y="23"
            fontFamily="system-ui, sans-serif"
            fontSize="20"
            fontWeight="700"
            fill="currentColor"
          >
            dbnit
          </text>
        </svg>
      </Link>
      <div className="site-header__tools">
        <nav aria-label="Main">
          <ul className="site-nav__list">
            <li>
              <NavLink className="site-nav__link" to="/" end>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink className="site-nav__link" to="/catalog">
                Catalog
              </NavLink>
            </li>
            <li>
              <NavLink className="site-nav__link" to="/platforms">
                Platforms
              </NavLink>
            </li>
            {API_MODE && !checking && !user && (
              <li>
                <NavLink className="site-nav__link" to="/login">
                  Sign in
                </NavLink>
              </li>
            )}
            {user && (
              <>
                <li>
                  <code>{user.email}</code>
                </li>
                <li>
                  <span className="card__kind">{user.role}</span>
                </li>
                <li>
                  <button
                    className="button"
                    type="button"
                    onClick={() => signOut().catch(console.error)}
                  >
                    Sign out
                  </button>
                </li>
              </>
            )}
          </ul>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
