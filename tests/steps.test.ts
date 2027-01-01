import { expect, it } from 'vitest';
import { stepGroups } from '../src/logic';
const of = (...t: string[]) => stepGroups(t.map((title) => ({ title })));
it('shows either and or as one step with a choice', () => {
  expect(of('Soak', 'Either bake it', 'Or leave it', 'Serve')).toEqual([[0], [1, 2], [3]]);
  expect(of('Or so', 'Orange peel', 'Serve')).toEqual([[0], [1], [2]]);
});
