-- =============================================
-- ERP «Пятнашки» — схема базы данных Supabase
-- Запускай в SQL Editor: https://supabase.com/dashboard/project/nucxvtskqagtbtvjhciw/sql
-- =============================================

-- 1. Пользователи системы (сотрудники)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  role text not null check (role in ('admin', 'manager', 'teacher', 'student', 'parent')),
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 2. Ученики
create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  date_of_birth date,
  parent_name text,
  parent_phone text,
  parent_email text,
  coin_balance integer default 0,
  notes text,
  created_at timestamptz default now()
);

-- 3. Группы
create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  subject text not null,
  teacher_id uuid references users(id) on delete set null,
  max_students integer default 10,
  price_per_month integer not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 4. Связь ученик ↔ группа (многие ко многим)
create table if not exists student_groups (
  student_id uuid references students(id) on delete cascade,
  group_id uuid references groups(id) on delete cascade,
  enrolled_at timestamptz default now(),
  primary key (student_id, group_id)
);

-- 5. Расписание (уроки)
create table if not exists lessons (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references groups(id) on delete cascade,
  date date not null,
  start_time time not null,
  end_time time not null,
  topic text,
  room text,
  status text default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz default now()
);

-- 6. Посещаемость
create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references lessons(id) on delete cascade,
  student_id uuid references students(id) on delete cascade,
  status text default 'present' check (status in ('present', 'absent', 'late')),
  created_at timestamptz default now(),
  unique (lesson_id, student_id)
);

-- 7. Платежи
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references students(id) on delete cascade,
  group_id uuid references groups(id) on delete set null,
  amount integer not null,
  currency text default 'RUB',
  status text default 'pending' check (status in ('paid', 'pending', 'overdue', 'cancelled')),
  period text,
  due_date date,
  paid_at timestamptz,
  comment text,
  created_at timestamptz default now()
);

-- 8. Лиды (CRM)
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  child_name text,
  child_age integer,
  interested_in text,
  status text default 'new' check (status in ('new', 'contacted', 'trial', 'interested', 'enrolled', 'rejected')),
  source text,
  comment text,
  touches_count integer default 0,
  last_touch_at timestamptz,
  created_at timestamptz default now()
);

-- 9. История касаний лида
create table if not exists lead_touches (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  type text check (type in ('call', 'whatsapp', 'email', 'meeting', 'trial', 'note')),
  note text,
  created_at timestamptz default now()
);

-- 10. Магазин (товары)
create table if not exists shop_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  category text,
  price integer not null,
  stock integer default 0,
  is_available boolean default true,
  image_url text,
  created_at timestamptz default now()
);

-- 11. Покупки в магазине пятачков
create table if not exists shop_orders (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references students(id) on delete cascade,
  item_id uuid references shop_items(id) on delete set null,
  quantity integer default 1,
  total_price integer not null,
  status text default 'pending' check (status in ('pending', 'completed', 'cancelled')),
  created_at timestamptz default now()
);

-- 12. Лог активности (для дашборда)
create table if not exists activity_log (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  title text not null,
  description text,
  user_id uuid references users(id) on delete set null,
  created_at timestamptz default now()
);

-- =============================================
-- Тестовые данные
-- =============================================

-- Пользователи
insert into users (email, name, role) values
  ('admin@pyatnashki.ru', 'Анна (Директор)', 'admin'),
  ('manager@pyatnashki.ru', 'Елена (Менеджер)', 'manager'),
  ('maria@pyatnashki.ru', 'Мария С.', 'teacher'),
  ('alexey@pyatnashki.ru', 'Алексей В.', 'teacher'),
  ('natalia@pyatnashki.ru', 'Наталья П.', 'teacher')
on conflict (email) do nothing;

