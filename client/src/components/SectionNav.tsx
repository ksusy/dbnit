import { jumpToId } from "../jumpToId";

export interface SectionLink {
  id: string;
  label: string;
}

interface SectionNavProps {
  links: SectionLink[];
}

export function SectionNav({ links }: SectionNavProps) {
  return (
    <nav className="sidebar" aria-labelledby="sidebar-title">
      <h2 className="sidebar__title" id="sidebar-title">
        On this page
      </h2>
      <ul className="sidebar__list">
        {links.map((link) => (
          <li className="sidebar__item" key={link.id}>
            <a href={`#${link.id}`} onClick={(event) => jumpToId(event, link.id)}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
