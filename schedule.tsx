import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLessons, getGroups, createLesson, updateLessonStatus, type DbLesson } from "@/lib/supabase";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Calendar as CalendarIcon, MapPin, Users, Plus, ChevronLeft, ChevronRight, CheckCircle, XCircle } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

function getWeekDates(date: Date) {
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

function toDateStr(date: Date) {
  return date.toISOString().split("T")[0];
}

const STATUS_LABELS: Record<string, string> = {
  scheduled: "Запланировано",
  completed: "Проведено",
  cancelled: "Отменено",
};

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

const DAY_NAMES = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export default function Schedule() {
  const [view, setView] = useState<"week" | "day">("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    group_id: "",
    date: toDateStr(new Date()),
    start_time: "09:00",
    end_time: "10:00",
    topic: "",
    room: "",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ["lessons"],
    queryFn: () => getLessons(),
  });

  const { data: groups = [] } = useQuery({
    queryKey: ["groups"],
    queryFn: getGroups,
  });

  const addMutation = useMutation({
    mutationFn: (data: typeof form) =>
      createLesson({
        group_id: data.group_id,
        date: data.date,
        start_time: data.start_time,
        end_time: data.end_time,
        topic: data.topic || null,
        room: data.room || null,
        status: "scheduled",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lessons"] });
      setShowAdd(false);
      setForm({ group_id: "", date: toDateStr(new Date()), start_time: "09:00", end_time: "10:00", topic: "", room: "" });
      toast({ title: "Урок добавлен!" });
    },
    onError: () => toast({ title: "Ошибка", variant: "destructive" }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: DbLesson["status"] }) =>
      updateLessonStatus(id, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["lessons"] }),
  });

  const weekDates = getWeekDates(currentDate);
  const todayStr = toDateStr(new Date());

  const prevPeriod = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + (view === "week" ? -7 : -1));
    setCurrentDate(d);
  };

  const nextPeriod = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + (view === "week" ? 7 : 1));
    setCurrentDate(d);
  };

  const visibleDates = view === "week" ? weekDates.map(toDateStr) : [toDateStr(currentDate)];
  const visibleLessons = lessons
    .filter((l) => visibleDates.includes(l.date))
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const periodLabel =
    view === "week"
      ? `${weekDates[0].toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} — ${weekDates[6].toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })}`
      : currentDate.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Расписание</h2>
          <p className="text-muted-foreground mt-1">График занятий центра</p>
        </div>
        <div className="flex gap-2">
          <div className="bg-muted p-1 rounded-lg flex items-center">
            <Button variant={view === "day" ? "default" : "ghost"} size="sm" onClick={() => setView("day")} className="rounded-md">День</Button>
            <Button variant={view === "week" ? "default" : "ghost"} size="sm" onClick={() => setView("week")} className="rounded-md">Неделя</Button>
          </div>
          <Button className="gap-2 shadow-md" onClick={() => setShowAdd(true)}>
            <Plus className="w-4 h-4" /> Добавить урок
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={prevPeriod}><ChevronLeft className="w-4 h-4" /></Button>
        <span className="font-medium text-sm min-w-[240px] text-center capitalize">{periodLabel}</span>
        <Button variant="outline" size="icon" onClick={nextPeriod}><ChevronRight className="w-4 h-4" /></Button>
        <Button variant="ghost" size="sm" onClick={() => setCurrentDate(new Date())}>Сегодня</Button>
      </div>

      {view === "week" && (
        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((date, i) => {
            const dateStr = toDateStr(date);
            const count = lessons.filter((l) => l.date === dateStr).length;
            const isToday = dateStr === todayStr;
            return (
              <button
                key={dateStr}
                onClick={() => { setCurrentDate(date); setView("day"); }}
                className={`rounded-xl p-2 text-center transition-all hover:bg-primary/10 ${isToday ? "bg-primary text-primary-foreground" : "bg-muted/30"}`}
              >
                <div className="text-xs font-medium">{DAY_NAMES[i]}</div>
                <div className="text-lg font-bold">{date.getDate()}</div>
                {count > 0 && (
                  <div className={`text-xs mt-0.5 ${isToday ? "text-primary-foreground/80" : "text-primary"}`}>
                    {count} ур.
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="space-y-3">
        {isLoading ? (
          <div className="text-center text-muted-foreground py-12">Загрузка...</div>
        ) : visibleLessons.length === 0 ? (
          <div className="text-center text-muted-foreground py-12 border border-dashed rounded-xl">
            <CalendarIcon className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p>Уроков нет. Нажмите «Добавить урок»</p>
          </div>
        ) : (
          visibleLessons.map((lesson) => (
            <Card key={lesson.id} className="border-none shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${lesson.status === "completed" ? "bg-green-400" : lesson.status === "cancelled" ? "bg-red-400" : "bg-primary"}`} />
              <CardContent className="p-4 pl-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="bg-primary/5 px-4 py-2 rounded-xl text-center min-w-[90px]">
                    <div className="font-bold text-lg text-primary">{lesson.start_time.slice(0, 5)}</div>
                    <div className="text-xs text-muted-foreground">{lesson.end_time.slice(0, 5)}</div>
                    {view === "week" && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {new Date(lesson.date + "T00:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-lg leading-tight">{lesson.group?.name ?? "Группа"}</h4>
                    <p className="text-sm text-muted-foreground mt-0.5">{lesson.topic ?? "Тема не указана"}</p>
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                      {lesson.room && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{lesson.room}</span>}
                      {lesson.group?.teacher && <span className="flex items-center gap-1"><Users className="w-3 h-3" />{lesson.group.teacher.name}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={`border-none ${STATUS_COLORS[lesson.status]}`}>
                    {STATUS_LABELS[lesson.status]}
                  </Badge>
                  {lesson.status === "scheduled" && (
                    <>
                      <Button
                        size="sm" variant="outline"
                        className="gap-1 text-green-700 border-green-200 hover:bg-green-50"
                        onClick={() => statusMutation.mutate({ id: lesson.id, status: "completed" })}
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Провести
                      </Button>
                      <Button
                        size="sm" variant="outline"
                        className="gap-1 text-red-700 border-red-200 hover:bg-red-50"
                        onClick={() => statusMutation.mutate({ id: lesson.id, status: "cancelled" })}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Отменить
                      </Button>
                    </>
                  )}
                  <Link href={`/schedule/${lesson.id}`}>
                    <Button variant="ghost" size="sm">Детали</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Новый урок</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Группа *</Label>
              <Select value={form.group_id} onValueChange={(v) => setForm({ ...form, group_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите группу" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Дата *</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Начало</Label>
                <Input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label>Конец</Label>
                <Input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Тема урока</Label>
              <Input placeholder="Введение в тему..." value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Кабинет</Label>
              <Input placeholder="Кабинет 1" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Отмена</Button>
            <Button
              onClick={() => addMutation.mutate(form)}
              disabled={!form.group_id || !form.date || addMutation.isPending}
            >
              {addMutation.isPending ? "Сохранение..." : "Добавить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
