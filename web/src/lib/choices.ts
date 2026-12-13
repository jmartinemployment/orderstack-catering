/**
 * Choice groups and picks (Sprint 5.3), shared by staff and guest screens. Plain types and words only: no server import, so client
 * components use it freely. A new group or option carries the empty id until GeekAPI saves it.
 */
export const NEW_ID = "00000000-0000-0000-0000-000000000000";

export interface ChoiceOption {
  id: string;
  name: string;
  priceChangeCents: number;
}

/** "Sides, choose 2" is min 2, max 2; min 0 makes the group optional. */
export interface ChoiceGroup {
  id: string;
  name: string;
  min: number;
  max: number;
  options: ChoiceOption[];
}

/** What a line picks in one group, as it is sent. */
export interface LinePick {
  groupId: string;
  optionIds: string[];
}

/** A group as a saved line keeps it: its bounds then and the options picked then. */
export interface LineChoice {
  groupId: string;
  name: string;
  min: number;
  max: number;
  picks: ChoiceOption[];
}

/** "Sides: Arroz chaufa, Yuca frita", or "Sides: still to choose". */
export function choiceText(choice: { name: string; picks: { name: string }[] }): string {
  return choice.picks.length === 0 ? `${choice.name}: still to choose` : `${choice.name}: ${choice.picks.map((p) => p.name).join(", ")}`;
}

/** "1 of 2 picked" while a group has fewer than its least; null when complete. */
export function choiceProgress(choice: { min: number; picks: unknown[] }): string | null {
  return choice.picks.length < choice.min ? `${choice.picks.length} of ${choice.min} picked` : null;
}

/** "Choose 2", "Choose up to 3", "Choose 1 to 2". */
export function choosePrompt(group: { min: number; max: number }): string {
  if (group.min === group.max) return `Choose ${group.min}`;
  if (group.min === 0) return `Choose up to ${group.max}`;
  return `Choose ${group.min} to ${group.max}`;
}

/** The line's picks as saved choices, against the item's groups (for showing an unsaved line). */
export function choicesFor(groups: ChoiceGroup[], picks: LinePick[]): LineChoice[] {
  return groups.map((group) => {
    const ids = picks.find((p) => p.groupId === group.id)?.optionIds ?? [];
    return { groupId: group.id, name: group.name, min: group.min, max: group.max, picks: group.options.filter((o) => ids.includes(o.id)) };
  });
}

/** What the picks add to one unit. */
export function priceChange(choices: { picks: { priceChangeCents: number }[] }[]): number {
  return choices.reduce((sum, c) => sum + c.picks.reduce((s, p) => s + p.priceChangeCents, 0), 0);
}
