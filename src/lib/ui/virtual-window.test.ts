import { expect, it } from 'vitest';
import { offsetsOf, virtualWindow } from './virtual-window';

const offsets = offsetsOf([30, ...Array<number>(99).fill(10)]);

it('renders only what is on screen', () => {
	expect(virtualWindow(offsets, 0, 50, 0)).toEqual({ start: 0, end: 4 });
	expect(virtualWindow(offsets, 100, 50, 0)).toEqual({ start: 8, end: 14 });
});

it('adds a margin and stays within the list', () => {
	expect(virtualWindow(offsets, 100, 50, 20)).toEqual({ start: 6, end: 16 });
	expect(virtualWindow(offsets, 980, 50, 400)).toMatchObject({ end: 100 });
	expect(virtualWindow(offsets, 5000, 50, 0)).toEqual({ start: 100, end: 100 });
	expect(virtualWindow([0], 0, 50)).toEqual({ start: 0, end: 0 });
});