-- Ученики
insert into students (name, date_of_birth, parent_name, parent_phone, parent_email, coin_balance) values
  ('Иванов Саша', '2015-05-12', 'Екатерина Иванова', '+7 (999) 123-45-67', 'ivanova@test.ru', 120),
  ('Петров Миша', '2014-11-20', 'Сергей Петров', '+7 (999) 234-56-78', 'petrov@test.ru', 85),
  ('Смирнова Анна', '2016-02-15', 'Ольга Смирнова', '+7 (999) 345-67-89', 'smirnova@test.ru', 210),
  ('Соколов Дима', '2013-08-08', 'Алексей Соколов', '+7 (999) 456-78-90', 'sokolov@test.ru', 45),
  ('Волкова Лена', '2015-12-01', 'Мария Волкова', '+7 (999) 567-89-01', 'volkova@test.ru', 150);

-- Группы (teacher_id подставится через запрос ниже)
insert into groups (name, subject, teacher_id, max_students, price_per_month)
select 'Английский A1', 'Английский язык', id, 10, 5000 from users where email = 'maria@pyatnashki.ru';

insert into groups (name, subject, teacher_id, max_students, price_per_month)
select 'Робототехника Kids', 'Робототехника', id, 8, 6500 from users where email = 'alexey@pyatnashki.ru';

insert into groups (name, subject, teacher_id, max_students, price_per_month)
select 'Подготовка к школе', 'Общее развитие', id, 12, 4500 from users where email = 'natalia@pyatnashki.ru';

-- Товары магазина
insert into shop_items (name, description, category, price, stock) values
  ('Фирменная ручка', 'Ручка с логотипом Пятнашки', 'Канцелярия', 50, 100),
  ('Блокнот для записей', 'Красивый блокнот', 'Канцелярия', 150, 50),
  ('Билет на мастер-класс', 'Дополнительное занятие по выходным', 'Мероприятия', 500, 20),
  ('Стикерпак', 'Набор наклеек', 'Сувениры', 80, 200);

-- Лиды
insert into leads (name, phone, child_name, child_age, interested_in, status, source) values
  ('Елена', '+7 (999) 111-22-33', 'Максим', 6, 'Робототехника', 'new', 'instagram'),
  ('Дмитрий', '+7 (999) 222-33-44', 'Алиса', 8, 'Английский', 'contacted', 'website'),
  ('Светлана', '+7 (999) 333-44-55', 'Егор', 5, 'Подготовка к школе', 'trial', 'referral'),
  ('Игорь', '+7 (999) 444-55-66', 'Кирилл', 10, 'Программирование', 'interested', 'vk');

-- =============================================
-- Политики доступа (RLS)
-- Пока открытые — для разработки
-- =============================================

alter table users enable row level security;
alter table students enable row level security;
alter table groups enable row level security;
alter table student_groups enable row level security;
alter table lessons enable row level security;
alter table attendance enable row level security;
alter table payments enable row level security;
alter table leads enable row level security;
alter table lead_touches enable row level security;
alter table shop_items enable row level security;
alter table shop_orders enable row level security;
alter table activity_log enable row level security;

-- Временные политики для разработки (полный доступ через anon key)
create policy "dev_all_users" on users for all using (true) with check (true);
create policy "dev_all_students" on students for all using (true) with check (true);
create policy "dev_all_groups" on groups for all using (true) with check (true);
create policy "dev_all_student_groups" on student_groups for all using (true) with check (true);
create policy "dev_all_lessons" on lessons for all using (true) with check (true);
create policy "dev_all_attendance" on attendance for all using (true) with check (true);
create policy "dev_all_payments" on payments for all using (true) with check (true);
create policy "dev_all_leads" on leads for all using (true) with check (true);
create policy "dev_all_lead_touches" on lead_touches for all using (true) with check (true);
create policy "dev_all_shop_items" on shop_items for all using (true) with check (true);
create policy "dev_all_shop_orders" on shop_orders for all using (true) with check (true);
create policy "dev_all_activity_log" on activity_log for all using (true) with check (true);
