# Лабораторна робота 8. REST API на Node.js та Express

**Виконала:** Ксенія Магаляс, група 51-381

## Тема і мета

**Тема:** Node.js та Express: сервер і REST API.

**Мета:** розробити серверну частину проєкту у вигляді REST API з коректними статусами, валідацією та обробкою помилок.

## Посилання

- Репозиторій: <https://github.com/ksusy/dbnit>
- Версія цієї роботи: <https://ksusy.github.io/dbnit/lab-08/> (на сторінці працює лише клієнт; сам API у цій лабораторній запускається локально)
- Усі версії проєкту: <https://ksusy.github.io/dbnit/>
- Pull request: <https://github.com/ksusy/dbnit/pull/51>
- Тег: `v0.8.0`, гілка `lab-08`

## Структура каталогу `server/`

```text
server/
  package.json, tsconfig.json, eslint.config.js
  .env.example            ключі PORT і CORS_ORIGIN без значень
  requests/               колекція Bruno: 16 запитів + середовище local
  src/
    index.ts              запускає сервер
    app.ts                збирає конвеєр middleware
    config.ts             читає й перевіряє змінні середовища
    errors.ts             клас ApiError (статус, код, повідомлення, details)
    validate.ts           parseBody (422) і parseQuery (400)
    routes/               адреса + метод → функція контролера
    controllers/          читає запит, перевіряє його, формує відповідь
    services/             правила: пошук, фільтри, сортування, 404, 409
    repositories/         сховище даних (у лабораторній 8 — пам'ять)
    schemas/              Zod-схеми: Module, ListQuery
    middleware/           logger, not-found, error-handler
```

Призначення шарів:

| Шар | Що робить | Чого не робить |
| --- | --- | --- |
| `routes` | Зв'язує метод і адресу з контролером | Не містить логіки |
| `controllers` | Бере дані з `req`, викликає валідацію й сервіс, ставить статус | Не знає, де лежать дані |
| `services` | Бізнес-правила: фільтри, сортування, пагінація, 404, 409 | Не знає про `req`/`res`; помилку описує через `ApiError` з кодом статусу, а відповідь формує обробник |
| `repositories` | Читає й пише записи | Не знає правил |
| `middleware` | Логування, 404 для невідомих адрес, фінальна обробка помилок | |
| `config` | Змінні середовища | |

## Таблиця маршрутів

Основна сутність — модуль каталогу. Ідентифікатор в адресі — `slug` (наприклад `audit-trail-ai`), а не число.

