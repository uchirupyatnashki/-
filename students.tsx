import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStudents, createStudent, type DbStudent } from "@/lib/supabase";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Plus, Filter, MoreHorizontal, Star } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Students() {
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    date_of_birth: "",
    parent_name: "",
    parent_phone: "",
    parent_email: "",
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Загрузка учеников из Supabase
  const { data: students = [], isLoading } = useQuery({
    queryKey: ["students"],
    queryFn: getStudents,
  });

  // Добавление нового ученика
  const addMutation = useMutation({
    mutationFn: (data: Omit<DbStudent, "id" | "created_at" | "groups">) =>
      createStudent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      setShowAdd(false);
      setForm({ name: "", date_of_birth: "", parent_name: "", parent_phone: "", parent_email: "" });
      toast({ title: "Ученик добавлен!" });
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Не удалось добавить ученика", variant: "destructive" });
    },
  });

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.parent_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.parent_phone?.includes(search)
  );

  const handleAdd = () => {
    if (!form.name.trim()) {
      toast({ title: "Введите имя ученика", variant: "destructive" });
      return;
    }
    addMutation.mutate({
      name: form.name,
      date_of_birth: form.date_of_birth || null,
      parent_name: form.parent_name || null,
      parent_phone: form.parent_phone || null,
      parent_email: form.parent_email || null,
      coin_balance: 0,
      notes: null,
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Ученики</h2>
          <p className="text-muted-foreground mt-1">
            Управление базой учеников центра ({students.length})
          </p>
        </div>
        <Button
          className="shrink-0 gap-2 shadow-md hover:shadow-lg transition-all"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="w-4 h-4" /> Добавить ученика
        </Button>
      </div>

      <Card className="border-none shadow-md overflow-hidden">
        <div className="p-4 border-b bg-muted/20 flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по имени или телефону..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white border-muted-foreground/20"
            />
          </div>
          <Button variant="outline" className="w-full sm:w-auto gap-2 bg-white">
            <Filter className="w-4 h-4" /> Фильтры
          </Button>
        </div>

        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead>Имя ученика</TableHead>
                <TableHead>Родитель и контакты</TableHead>
                <TableHead>Дата рождения</TableHead>
                <TableHead>Баланс ⭐</TableHead>
                <TableHead className="w-[80px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    Загрузка...
                  </TableCell>
                </TableRow>
              ) : filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    {search ? "Ученики не найдены" : "Добавьте первого ученика"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredStudents.map((student) => (
                  <TableRow key={student.id} className="hover:bg-muted/10 group transition-colors">
                    <TableCell className="font-medium">
                      <Link
                        href={`/students/${student.id}`}
                        className="hover:text-primary transition-colors flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                          {student.name.charAt(0)}
                        </div>
                        {student.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{student.parent_name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">{student.parent_phone ?? ""}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {student.date_of_birth
                        ? new Date(student.date_of_birth).toLocaleDateString("ru-RU")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 font-semibold text-amber-500 bg-amber-50 w-fit px-2 py-1 rounded-md">
                        {student.coin_balance} <Star className="w-3 h-3 fill-amber-500" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Диалог добавления ученика */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Новый ученик</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Имя ученика *</Label>
              <Input
                placeholder="Иванов Саша"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Дата рождения</Label>
              <Input
                type="date"
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Имя родителя</Label>
              <Input
                placeholder="Екатерина Иванова"
                value={form.parent_name}
                onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Телефон родителя</Label>
              <Input
                placeholder="+7 (999) 123-45-67"
                value={form.parent_phone}
                onChange={(e) => setForm({ ...form, parent_phone: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Email родителя</Label>
              <Input
                type="email"
                placeholder="ivanova@mail.ru"
                value={form.parent_email}
                onChange={(e) => setForm({ ...form, parent_email: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>
              Отмена
            </Button>
            <Button onClick={handleAdd} disabled={addMutation.isPending}>
              {addMutation.isPending ? "Сохранение..." : "Добавить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
