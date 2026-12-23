'use client';

import {
  CHARACTER_IDS,
  characterPreviewPath,
  USERNAME_COOLDOWN_DAYS,
  usernameProblem,
  type AchievementContext,
  type AchievementStats,
  type BestEntry,
  type GameCategory,
  type ProgressSummary,
  type RecentEntry,
} from '@ayvago/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Link } from '@/i18n/navigation';
import {
  AVATAR_COLORS,
  AVATAR_GLYPHS,
  avatarId,
  parseAvatarId,
  type AvatarColor,
  type AvatarPreset,
} from '@/lib/account/avatars';
import { profileBests } from '@/lib/account/bests';
import {
  changeUsername,
  connectProvider,
  deleteAccount,
  disconnectProvider,
  exportAccountData,
  SIGN_IN_OPTIONS,
  signOut,
  updateProfile,
  useAccount,
  type LinkError,
  type SignInProvider,
  type UsernameResult,
} from '@/lib/account/store';
import { SIGN_IN_PROVIDERS } from '@/lib/account/sign-in-flow';
import { type ScoreFormat } from '@/lib/format';
import { useBestScores, useRecent } from '@/lib/library';
import { useAchievementStats } from '@/lib/progress/rarity';
import { useProgressSummary } from '@/lib/progress/summary';
import { DownloadIcon, ExitIcon, FacebookLogo, GoogleLogo } from '../icons';
import pageStyles from '../page.module.css';
import { LanguageRadios } from '../language-controls';
import { ThemeControls } from '../theme-controls';
import { AvatarGlyphIcon } from './avatar-glyph';
import { CharacterPicker } from './character-picker';
import { BestsSection } from './profile-bests';
import { ProfileHero } from './profile-hero';
import { ProfileNav } from './profile-nav';
import { ProgressSection } from './progress-section';
import { RecentSection, type TableGame } from './recent-section';
import { SettingRow } from './setting-row';
import { GuestSavePanel, SignInBenefits, SignInPanel } from './sign-in-panel';
import { useProvidersLabel } from './providers-label';
import menuStyles from './account.module.css';
import styles from './profile.module.css';

export type ProfileGame = {
  slug: string;
  /** Manifest id (recent players and presence name games by it). */
  gameId: string;
  title: string;
  category: GameCategory;
  scoreFormat: ScoreFormat;
  scoreLabel: string;
  /** Seats per table for live table games (recent players can be invited to them); else null. */
  tableSize: number | null;
  /** The game's card art in the page's language and its cover (personal bests, slice 5.45). */
  card: string | null;
  card2x: string | null;
  cover: string | null;
};

export type SignedInAccount = Extract<ReturnType<typeof useAccount>, { status: 'signedIn' }>;
export type SignedInProfile = NonNullable<SignedInAccount['profile']>;

export function ProfileView({
  games,
  achievements,
}: {
  games: ProfileGame[];
  /** The live catalog the achievements are measured against. */
  achievements: AchievementContext;
}) {
  const t = useTranslations('profile');
  const account = useAccount();
  const [deleted, setDeleted] = useState(false);
  // The signed-in page and the signed-out invitation carry their own visible heading.
  const ready =
    (account.status === 'signedIn' && account.profile !== null) ||
    (account.status === 'signedOut' && !deleted);

  return (
    <>
      <header className={ready ? 'visually-hidden' : pageStyles.header}>
        <h1>{t('title')}</h1>
      </header>
      {deleted ? (
        <p className={styles.notice} role="status">
          {t('deletedNotice')}
        </p>
      ) : null}
      {account.status === 'disabled' ? (
        <p className={styles.card}>{t('unavailable')}</p>
      ) : account.status === 'loading' || (account.status === 'signedIn' && !account.profile) ? (
        <p className={styles.card} role="status">
          {t('loading')}
        </p>
      ) : account.status === 'signedOut' ? (
        deleted ? null : (
          <SignedOut />
        )
      ) : (
        <SignedIn
          account={account}
          profile={account.profile!}
          games={games}
          achievements={achievements}
          onDeleted={() => setDeleted(true)}
        />
      )}
    </>
  );
}

/**
 * Signed out (slices 5.45, 5.54): the five characters over a welcome card. Beside the welcome
 * text the shared sign-in panel (signing in creates the account), under them a way back to play.
 */
