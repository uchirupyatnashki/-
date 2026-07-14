// Заглушка — все хуки возвращают пустые данные
// Реальные данные берутся из Supabase через src/lib/supabase.ts

export type UserRole = "admin" | "manager" | "teacher" | "student" | "parent";

export interface DashboardSummary {
  totalStudents: number;
  activeGroups: number;
  totalTeachers: number;
  monthlyRevenue: number;
  pendingPayments: number;
  pendingPaymentsAmount: number;
  newLeadsThisMonth: number;
  conversionRate: number;
  totalCoinsInCirculation: number;
}

export interface RevenueStats {
  period: string;
  total: number;
  paid: number;
  pending: number;
  overdue: number;
  trend: { date: string; amount: number }[];
}

export interface ActivityItem {
  id: number;
  type: string;
  title: string;
  description?: string;
  createdAt: string;
}

const empty = { data: undefined, isLoading: false, error: null };

export const useGetDashboardSummary = () => empty;
export const useGetRevenueStats = () => empty;
export const useGetRecentActivity = () => empty;
export const useGetStudents = () => empty;
export const useGetStudent = () => empty;
export const useGetGroups = () => empty;
export const useGetGroup = () => empty;
export const useGetLessons = () => empty;
export const useGetLesson = () => empty;
export const useGetPayments = () => empty;
export const useGetLeads = () => empty;
export const useGetLead = () => empty;
export const useGetShopItems = () => empty;
export const useGetUsers = () => empty;
export const useGetCourses = () => empty;
export const useGetCourse = () => empty;
export const useGetTeacherSchedule = () => empty;
export const useGetAttendance = () => empty;
export const useGetSchedule = () => empty;
export const useGetScheduleEntry = () => empty;
export const useGetRetentionAlerts = () => empty;
