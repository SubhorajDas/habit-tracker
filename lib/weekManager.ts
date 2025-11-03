import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
function getCurrentWeekId() {
  const now = new Date();
  const year = now.getFullYear();
  const oneJan = new Date(year, 0, 1);
  const numberOfDays = Math.floor((now.getTime() - oneJan.getTime()) / 86400000);
  const week = Math.ceil((numberOfDays + oneJan.getDay() + 1) / 7);
  return `${year}-W${week}`;
}

// ensure a week exists for the user
export async function ensureCurrentWeek(userId: string) {
  const weekId = getCurrentWeekId();
  const weekRef = doc(db, "users", userId, "weeks", weekId);
  const weekSnap = await getDoc(weekRef);

  // if week doesn't exist, copy template
  if (!weekSnap.exists()) {
    const templateRef = doc(db, "users", userId, "data", "templateWeek"); 
    const templateSnap = await getDoc(templateRef);
    const template = templateSnap.data();

    if (template) {
      await setDoc(weekRef, {
        ...template,
        createdAt: new Date(),
        completedPercent: 0,
      });
      console.log("Created new week:", weekId);
    } else {
      console.log("No template found for user", userId);
    }
  }
}

// get templateWeek
export async function getTemplateWeek(userId: string) {
  const ref = doc(db, "users", userId, "data", "templateWeek"); 
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

// save or create templateWeek
export async function saveTemplateWeek(userId: string, newTemplate: any) {
  const ref = doc(db, "users", userId, "data", "templateWeek"); 
  await setDoc(ref, newTemplate, { merge: true });
  console.log("Template week saved");
}

// update specific day's habits
export async function updateDayTasks(userId: string, day: string, habits: any[]) {
  const ref = doc(db, "users", userId, "data", "templateWeek"); 
  await updateDoc(ref, { [`days.${day}`]: habits });
  console.log(`${day} habits updated`);
}

// add a new habit
export async function addHabit(userId: string, day: string, habit: any) {
  const ref = doc(db, "users", userId, "data", "templateWeek"); 
  const snap = await getDoc(ref);

  if (!snap.exists()) throw new Error("Template not found");
  const data = snap.data();
  const habits = data?.days?.[day] || [];

  habits.push(habit);
  await updateDoc(ref, { [`days.${day}`]: habits });
  console.log(`Habit added to ${day}`);
}

// edit a habit
export async function editHabit(userId: string, day: string, habitId: string, updatedFields: any) {
  const ref = doc(db, "users", userId, "data", "templateWeek"); 
  const snap = await getDoc(ref);

  if (!snap.exists()) throw new Error("Template not found");

  const data = snap.data();
  const habits = data?.days?.[day] || [];

  const updated = habits.map((h: any) => (h.id === habitId ? { ...h, ...updatedFields } : h));

  await updateDoc(ref, { [`days.${day}`]: updated });
  console.log(`Habit ${habitId} updated on ${day}`);
}

// delete a habit
export async function deleteHabit(userId: string, day: string, habitId: string) {
  const ref = doc(db, "users", userId, "data", "templateWeek"); 
  const snap = await getDoc(ref);

  if (!snap.exists()) throw new Error("Template not found");

  const data = snap.data();
  const habits = data?.days?.[day] || [];

  const filtered = habits.filter((h: any) => h.id !== habitId);

  await updateDoc(ref, { [`days.${day}`]: filtered });
  console.log(`Deleted habit ${habitId} from ${day}`);
}