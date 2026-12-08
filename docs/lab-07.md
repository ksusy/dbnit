# Лабораторна робота 7. React: компонентний інтерфейс застосунку

**Виконала:** Ксенія Магаляс, група 51-381

## Тема і мета

**Тема:** React: компоненти, стан і побічні ефекти.

**Мета:** перебудувати інтерфейс проєкту на React із компонентною структурою, керуванням станом і маршрутизацією.

## Посилання

- Репозиторій: <https://github.com/ksusy/dbnit>
- Версія цієї роботи: <https://ksusy.github.io/dbnit/lab-07/> (адреси з хешем, наприклад `#/catalog`)
- Усі версії проєкту: <https://ksusy.github.io/dbnit/>
- Pull request: <https://github.com/ksusy/dbnit/pull/44>
- Тег: `v0.7.0`

## Дерево компонентів і стан

Клієнт у каталозі `client/src`. Праворуч у дереві — маршрут або де живе стан і чому.

```text
App                       HashRouter + Routes
├─ HomePage               /
│  └─ Layout              sidebar={<SectionNav />}
├─ CatalogPage            /catalog і /catalog/:slug
│  │                      стан: selected, query, дані (useFetch), фільтри category/kind в URL
│  └─ Layout              sidebar={<CategorySidebar />}
│     ├─ Header           (NavLink, ThemeToggle: стан теми живе в ньому)
│     ├─ Filters          без стану: query/category/kind приходять props, зміни йдуть вгору
│     ├─ ModuleGrid       без стану
│     │  └─ ModuleCard    без стану: selected і onToggle/onOpen приходять props
│     ├─ SelectionBar     власний стан: результат копіювання (його більше ніхто не читає)
│     ├─ SuggestForm      власний стан: values, errors, sent (їх більше ніхто не читає)
│     ├─ ModuleModal      рендериться, лише коли slug є в URL
│     ├─ CategorySidebar  без стану: лічильники рахує з props.modules
│     └─ Footer
├─ PlatformsPage          /platforms (Layout + SectionNav)
└─ NotFoundPage           * (будь-яка інша адреса, Layout)
```

| Стан | Де живе | Чому там |
| --- | --- | --- |
| Дані модулів і стан завантаження | `CatalogPage` через `useFetch` | Потрібні сітці, бічній панелі, модальному вікну й лічильнику |
| `selected` (вибрані модулі) | `CatalogPage` | Картки їх позначають, `SelectionBar` будує з них команду |
| `query`, `category`, `kind` | `CatalogPage`; `category` і `kind` беруться з URL (`?cat=`, `?kind=`) | Спільні для фільтрів і сітки; адресу можна переслати |
| Який модуль відкрито | URL (`/catalog/:slug`) | «Назад» і пряме посилання працюють самі |
| `values`, `errors`, `sent` форми | `SuggestForm` | Решті сторінки вони не потрібні |
| Відфільтрований перелік, «Showing N of M», лічильники категорій | Не зберігаються, обчислюються під час рендеру | Одне джерело правди |

Коміти лабораторної (6):

| Коміт | Зміст |
| --- | --- |
| `1d2a3ec` | `build: move the client to React with HashRouter (#38)` |
| `193a322` | `feat: add catalog page components (#39)` |
| `df67e94` | `feat: add module details route and modal (#40)` |
| `5a8f7de` | `feat: add suggest form with validation (#41)` |
| `30f8544` | `refactor: move data loading into a useFetch hook (#42)` |
| `9c26704` | `feat: add not-found page (#43)` |

## Виконання вимог

| Вимога | Результат |
| --- | --- |
| React + Vite + TypeScript | `react`, `react-dom`, `react-router`, `@vitejs/plugin-react`; кореневий `App`, точка монтування в `main.tsx` |
| 6+ компонентів із типізованими props | 12 компонентів у `components/` та 4 сторінки; компоненти з props мають `interface …Props` (`Layout`, `Header`, `Filters`, `ModuleGrid`, `ModuleCard`, `ModuleModal`, `SelectionBar`, `SuggestForm`, `CategorySidebar`, …) |
| Спільний стан піднято до предка, похідне обчислюється | Вибір, пошук і дані в `CatalogPage`; `visible`, лічильник і підрахунки категорій обчислюються |
| Перелік із ключами, без індексу | `key={module.slug}` у `ModuleGrid`; `key={category}`, `key={kind}` у списках варіантів |
| Контрольована форма з валідацією | `SuggestForm`: усі поля з `value`/`checked` і `onChange`, правила в `validateSuggestion` |
| Ефект із cleanup, три стани | `useFetch`: `AbortController`, `abort()` у cleanup; `loading` / `error` (кнопка Retry) / `ready` |
| Маршрутизація | `HashRouter`: `/`, `/catalog`, `/catalog/:slug`, `/platforms`, `*` |
| Назад і поділитися посиланням | Деталі відкриваються пушем у історію, «Назад» їх закриває; пряме посилання `#/catalog/pk-missing` відкриває модальне вікно |
| Бонус: власний хук | `useFetch<T>()` |
| Бонус: сторінка для неіснуючого маршруту | `NotFoundPage`; також показується для невідомого slug |

