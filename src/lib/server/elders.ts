import { randomUUID } from "node:crypto";
import type { Elder, FamilyLink, StoreData, User } from "@/lib/types";

export function listElders(data: StoreData): Elder[] {
  return data.elders?.length ? data.elders : data.elder ? [data.elder] : [];
}

export function getElder(data: StoreData, elderId?: string): Elder | undefined {
  const elders = listElders(data);
  if (!elders.length) return undefined;
  if (elderId) return elders.find((e) => e.id === elderId) ?? elders[0];
  return elders[0];
}

export function elderForUser(data: StoreData, user: User): Elder | undefined {
  if (user.role === "elder" && user.elderId) return getElder(data, user.elderId);
  if (user.role === "family") {
    const link = data.familyLinks?.find((l) => l.familyUserId === user.id);
    if (link) return getElder(data, link.elderId);
  }
  return getElder(data);
}

export function linkedEldersForFamily(data: StoreData, userId: string): Elder[] {
  const ids = (data.familyLinks ?? []).filter((l) => l.familyUserId === userId).map((l) => l.elderId);
  return listElders(data).filter((e) => ids.includes(e.id));
}

export function getUser(data: StoreData, userId: string): User | undefined {
  return data.users?.find((u) => u.id === userId);
}

export function ensureFamilyLink(data: StoreData, link: Omit<FamilyLink, "id" | "createdAt"> & { id?: string }) {
  data.familyLinks = data.familyLinks ?? [];
  if (data.familyLinks.some((l) => l.familyUserId === link.familyUserId && l.elderId === link.elderId)) return;
  data.familyLinks.push({
    id: link.id ?? randomUUID(),
    familyUserId: link.familyUserId,
    elderId: link.elderId,
    createdAt: new Date().toISOString(),
  });
}