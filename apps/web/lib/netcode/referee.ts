'use client';

// The server referee of an online Okey table (slice 5.65, docs/adr/0033-server-dealt-okey.md):
// the table page follows tableReferee/{code}/view and its own seat's rack, and sends the game's
// acts to the `tableAct` callable. Pure parts: referee-data.ts.
import { loadDatabase, loadFunctions } from '@/lib/firebase/client';
import {
  readRefereePart,
  refereeFailure,
  type RefereeAnswer,
  type RefereePart,
  type TableActInput,
} from './referee-data';

export type RefereeParts = { view: RefereePart; rack: RefereePart };

/**
 * Follows the public view and this seat's rack. `onChange` runs once both have answered (null
 * parts before a match exists) and again on every change of either. The rules let only the
 * seated uids read the view and only this seat's uid its rack.
 */
export async function watchReferee(
  code: string,
  seat: number,
  onChange: (parts: RefereeParts) => void,
): Promise<() => void> {
  const db = await loadDatabase();
  const { ref, onValue } = await import('firebase/database');
  let view: RefereePart | null = null;
  let rack: RefereePart | null = null;
  const emit = () => {
    if (view && rack) onChange({ view, rack });
  };
  const failed = (part: string) => (error: Error) => {
    console.warn(`[netcode] referee ${part} unavailable`, error);
  };
  const stopView = onValue(
    ref(db, `tableReferee/${code}/view`),
    (snapshot) => {
      view = readRefereePart(snapshot.val());
      emit();
    },
    failed('view'),
  );
  const stopRack = onValue(
    ref(db, `tableReferee/${code}/racks/${seat}`),
    (snapshot) => {
      rack = readRefereePart(snapshot.val());
      emit();
    },
    failed('rack'),
  );
  return () => {
    stopView();
    stopRack();
  };
}

/** One act for the referee; never throws (a failure is an answer with a reason). */
export async function callTableAct(input: TableActInput): Promise<RefereeAnswer> {
  try {
    const [functions, { httpsCallable }] = await Promise.all([
      loadFunctions(),
      import('firebase/functions'),
    ]);
    const result = await httpsCallable<TableActInput, { ok: true; rev: number }>(
      functions,
      'tableAct',
    )(input);
    return { ok: true, rev: result.data.rev };
  } catch (error) {
    return refereeFailure(error);
  }
}
