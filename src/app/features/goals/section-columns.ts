import type { GoalSection } from './goals.types';

/** The column of each section, by id. */
export type SectionColumns = Record<string, number>;

/** How tall a section is, roughly, in rows. */
const weight = ({ items, subsections }: GoalSection): number =>
  2 + items.length + subsections.reduce((sum, sub) => sum + weight(sub), 0);

/**
 * Splits the sections into columns, each in the order of the list. Until the user
 * places one the columns are evened out; after that, a new section goes last.
 */
export function splitSections(
  sections: readonly GoalSection[],
  count: number,
  placed: SectionColumns | null,
): GoalSection[][] {
  const columns = Array.from({ length: count }, (): GoalSection[] => []);
  const total = sections.reduce((sum, section) => sum + weight(section), 0);
  let above = 0;
  for (const section of sections) {
    const half = weight(section) / 2;
    const even = Math.floor(((above + half) / total) * count);
    const column = placed ? (placed[section.id] ?? count - 1) : even;
    columns[Math.min(Math.max(column, 0), count - 1)].push(section);
    above += half * 2;
  }
  return columns;
}

/** Takes the section to that place of a column, and leaves the rest as they are. */
export function placeSection(
  columns: readonly GoalSection[][],
  section: GoalSection,
  column: number,
  index: number,
): GoalSection[][] {
  return columns.map((current, i) => {
    const others = current.filter(({ id }) => id !== section.id);
    return i === column ? others.toSpliced(index, 0, section) : others;
  });
}

/** Where the section has to be in the list so its column shows it in its place. */
export function positionOf(
  sections: readonly GoalSection[],
  columns: readonly GoalSection[][],
  section: GoalSection,
): number {
  const others = sections.filter(({ id }) => id !== section.id);
  const indexOf = (target: GoalSection) => others.findIndex(({ id }) => id === target.id);
  const column = columns.findIndex((current) => current.some(({ id }) => id === section.id));
  const index = columns[column].findIndex(({ id }) => id === section.id);
  const before = columns[column][index - 1];
  if (before) return indexOf(before) + 1;
  const after = columns[column][index + 1];
  if (after) return indexOf(after);
  return column === 0 ? 0 : others.length;
}

export const columnsById = (columns: readonly GoalSection[][]): SectionColumns =>
  Object.fromEntries(columns.flatMap((current, i) => current.map(({ id }) => [id, i])));