| Метод | Адреса | Параметри / тіло | Успіх | Помилки |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/modules` | query: `page`, `limit` (1-100, за замовчуванням 20), бонус: `q`, `category`, `kind`, `sort` | `200` `{ data, meta }` | `400` некоректний query |
| `GET` | `/api/v1/modules/:slug` | `slug` в адресі | `200` модуль | `404` |
| `POST` | `/api/v1/modules` | JSON: `slug`, `kind`, `category`, `plan`, `summary`, `description`, `platforms` | `201` модуль + заголовок `Location` | `400` зламаний JSON, `409` такий `slug` вже є, `422` невалідні поля |
| `PATCH` | `/api/v1/modules/:slug` | JSON: будь-які поля, крім `slug`; щонайменше одне | `200` оновлений модуль | `400`, `404`, `422` |
| `DELETE` | `/api/v1/modules/:slug` | | `204` без тіла | `404` |
| будь-який | невідома адреса | | | `404` `NOT_FOUND` |

`500 INTERNAL_ERROR` повертає завершальний обробник для будь-якої помилки, яку код не очікував. Ця гілка в перевірці нижче не відтворювалась: я не вставляла в код навмисну помилку.

## Виконання вимог

| Вимога | Результат |
| --- | --- |
| Окремий каталог `server/` з власним `package.json` | Є, TypeScript + Express 5, `type: module` |
| Шари: маршрути, контролери, сервіси, сховище, middleware, конфігурація | Окремі каталоги, див. структуру вище; маршрут не імпортує репозиторій |
| П'ять операцій для сутності, список із пагінацією | `GET` список, `GET` один, `POST`, `PATCH`, `DELETE`; `?page=&limit=` і `meta` з `total`, `totalPages` |
| Валідація POST і PATCH | Одна Zod-схема `ModuleSchema`; для PATCH з неї виводиться `ModuleChangesSchema` |
| Єдиний формат помилки зі списком полів | `{ "error": { "code", "message", "details": [{ "field", "message" }] } }` для всіх помилок, зокрема 404 невідомої адреси |
| Статуси 400 / 404 / 409 / 422 / 500 | Усі п'ять реалізовані; 500 не відтворювалась на живому сервері (див. вище) |
| `201` + `Location`, `204` для видалення | Перевірено, див. приклади |
| Логування запитів і завершальний обробник помилок | `logger` пише метод, адресу, статус і час; `errorHandler` реєструється останнім |
| Внутрішні подробиці не потрапляють клієнту | Для невідомої помилки відповідь лише `Internal server error`, справжня помилка йде в `console.error` |
| `PORT`, `CORS_ORIGIN` у змінних середовища, `.env.example` | `config.ts` перевіряє їх Zod-схемою; `.env` у `.gitignore`, `.env.example` у репозиторії |
| Колекція запитів у репозиторії | `server/requests/`: 16 запитів Bruno з перевірками (`assert`) статусу й коду помилки |
| Бонус: `?category=&kind=&q=&sort=` | Зроблено (`sort`: `slug`, `-slug`, `createdAt`, `-createdAt`) |
| Бонус: обмеження частоти запитів | Не зроблено. Згідно з рішеннями проєкту це відбудеться після лабораторної 10 |

Відхилення від початкового плану: в адресі використано `/:slug`, а не `/:id`, бо `slug` — природний унікальний ключ модуля, і клієнт вже працює з ним.

## Пояснення рішень

### Шлях запиту через шари

Запит проходить `route → controller → service → repository`. Кожен шар знає тільки про сусіда нижче, тому, наприклад, заміна пам'яті на базу даних у лабораторній 9 зачепить лише файл репозиторію. Контролер дуже тонкий:

```ts
export function create(req: Request, res: Response) {
  const created = service.createModule(parseBody(ModuleSchema, req.body));
  res.status(201).location(`/api/v1/modules/${created.slug}`).json(created);
}
```

Сервіс перевіряє правила й кидає `ApiError`. Контролер не ловить помилки: Express 5, на відміну від Express 4, сам передає в завершальний обробник і відхилені проміси з `async`-функцій, тож `try/catch` у кожному маршруті не потрібен.

### Одна схема Zod для клієнта й сервера

Схема `ModuleSchema` лежить у `server/src/schemas/module.ts` і залежить лише від `zod`. Її імпортують і сервер, і клієнт (`client/src/validate.ts`, `client/src/types/module.ts`), тому правила форми й API не можуть розійтись. Тип `Module` виводиться зі схеми, а не пишеться вдруге руками.

```ts
export const ModuleSchema = z.strictObject({
  slug,
  kind: z.enum(KINDS),
  ...
});

