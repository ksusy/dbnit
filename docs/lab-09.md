# Лабораторна робота 9. База даних і повний цикл роботи з даними

**Виконала:** Ксенія Магаляс, група 51-381

## Тема і мета

**Тема:** бази даних у вебзастосунку: моделювання, запити, інтеграція.

**Мета:** спроєктувати схему даних проєкту, підключити базу до сервера й забезпечити повний цикл роботи з даними від інтерфейсу до сховища.

## Посилання

- Репозиторій: <https://github.com/ksusy/dbnit>
- Версія цієї роботи: <https://ksusy.github.io/dbnit/lab-09/>
- Усі версії проєкту: <https://ksusy.github.io/dbnit/>
- Pull request: <https://github.com/ksusy/dbnit/pull/58>
- Тег: `v0.9.0`

Опублікована копія на GitHub Pages працює лише на читання: API там немає, тому каталог читає `data/modules.json`, а додавання, зміна й видалення приховані. Повний ланцюжок «інтерфейс — API — база» я перевіряла локально (див. «Наскрізна перевірка»). База для всіх прикладів нижче — локальний PostgreSQL у Docker.

## Що зроблено

| Частина | Файли |
| --- | --- |
| Міграції | `server/migrations/20261107093000_create-catalog.sql`, `server/migrations/20261108110000_add-module-indexes.sql` |
| Початкові дані | `server/src/db/seed.ts` (читає `client/public/data/modules.json`, 24 модулі) |
| Пул і транзакції | `server/src/db/pool.ts`, `DATABASE_URL` у `server/.env` (у репозиторії лише `server/.env.example` з ключами) |
| Репозиторій на Postgres | `server/src/repositories/modules.repository.ts`, `categories.repository.ts` |
| Помилки бази → HTTP | `server/src/middleware/error-handler.ts` |
| Клієнт підключено до API | `client/src/api.ts`, `ModuleForm.tsx`, `ModuleModal.tsx` |

Коміти лабораторної (6):

| Коміт | Зміст |
| --- | --- |
| `6a07254` | `feat: add database schema migration (#52)` |
| `0930413` | `feat: seed modules from JSON (#53)` |
| `a682454` | `feat: switch repository to Postgres (#54)` |
| `0f81027` | `feat: map constraint errors to 409 and 400 (#55)` |
| `25114c6` | `perf: add category-kind index and grouped counts (#56)` |
| `532e474` | `feat: connect catalog and module form to the API (#57)` |

## Схема даних

Побудована частина (це справді є в базі):

```mermaid
erDiagram
    categories ||--o{ modules : "category_id"
    modules ||--|{ module_platforms : "module_id"
    platforms ||--o{ module_platforms : "platform_id"

    categories {
        smallint id PK
        text slug UK
        text name
    }
    platforms {
        smallint id PK
        text slug UK
        text name
    }
    modules {
        bigint id PK
        text slug UK
        text kind "RULE SKILL AI PACK"
        smallint category_id FK
        text plan "FREE VIP"
        text summary
        text description
        timestamptz created_at
        timestamptz updated_at
    }
    module_platforms {
        bigint module_id PK, FK
        smallint platform_id PK, FK
    }
```

Заплановано на після лабораторної 10 (**цих таблиць у цій версії немає**, діаграма лише показує напрямок):

```mermaid
erDiagram
    users ||--o{ connections : "planned"
    connections ||--o{ check_runs : "planned"
    check_runs ||--o{ findings : "planned"
```

Чому саме так:

- `categories` і `platforms` — окремі таблиці-довідники, а не текст у `modules`. Назва живе в одному місці, а `slug` лишається стабільним значенням для API.
- `modules` ↔ `platforms` — зв'язок «багато до багатьох»: модуль працює з кількома інструментами, інструмент підтримує багато модулів. Такий зв'язок у схемі завжди дає проміжну таблицю `module_platforms`.
- Первинний ключ `module_platforms` складений `(module_id, platform_id)`. Він же забороняє вказати одну платформу двічі.
- Ключі `id` — `GENERATED ALWAYS AS IDENTITY`: номер видає база, і вставити свій вручну не можна.
- Правила видалення: категорію або платформу, на яку є посилання, видалити не можна (`RESTRICT`), а при видаленні модуля його зв'язки зникають разом з ним (`CASCADE`).

