import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStudentById, updateStudent, deleteStudent } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Star, Mail, Phone, Calendar, ArrowLeft, TrendingUp, BookOpen, Clock, Pencil, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function StudentDetail({ params }: { params: { id: string } }) {
  const id = params.id;
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [form, setForm] = useState({
    name: "",
    date_of_birth: "",
    parent_name: "",
    parent_phone: "",
    parent_email: "",
    notes: "",
  });

  const { data: student, isLoading } = useQuery({
    queryKey: ["student", id],
    queryFn: () => getStudentById(id),
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data: typeof form) => updateStudent(id, {
      name: data.name,
      date_of_birth: data.date_of_birth || null,
      parent_name: data.parent_name || null,
      parent_phone: data.parent_phone || null,
      parent_email: data.parent_email || null,
      notes: data.notes || null,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student", id] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setShowEdit(false);
      toast({ title: "Данные сохранены!" });
    },
    onError: () => toast({ title: "Ошибка сохранения", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteStudent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({ title: "Ученик удалён" });
      navigate("/students");
    },
    onError: () => toast({ title: "Ошибка удаления", variant: "destructive" }),
  });

  const openEdit = () => {
    if (!student) return;
    setForm({
      name: student.name,
      date_of_birth: student.date_of_birth ?? "",
      parent_name: student.parent_name ?? "",
      parent_phone: student.parent_phone ?? "",
      parent_email: student.parent_email ?? "",
      notes: student.notes ?? "",
    });
    setShowEdit(true);
  };

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Загрузка...</div>;
  if (!student) return <div className="p-8 text-center text-muted-foreground">Ученик не найден</div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/students">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{student.name}</h2>
            <p className="text-muted-foreground mt-1">Профиль ученика</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={openEdit}>
            <Pencil className="w-4 h-4" /> Редактировать
          </Button>
          <Button variant="destructive" className="gap-2" onClick={() => setShowDelete(true)}>
            <Trash2 className="w-4 h-4" /> Удалить
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 shadow-md border-none relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] pointer-events-none" />
          <CardHeader>
            <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold mb-4 shadow-sm">
              {student.name.charAt(0)}
            </div>
            <CardTitle>Контактная информация</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Родитель</p>
              <p className="font-medium">{student.parent_name ?? "—"}</p>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
              <span>{student.parent_phone ?? "—"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
              <span className="truncate">{student.parent_email ?? "—"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
              <span>
                {student.date_of_birth
                  ? new Date(student.date_of_birth).toLocaleDateString("ru-RU")
                  : "—"}
              </span>
            </div>
            {student.notes && (
              <div className="pt-4 mt-4 border-t border-border">
                <p className="text-sm font-medium text-muted-foreground mb-1">Заметки</p>
                <p className="text-sm">{student.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="shadow-md border-none bg-gradient-to-br from-amber-50 to-orange-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-amber-800">Баланс пятачков</p>
                  <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                </div>
                <p className="text-3xl font-bold mt-2 text-amber-900">{student.coin_balance}</p>
              </CardContent>
            </Card>

            <Card className="shadow-md border-none">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted-foreground">Посещаемость</p>
                  <Clock className="w-5 h-5 text-blue-500" />
                </div>
                <p className="text-3xl font-bold mt-2">—</p>
                <p className="text-xs text-muted-foreground mt-1">Данных пока нет</p>
              </CardContent>
            </Card>

            <Card className="shadow-md border-none">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted-foreground">Группы</p>
                  <BookOpen className="w-5 h-5 text-green-500" />
                </div>
                <p className="text-3xl font-bold mt-2">—</p>
                <p className="text-xs text-muted-foreground mt-1">Не записан</p>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-md border-none">
            <CardHeader>
              <CardTitle>Прогресс</CardTitle>
              <CardDescription>Успеваемость за последние месяцы</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-[200px] text-muted-foreground flex-col gap-2 bg-muted/10 rounded-xl border border-dashed">
                <TrendingUp className="w-10 h-10 text-muted-foreground/30" />
                <p>График будет после добавления уроков</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Диалог редактирования */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Редактировать ученика</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Имя ученика *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Дата рождения</Label>
              <Input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Имя родителя</Label>
              <Input value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Телефон</Label>
              <Input value={form.parent_phone} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.parent_email} onChange={(e) => setForm({ ...form, parent_email: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Заметки</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEdit(false)}>Отмена</Button>
            <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Диалог удаления */}
      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Удалить ученика?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            Вы уверены что хотите удалить <strong>{student.name}</strong>? Это действие нельзя отменить.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(false)}>Отмена</Button>
            <Button variant="destructive" onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Удаление..." : "Удалить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