Відхилення від початкового плану: у плані були компоненти `CategoryTabs` і `SearchBar`, а також маршрут `/catalog/:id`. У коді бічна панель `CategorySidebar` і форма фільтрів `Filters` (пошук + два `select`), а ключем і частиною адреси є `slug`, бо в даних `modules.json` поля `id` немає, а `slug` унікальний. Унікальність перевіряє `parseModules`.

Zod у цій лабораторній не підключала (за планом — з лабораторної 8): дані з `modules.json` перевіряє власна функція `parseModules` (захисти типів).

## Пояснення рішень

### Де живе стан і що обчислюється

Вибір модулів і пошук потрібні кільком компонентам одразу (картки, панель вибору, лічильник), тому стан живе в найближчому спільному предку, `CatalogPage`. Нижче він передається props і піднімається назад колбеками:

```tsx
const text = query.trim().toLowerCase();
const visible = (allModules ?? []).filter(
  (item) =>
    (item.slug + " " + item.summary).toLowerCase().includes(text) &&
    (category === "" || item.category === category) &&
    (kind === "" || item.kind === kind),
);
```

`visible` я не зберігаю в стані: якби були два списки (усі й відфільтровані), вони розійшлися б. Так само рахуються «Showing 3 of 24 modules» і числа біля категорій. `ModuleCard`, `ModuleGrid`, `Filters` власного стану не мають: однакові props дають однаковий вигляд.

Вибір змінюється у функціональній формі, щоб новий `Set` будувався з останнього значення, а не із застарілого:

```tsx
setSelected((previous) => {
  const next = new Set(previous);
  if (next.has(slug)) {
    next.delete(slug);
  } else {
    next.add(slug);
  }
  return next;
});
```

Новий `Set` потрібен тому, що React порівнює посилання: змінений на місці `Set` лишився б тим самим об'єктом і перемальовування не було б.

### Ключі: `slug`, а не індекс

```tsx
{modules.map((module) => (
  <ModuleCard
    key={module.slug}
    module={module}
    selected={selected.has(module.slug)}
    onToggle={onToggle}
    // …
  />
))}
```

Ключ каже React, яка картка яка, коли список змінюється. Після пошуку чи фільтра картки зникають і з'являються. Прапорець вибору контрольований (його значення береться з `selected`), тому неправильні ключі не перенесли б позначку «Select». Вони перенесли б стан DOM, який React зберігає за ключем: фокус на кнопці та значення неконтрольованих елементів. З індексом як ключем нова нульова картка успадкувала б DOM попередньої. Зі `slug` цей стан завжди прив'язаний до самого модуля. `slug` стабільний і унікальний: дублікат `parseModules` відхиляє з помилкою.

### Ефект із cleanup і три стани: `useFetch`

```ts
useEffect(() => {
  const controller = new AbortController();
  fetch(url, { signal: controller.signal })
    // … .then(...) parses the response and sets the "ready" state
    .catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setState({ status: "error", message: errorMessage });
    });
  return () => controller.abort();
}, [url, parse, errorMessage, attempt]);
```

Функція, яку повертає ефект, виконується, коли компонент зникає або ефект запускається знову. Вона скасовує запит, щоб відповідь, яка прийшла пізно, не оновила стан компонента, якого вже немає. Скасування не вважається помилкою, тому `AbortError` ігнорується (також його дає подвійний запуск ефекту в `StrictMode`).

Стан описаний одним типом, тому неможливі суперечливі комбінації на зразок «завантажується і є дані»:

```ts
type LoadState<T> =
  { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };
```

Логіку я винесла в окремий хук, щоб `CatalogPage` не містила деталей `fetch`. Кнопка Retry збільшує лічильник `attempt`, і ефект запускається знову.

### Маршрутизація й посилання

