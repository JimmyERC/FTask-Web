import type { GoalItem, GoalSection } from './goals.types';
import { columnsById, placeSection, positionOf, splitSections } from './section-columns';

const section = (id: string, items = 1): GoalSection => ({
  id,
  parentId: null,
  name: id,
  icon: null,
  position: 0,
  items: Array.from({ length: items }, () => ({}) as GoalItem),
  subsections: [],
});
const ids = (columns: GoalSection[][]) =>
  columns.map((column) => column.map(({ id }) => id).join(' '));

describe('section columns', () => {
  const [a, b, c, d] = [section('a'), section('b'), section('c'), section('d')];
  const list = [a, b, c, d];

  it('evens out the columns until a section is placed', () => {
    expect(ids(splitSections(list, 2, null))).toEqual(['a b', 'c d']);
    expect(ids(splitSections([section('tall', 9), b, c], 2, null))).toEqual(['tall', 'b c']);
    expect(ids(splitSections(list, 1, null))).toEqual(['a b c d']);
    expect(ids(splitSections([], 2, null))).toEqual(['', '']);
  });

  it('respects the chosen columns and puts a new section in the last one', () => {
    expect(ids(splitSections(list, 2, { a: 1, b: 0, c: 0 }))).toEqual(['b c', 'a d']);
  });

  it('gives the position that keeps each section where it was dropped', () => {
    const start = splitSections(list, 2, null);
    for (const moved of list) {
      for (const column of [0, 1]) {
        const room = start[column].filter(({ id }) => id !== moved.id).length;
        for (let index = 0; index <= room; index++) {
          const columns = placeSection(start, moved, column, index);
          const order = list
            .filter(({ id }) => id !== moved.id)
            .toSpliced(positionOf(list, columns, moved), 0, moved);
          expect(ids(splitSections(order, 2, columnsById(columns)))).toEqual(ids(columns));
        }
      }
    }
  });

  it('can fill an empty column', () => {
    const columns = placeSection([[], [a, b]], b, 0, 0);
    expect(ids(columns)).toEqual(['b', 'a']);
    expect(positionOf([a, b], columns, b)).toBe(0);
  });
});
