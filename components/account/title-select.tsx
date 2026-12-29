import { TITLES } from "@/lib/schedule";
import type { Role } from "@/lib/types";

export const ROLES = Object.keys(TITLES) as Role[];

export const TitleOptions = () => ROLES.map((role) => <option key={role} value={role}>{TITLES[role]}</option>);
