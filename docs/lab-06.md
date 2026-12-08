# Лабораторна робота 6. Перехід на TypeScript і збірку Vite

**Виконала:** Ксенія Магаляс, група 51-381

## Тема і мета

**Тема:** TypeScript і сучасний інструментарій розробника.

**Мета:** перевести клієнтську частину проєкту на TypeScript, налаштувати збірку та інструменти контролю якості коду.

## Посилання

- Репозиторій: <https://github.com/ksusy/dbnit>
- Версія цієї роботи: <https://ksusy.github.io/dbnit/lab-06/>
- Усі версії проєкту: <https://ksusy.github.io/dbnit/>
- Pull request: <https://github.com/ksusy/dbnit/pull/37>
- Тег: `v0.6.0`

## Що зроблено

Сайт з лабораторних 1–5 переїхав у каталог `client/` і став проєктом Vite. Скрипти `app.js` і `theme.js` стали `src/app.ts` і `src/theme.ts`, з'явилися типи, перевірка даних, ESLint, Prettier і перевірка перед комітом.

```text
client/
├── index.html, catalog.html, platforms.html   три сторінки (три входи збірки)
├── public/                                     файли, які копіюються як є: data/modules.json, theme-init.js, favicon
├── src/
│   ├── app.ts                                  логіка каталогу
│   ├── theme.ts                                перемикач теми
│   ├── validate.ts                             перевірка даних із fetch
│   ├── types/module.ts                         Module, ModuleKind, Category, Platform, Plan
│   ├── types/load-state.ts                     LoadState
│   └── css/                                    tokens.css, styles.css
├── tsconfig.json, vite.config.ts
├── eslint.config.js, .prettierrc.json, .prettierignore
└── .husky/pre-commit
```

Коміти лабораторної (5):

| Коміт | Зміст |
| --- | --- |
| `7108ca4` | `build: scaffold Vite client and move the site into it (#32)` |
| `4c32ddf` | `feat: add domain types and module validation (#33)` |
| `e1a71c7` | `refactor: port the catalog script to TypeScript (#34)` |
| `f61c1a0` | `chore: add ESLint, Prettier and a pre-commit hook (#35)` |
| `7f2bccb` | `ci: build client for each lab version (#36)` |

## Виконання вимог