export const ModuleChangesSchema = ModuleSchema.omit({ slug: true })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Send at least one field to change");
```

`strictObject` відхиляє зайві ключі (помилка в назві поля дає 422, а не мовчки губиться). Для PATCH усі поля необов'язкові, `slug` змінювати не можна, але порожнє тіло `{}` теж помилка.

### Який статус для якої помилки

| Ситуація | Статус | Чому |
| --- | --- | --- |
| Зламаний JSON, некоректний query | `400` | Запит не можна навіть розібрати або він сформований неправильно |
| Тіло — валідний JSON, але поля не відповідають схемі | `422` | Запит зрозумілий, але зміст неприйнятний |
| Немає такого `slug` або адреси | `404` | Ресурсу не існує |
| `POST` з `slug`, який уже є | `409` | Конфлікт зі станом сховища |

Помилку не можна повертати зі статусом `200` і текстом у тілі: клієнт (і `fetch`, і Bruno) орієнтується на статус, а `res.ok` для `200` буде `true`.

```ts
// Bad body = well-formed request, wrong content: 422
export function parseBody<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(422, "VALIDATION_ERROR", "Request body is invalid", toDetails(result.error));
  }
  return result.data;
}
```

### Порядок middleware й завершальний обробник

Порядок реєстрації в `app.ts` і є порядком виконання:

```ts
app.use(cors({ origin: config.corsOrigin }));
app.use(logger);
app.use(express.json());
app.use("/api/v1/modules", modulesRouter);
app.use(notFound);
app.use(errorHandler);
```

`notFound` стоїть після маршрутів: до нього запит дійде, лише якщо жоден маршрут не підійшов. `errorHandler` має чотири параметри — за цим Express і впізнає обробник помилок — тому він останній. Він розрізняє `ApiError` (наші статуси), помилку розбору JSON (400) і все інше (500 без подробиць у відповіді):

```ts
} else {
  // Log the real error, never show it to the client
  console.error(err);
  send(res, 500, "INTERNAL_ERROR", "Internal server error");
}
```

### Конфігурація зі змінних середовища

`config.ts` перевіряє `process.env` Zod-схемою ще до запуску сервера. `CORS_ORIGIN` має бути чистим origin без шляху й слеша наприкінці, бо браузер надсилає саме так. Якщо змінної немає, сервер не стартує й називає ключі, але не значення (вони можуть бути секретами):

```ts
console.error(`Invalid or missing environment variables: ${badKeys}. See .env.example.`);
process.exit(1);
```

Це відповідь на питання «що буде без потрібної змінної»: сервер одразу зупиняється з поясненням, а не працює з порожнім портом. `.env.example` показує, які ключі потрібні, не розкриваючи значень.

## Перевірки

### Статичні перевірки

На гілці `lab-08`: `tsc --noEmit` без помилок; `npm run lint` у `server/` (ESLint з `--max-warnings 0` і Prettier) проходить; без змінних `PORT` і `CORS_ORIGIN` сервер завершується з кодом 1 і повідомленням `Invalid or missing environment variables: ...`.

### Приклади запитів і відповідей

Запити виконано `curl`-ом проти сервера з гілки `lab-08` (тег `v0.8.0`) на порту 3995 (змінні `PORT=3995`, `CORS_ORIGIN=http://localhost:5173`). Нижче — стислі витяги, у яких я прибрала довгі поля.

#### Успішні сценарії

`GET /api/v1/modules?limit=2&page=1`:

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"data":[ ...2 модулі... ],"meta":{"page":1,"limit":2,"total":24,"totalPages":12}}
```

`POST /api/v1/modules` з коректним тілом:

```http
HTTP/1.1 201 Created
Location: /api/v1/modules/demo-rule
Content-Type: application/json; charset=utf-8