`HashRouter` не потребує налаштувань сервера: GitHub Pages не вміє віддавати `index.html` для адрес на кшталт `/catalog/pk-missing`, а частина після `#` до сервера не доходить.

```tsx
<Route path="/catalog" element={<CatalogPage />}>
  <Route path=":slug" element={null} />
</Route>
```

Вкладений маршрут без елемента: `CatalogPage` лишається змонтованою, коли відкрито `/catalog/:slug`, тому дані, фільтри та вибір не губляться, а `ModuleModal` з'являється, лише коли `slug` знайдено в даних. Фільтри `?cat=` і `?kind=` зберігаються в адресі (непридатне значення означає «All»); зміни фільтрів пишуться з `replace`, щоб набір тексту не засмічував історію «Назад».

### Контрольована форма

Кожне поле має `value` (або `checked`) із стану `values` і `onChange`, тобто стан React — єдине джерело істини, а не DOM. Помилки з'являються після спроби відправити; далі поле, що вже має помилку, перевіряється при кожній зміні, щоб повідомлення зникало, щойно значення виправлено. Перше помилкове поле отримує фокус, помилка пов'язана з полем через `aria-describedby`. Правила зібрані в одній чистій функції `validateSuggestion`, без залежностей від React.

## Скріншоти

Стани завантаження каталогу (знімки з опублікованої версії; для станів `loading` і `error` запит `data/modules.json` у браузері штучно затримано чи повернуто з помилкою 500).

**Loading.** Фільтри вимкнені, підказка «Loading modules…», лічильники в бічній панелі порожні:

![Стан loading](img/lab07-loading.png)

**Error.** Зрозуміле повідомлення і кнопка Retry:

![Стан error](img/lab07-error.png)

**Ready.** Дані завантажено; відкрито адресу `#/catalog?cat=indexes&kind=RULE`, вона відновлює фільтри, виведено «Showing 3 of 24 modules», лічильники категорій обчислені:

![Стан ready з фільтрами з адреси](img/lab07-ready-filter.png)

**Деталі за прямим посиланням.** Відкрито адресу `#/catalog/pk-missing`:

![Модальне вікно за прямим посиланням](img/lab07-details.png)

**Помилки форми** після натискання «Send suggestion» без даних; фокус на першому помилковому полі:

![Помилки валідації форми](img/lab07-form-errors.png)

**Неіснуючий маршрут.** Відкрито адресу `#/nothing-here`:

![Сторінка 404](img/lab07-404.png)

## Труднощі та рішення

- **Швидкий набір у пошуку губив літери.** Роутер оновлює адресу з невеликим запізненням, тому текст пошуку, окрім адреси, лежить ще й у власному стані `query`; адреса записується з `replace`. Для переходів за посиланням і кнопкою «Назад» текст знову береться з адреси.
- **Фокус при закритті модального вікна.** Після «Close» чи «Назад» фокус повертається на картку, що відкрила вікно. За прямим посиланням такої картки немає, тому фокус переходить на рядок статусу, а не губиться на `<body>`.
- **Подвійний запуск ефекту в `StrictMode`.** У розробці React запускає ефект двічі, тож перший запит скасовується навмисно; саме тому `AbortError` обробляється окремо від справжніх помилок.
- **Кнопка Retry зникає після натискання.** Перед повторним запитом фокус переводиться на рядок статусу, інакше він загубився б.

## Висновок

Інтерфейс переписано на React з TypeScript: 12 компонентів і 4 сторінки з типізованими props. Спільний стан піднято до `CatalogPage`, а відфільтрований перелік і лічильники обчислюються, не зберігаються. Дані завантажує хук `useFetch` зі скасуванням запиту в cleanup і трьома станами. Адреси `#/catalog`, `#/catalog/:slug` і фільтри в запиті можна відкрити напряму, «Назад» працює. Відхилення від плану (назви компонентів, `slug` замість `id`) пояснені вище.

## Використання ШІ

| Інструмент | Для чого | Як перевірила |
| --- | --- | --- |
| Claude Code (Opus, Sonnet, Haiku) | План, чернетки компонентів, `useFetch`, форми й маршрутів; автоматичні перевірки (lint, збірка, заборонені патерни) | Прочитала кожен рядок; `npm run lint`, `npm run build`; перевірила на опублікованій версії три стани, прямі посилання й форму |
| Antigravity CLI (Gemini) | Незалежне рев'ю за вимогами лабораторної | Перевірила кожне зауваження перед виправленням |