| Вимога | Результат |
| --- | --- |
| Проєкт на Vite, команди в `package.json` | `client/` на Vite 7; скрипти `dev`, `build`, `preview`, `lint`, `format` |
| Строгий режим TypeScript, збірка без помилок | `strict: true` та ще п'ять перевірок (див. «tsconfig»); `npm run build` проходить |
| Типи предметної області в окремому каталозі | `src/types/`: `Module`, `ModuleKind`, `Category`, `Platform`, `Plan`, `LoadState` (об'єднання для станів) |
| Жодного явного `any` | Правило `@typescript-eslint/no-explicit-any` має рівень `error`; `npm run lint` проходить |
| Дані ззовні перевіряються перед використанням | `fetch` → `unknown` → `parseModules()` → `Module[]` |
| ESLint і Prettier без попереджень | `eslint . --max-warnings 0 && prettier --check .` — виходить без помилок і попереджень |
| Продакшн-збірка перевірена локально й опублікована | `vite build` + `vite preview` (сторінки й `modules.json` віддають 200); публікація `/dbnit/lab-06/` через GitHub Actions |
| Бонус: перевірка перед комітом | Husky + lint-staged: перед комітом ESLint і Prettier для змінених файлів |
| Бонус: узагальнений тип відповіді API `ApiResponse<T>` | Не зроблено: API з'явиться в лабораторній 8, там тип матиме реальні поля. Тип без жодного виклику був би мертвим кодом |

## tsconfig

Вміст `client/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "noEmit": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "isolatedModules": true,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

| Параметр | Що робить |
| --- | --- |
| `strict` | Вмикає набір перевірок: заборона неявного `any`, перевірка `null` і `undefined` (`strictNullChecks`), суворі типи функцій та інші |
| `noUncheckedIndexedAccess` | Елемент масиву чи об'єкта за індексом має тип `T \| undefined`, тому його треба перевірити перед використанням |
| `noImplicitReturns` | Якщо функція в якійсь гілці повертає значення, то повертати його мають усі гілки |
| `noUnusedLocals`, `noUnusedParameters` | Невикористані змінні й параметри — помилка |
| `noFallthroughCasesInSwitch` | Забутий `break` у `switch` — помилка |
| `noEmit` | `tsc` лише перевіряє типи; код збирає Vite |
| `verbatimModuleSyntax` | Типи імпортуються через `import type` і зникають зі збірки |
| `moduleResolution: "bundler"` | Правила пошуку модулів, як у Vite |
| `target`, `lib` | Сучасний JavaScript (ES2022) і типи DOM |

## Перелік типів

| Тип | Файл | Що описує |
| --- | --- | --- |
| `Module` | `types/module.ts` | Основна сутність: `slug`, `kind`, `category`, `plan`, `summary`, `description`, `platforms` |
| `ModuleKind` | `types/module.ts` | `"RULE" \| "SKILL" \| "AI" \| "PACK"` |
| `Plan` | `types/module.ts` | `"FREE" \| "VIP"` |
| `Category` | `types/module.ts` | Вісім категорій перевірок |
| `Platform` | `types/module.ts` | Довідник платформ: `claude-code`, `codex`, `cursor`, `copilot`, `antigravity` |
| `LoadState` | `types/load-state.ts` | Стан завантаження: `loading`, `error` (з повідомленням), `ready` (з модулями) |

## Пояснення рішень

### Один список — і тип, і перевірка

Допустимі значення записані один раз як масив із `as const`. Тип береться з нього, а перевірка під час роботи використовує той самий масив. Додати новий вид модуля — це змінити один рядок, і тип та перевірка не розійдуться.

```ts
export const KINDS = ["RULE", "SKILL", "AI", "PACK"] as const;
export type ModuleKind = (typeof KINDS)[number];
```

### Дані з `fetch` не можна просто позначити типом

TypeScript існує лише під час компіляції. Якщо написати `const data: Module[] = await response.json()`, компілятор повірить, а JSON із мережі може бути будь-яким: поле зникне або `kind` матиме невідоме значення. Тому відповідь спершу має тип `unknown`, і тип `Module[]` з'являється лише після перевірки:

```ts
const data: unknown = await response.json();
return parseModules(data);
```

`isModule` — захист типу (`value is Module`): він перевіряє кожне поле, а `parseModules` ще й відхиляє порожні рядки та повторні `slug`. Якщо перевірка не пройшла, користувач бачить коротке повідомлення, а точна причина (наприклад, `Invalid module at index 3`) іде в консоль.

```ts
// list.some instead of list.includes: includes only accepts the narrow type, not unknown
function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return list.some((item) => item === value);
}
```

### `unknown` замість `any`

`any` вимикає перевірку: з ним можна зробити що завгодно, і помилка проявиться лише в браузері. `unknown` означає «тип невідомий», і користуватися значенням можна лише після перевірки. Тому в проєкті немає жодного `any`, а правило ESLint `no-explicit-any` не дає його додати (див. приклад нижче).

### Стани як об'єднання типів, а `render` — з перевіркою повноти

`LoadState` — об'єднання з полем `status`. У `render` у кожній гілці `switch` TypeScript знає, які поля доступні: `message` лише в `error`, `modules` лише в `ready`. У `default` стоїть змінна типу `never`:

```ts
default: {
  // A new status without a case here fails to compile
  const unreachable: never = state;
  return unreachable;
}
```

Якщо додати новий стан і забути обробити його, збірка зупиниться (приклад нижче).

### Пошук елементів без приведення типів

`querySelector` повертає `Element | null`. Замість `as HTMLButtonElement` (це обіцянка, яку ніхто не перевіряє) функція `getElement` перевіряє тип через `instanceof` і кидає зрозумілу помилку, якщо елемента немає:

```ts
function getElement<T extends Element>(
  selector: string,
  type: new () => T,
  parent: ParentNode = document,
): T {
  const element = parent.querySelector(selector);
  if (!(element instanceof type)) {
    throw new Error("Missing or wrong element: " + selector);
  }
  return element;
}
```

## Перевірки

**Лінтер і збірка** (локально, `client/`, код із гілки `lab-06`):

![npm run lint і npm run build](img/lab06-lint-build.png)

Розміри збірки (`vite build`, 10 модулів):

| Файл | Розмір | gzip |
| --- | --- | --- |
| `catalog.html` | 13,85 kB | 3,08 kB |
| `index.html` | 8,64 kB | 2,49 kB |
| `platforms.html` | 6,17 kB | 1,91 kB |
| `assets/theme-*.css` | 13,56 kB | 2,97 kB |
| `assets/catalog-*.js` | 5,57 kB | 2,27 kB |
| `assets/theme-*.js` | 1,28 kB | 0,64 kB |

У `lint` `eslint` запускається з `--max-warnings 0`, тому будь-яке попередження вважається помилкою.

**Локальна перевірка збірки.** `npm run preview` віддає `/dbnit/lab-06/catalog.html` і `/dbnit/lab-06/data/modules.json` зі статусом 200. Шлях `/dbnit/lab-06/` задає `base` у `vite.config.ts`: кожна версія лабораторної лежить у своїй теці на GitHub Pages.

**Опублікована версія** працює: каталог показує всі 24 модулі.

![Каталог на опублікованій версії](img/lab06-catalog.png)

**Lighthouse** (опублікована версія, мобільний режим за замовчуванням):

| Сторінка | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| `index.html` | 92 | 100 | 100 | 100 |
| `catalog.html` | 94 | 100 | 100 | 100 |
| `platforms.html` | 92 | 100 | 100 | 100 |

![Lighthouse: index.html](img/lab06-lighthouse-index.png)

![Lighthouse: catalog.html](img/lab06-lighthouse-catalog.png)

![Lighthouse: platforms.html](img/lab06-lighthouse-platforms.png)

**W3C** (опублікована версія):

| Сторінка | HTML: помилки / попередження | Перевірити |
| --- | --- | --- |
| `index.html` | 0 / 0 | <https://validator.w3.org/nu/?doc=https://ksusy.github.io/dbnit/lab-06/> |
| `catalog.html` | 0 / 0 | <https://validator.w3.org/nu/?doc=https://ksusy.github.io/dbnit/lab-06/catalog.html> |
| `platforms.html` | 0 / 0 | <https://validator.w3.org/nu/?doc=https://ksusy.github.io/dbnit/lab-06/platforms.html> |

CSS (`catalog.html`, <https://jigsaw.w3.org/css-validator/validator?uri=https://ksusy.github.io/dbnit/lab-06/catalog.html>): 0 помилок і 6 повідомлень «CSS variables are currently not statically checked». Валідатор не може перевірити значення зі змінних `var(--…)`, це не помилка стилів.

## Помилки, які виявив компілятор

### Помилки, знайдені під час перенесення

Під час перенесення `app.js` на TypeScript компілятор знайшов два місця, які в JavaScript працювали лише випадково. Щоб показати їх для звіту, я повернула в копію `src/app.ts` гілки `lab-06` два рядки з `js/app.js` лабораторної 5 і запустила `npx tsc --noEmit`:

```text
src/app.ts(94,10): error TS18048: 'option' is possibly 'undefined'.
src/app.ts(185,5): error TS2322: Type 'number' is not assignable to type 'string'.
```

| Код лабораторної 5 | Що не так | Виправлення в `app.ts` |
| --- | --- | --- |
| `return option.textContent;` у `categoryLabel` | `find` повертає `undefined`, якщо категорії немає в списку; у JavaScript це падіння `TypeError` під час показу картки | `return option?.textContent ?? value;` (рядок 94) — невідома категорія показується своїм кодом |
| `count.textContent = allModules.filter(…).length;` | `textContent` чекає рядок, а `length` — число; браузер мовчки перетворював його сам | `String(…)` (рядок 185) — перетворення видно в коді |

### Перевірка повноти `switch`

Другий приклад — навмисний: я додала до `LoadState` новий стан `{ status: "empty" }` і запустила `npx tsc`:

```text
src/app.ts(214,13): error TS2322: Type '{ status: "empty"; }' is not assignable to type 'never'.
```

![Помилка tsc](img/lab06-tsc-error.png)

Компілятор вказує на рядок 214, де в `render` стоїть `const unreachable: never = state`. Новий стан не оброблено в `switch`, тому він потрапляє в `default`, а в `never` його присвоїти не можна. Після повернення файлу до початкового вигляду збірка знову проходить.

Ще два приклади з того ж запуску (тимчасовий файл, який я видалила):

| Код | Помилка |
| --- | --- |
| `const first = [1, 2, 3][5]; first.toFixed();` | `TS18048: 'first' is possibly 'undefined'` (через `noUncheckedIndexedAccess`) |
| `const x: any = 1;` | `tsc`: `TS6133` (змінна не використана); ESLint: `no-explicit-any` і `no-unused-vars` |

## Труднощі та рішення

- **`includes` не приймає `unknown`.** `list.includes(value)` чекає значення вузького типу, а в перевірці воно `unknown`. Використала `list.some((item) => item === value)`, пояснення залишила в коментарі.
- **Три HTML-сторінки.** Vite за замовчуванням збирає одну; у `vite.config.ts` описано три входи (`index`, `catalog`, `platforms`).

## Висновок

Сайт переведено на TypeScript у строгому режимі з додатковими перевірками, збірка на Vite проходить. Типи предметної області зібрані в `src/types/`, а дані з `fetch` проходять явну перевірку перед використанням. `npm run lint` проходить без помилок і попереджень, `any` у коді немає. Збірка опублікована, Lighthouse дає 100 у доступності, найкращих практиках і SEO. Бонус із перевіркою перед комітом зроблено, `ApiResponse<T>` залишила для лабораторної 8, коли з'явиться API.

## Використання ШІ

| Інструмент | Для чого | Як перевірила |
| --- | --- | --- |
| Claude Code (Opus, Sonnet, Haiku) | План, чернетки типів, перевірки даних і перенесення `app.js` на TypeScript, налаштування ESLint, Prettier, Husky і workflow; чернетка цього звіту й знімків екрана | Прочитала кожен рядок; сама запустила `npm run lint` і `npm run build`; перевірила опублікований каталог у браузері |
| Antigravity CLI (Gemini) | Незалежне рев'ю за вимогами лабораторної | Перевірила кожне зауваження перед виправленням |
