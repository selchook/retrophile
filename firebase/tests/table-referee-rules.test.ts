import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { get, ref, remove, set, update, type Database } from 'firebase/database';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

// Slice 5.64 (docs/adr/0033-server-dealt-okey.md): tableReferee/{code} is written only by the
// tableAct function. The whole state (seed, racks, pile) is never readable; the public view is
// for the seated players; each rack is for the uid in that seat.

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-ayvago',
    database: {
      rules: readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8'),
      host: '127.0.0.1',
      port: 9000,
    },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearDatabase();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.database() as unknown as Database;
    await set(ref(db, `tables/${CODE}`), {
      gameId: 'okey',
      slug: 'okey',
      hostUid: 'host',
      size: 4,
      status: 'playing',
      createdAt: Date.now(),
      settings: { hands: 5, turnSeconds: 30, bots: true },
      seats: {
        0: { uid: 'host', name: 'Ayşe' },
        1: { uid: 'mert', name: 'Mert' },
        2: { bot: true, name: 'Bot 1' },
        3: { uid: 'can', name: 'Can' },
      },
      online: { host: 'abcdef012345', mert: 'abcdef012345' },
    });
    await set(ref(db, `tableReferee/${CODE}`), REFEREE);
    await set(ref(db, 'tableActRate/mert'), { start: Date.now(), count: 1 });
  });
});

const as = (uid: string) => env.authenticatedContext(uid).database() as unknown as Database;
const anon = () => env.unauthenticatedContext().database() as unknown as Database;
const CODE = 'REF234';
const rack = (seat: number) => ({ data: JSON.stringify({ hand: 0, rack: [seat] }), rev: 3 });
const REFEREE = {
  createdAt: Date.now(),
  state: '{"v":1,"seed":42}',
  view: { data: '{"v":1}', rev: 3 },
  racks: { 0: rack(0), 1: rack(1), 2: rack(2), 3: rack(3) },
};
const path = (rest = '') => `tableReferee/${CODE}${rest}`;

describe('tableReferee/{code}', () => {
  it('never lets anyone read the state, the whole node or all racks at once', async () => {
    for (const db of [as('host'), as('mert'), as('can'), as('stranger'), anon()]) {
      await assertFails(get(ref(db, path('/state'))));
      await assertFails(get(ref(db, path())));
      await assertFails(get(ref(db, path('/racks'))));
      await assertFails(get(ref(db, 'tableReferee')));
    }
  });

  it('lets seated players read the public view, nobody else', async () => {
    for (const uid of ['host', 'mert', 'can']) {
      await assertSucceeds(get(ref(as(uid), path('/view'))));
    }
    await assertFails(get(ref(as('stranger'), path('/view'))));
    await assertFails(get(ref(anon(), path('/view'))));
    // A view of another table is not readable through this one's seat.
    await assertFails(get(ref(as('host'), 'tableReferee/OTH234/view')));
  });

  it('lets each rack be read only by the uid in that seat', async () => {
    await assertSucceeds(get(ref(as('host'), path('/racks/0'))));
    await assertSucceeds(get(ref(as('mert'), path('/racks/1'))));
    await assertSucceeds(get(ref(as('can'), path('/racks/3'))));
    // Not another seat's rack, the host's included, nor the bot's.
    await assertFails(get(ref(as('mert'), path('/racks/0'))));
    await assertFails(get(ref(as('host'), path('/racks/1'))));
    await assertFails(get(ref(as('host'), path('/racks/3'))));
    for (const uid of ['host', 'mert', 'can', 'stranger']) {
      await assertFails(get(ref(as(uid), path('/racks/2'))));
    }
    await assertFails(get(ref(as('stranger'), path('/racks/1'))));
    await assertFails(get(ref(anon(), path('/racks/1'))));
    await assertFails(get(ref(as('mert'), path('/racks/1x'))));
  });

  it('refuses every client write, the host’s included', async () => {
    for (const db of [as('host'), as('mert'), as('stranger'), anon()]) {
      await assertFails(set(ref(db, path('/state')), '{}'));
      await assertFails(set(ref(db, path('/view')), { data: '{}', rev: 4 }));
      await assertFails(set(ref(db, path('/view/rev')), 4));
      await assertFails(set(ref(db, path('/racks/1')), { data: '{}', rev: 4 }));
      await assertFails(update(ref(db, path()), { createdAt: 1 }));
      await assertFails(remove(ref(db, path())));
      await assertFails(set(ref(db, 'tableReferee/NEW234'), REFEREE));
      await assertFails(remove(ref(db, 'tableReferee')));
    }
  });

  it('keeps the act counters out of reach', async () => {
    for (const db of [as('mert'), as('host'), anon()]) {
      await assertFails(get(ref(db, 'tableActRate/mert')));
      await assertFails(set(ref(db, 'tableActRate/mert'), { start: 0, count: 0 }));
      await assertFails(remove(ref(db, 'tableActRate/mert')));
    }
  });
});
