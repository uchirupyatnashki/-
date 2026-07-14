import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://nucxvtskqagtbtvjhciw.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51Y3h2dHNrcWFndGJ0dmpoY2l3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg0MDM4MDgsImV4cCI6MjA5Mzk3OTgwOH0.lVT5-ALFwYImQwtlXx5D9k07JmUV5FVUqGlsOaM0TJI";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── Типы ────────────────────────────────────────────────────────────────────

export type UserRole = "admin" | "manager" | "teacher" | "student" | "parent";

export interface DbUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface DbStudent {
  id: string;
  name: string;
  date_of_birth: string | null;
  parent_name: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  coin_balance: number;
  notes: string | null;
  created_at: string;
  // joined
  groups?: DbGroup[];
}

export interface DbGroup {
  id: string;
  name: string;
  subject: string;
  teacher_id: string | null;
  max_students: number;
  price_per_month: number;
  is_active: boolean;
  created_at: string;
  // joined
  teacher?: DbUser;
  student_count?: number;
}

export interface DbLesson {
  id: string;
  group_id: string;
  date: string;
  start_time: string;
  end_time: string;
  topic: string | null;
  room: string | null;
  status: "scheduled" | "completed" | "cancelled";
  created_at: string;
  // joined
  group?: DbGroup;
}

export interface DbPayment {
  id: string;
  student_id: string;
  group_id: string | null;
  amount: number;
  currency: string;
  status: "paid" | "pending" | "overdue" | "cancelled";
  period: string | null;
  due_date: string | null;
  paid_at: string | null;
  comment: string | null;
  created_at: string;
  // joined
  student?: DbStudent;
  group?: DbGroup;
}

export interface DbLead {
  id: string;
  name: string;
  phone: string | null;
  child_name: string | null;
  child_age: number | null;
  interested_in: string | null;
  status: "new" | "contacted" | "trial" | "interested" | "enrolled" | "rejected";
  source: string | null;
  comment: string | null;
  touches_count: number;
  last_touch_at: string | null;
  created_at: string;
}

export interface DbShopItem {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  stock: number;
  is_available: boolean;
  image_url: string | null;
  created_at: string;
}

// ── Ученики ─────────────────────────────────────────────────────────────────

