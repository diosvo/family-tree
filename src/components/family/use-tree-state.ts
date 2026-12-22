import { useCallback, useMemo, useState } from 'react';

import {
  collapsibleParents,
  hiddenChildren,
  hideDescendants,
  houseOf,
  mainRootId,
  ownFamily,
  reveal,
  revealChildren,
} from '@/lib/family-data';

import type { Person } from '@/lib/family-data';

export type Scope = 'main' | 'all' | 'custom';

/** Generations of the main house shown on first load. */
const MAIN_DEPTH = 4;

const sameSet = (a: Set<string>, b: Set<string>) =>
  a.size === b.size && [...a].every((x) => b.has(x));

/**
 * Who the tree shows and what it frames.
 * - Starts on the main house, `MAIN_DEPTH` generations deep.
 * - Adds a newly selected person while rendering; the tree never draws without them.
 * - Collapsing back to exactly the main house returns to the "main" scope.
 */
export function useTreeState(people: Person[], selectedId?: string) {
  /** People drawn in the tree; null = the main house. */
  const [visible, setVisible] = useState<Set<string> | null>(null);
  /** Family to frame after a change; null = fit the whole tree. */
  const [focus, setFocus] = useState<string[] | null>(null);
  /** The selected person last made visible, so it happens once each. */
  const [revealed, setRevealed] = useState<string>();

  const mainIds = useMemo(() => {
    const root = mainRootId(people);

    return root
      ? houseOf(people, root, MAIN_DEPTH)
      : new Set(people.map((p) => p.id));
  }, [people]);

  const shown = visible ?? mainIds;

  if (selectedId !== revealed) {
    setRevealed(selectedId);

    const hidden =
      selectedId &&
      people.some((p) => p.id === selectedId) &&
      !shown.has(selectedId);

    if (hidden) {
      setVisible(reveal(people, shown, selectedId));
      setFocus(null);
    }
  }

  const show = (ids: Set<string> | null) => {
    setVisible(ids);
    setFocus(null);
  };

  const expand = useCallback(
    (id: string) => {
      setVisible((v) => revealChildren(people, v ?? mainIds, id));
      setFocus(ownFamily(people, id));
    },
    [people, mainIds],
  );

  const collapse = useCallback(
    (id: string) => {
      const next = hideDescendants(people, shown, id);
      setVisible(sameSet(next, mainIds) ? null : next);
      setFocus(ownFamily(people, id).filter((x) => next.has(x)));
    },
    [people, shown, mainIds],
  );

  const scope: Scope =
    visible === null
      ? 'main'
      : visible.size === people.length
        ? 'all'
        : 'custom';

  return {
    people: useMemo(
      () => people.filter((p) => shown.has(p.id)),
      [people, shown],
    ),
    focus,
    scope,
    hiddenKids: useMemo(() => hiddenChildren(people, shown), [people, shown]),
    collapsible: useMemo(
      () => collapsibleParents(people, shown),
      [people, shown],
    ),
    expand,
    collapse,
    setScope: (s: Scope) =>
      show(s === 'all' ? new Set(people.map((p) => p.id)) : null),
    /** Show a person's house (họ), already counted as revealed. */
    showHouse: (id: string) => {
      show(houseOf(people, id));
      setRevealed(id);
    },
  };
}