### Міграція

Файл `20261107093000_create-catalog.sql` (повністю; [на GitHub](https://github.com/ksusy/dbnit/blob/lab-09/server/migrations/20261107093000_create-catalog.sql)):

```sql
-- Up Migration

-- Lookup tables: names live in the DB, slugs stay the stable API values
CREATE TABLE categories (
  id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL
);

CREATE TABLE platforms (
  id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL
);

INSERT INTO categories (slug, name) VALUES
  ('structure', 'Structure'),
  ('keys-relations', 'Keys & relations'),
  ('indexes', 'Indexes'),
  ('triggers-timestamps', 'Triggers & timestamps'),
  ('constraints', 'Constraints'),
  ('naming', 'Naming'),
  ('business-logic', 'Business logic'),
  ('packs', 'Packs');

INSERT INTO platforms (slug, name) VALUES
  ('claude-code', 'Claude Code'),
  ('codex', 'Codex'),
  ('cursor', 'Cursor'),
  ('copilot', 'GitHub Copilot'),
  ('antigravity', 'Antigravity');

-- CHECKs repeat the Zod rules: the DB stays valid even if something skips the API
CREATE TABLE modules (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL UNIQUE
    CHECK (char_length(slug) <= 60 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text NOT NULL CHECK (kind IN ('RULE', 'SKILL', 'AI', 'PACK')),
  -- RESTRICT: a category that still has modules cannot be deleted
  category_id smallint NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  plan text NOT NULL CHECK (plan IN ('FREE', 'VIP')),
  summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 160),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (updated_at >= created_at)
);

-- Many-to-many; the composite PK also blocks a platform listed twice
CREATE TABLE module_platforms (
  -- CASCADE: deleting a module removes its platform links
  module_id bigint NOT NULL REFERENCES modules (id) ON DELETE CASCADE,
  platform_id smallint NOT NULL REFERENCES platforms (id) ON DELETE RESTRICT,
  PRIMARY KEY (module_id, platform_id)
);

-- Down Migration

DROP TABLE module_platforms;
DROP TABLE modules;
DROP TABLE platforms;
DROP TABLE categories;
```

Файл `20261108110000_add-module-indexes.sql` (повністю):

```sql
-- Up Migration
CREATE INDEX modules_category_id_kind_idx ON modules (category_id, kind);
CREATE INDEX modules_created_at_idx ON modules (created_at);
CREATE INDEX module_platforms_platform_id_idx ON module_platforms (platform_id);

-- Down Migration
DROP INDEX module_platforms_platform_id_idx;
DROP INDEX modules_created_at_idx;
DROP INDEX modules_category_id_kind_idx;
```

Індекс `module_platforms_platform_id_idx` потрібен тому, що первинний ключ `(module_id, platform_id)` допомагає шукати лише за `module_id`, а запит «усі модулі платформи» іде за `platform_id`.

## Виконання вимог

| Вимога | Результат |
| --- | --- |
| Схема з поясненням і зображенням зв'язків | ER-діаграма й пояснення нижче: `categories` 1→N `modules`, `modules` N↔M `platforms` через `module_platforms` |
| План розвитку схеми (не вимога лабораторної) | Таблиці `users` → `connections` → `check_runs` → `findings` показані окремою діаграмою як **заплановані**: у лабораторній 9 створено лише таблиці каталогу, у БД версії `lab-09` цих таблиць немає |
| Міграція (node-pg-migrate) | Два файли з `Up` і `Down`, текст нижче |
| Початкові дані (seed) | `seed.ts`: 24 модулі з `modules.json`, запуск удруге нічого не дублює (`ON CONFLICT (slug) DO NOTHING`) |
| `NOT NULL`, `UNIQUE (slug)`, `FOREIGN KEY`, `CHECK (kind IN …)` | Усі є в схемі; порушення показані в `psql` нижче |
| Пул, `DATABASE_URL` | `new pg.Pool({ connectionString })`, рядок підключення лише в `.env` |
| In-memory → Postgres-репозиторій | Логіку сховища замінено в репозиторії; сервіс і контролери стали `async`, фільтри й сортування переїхали в SQL, дубль slug тепер ловить `UNIQUE`. Окремо додано маршрут `/categories` |
| Параметризовані запити (`$1`, `$2`…) | Усі значення передаються параметрами. Єдина вставка в текст запиту — `ORDER BY`, і вона береться з константи, а не з введення |
| Порушення обмежень → 409/400 | `23505` → 409, `23503`/`23514`/`23502`/`22021` → 400. Деталі й обмеження нижче |
| Індекс `modules(category_id, kind)` + `EXPLAIN ANALYZE` до/після | Є, на 50 000 штучних рядків; для запиту списку індекс не вибрано, пояснення нижче |
| Наскрізно: форма → API → база, зміна, видалення | Перевірено локально, скріншоти нижче |
| Звіт: схема, міграція, запити, плани, помилки моделювання | Усі розділи є |
| Бонус: транзакція модуль + платформи | `insert` і `update` у `withTransaction`: модуль і його платформи зберігаються разом або не зберігаються взагалі |
| Бонус: лічильники одним `GROUP BY` | `categories.repository.ts`: кількість модулів у кожній категорії одним `LEFT JOIN … GROUP BY` |

## Пояснення рішень

### Обмеження на рівні бази, а не лише в Zod

Zod на сервері перевіряє запит першим, але база — останній рубіж: обмеження діє, хоч би яка програма до неї звернулася. Тому правила Zod (`kind`, довжини, формат slug) продубльовано як `CHECK` у міграції:

```sql
kind text NOT NULL CHECK (kind IN ('RULE', 'SKILL', 'AI', 'PACK')),
summary text NOT NULL CHECK (char_length(summary) BETWEEN 1 AND 160),
```

Якщо хтось додасть рядок прямо через `psql` або майбутній скрипт, неправильні дані все одно не потраплять у таблицю.

### Лише параметризовані запити

Значення передаються окремо від тексту запиту, тому не можуть стати його частиною. У репозиторії скрізь `$1, $2…`. Один фіксований `UPDATE` покриває будь-який PATCH: відсутнє в тілі поле — `null`, а `COALESCE` лишає старе значення:

```ts
`UPDATE modules SET
   kind = COALESCE($2, kind),
   category_id = COALESCE((SELECT id FROM categories WHERE slug = $3), category_id),
   summary = COALESCE($5, summary),
   ...
   updated_at = now()
 WHERE slug = $1`
```

Єдине місце, де в текст запиту підставляється рядок, — `ORDER BY`, бо в SQL порядок сортування не можна передати параметром. Тому значення береться з об'єкта-константи за ключем, який уже пройшов перевірку Zod:

```ts
const ORDER_BY: Record<ListQuery["sort"], string> = {
  slug: "m.slug ASC",
  createdAt: "m.created_at ASC, m.slug ASC",
  ...
};
```

### Транзакція для модуля й платформ

Створення модуля — це два записи: рядок у `modules` і рядки в `module_platforms`. Якщо другий крок впаде, перший не повинен лишитися «модулем без платформ». Тому обидва кроки в одній транзакції:

```ts
export async function withTransaction<T>(work: (client: pg.PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
```

`finally` обов'язковий: без `client.release()` з'єднання не повернеться в пул, і після кількох помилок пул вичерпається.

### Помилки бази — у зрозумілі відповіді

Дублікат slug перевіряється не окремим `SELECT`, а самим `UNIQUE`: два запити одночасно можуть обидва пройти `SELECT`, а база пропустить лише один. Помилка `23505` перетворюється на 409 з назвою поля:

```ts
} else if (err instanceof pg.DatabaseError && err.code === "23505") {
  const details =
    err.constraint === "modules_slug_key"
      ? [{ field: "slug", message: "This slug is taken" }]
      : [];
  send(res, 409, "CONFLICT", "A record with this key already exists", details);
}
```

Порушення `CHECK`, `NOT NULL`, `FOREIGN KEY` дають 400 без імені обмеження у відповіді (воно лише в логу): назви внутрішніх обмежень клієнту не потрібні.

### Пул і рядок підключення

`new pg.Pool({ connectionString: config.databaseUrl })` повторно використовує з'єднання замість нового на кожен запит. На пулі стоїть обробник `error`: без нього обрив простого з'єднання (перезапуск бази, тайм-аут у хмарі) зупинив би весь процес. Рядок підключення береться зі змінної `DATABASE_URL`, у репозиторії лише `.env.example` без значень.

## Перевірки

### Типові запити до схеми

П'ять запитів, якими я перевірила, що схема відповідає на питання системи. Результати — з локальної бази (24 модулі, 98 зв'язків із платформами).

**1. Скільки модулів у кожній категорії** (`LEFT JOIN` лишає й порожні категорії; одним запитом замість восьми):

```sql
SELECT c.slug, count(m.id)::int AS module_count
FROM categories c LEFT JOIN modules m ON m.category_id = c.id
GROUP BY c.id ORDER BY c.id;
```

```text
        slug         | module_count
---------------------+--------------
 structure           |            3
 keys-relations      |            3
 indexes             |            4
 triggers-timestamps |            3
 constraints         |            2
 naming              |            3
 business-logic      |            3
 packs               |            3
(8 rows)
```

**2. Сторінка списку з фільтром категорія + вид** (так само, як у застосунку; платформи збираються в масив):

```sql
SELECT m.slug, m.kind, c.slug AS category, array_agg(p.slug ORDER BY p.id) AS platforms
FROM modules m
JOIN categories c ON c.id = m.category_id
JOIN module_platforms mp ON mp.module_id = m.id
JOIN platforms p ON p.id = mp.platform_id
WHERE c.slug = 'constraints' AND m.kind = 'RULE'
GROUP BY m.id, c.slug ORDER BY m.slug LIMIT 20;
```

```text
      slug      | kind |  category   |                   platforms
----------------+------+-------------+------------------------------------------------
 not-null-check | RULE | constraints | {claude-code,codex,cursor,copilot,antigravity}
(1 row)
```

**3. Модулі однієї платформи** (зв'язок «багато до багатьох» через проміжну таблицю), `WHERE p.slug = 'antigravity'` — 18 рядків:

```sql
SELECT m.slug, m.plan
FROM platforms p
JOIN module_platforms mp ON mp.platform_id = p.id
JOIN modules m ON m.id = mp.module_id
WHERE p.slug = 'antigravity' ORDER BY m.slug;
```

```text
         slug         | plan
----------------------+------
 audit-trail-ai       | VIP
 column-type-mismatch | FREE
 created-at-default   | FREE
 duplicate-index      | FREE
 ...
 unused-index         | VIP
 vip-full-pack        | VIP
(18 rows)
```

**4. Модулі без жодної платформи** (мають бути відсутні):

```sql
SELECT m.slug FROM modules m
LEFT JOIN module_platforms mp ON mp.module_id = m.id
WHERE mp.module_id IS NULL;
```

```text
 slug
------
(0 rows)
```

**5. Скільки модулів за видом і тарифом** (кілька показників одним запитом):

```sql
SELECT kind, plan, count(*)::int AS total FROM modules GROUP BY kind, plan ORDER BY kind, plan;
```

```text
 kind  | plan | total
-------+------+-------
 AI    | VIP  |     3
 PACK  | FREE |     2
 PACK  | VIP  |     1
 RULE  | FREE |    12
 RULE  | VIP  |     1
 SKILL | FREE |     5
(6 rows)
```

### Індекси й EXPLAIN ANALYZE

На 24 рядках база завжди обирає послідовне читання, тож різниці не видно. Тому я вставила 50 000 штучних модулів і 50 000 зв'язків **усередині транзакції, яку завершила `ROLLBACK`**: реальні дані не змінилися. Після вставки виконала `ANALYZE`, щоб планувальник знав нові розміри таблиць. Той самий сценарій запускала двічі: до міграції індексів (без трьох індексів) і після неї.

Генерація даних і запити (`explain.sql`):

```sql
BEGIN;
INSERT INTO modules (slug, kind, category_id, plan, summary, description, created_at, updated_at)
SELECT 'synthetic-' || g,
       (ARRAY['RULE','SKILL','AI','PACK'])[1 + (g / 8) % 4],
       1 + g % 8, 'FREE', 'synthetic', 'synthetic',
       now() - (g || ' minutes')::interval, now()
FROM generate_series(1, 50000) g;
INSERT INTO module_platforms (module_id, platform_id)
SELECT id, 1 + id % 5 FROM modules WHERE slug LIKE 'synthetic-%';
ANALYZE modules;
ANALYZE module_platforms;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM modules WHERE category_id = 3 AND kind = 'RULE' ORDER BY slug LIMIT 20;
EXPLAIN (ANALYZE, BUFFERS) SELECT count(*) FROM modules WHERE category_id = 3 AND kind = 'RULE';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM modules ORDER BY created_at DESC LIMIT 20;
EXPLAIN (ANALYZE, BUFFERS) SELECT count(*) FROM module_platforms WHERE platform_id = 2;
ROLLBACK;
```

Чотири запити — **спрощені проби**: вони не містять `JOIN categories` і пошуку `q`, які є в справжньому запиті застосунку, щоб план залежав лише від перевіреного індексу.

| Запит | До індексів | Після індексів |
| --- | --- | --- |
| Q1. Список: категорія + вид, `ORDER BY slug LIMIT 20` | `Index Scan using modules_slug_key`, 0,32 мс | той самий план, ≈0,57 мс (різниця — шум вимірювання) |
| Q2. `count(*)` за категорією й видом | `Seq Scan`, cost 1399, 5,75 мс | `Bitmap Index Scan using modules_category_id_kind_idx`, 2,45 мс |
| Q3. `ORDER BY created_at DESC LIMIT 20` | `Seq Scan` + `top-N heapsort`, cost 2480, 13,3 мс | `Index Scan Backward using modules_created_at_idx`, 0,06 мс |
| Q4. Кількість зв'язків платформи 2 | `Seq Scan`, 5,68 мс | `Bitmap Index Scan using module_platforms_platform_id_idx`, 4,47 мс |

Уривок плану Q2 до і після:

```text
-- до
 Aggregate  (actual time=5.723..5.724 rows=1.00 loops=1)
   ->  Seq Scan on modules  (cost=0.00..1399.36 rows=1587 width=0) (actual time=0.015..5.563 rows=1566.00 loops=1)
         Filter: ((category_id = 3) AND (kind = 'RULE'::text))
         Rows Removed by Filter: 48458
 Execution Time: 5.752 ms

-- після
 Aggregate  (actual time=2.408..2.411 rows=1.00 loops=1)
   ->  Bitmap Heap Scan on modules  (cost=28.61..1417.47 rows=1592 width=0) (actual time=0.423..2.219 rows=1566.00 loops=1)
         Recheck Cond: ((category_id = 3) AND (kind = 'RULE'::text))
         ->  Bitmap Index Scan on modules_category_id_kind_idx  (cost=0.00..28.21 rows=1592 width=0)
 Execution Time: 2.454 ms
```

Уривок плану Q3 до і після:

```text
-- до
 Limit  (actual time=13.288..13.295 rows=20.00 loops=1)
   ->  Sort  Sort Method: top-N heapsort  Memory: 34kB
         ->  Seq Scan on modules  (actual time=0.019..5.787 rows=50024.00 loops=1)
 Execution Time: 13.325 ms

-- після
 Limit  (actual time=0.018..0.031 rows=20.00 loops=1)
   ->  Index Scan Backward using modules_created_at_idx on modules  (actual time=0.016..0.025 rows=20.00 loops=1)
 Execution Time: 0.057 ms
```

**Підсумок.** Запит списку (Q1) складовий індекс `modules_category_id_kind_idx` **не використовує**: і до, і після планувальник іде по індексу `modules_slug_key`. Причина: запит сортує за `slug` і бере лише 20 рядків, а рядки, що підходять під фільтр, трапляються часто (на ~600 прочитаних рядків 20 підходять). Йти по порядку `slug` і відкидати зайве виявилося дешевше, ніж брати рядки за складовим індексом і потім сортувати. Тому для самого списку складовий індекс нічого не прискорив. Він допомагає **запиту підрахунку** (Q2: приблизно вдвічі швидше, послідовне читання замінено на пошук за індексом), а справжній ефект дав індекс за `created_at` (Q3: з 13,3 до 0,06 мс, бо відпало сортування всіх 50 000 рядків). Індекс за `platform_id` (Q4) прискорив запит лише трохи: платформа 2 охоплює п'яту частину таблиці, тож читати доводиться багато в будь-якому разі.

Індекс також має ціну: місце на диску й повільніший запис, бо кожен `INSERT` оновлює всі індекси таблиці. Для каталогу, який здебільшого читають, це прийнятно.

### Пагінація й фільтри через API

24 модулі з початкових даних дають кілька сторінок. Запит до API, що працює з Postgres (зі списку виведено лише `meta` і `slug`):

```text
GET /api/v1/modules?limit=10&page=3
{"meta": {"page": 3, "limit": 10, "total": 24, "totalPages": 3},
 "slugs": ["unused-index", "updated-at-trigger", "vip-full-pack", "wide-table"]}

GET /api/v1/modules?category=keys-relations&kind=RULE&limit=5
{"meta": {"page": 1, "limit": 5, "total": 2, "totalPages": 1},
 "slugs": ["orphan-id-columns", "pk-missing"]}
```

`total` рахує той самий запит із тими самими фільтрами, тому кількість сторінок правильна й після фільтрації. Ці запити також є в колекції Bruno (`server/requests/02-list-paged.bru`).

### Обмеження цілісності в дії

Кожне порушення виконано в `psql` всередині `BEGIN; … ROLLBACK;`, тож у базі нічого не змінилося. Це відповідь на питання «що станеться при спробі порушити обмеження».

| Порушення | Помилка бази | Що побачить клієнт API |
| --- | --- | --- |
| Дубль `slug` | `23505 duplicate key … "modules_slug_key"` | 409 `CONFLICT`, поле `slug` |
| `kind = 'TOOL'` | `23514 … violates check constraint "modules_kind_check"` | 400 (але Zod зупиняє раніше: 422) |
| `slug = 'Bad Slug'` | `23514 … "modules_slug_check"` | 400 (Zod: 422) |
| `summary = NULL` | `23502 null value in column "summary" … not-null` | 400 (Zod: 422) |
| `category_id = 99` | `23503 … "modules_category_id_fkey"` | 400 (через API недосяжно: категорія береться за slug) |
| Видалення категорії з модулями | `23001 … violates RESTRICT setting` | кінцевої точки видалення категорій немає |
| Та сама платформа двічі | `23505 … "module_platforms_pkey"` | Zod відхиляє повтор (422) |

З API реально досяжний лише 409 (дубль slug), решту раніше зупиняє Zod. Прямі запити до бази показують, що обмеження працюють і без сервера.

Вивід `psql`:

```text
-- 1. UNIQUE: duplicate slug
ERROR:  duplicate key value violates unique constraint "modules_slug_key"
DETAIL:  Key (slug)=(not-null-check) already exists.

-- 2. CHECK: kind outside the list
ERROR:  new row for relation "modules" violates check constraint "modules_kind_check"
DETAIL:  Failing row contains (36, demo-bad-kind, TOOL, 1, FREE, s, d, ...).

-- 3. CHECK: slug with a space and a capital
ERROR:  new row for relation "modules" violates check constraint "modules_slug_check"
DETAIL:  Failing row contains (42, Bad Slug, RULE, 1, FREE, s, d, 2026-12-08 03:21:27.423671+00, 2026-12-08 03:21:27.423671+00).

-- 4. NOT NULL
ERROR:  null value in column "summary" of relation "modules" violates not-null constraint

-- 5. FK: category that does not exist
ERROR:  insert or update on table "modules" violates foreign key constraint "modules_category_id_fkey"
DETAIL:  Key (category_id)=(99) is not present in table "categories".

-- 6. RESTRICT: delete a category that still has modules
ERROR:  update or delete on table "categories" violates RESTRICT setting of foreign key constraint "modules_category_id_fkey" on table "modules"
DETAIL:  Key (id)=(1) is referenced from table "modules".

-- 7. PK: the same platform linked twice
ERROR:  duplicate key value violates unique constraint "module_platforms_pkey"
DETAIL:  Key (module_id, platform_id)=(1, 1) already exists.
```

`CASCADE` теж перевірено (знову з відкатом): у модуля `not-null-check` було 5 зв'язків, після `DELETE` — 0.

```text
 links_before 
--------------
            5
(1 row)

DELETE 1
 links_after 
-------------
           0
(1 row)
```

Після всіх дослідів у базі, як і раніше, 24 модулі й 98 зв'язків.

### Наскрізна перевірка

Запущено локально: API на PostgreSQL і клієнт Vite з `VITE_API_URL` (повна адреса API), тестовий модуль `demo-lab09`.

1. Форма «Add a module» заповнена і відправлена; з'являється «Module added. It is now in the catalog.».
2. **Сторінку перезавантажено** — модуль на місці, лічильник «Showing 1 of 25 modules». Отже, запис збережено в базі, а не в пам'яті браузера.
3. «Edit» у діалозі, змінено summary, збережено, сторінку перезавантажено — новий текст на місці.
4. «Delete» → підтвердження → після перезавантаження «Nothing found», кількість модулів знову 24.

![Заповнена форма](img/lab09-form-filled.png)

![Повідомлення після додавання](img/lab09-form-added.png)

![Після перезавантаження модуль є, 25 модулів](img/lab09-after-reload.png)

![Редагування в діалозі](img/lab09-edit.png)

![Після перезавантаження видно змінений текст](img/lab09-after-edit.png)

![Підтвердження видалення](img/lab09-delete-confirm.png)

![Після видалення й перезавантаження: нічого не знайдено, у категорії «Constraints» знову 2 модулі](img/lab09-after-delete.png)

Тестовий модуль видалено, у базі знову 24 модулі.

## Знайдені й виправлені проблеми

Окремих fix-комітів у цій лабораторній немає: проблеми моделювання я знайшла під час проєктування й перевірки, і виправлення входять до комітів функціональності.

| Проблема | Як виявлено | Виправлення |
| --- | --- | --- |
| Спершу `kind`, категорія й платформа були б просто текстом у `modules`: опечатка створила б нову «категорію», назву не змінити в одному місці | Під час проєктування схеми | Категорії й платформи — таблиці-довідники із зовнішніми ключами; `kind` лишився текстом із `CHECK`, бо це фіксований набір із чотирьох значень і жодних даних, окрім назви, він не має |
| Один модуль міг би мати ту саму платформу двічі | Схема проміжної таблиці | Складений первинний ключ `(module_id, platform_id)` у `module_platforms` |
| Сортування за `created_at` недетерміноване: скрипт початкових даних вставляє всі модулі в одній транзакції, а `now()` у транзакції повертає той самий час, тож `created_at` у них однаковий, і сторінки могли б «стрибати» | Аналіз запиту сортування: у скрипті початкових даних усі рядки отримують однаковий `created_at` | Другий ключ сортування: `ORDER BY m.created_at DESC, m.slug ASC` |
| База не гарантує «щонайменше одна платформа»: рядок у `modules` можна додати без рядків у `module_platforms`. Перевірено в `psql`: вставка пройшла, запит «модулі без платформи» дав 1 рядок | Запит №4 і спроба вставки вручну (з відкатом) | Правило тримає Zod (`.min(1)`) і транзакція створення. `CHECK` на рівні бази тут не допоможе, бо стосується іншої таблиці; тригер я не додавала, щоб не ускладнювати. Це відома межа схеми |
| Видалення категорії, на яку є модулі, дає код `23001`, якого немає в списку помилок обробника (там `23503`, `23514`, `23502`, `22021`) | Експеримент у `psql` | Через API недосяжно: ні маршруту видалення категорій, ні зміни `category_id` прямим значенням немає. Якщо такий маршрут з'явиться, код треба додати до обробника |
| Текст із нульовим байтом (`\u0000`) у будь-якому полі давав 500: PostgreSQL не зберігає такий символ у `text` і відповідає кодом `22021` | Ручні запити з незвичними даними під час перевірки | Код `22021` додано до списку помилок, які обробник перетворює на 400 «Request breaks a data rule» |
| Складовий індекс не прискорив запит списку | `EXPLAIN ANALYZE` до і після | Не виправлено, а пояснено (див. розділ про індекси): це нормальна поведінка планувальника, індекс корисний іншому запиту |

## Труднощі та рішення

- **Різниці в планах не видно на 24 рядках.** Планувальник на малій таблиці завжди обирає послідовне читання. Додала штучні 50 000 рядків у транзакції з `ROLLBACK`, щоб не псувати базу.
- **Очікувала, що складовий індекс прискорить список, а він не вплинув.** Довелося прочитати план і зрозуміти, чому: сортування за `slug` з `LIMIT 20` дешевше робити по індексу унікального ключа. У звіті це описано як є.
- **Дублікат slug.** Спершу здається природним спочатку зробити `SELECT`, а потім `INSERT`. Але два одночасні запити можуть обидва пройти перевірку, тому покладаюся на `UNIQUE` і перетворюю помилку `23505` на 409.
- **Платформи модуля в різних таблицях.** Кожен запит списку збирає їх `array_agg` з `GROUP BY`, а оновлення платформ — видалення старих зв'язків і вставка нових, усе в одній транзакції.
- **Перевірка без API на GitHub Pages.** Опублікована копія не має сервера, тому наскрізний цикл показано локально, а Pages лишається копією лише для читання.

## Висновок

Схема каталогу складається з чотирьох таблиць, зв'язок «багато до багатьох» реалізовано проміжною таблицею зі складовим ключем, а правила (`NOT NULL`, `UNIQUE`, `CHECK`, зовнішні ключі з `RESTRICT`/`CASCADE`) задано в базі й перевірено вручну в `psql`. Усі запити параметризовані, створення й зміна модуля йдуть у транзакції. План виконання показав, що з трьох індексів найбільше дав `created_at`, а для списку з `ORDER BY slug LIMIT 20` складовий індекс не потрібен. Повний цикл «форма — API — база» працює: створений, змінений і видалений модуль видно після перезавантаження. Слабке місце схеми — правило «щонайменше одна платформа», яке тримає застосунок, а не база.

## Використання ШІ

| Інструмент | Для чого | Як перевірила |
| --- | --- | --- |
| Claude Code (Opus, Sonnet, Haiku) | План, міграції, скрипт початкових даних, репозиторій на Postgres, обробка помилок бази, підключення клієнта до API, перевірки коду, цей звіт | Запустила міграції й сид на справжній базі, перевірила запити й помилки в `psql`, пройшла весь цикл у браузері, прочитала плани `EXPLAIN` сама; `npm run lint` і `npm run build` без попереджень |
| Antigravity CLI (Gemini) | Незалежне рев'ю за вимогами лабораторної | Перевірила кожне зауваження перед виправленням |
