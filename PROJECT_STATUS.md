# ERP «Пятнашки» — статус проекта и продолжение работы

## Что это
Сайт-ERP для детского центра на React + Vite + TypeScript + shadcn/ui + Supabase.
Проект изначально создан на Replit, перенесён на локальный компьютер (Windows).

## Структура проекта
Папка на компьютере:
```
D:\Учи.ру 26.11.2023\Пятнашки\ERP Пятнашки\pyatnashki-erp-site\kids-erp\
```

## Supabase
- URL проекта: `https://nucxvtskqagtbtvjhciw.supabase.co`
- anon key (публичный, уже вставлен в код): см. файл `supabase.ts`
- Таблицы созданы через SQL Editor (файл `supabase_setup.sql`), включают:
  users, students, groups, student_groups, lessons, attendance, payments,
  leads, lead_touches, shop_items, shop_orders, activity_log
- RLS включён с открытыми dev-политиками (полный доступ через anon key) —
  на будущее нужно будет ужесточить перед реальным запуском.

## Что уже сделано (файлы заменены и работают)
1. **package.json** — убраны Replit-специфичные `catalog:` зависимости, прописаны версии
2. **vite.config.ts** — чистый конфиг + алиас `@workspace/api-client-react` → `src/lib/api-client-react.ts`
3. **tsconfig.json** — убрана ссылка на несуществующий `../../tsconfig.base.json`
4. **src/lib/supabase.ts** — клиент Supabase + все функции работы с данными (CRUD для студентов, групп, уроков, платежей, лидов, магазина, дашборда)
5. **src/lib/api-client-react.ts** — заглушка для старых импортов `@workspace/api-client-react` (все хуки возвращают пустые данные, чтобы не было ошибок компиляции в нетронутых страницах)
6. **src/pages/students.tsx** — ПОЛНОСТЬЮ переведена на Supabase: список, поиск, добавление ученика через диалог ✅ РАБОТАЕТ
7. **src/pages/student-detail.tsx** — ПОЛНОСТЬЮ переведена: просмотр, редактирование, удаление ✅ РАБОТАЕТ
8. **src/pages/schedule.tsx** — переведена на Supabase: вид день/неделя, мини-календарь, создание уроков, смена статуса (провести/отменить) — файл готов, но **ЕЩЁ НЕ ЗАГРУЖЕН в проект пользователем** (ожидает группы для теста)
9. **src/pages/groups.tsx** — переведена на Supabase: список групп, создание новой группы — файл готов, но **ЕЩЁ НЕ ЗАГРУЖЕН в проект**

## Что НЕ сделано / в процессе
- **src/pages/group-detail.tsx** — карточка группы (вкладки: ученики, расписание, материалы) — ещё на старых mock-данных, нужно переписать на Supabase
- Запись ученика в группу (таблица `student_groups`) — функции в supabase.ts есть (`enrollStudentInGroup`, `removeStudentFromGroup`), но UI не подключён
- **Платежи** (src/pages/payments.tsx) — не начато
- **Лиды/CRM** (src/pages/leads.tsx, lead-detail.tsx) — не начато
- **Магазин пятачков** (src/pages/shop.tsx) — не начато
- **Дашборд** (src/pages/dashboard.tsx) — не начато, функции getDashboardStats/getRevenueStats в supabase.ts готовы
- **Расписание — вид "Месяц"** запрошен пользователем, но ещё не реализован (сейчас только день/неделя)
- Остальные страницы (ai.tsx, teacher.tsx, settings.tsx, leads.tsx, lead-detail.tsx, lesson-detail.tsx, payments.tsx, shop.tsx, course-detail.tsx) — всё ещё на mock-данных через заглушку api-client-react.ts, не падают, но не сохраняют реальные данные.

## Следующие шаги (по порядку, как договаривались с пользователем)
1. Загрузить `groups.tsx` и `schedule.tsx` в проект (заменить файлы)
2. Переписать `group-detail.tsx` на Supabase + добавить запись/удаление ученика из группы
3. Добавить вид "Месяц" в расписание
4. Дальше — платежи, потом лиды/CRM (по приоритетам пользователя)

## Важные технические детали для нового чата
- Пользователь не программист, нужны пошаговые инструкции на русском (куда класть файл, какую команду набрать в cmd на Windows)
- Запуск проекта: `npm run dev` в папке kids-erp, открывается http://localhost:5173
- При создании новых файлов-страниц — ВСЕГДА полностью убирать импорты из `@workspace/api-client-react` и `@/lib/mock-data`, заменять на функции из `@/lib/supabase`
- Все тексты интерфейса — на русском
- Стиль карточек/диалогов — shadcn/ui, как в существующих переписанных страницах (students.tsx, schedule.tsx, groups.tsx) — использовать как образец стиля
