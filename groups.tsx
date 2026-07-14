import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getGroups, createGroup, updateGroup, getStudents } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Plus, Users, BookOpen } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Groups() {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    subject: "",
    max_students: "10",
    price_per_month: "",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ["groups"],
    queryFn: getGroups,
  });

  const { data: students = [] } = useQuery({
    queryKey: ["students"],
    queryFn: getStudents,
  });

  const addMutation = useMutation({
    mutationFn: () =>
      createGroup({
        name: form.name,
        subject: form.subject,
        teacher_id: null,
        max_students: parseInt(form.max_students) || 10,
        price_per_month: parseInt(form.price_per_month) || 0,
        is_active: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups"] });
      setShowAdd(false);
      setForm({ name: "", subject: "", max_students: "10", price_per_month: "" });
      toast({ title: "Группа создана!" });
    },
    onError: () => toast({ title: "Ошибка", variant: "destructive" }),
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Группы</h2>
          <p className="text-muted-foreground mt-1">Управление группами центра ({groups.length})</p>
        </div>
        <Button className="gap-2 shadow-md" onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4" /> Создать группу
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Загрузка...</div>
      ) : groups.length === 0 ? (
        <div className="text-center py-16 border border-dashed rounded-xl text-muted-foreground">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p>Групп пока нет. Создайте первую!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((group) => {
            const studentCount = group.student_count ?? 0;
            const fillPercent = Math.round((studentCount / group.max_students) * 100);
            return (
              <Card key={group.id} className="border-none shadow-md hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-[100px] pointer-events-none transition-transform group-hover:scale-110" />
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start mb-2">
                    <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border-none">
                      {group.is_active ? "Активна" : "Архив"}
                    </Badge>
                    <span className="text-sm font-semibold px-2 py-1 bg-muted/50 rounded-md">
                      {group.price_per_month.toLocaleString("ru-RU")} ₽/мес
                    </span>
                  </div>
                  <CardTitle className="text-xl">{group.name}</CardTitle>
                  <div className="text-sm text-muted-foreground flex items-center gap-2 mt-2">
                    <BookOpen className="w-4 h-4" /> {group.subject}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Преподаватель:</span>
                      <span className="font-medium">{group.teacher?.name ?? "Не назначен"}</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <Users className="w-4 h-4" /> Наполняемость
                        </span>
                        <span className="font-medium">{studentCount} / {group.max_students}</span>
                      </div>
                      <Progress value={fillPercent} className="h-2" />
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="pt-2">
                  <Link href={`/groups/${group.id}`} className="w-full">
                    <Button variant="secondary" className="w-full bg-secondary/50 hover:bg-secondary">
                      Управление группой
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Новая группа</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Название группы *</Label>
              <Input
                placeholder="Английский A1"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Предмет *</Label>
              <Input
                placeholder="Английский язык"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Макс. учеников</Label>
                <Input
                  type="number"
                  placeholder="10"
                  value={form.max_students}
                  onChange={(e) => setForm({ ...form, max_students: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Цена в месяц (₽)</Label>
                <Input
                  type="number"
                  placeholder="5000"
                  value={form.price_per_month}
                  onChange={(e) => setForm({ ...form, price_per_month: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Отмена</Button>
            <Button
              onClick={() => addMutation.mutate()}
              disabled={!form.name || !form.subject || addMutation.isPending}
            >
              {addMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