{"slug":"demo-rule","kind":"RULE","category":"naming","plan":"FREE", ... ,"createdAt":"2026-12-08T03:03:50.976Z","updatedAt":"2026-12-08T03:03:50.976Z"}
```

`PATCH /api/v1/modules/demo-rule` з тілом `{"plan":"VIP"}` повернув `200`, поле `plan` стало `VIP`, `updatedAt` змінився. `DELETE /api/v1/modules/demo-rule` повернув `204` без тіла.

Фільтр і сортування: `GET /api/v1/modules?kind=SKILL&sort=-slug&limit=1` повернув `200` з модулем `updated-at-trigger`.

#### Помилкові сценарії

| Запит | Статус | `error.code` |
| --- | --- | --- |
| `POST` з `{"slug":"Bad Slug","kind":"NOPE"}` | `422` | `VALIDATION_ERROR`, у `details` 7 полів |
| `POST` з `{bad json` | `400` | `BAD_REQUEST`, `Request body is not valid JSON` |
| `POST` з уже існуючим `slug` | `409` | `CONFLICT` |
| `GET /modules/no-such-module` | `404` | `NOT_FOUND` |
| `DELETE` вдруге того самого модуля | `404` | `NOT_FOUND` |
| `GET /modules?limit=0` | `400` | `BAD_REQUEST`, `details[0].field` = `limit` |
| `PATCH` з тілом `{}` | `422` | `VALIDATION_ERROR`, `field` = `body` |
| `GET /api/v1/nothing` | `404` | `NOT_FOUND`, `Route not found` |

Відповідь на `limit=0`:

```json
{"error":{"code":"BAD_REQUEST","message":"Query string is invalid","details":[{"field":"limit","message":"Too small: expected number to be >=1"}]}}
```

#### CORS

Із заголовком `Origin: http://localhost:5173` сервер відповів `Access-Control-Allow-Origin: http://localhost:5173`. Із чужим `Origin: http://evil.example` він теж віддав той самий заголовок зі значенням дозволеного origin: запит виконується, але браузер не віддасть сторінці чужого сайту відповідь, бо origin у заголовку не збігається з origin сторінки.

#### Журнал сервера

Для запитів вище `logger` вивів, наприклад:

```text
GET /api/v1/modules?limit=0 400 4ms
POST /api/v1/modules 201 54ms
POST /api/v1/modules 409 2ms
DELETE /api/v1/modules/demo-rule 204 1ms
```

## Скріншоти

Це вивід `curl`, відрендерений у простій сторінці, а не вікно Bruno.

![Успішні відповіді: GET зі сторінкою, POST 201 з Location, DELETE 204](img/lab08-curl-success.png)

![Помилки: 422 зі списком полів, 404, 400](img/lab08-curl-errors.png)

## Знайдені й виправлені проблеми

Ці проблеми знайдено під час перевірки перед комітами. Виправлення увійшли в коміти лабораторної до злиття, тому окремих `fix`-комітів в історії немає.

| Проблема | Як виявлено | Виправлення |
| --- | --- | --- |
| Помилки клієнта, які кидає не наш код (наприклад, задовге тіло запиту), поверталися як 500 | Перевірка перед комітами: запити з некоректними даними | Обробник бере 4xx-статус із самої помилки й будує `code` зі стандартної назви статусу (`STATUS_CODES`) |
| Можна було передати одну платформу двічі | Перевірка перед комітами: рев'ю схеми | `.refine` перевіряє, що в списку немає повторів: «List each platform once» |
| Текстові поля без верхньої межі довжини | Перевірка перед комітами: рев'ю схеми | `slug` до 60, `summary` до 160, `description` до 500 символів |
| `CORS_ORIGIN` зі слешем у кінці або шляхом ніколи не збігся б з `Origin` браузера | Перевірка перед комітами: рев'ю конфігурації | Сервер приймає лише чисте походження (`URL.canParse(value) && new URL(value).origin === value`) і інакше не стартує |

## Труднощі та рішення

- **Різниця між 400 і 422.** Треба було вирішити, який статус для якої «поганої» вхідної ситуації. Правило: зламаний JSON і query — це `400`, добре сформоване тіло з поганими значеннями — `422`.
- **Одна схема для клієнта й сервера.** Схема має залежати лише від `zod`, інакше клієнт потягне серверні модулі. Тому вона лежить окремо в `schemas/` і не імпортує нічого з Express.
- **Сховище в пам'яті.** Дані завантажуються з `client/public/data/modules.json` під час старту й пропадають після перезапуску. У коді це позначено коментарем `shortcut:`; заміна на PostgreSQL — лабораторна 9.
- **Колекція Bruno залежить від порядку.** Запити створюють, змінюють і видаляють `bruno-test-module`, тому її треба запускати цілком на свіжому сервері.

## Висновок

Я зробила REST API на Express із п'ятьма операціями над модулями, пагінацією, фільтрами, спільною Zod-схемою та єдиним форматом помилок. Код розділений на шари, і жоден маршрут не звертається до сховища напряму. Статуси `201`, `204`, `400`, `404`, `409`, `422` перевірила `curl`-ом на запущеному сервері. Сховище поки в пам'яті, обмеження частоти запитів не зроблено. Колекція з 16 запитів Bruno лежить у `server/requests/`, але в цій роботі я її не запускала.

## Використання ШІ

| Інструмент | Для чого | Як перевірила |
| --- | --- | --- |
| Claude Code (Opus, Sonnet, Haiku) | План, код `server/`, колекція запитів, перевірка за чеклістом і методичкою, механічні перевірки, цей звіт | Запустила сервер, перевірила відповіді `curl`-ом, `tsc` і лінтер; звірила зауваження з кодом перед виправленням |
| Antigravity CLI (Gemini) | Незалежне рев'ю за вимогами лабораторної | Перевірила кожне зауваження перед виправленням |