export function SignedOut() {
  const t = useTranslations('profile');
  return (
    <section className={styles.welcome} aria-labelledby="welcome-heading" data-testid="signed-out">
      <div className={styles.welcomeCast} aria-hidden="true">
        {CHARACTER_IDS.map((id) => (
          <img key={id} src={characterPreviewPath(id)} alt="" width={144} height={176} />
        ))}
      </div>
      <div className={styles.welcomeMain}>
        <div className={styles.welcomeIntro}>
          <h2 id="welcome-heading">{t('signedOut.title')}</h2>
          <p className={styles.muted}>{t('signedOut.body')}</p>
          <SignInBenefits />
        </div>
        <div className={styles.welcomeAuth}>
          <SignInPanel headingLevel={3} benefits={false} />
        </div>
      </div>
      <div className={styles.welcomeGuest}>
        <p className={styles.muted}>{t('guestStart')}</p>
        <Link href="/play" className={menuStyles.secondaryButton}>
          {t('signedOut.keepPlaying')}
        </Link>
      </div>
    </section>
  );
}

function SignedIn({
  account,
  profile,
  games,
  achievements,
  onDeleted,
}: {
  account: SignedInAccount;
  profile: SignedInProfile;
  games: ProfileGame[];
  achievements: AchievementContext;
  onDeleted: () => void;
}) {
  const summary = useProgressSummary(account.uid);
  const stats = useAchievementStats();
  const best = useBestScores();
  const recent = useRecent();
  return (
    <ProfileHome
      account={account}
      profile={profile}
      games={games}
      achievements={achievements}
      summary={summary}
      stats={stats}
      best={best}
      recent={recent}
      onDeleted={onDeleted}
    />
  );
}

/**
 * The signed-in profile (slice 5.45), from data the caller loaded: the hero, then the sections
 * Progress and badges, Personal bests (with Recent players), Settings, Account and Data, with an
 * in-page navigation beside or above them.
 */
export function ProfileHome({
  account,
  profile,
  games,
  achievements,
  summary,
  stats,
  best,
  recent,
  onDeleted,
}: {
  account: SignedInAccount;
  profile: SignedInProfile;
  games: ProfileGame[];
  achievements: AchievementContext;
  summary: ProgressSummary | null;
  stats: AchievementStats | null;
  best: Record<string, BestEntry>;
  recent: RecentEntry[];
  onDeleted: () => void;
}) {
  const t = useTranslations('profile');
  const ta = useTranslations('account');
  const locale = useLocale();
  const providersLabel = useProvidersLabel();
  const bests = profileBests(best, games, recent, locale);
  const titles = Object.fromEntries(games.map((game) => [game.gameId, game.title]));
  const tableGames: Record<string, TableGame> = Object.fromEntries(
    games.flatMap((game) =>
      game.tableSize
        ? [[game.gameId, { gameId: game.gameId, slug: game.slug, size: game.tableSize }]]
        : [],
    ),
  );
  const accountMeta = account.isGuest
    ? null
    : (account.email ?? ta('signedInWith', { providers: providersLabel(account.providers) }));

  return (
    <div className={styles.home}>
      <ProfileHero
        account={account}
        profile={profile}
        summary={summary}
        accountMeta={accountMeta}
      />

      <div className={styles.body}>
        <ProfileNav />
        <div className={styles.sections}>
          <ProgressSection summary={summary} stats={stats} context={achievements} />

          <BestsSection bests={bests} />

          <RecentSection titles={titles} tableGames={tableGames} />

          <section id="settings" className={styles.card} aria-labelledby="settings-heading">
            <h2 id="settings-heading">{t('settingsTitle')}</h2>
            <div className={styles.rows}>
              <CharacterPicker current={profile.characterId} />
              <AvatarPicker current={parseAvatarId(profile.avatarId)} />
              <UsernameEditor profile={profile} isGuest={account.isGuest} />
              <SettingRow title={t('appearance')} hint={t('appearanceHint')}>
                <div className={styles.themeBox}>
                  <ThemeControls name="ayvago-settings" />
                </div>
              </SettingRow>
              <LanguagePicker />
              <OnlineSetting hideOnline={profile.hideOnline} />
              <InvitesSetting invitesOff={profile.invitesOff} />
            </div>
            <p className={styles.footnote}>{t('settingsSync')}</p>
          </section>

          <section id="account" className={styles.card} aria-labelledby="account-heading">
            <h2 id="account-heading">{t('accountTitle')}</h2>
            <div className={styles.rows}>
              {account.isGuest ? (
                <GuestSavePanel
                  level={profile.level}
                  xp={profile.xp}
                  headingLevel={3}
                  headingId="guest-save-heading"
                />
              ) : (
                <>
                  <SettingRow
                    title={t('sessionTitle')}
                    hint={
                      account.email
                        ? t('signedInAs', {
                            providers: providersLabel(account.providers),
                            email: account.email,
                          })
                        : ta('signedInWith', { providers: providersLabel(account.providers) })
                    }
                  >
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={menuStyles.secondaryButton}
                        onClick={() => signOut()}
                      >
                        <ExitIcon size={18} aria-hidden="true" />
                        {ta('signOut')}
                      </button>
                    </div>
                  </SettingRow>
                  <SignInMethods connected={account.providers} />
                </>
              )}
            </div>
          </section>

          <DataSection onDeleted={onDeleted} />
        </div>
      </div>
    </div>
  );
}

