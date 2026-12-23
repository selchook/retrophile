'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { createNoticeCount, findPlayers, setBan, type PlayerSummary } from '@/lib/admin/queries';
import { EmptyState } from '../catalog/empty-state';
import { ShelfHeader } from '../catalog/shelf-header';
import { SearchIcon, UserIcon, UsersIcon } from '../icons';
import { BanIcon, CalendarIcon } from './admin-icons';
import { ConfirmDialog, Pill, Toast, useLoad, useToast } from './admin-parts';
import styles from './admin.module.css';

/** Find a player by username or uid, then ban or lift a ban (slice 2.3; rows since 5.55). */
export function PlayersPanel() {
  const t = useTranslations('admin');
  const input = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<PlayerSummary[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [banning, setBanning] = useState<PlayerSummary | null>(null);
  const { toast, show, close } = useToast();
  // Interest in Create; left out when it cannot be read.
  const { data: waiting } = useLoad<number>(createNoticeCount);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setSearching(true);
    close();
    setResults(await findPlayers(term).catch(() => []));
    setSearching(false);
  }

  async function toggle(player: PlayerSummary) {
    setBusy(true);
    try {
      await setBan(player.uid, !player.banned);
      setResults((current) =>
        (current ?? []).map((p) => (p.uid === player.uid ? { ...p, banned: !p.banned } : p)),
      );
      show(t(player.banned ? 'players.unbanned' : 'players.banned', { name: player.username }));
    } catch {
      show(t('actionFailed'), 'error');
    } finally {
      setBusy(false);
      setBanning(null);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="players-heading" data-testid="players-panel">
      <ShelfHeader headingId="players-heading" title={t('players.title')} icon={<UsersIcon />} />
      {waiting === null ? null : (
        <p className={styles.note} data-testid="create-interest">
          {t('players.createInterest', { count: waiting })}
        </p>
      )}
      <form className={styles.searchForm} role="search" onSubmit={search}>
        <label className={styles.searchField} data-size="lg">
          <SearchIcon size={20} />
          <span className="visually-hidden">{t('players.search')}</span>
          <input
            ref={input}
            type="search"
            value={term}
            placeholder={t('players.search')}
            aria-describedby="players-hint"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setTerm(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className={styles.button}
          disabled={searching || !term.trim()}
          aria-busy={searching}
        >
          {t('players.find')}
        </button>
        <p id="players-hint" className={styles.note}>
          {t('players.hint')}
        </p>
      </form>
      <PlayerResults
        results={results}
        busy={busy || searching}
        onBan={setBanning}
        onUnban={(player) => void toggle(player)}
        onClear={() => {
          setTerm('');
          setResults(null);
          input.current?.focus();
        }}
      />
      <ConfirmDialog
        open={banning !== null}
        busy={busy}
        danger
        testId="ban-confirm"
        title={t('ban.title', { name: banning?.username ?? '' })}
        body={t('ban.body', { name: banning?.username ?? '' })}
        confirmLabel={t('players.ban')}
        cancelLabel={t('cancel')}
        onConfirm={() => (banning ? void toggle(banning) : undefined)}
        onCancel={() => setBanning(null)}
      />
      <Toast toast={toast} onClose={close} />
    </section>
  );
}

/** The search results as rows, or the empty state (exported for the component test). */
export function PlayerResults({
  results,
  busy,
  onBan,
  onUnban,
  onClear,
}: {
  /** Null before the first search. */
  results: PlayerSummary[] | null;
  busy: boolean;
  onBan: (player: PlayerSummary) => void;
  onUnban: (player: PlayerSummary) => void;
  onClear: () => void;
}) {
  const t = useTranslations('admin');
  const format = useFormatter();
  if (results === null) return null;
  if (results.length === 0) {
    return (
      <EmptyState
        icon={<SearchIcon size={30} />}
        title={t('players.none')}
        text={t('players.noneHint')}
        action={{ onClick: onClear, label: t('players.clear') }}
      />
    );
  }
  return (
    <ul className={styles.rows} data-testid="player-results">
      {results.map((player) => (
        <li key={player.uid} className={styles.playerRow} data-banned={player.banned || undefined}>
          <span className={styles.avatar} aria-hidden="true">
            <UserIcon size={22} />
          </span>
          <div className={styles.playerMain}>
            <p className={styles.playerName}>
              <strong>{player.username}</strong>
              {player.isGuest ? <Pill>{t('chips.guest')}</Pill> : null}
              {player.banned ? (
                <Pill tone="danger" icon={<BanIcon size={14} />}>
                  {t('chips.banned')}
                </Pill>
              ) : null}
            </p>
            <p className={styles.playerMeta}>
              <code className={styles.uid}>{player.uid}</code>
              {player.createdAt ? (
                <span className={styles.metaItem}>
                  <CalendarIcon size={15} />
                  {t('players.joined', {
                    date: format.dateTime(player.createdAt, { dateStyle: 'medium' }),
                  })}
                </span>
              ) : null}
            </p>
          </div>
          {player.banned ? (
            <button
              type="button"
              className={styles.plain}
              disabled={busy}
              onClick={() => onUnban(player)}
            >
              {t('players.unban')}
            </button>
          ) : (
            <button
              type="button"
              className={styles.danger}
              disabled={busy}
              onClick={() => onBan(player)}
            >
              <BanIcon size={18} />
              {t('players.ban')}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