export async function getStudents(): Promise<DbStudent[]> {
  const { data, error } = await supabase
    .from("students")
    .select("*")
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function getStudentById(id: string): Promise<DbStudent | null> {
  const { data, error } = await supabase
    .from("students")
    .select(`*, student_groups(group_id, groups(*))`)
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createStudent(
  student: Omit<DbStudent, "id" | "created_at" | "groups">
): Promise<DbStudent> {
  const { data, error } = await supabase
    .from("students")
    .insert(student)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateStudent(
  id: string,
  updates: Partial<Omit<DbStudent, "id" | "created_at">>
): Promise<DbStudent> {
  const { data, error } = await supabase
    .from("students")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteStudent(id: string): Promise<void> {
  const { error } = await supabase.from("students").delete().eq("id", id);
  if (error) throw error;
}

export async function addStudentCoin(
  studentId: string,
  amount: number
): Promise<void> {
  const { error } = await supabase.rpc("increment_coins", {
    student_id: studentId,
    amount,
  });
  // Fallback если rpc не настроен
  if (error) {
    const student = await getStudentById(studentId);
    if (student) {
      await updateStudent(studentId, {
        coin_balance: student.coin_balance + amount,
      });
    }
  }
}

// ── Группы ──────────────────────────────────────────────────────────────────

export async function getGroups(): Promise<DbGroup[]> {
  const { data, error } = await supabase
    .from("groups")
    .select(`*, teacher:users(*), student_groups(count)`)
    .eq("is_active", true)
    .order("name");
  if (error) throw error;
  return (data ?? []).map((g) => ({
    ...g,
    student_count: g.student_groups?.[0]?.count ?? 0,
  }));
}

export async function getGroupById(id: string): Promise<DbGroup | null> {
  const { data, error } = await supabase
    .from("groups")
    .select(`*, teacher:users(*), student_groups(*, students(*))`)
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createGroup(
  group: Omit<DbGroup, "id" | "created_at" | "teacher" | "student_count">
): Promise<DbGroup> {
  const { data, error } = await supabase
    .from("groups")
    .insert(group)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateGroup(
  id: string,
  updates: Partial<DbGroup>
): Promise<DbGroup> {
  const { data, error } = await supabase
    .from("groups")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function enrollStudentInGroup(
  studentId: string,
  groupId: string
): Promise<void> {
  const { error } = await supabase
    .from("student_groups")
    .insert({ student_id: studentId, group_id: groupId });
  if (error) throw error;
}

export async function removeStudentFromGroup(
  studentId: string,
  groupId: string
): Promise<void> {
  const { error } = await supabase
    .from("student_groups")
    .delete()
    .eq("student_id", studentId)
    .eq("group_id", groupId);
  if (error) throw error;
}

// ── Расписание ───────────────────────────────────────────────────────────────

export async function getLessons(filters?: {
  date?: string;
  groupId?: string;
  teacherId?: string;
}): Promise<DbLesson[]> {
  let query = supabase
    .from("lessons")
    .select(`*, group:groups(*, teacher:users(*))`)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });

  if (filters?.date) query = query.eq("date", filters.date);
  if (filters?.groupId) query = query.eq("group_id", filters.groupId);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getLessonById(id: string): Promise<DbLesson | null> {
  const { data, error } = await supabase
    .from("lessons")
    .select(`*, group:groups(*, teacher:users(*))`)
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createLesson(
  lesson: Omit<DbLesson, "id" | "created_at" | "group">
): Promise<DbLesson> {
  const { data, error } = await supabase
    .from("lessons")
    .insert(lesson)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateLessonStatus(
  id: string,
  status: DbLesson["status"]
): Promise<void> {
  const { error } = await supabase
    .from("lessons")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

// ── Платежи ──────────────────────────────────────────────────────────────────

export async function getPayments(filters?: {
  status?: string;
  studentId?: string;
}): Promise<DbPayment[]> {
  let query = supabase
    .from("payments")
    .select(`*, student:students(name), group:groups(name)`)
    .order("created_at", { ascending: false });

  if (filters?.status) query = query.eq("status", filters.status);
  if (filters?.studentId) query = query.eq("student_id", filters.studentId);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function createPayment(
  payment: Omit<DbPayment, "id" | "created_at" | "student" | "group">
): Promise<DbPayment> {
  const { data, error } = await supabase
    .from("payments")
    .insert(payment)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markPaymentPaid(id: string): Promise<void> {
  const { error } = await supabase
    .from("payments")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

// ── Лиды ─────────────────────────────────────────────────────────────────────

export async function getLeads(): Promise<DbLead[]> {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getLeadById(id: string): Promise<DbLead | null> {
  const { data, error } = await supabase
    .from("leads")
    .select("*, lead_touches(*)")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function createLead(
  lead: Omit<DbLead, "id" | "created_at" | "touches_count">
): Promise<DbLead> {
  const { data, error } = await supabase
    .from("leads")
    .insert({ ...lead, touches_count: 0 })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateLead(
  id: string,
  updates: Partial<DbLead>
): Promise<DbLead> {
  const { data, error } = await supabase
    .from("leads")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function addLeadTouch(
  leadId: string,
  touch: { type: string; note?: string }
): Promise<void> {
  const { error: touchError } = await supabase.from("lead_touches").insert({
    lead_id: leadId,
    type: touch.type,
    note: touch.note,
  });
  if (touchError) throw touchError;

  // Увеличиваем счётчик касаний
  const lead = await getLeadById(leadId);
  if (lead) {
    await updateLead(leadId, {
      touches_count: lead.touches_count + 1,
      last_touch_at: new Date().toISOString(),
    });
  }
}

// ── Магазин ───────────────────────────────────────────────────────────────────

export async function getShopItems(): Promise<DbShopItem[]> {
  const { data, error } = await supabase
    .from("shop_items")
    .select("*")
    .eq("is_available", true)
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function purchaseItem(
  studentId: string,
  itemId: string,
  quantity = 1
): Promise<void> {
  const { data: item, error: itemError } = await supabase
    .from("shop_items")
    .select("price, stock")
    .eq("id", itemId)
    .single();
  if (itemError) throw itemError;

  const totalPrice = item.price * quantity;

  // Проверяем баланс
  const { data: student, error: studentError } = await supabase
    .from("students")
    .select("coin_balance")
    .eq("id", studentId)
    .single();
  if (studentError) throw studentError;
  if (student.coin_balance < totalPrice) throw new Error("Недостаточно пятачков");

  // Создаём заказ
  const { error: orderError } = await supabase.from("shop_orders").insert({
    student_id: studentId,
    item_id: itemId,
    quantity,
    total_price: totalPrice,
    status: "completed",
  });
  if (orderError) throw orderError;

  // Списываем пятачки
  await supabase
    .from("students")
    .update({ coin_balance: student.coin_balance - totalPrice })
    .eq("id", studentId);

  // Уменьшаем остаток
  await supabase
    .from("shop_items")
    .update({ stock: item.stock - quantity })
    .eq("id", itemId);
}

// ── Дашборд ───────────────────────────────────────────────────────────────────

export async function getDashboardStats() {
  const [
    { count: totalStudents },
    { count: activeGroups },
    { count: newLeads },
    { data: payments },
  ] = await Promise.all([
    supabase.from("students").select("*", { count: "exact", head: true }),
    supabase.from("groups").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase
      .from("leads")
      .select("*", { count: "exact", head: true })
      .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
    supabase.from("payments").select("amount, status"),
  ]);

  const paid = payments?.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0) ?? 0;
  const pending = payments?.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0) ?? 0;
  const pendingCount = payments?.filter((p) => p.status === "pending").length ?? 0;

  return {
    totalStudents: totalStudents ?? 0,
    activeGroups: activeGroups ?? 0,
    newLeadsThisMonth: newLeads ?? 0,
    monthlyRevenue: paid,
    pendingPayments: pendingCount,
    pendingPaymentsAmount: pending,
  };
}

export async function getRevenueStats() {
  const { data: payments } = await supabase
    .from("payments")
    .select("amount, status, paid_at")
    .eq("status", "paid")
    .order("paid_at", { ascending: true })
    .limit(200);

  const paid = payments?.reduce((s, p) => s + p.amount, 0) ?? 0;

  // Группируем по дням для графика
  const trendMap: Record<string, number> = {};
  payments?.forEach((p) => {
    if (!p.paid_at) return;
    const day = new Date(p.paid_at).toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
    trendMap[day] = (trendMap[day] ?? 0) + p.amount;
  });

  return {
    paid,
    pending: 0,
    total: paid,
    trend: Object.entries(trendMap).map(([date, amount]) => ({ date, amount })),
  };
}