const PROVIDER_LOGO: Record<SignInProvider, () => React.ReactNode> = {
  google: () => <GoogleLogo size={22} />,
  facebook: () => <FacebookLogo size={22} />,
};

/**
 * Connected sign-in methods (slice 5.33): connect another one, or disconnect one while another
 * stays. Connecting never switches accounts; a provider account that belongs to another Ayvago
 * account is reported instead.
 */
function SignInMethods({ connected }: { connected: SignInProvider[] }) {
  const t = useTranslations('profile.methods');
  const ta = useTranslations('account');
  const [busy, setBusy] = useState<SignInProvider | null>(null);
  const [error, setError] = useState<(LinkError & { provider: SignInProvider }) | null>(null);
  // Offered providers, plus any connected one whose switch is off (it must stay removable).
  const shown = SIGN_IN_PROVIDERS.filter(
    (provider) => SIGN_IN_OPTIONS.includes(provider) || connected.includes(provider),
  );
  const onlyOne = connected.length <= 1;

  async function change(provider: SignInProvider, action: typeof connectProvider) {
    setBusy(provider);
    setError(null);
    const result = await action(provider);
    if (result) setError({ ...result, provider });
    setBusy(null);
  }

  return (
    <SettingRow title={t('title')} hint={t('body')} testId="sign-in-methods">
      <ul className={styles.methods}>
        {shown.map((provider) => {
          const name = ta(`providers.${provider}`);
          const isConnected = connected.includes(provider);
          return (
            <li key={provider} data-provider={provider} data-connected={isConnected}>
              <span className={`${styles.methodLogo} ${styles[`${provider}Logo`] ?? ''}`}>
                {PROVIDER_LOGO[provider]()}
              </span>
              <span className={styles.methodName}>
                <strong>{name}</strong>
                <span className={styles.muted}>
                  {isConnected ? t('connected') : t('notConnected')}
                </span>
              </span>
              {isConnected ? (
                <button
                  type="button"
                  className={menuStyles.secondaryButton}
                  aria-label={t('disconnectLabel', { provider: name })}
                  disabled={busy !== null || onlyOne}
                  aria-describedby={onlyOne ? 'methods-last-hint' : undefined}
                  onClick={() => change(provider, disconnectProvider)}
                >
                  {busy === provider ? t('working') : t('disconnect')}
                </button>
              ) : (
                <button
                  type="button"
                  className={menuStyles.secondaryButton}
                  aria-label={t('connectLabel', { provider: name })}
                  disabled={busy !== null}
                  onClick={() => change(provider, connectProvider)}
                >
                  {busy === provider ? t('working') : t('connect')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {onlyOne && shown.length > 1 ? (
        <p id="methods-last-hint" className={styles.muted}>
          {t('lastHint')}
        </p>
      ) : null}
      {error ? (
        <p className={menuStyles.error} role="alert">
          {error.kind === 'inUse' || error.kind === 'emailInUse'
            ? t(`errors.${error.kind}`, { provider: ta(`providers.${error.provider}`) })
            : error.kind === 'lastMethod'
              ? t('errors.lastMethod')
              : ta(`errors.${error.kind}`)}
          {error.code ? (
            <span className={menuStyles.errorCode}>{ta('errors.code', { code: error.code })}</span>
          ) : null}
        </p>
      ) : null}
    </SettingRow>
  );
}

function AvatarPicker({ current }: { current: AvatarPreset | null }) {
  const t = useTranslations('profile');
  const [error, setError] = useState(false);
  const selected: AvatarPreset = current ?? { glyph: 'star', color: 'violet' };

  function choose(next: AvatarPreset) {
    setError(false);
    updateProfile({ avatarId: avatarId(next) }).catch((cause) => {
      console.error('[profile] saving avatar failed', cause);
      setError(true);
    });
  }

  return (
    <SettingRow title={t('avatar')} hint={t('avatarHint')}>
      <fieldset className={styles.choices}>
        <legend className="visually-hidden">{t('avatarIcon')}</legend>
        {AVATAR_GLYPHS.map((glyph) => (
          <label
            key={glyph}
            className={styles.choice}
            style={{ color: `hsl(${AVATAR_COLORS[selected.color]} 65% 45%)` }}
          >
            <input
              type="radio"
              name="avatar-glyph"
              checked={current?.glyph === glyph}
              onChange={() => choose({ glyph, color: selected.color })}
              aria-label={t(`glyphs.${glyph}`)}
            />
            <span className={styles.disc}>
              <AvatarGlyphIcon glyph={glyph} size={26} />
            </span>
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.choices}>
        <legend className="visually-hidden">{t('avatarColor')}</legend>
        {(Object.keys(AVATAR_COLORS) as AvatarColor[]).map((color) => (
          <label key={color} className={styles.choice}>
            <input
              type="radio"
              name="avatar-color"
              checked={current?.color === color}
              onChange={() => choose({ glyph: selected.glyph, color })}
              aria-label={t(`colors.${color}`)}
            />
            <span
              className={styles.swatch}
              style={{ background: `hsl(${AVATAR_COLORS[color]} 65% 45%)` }}
            />
          </label>
        ))}
      </fieldset>
      {error ? (
        <p className={menuStyles.error} role="alert">
          {t('saveFailed')}
        </p>
      ) : null}
    </SettingRow>
  );
}

function UsernameEditor({
  profile,
  isGuest,
}: {
  profile: NonNullable<SignedInAccount['profile']>;
  isGuest: boolean;
}) {
  const t = useTranslations('profile');
  const locale = useLocale();
  const [value, setValue] = useState(profile.username);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<UsernameResult | null>(null);
  const formatDate = (ms: number) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(ms);
  const nextChange = profile.usernameChangedAt
    ? profile.usernameChangedAt + USERNAME_COOLDOWN_DAYS * 24 * 60 * 60 * 1000
    : null;

  if (isGuest) {
    return (
      <SettingRow title={t('username')} hint={t('usernameGuest')}>
        <p className={styles.staticValue}>{profile.username}</p>
      </SettingRow>
    );
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const name = value.trim();
    // Same checks as the server, so most mistakes are explained without a round trip.
    const problem = usernameProblem(name);
    if (problem) {
      setResult({ ok: false, reason: problem });
      return;
    }
    setBusy(true);
    setResult(await changeUsername(name));
    setBusy(false);
  }

  return (
    <form className={styles.row} onSubmit={save}>
      <div className={styles.rowLabel}>
        <h3>
          <label htmlFor="username-input">{t('username')}</label>
        </h3>
        <p className={styles.muted}>{t('usernameTitle')}</p>
      </div>
      <div className={styles.rowControl}>
        <div className={styles.inline}>
          <input
            id="username-input"
            className={styles.input}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setResult(null);
            }}
            maxLength={20}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="username-help"
          />
          <button type="submit" className={menuStyles.secondaryButton} disabled={busy}>
            {busy ? t('saving') : t('save')}
          </button>
        </div>
        <p id="username-help" className={styles.muted}>
          {t('usernameRules', { days: USERNAME_COOLDOWN_DAYS })}
          {nextChange && nextChange > Date.now()
            ? ` ${t('usernameNextChange', { date: formatDate(nextChange) })}`
            : null}
        </p>
        {result?.ok ? (
          <p className={styles.success} role="status">
            {t('usernameSaved')}
          </p>
        ) : result ? (
          <p className={menuStyles.error} role="alert">
            {result.reason === 'cooldown' && result.availableAt
              ? t('usernameErrors.cooldown', { date: formatDate(result.availableAt) })
              : t(`usernameErrors.${result.reason === 'cooldown' ? 'generic' : result.reason}`)}
          </p>
        ) : null}
      </div>
    </form>
  );
}

function LanguagePicker() {
  const t = useTranslations('profile');
  return (
    <SettingRow title={t('language')} hint={t('languageHint')}>
      <div className={styles.languageBox}>
        <LanguageRadios legend={t('language')} />
      </div>
    </SettingRow>
  );
}

/** "Show me as online" (slice 5.21, docs/adr/0021): off means no site presence at all. */
function OnlineSetting({ hideOnline }: { hideOnline: boolean }) {
  const t = useTranslations('profile');
  const [error, setError] = useState(false);
  return (
    <SettingRow title={t('onlineTitle')} hint={t('onlineHint')} hintId="online-hint">
      <Switch
        label={t('onlineToggle')}
        checked={!hideOnline}
        describedBy="online-hint"
        dataAttribute="data-show-online"
        onChange={(checked) => {
          setError(false);
          updateProfile({ hideOnline: !checked }).catch((cause) => {
            console.error('[profile] saving the online setting failed', cause);
            setError(true);
          });
        }}
      />
      {error ? (
        <p className={menuStyles.error} role="alert">
          {t('saveFailed')}
        </p>
      ) : null}
    </SettingRow>
  );
}

/** "Do not disturb" for table invites (slice 5.18, docs/adr/0019). */
function InvitesSetting({ invitesOff }: { invitesOff: boolean }) {
  const t = useTranslations('profile');
  const [error, setError] = useState(false);
  return (
    <SettingRow title={t('invitesTitle')} hint={t('invitesHint')} hintId="invites-hint">
      <Switch
        label={t('invitesToggle')}
        checked={!invitesOff}
        describedBy="invites-hint"
        onChange={(checked) => {
          setError(false);
          updateProfile({ invitesOff: !checked }).catch((cause) => {
            console.error('[profile] saving the invite setting failed', cause);
            setError(true);
          });
        }}
      />
      {error ? (
        <p className={menuStyles.error} role="alert">
          {t('saveFailed')}
        </p>
      ) : null}
    </SettingRow>
  );
}

/** An on/off switch (slice 5.45): a native checkbox with the switch role, drawn as a track. */
function Switch({
  label,
  checked,
  describedBy,
  dataAttribute,
  onChange,
}: {
  label: string;
  checked: boolean;
  describedBy: string;
  /** A data attribute on the input (the online switch is found by `data-show-online`). */
  dataAttribute?: `data-${string}`;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={styles.switchRow}>
      <span>{label}</span>
      <span className={styles.switch}>
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          aria-describedby={describedBy}
          {...(dataAttribute ? { [dataAttribute]: true } : {})}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className={styles.switchTrack} aria-hidden="true" />
      </span>
    </label>
  );
}

function DataSection({ onDeleted }: { onDeleted: () => void }) {
  const t = useTranslations('profile');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setError(null);
    try {
      const json = await exportAccountData();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `ayvago-data-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      console.error('[profile] export failed', cause);
      setError(t('exportFailed'));
    }
  }

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      if ((await deleteAccount()) === 'deleted') onDeleted();
      else setConfirming(false);
    } catch (cause) {
      console.error('[profile] account deletion failed', cause);
      setError(t('deleteFailed'));
    }
    setBusy(false);
  }

  return (
    <section id="data" className={styles.card} aria-labelledby="data-heading">
      <h2 id="data-heading">{t('dataTitle')}</h2>
      <div className={styles.rows}>
        <SettingRow title={t('exportTitle')} hint={t('exportBody')}>
          <div className={styles.actions}>
            <button type="button" className={menuStyles.secondaryButton} onClick={download}>
              <DownloadIcon size={18} aria-hidden="true" />
              {t('exportButton')}
            </button>
          </div>
        </SettingRow>
      </div>
      <div className={styles.danger} data-testid="danger-zone">
        <p className={styles.dangerLabel}>{t('dangerTitle')}</p>
        <div className={styles.dangerRow}>
          <div className={styles.rowLabel}>
            <h3>{t('deleteTitle')}</h3>
            <p className={styles.muted}>{t('deleteBody')}</p>
          </div>
          {confirming ? (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.dangerButton}
                data-confirm
                onClick={remove}
                disabled={busy}
              >
                {busy ? t('deleting') : t('deleteConfirm')}
              </button>
              <button
                type="button"
                className={menuStyles.secondaryButton}
                onClick={() => setConfirming(false)}
                disabled={busy}
              >
                {t('cancel')}
              </button>
            </div>
          ) : (
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => setConfirming(true)}
              >
                {t('deleteButton')}
              </button>
            </div>
          )}
        </div>
      </div>
      {error ? (
        <p className={menuStyles.error} role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
