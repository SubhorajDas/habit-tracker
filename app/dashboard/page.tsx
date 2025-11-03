'use client';

import { useEffect, useState } from "react";
import Image from "next/image";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { getTemplateWeek, saveTemplateWeek } from "@/lib/weekManager";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

type Habit = {
  id: string;
  name: string;
  description?: string;
  done: boolean;
};

type WeekData = {
  days: Record<string, Habit[]>;
  createdAt?: Date;
  completedPercent?: number;
};

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function normalizeWeek(raw: any): WeekData {
  const base: WeekData = { days: {} };
  for (const d of DAYS) {
    base.days[d] = Array.isArray(raw?.days?.[d]) ? raw.days[d] : [];
  }
  if (raw?.createdAt) base.createdAt = raw.createdAt;
  if (raw?.completedPercent !== undefined)
    base.completedPercent = raw.completedPercent;
  return base;
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [week, setWeek] = useState<WeekData | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newHabitName, setNewHabitName] = useState("");
  const [newHabitDescription, setNewHabitDescription] = useState("");
  const [currentHabit, setCurrentHabit] = useState<Habit | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // load user and template
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        const template = await getTemplateWeek(u.uid);
        if (template) {
          setWeek(normalizeWeek(template));
        } else {
          const empty = normalizeWeek({ days: {} });
          setWeek(empty);
          await saveTemplateWeek(u.uid, empty);
        }
      } else {
        window.location.href = "/";
      }
    });
    return () => unsub();
  }, []);

  const handleAddHabit = async () => {
    if (!selectedDay || !newHabitName.trim() || !user || !week) return;

    const newHabit: Habit = {
      id: crypto.randomUUID(),
      name: newHabitName,
      description: newHabitDescription,
      done: false,
    };

    const updated = {
      ...week,
      days: {
        ...week.days,
        [selectedDay]: [...(week.days[selectedDay] ?? []), newHabit],
      },
    };
    setWeek(updated);
    await saveTemplateWeek(user.uid, updated);
    setNewHabitName("");
    setNewHabitDescription("");
    setShowAddModal(false);
  };

  const handleEditHabit = async () => {
    if (!selectedDay || !currentHabit || !user || !week) return;

    const updatedDay = (week.days[selectedDay] ?? []).map((h) =>
      h.id === currentHabit.id
        ? { ...currentHabit, name: newHabitName, description: newHabitDescription }
        : h
    );
    const updated = {
      ...week,
      days: { ...week.days, [selectedDay]: updatedDay },
    };
    setWeek(updated);
    await saveTemplateWeek(user.uid, updated);
    setShowEditModal(false);
  };

  const handleToggle = async (day: string, habit: Habit, checked: boolean) => {
    if (!user || !week) return;
    const updatedDay = (week.days[day] ?? []).map((h) =>
      h.id === habit.id ? { ...habit, done: checked } : h
    );
    const updated = { ...week, days: { ...week.days, [day]: updatedDay } };
    setWeek(updated);
    await saveTemplateWeek(user.uid, updated);
  };

  if (!week || !user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#5C3AFF] to-[#B794F6] p-8 relative">
      {/* profile icon */}
      <div className="absolute top-6 right-6">
        <button
          onClick={() => setShowProfileModal(true)}
          className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#565bbf] hover:scale-105 transition"
        >
          <Image
            src={user.photoURL || "/default-avatar.png"}
            alt="Profile"
            width={48}
            height={48}
          />
        </button>
      </div>

      <h1 className="text-white text-5xl font-bold text-center mb-10">
        Weekly Habits
      </h1>

      {/* horizontal scroll row */}
      <div className="relative flex items-center">
        <button
          onClick={() => {
            const container = document.getElementById("days-scroll");
            if (container) container.scrollBy({ left: -400, behavior: "smooth" });
          }}
          className="absolute left-0 z-10 p-2 bg-white/70 backdrop-blur-md rounded-full shadow-md hover:scale-105 transition"
        >
          ←
        </button>

        <div
          id="days-scroll"
          className="flex overflow-x-auto gap-6 scroll-smooth px-12 py-4 scrollbar-thin scrollbar-thumb-[#7b93e8] scrollbar-track-transparent"
        >
          {DAYS.map((day) => (
            <Card
              key={day}
              className="flex-shrink-0 w-[280px] md:w-[320px] h-[420px] bg-white/90 backdrop-blur-md p-4 shadow-lg border-none hover:shadow-xl transition"
            >
              <CardHeader>
                <CardTitle className="text-2xl text-[#565bbf]">{day}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 overflow-y-auto max-h-[300px] pr-2">
                {(week.days[day] ?? []).map((habit) => (
                  <div key={habit.id} className="flex items-center justify-between">
                    <div className="truncate">
                      <p className="text-[#333] text-base font-medium truncate">
                        {habit.name}
                      </p>
                      {habit.description && (
                        <p className="text-sm text-gray-500 truncate">
                          {habit.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={habit.done}
                        onCheckedChange={(checked) =>
                          handleToggle(day, habit, !!checked)
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSelectedDay(day);
                          setCurrentHabit(habit);
                          setNewHabitName(habit.name);
                          setNewHabitDescription(habit.description || "");
                          setShowEditModal(true);
                        }}
                      >
                        ✏️
                      </Button>
                    </div>
                  </div>
                ))}

                <Button
                  onClick={() => {
                    setSelectedDay(day);
                    setShowAddModal(true);
                  }}
                  className="w-full bg-[#7b93e8] hover:bg-[#6c86dd] text-white mt-2"
                >
                  + Add Habit
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <button
          onClick={() => {
            const container = document.getElementById("days-scroll");
            if (container) container.scrollBy({ left: 400, behavior: "smooth" });
          }}
          className="absolute right-0 z-10 p-2 bg-white/70 backdrop-blur-md rounded-full shadow-md hover:scale-105 transition"
        >
          →
        </button>
      </div>

      {/* Add Habit Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Habit</DialogTitle>
          </DialogHeader>
          <input
            type="text"
            placeholder="Habit name"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            className="border p-2 w-full rounded-md"
          />
          <textarea
            placeholder="Description"
            value={newHabitDescription}
            onChange={(e) => setNewHabitDescription(e.target.value)}
            className="border p-2 w-full rounded-md"
          />
          <DialogFooter>
            <Button onClick={handleAddHabit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Habit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Habit</DialogTitle>
          </DialogHeader>
          <input
            type="text"
            placeholder="Habit name"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            className="border p-2 w-full rounded-md"
          />
          <textarea
            placeholder="Description"
            value={newHabitDescription}
            onChange={(e) => setNewHabitDescription(e.target.value)}
            className="border p-2 w-full rounded-md"
          />
          <DialogFooter>
            <Button onClick={handleEditHabit}>Update</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Profile Modal */}
      <Dialog open={showProfileModal} onOpenChange={setShowProfileModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center space-y-3">
            <Image
              src={user.photoURL || "/default-avatar.png"}
              alt="Profile"
              width={80}
              height={80}
              className="rounded-full"
            />
            <p className="text-lg font-medium">{user.displayName}</p>
            <p className="text-sm text-gray-500">{user.email}</p>
            <Button
              variant="destructive"
              onClick={() => signOut(auth)}
              className="mt-4"
            >
              Logout
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
