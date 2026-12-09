/**
 * The structure of the legal pages (slice 5.61): which sections each page has, their anchors, the
 * paragraph keys inside them and the "At a glance" cards that point at them. Text lives in the
 * `privacy` and `terms` message namespaces; this module only orders it, so tests can check the
 * anchors, the table of contents and the cards without rendering.
 */

export type LegalSectionDef = {
  /** The anchor on the page. External links depend on these: never rename one. */
  readonly id: string;
  /** The message key of the section (the anchor when they are the same). */
  readonly key: string;
  readonly paragraphs: readonly string[];
};

export type GlanceDef = {
  /** Message key under `<namespace>.glance`. */
  readonly key: string;
  /** The section anchor the card links to. */
  readonly target: string;
};

/** The contact section closes both pages, after the sections above. */
export const CONTACT_ID = 'contact';

export const PRIVACY_SECTIONS = [
  { id: 'data', key: 'data', paragraphs: ['p1', 'signIn', 'p2', 'p3'] },
  // Meta's "User data deletion" instructions URL points here: keep the anchor stable.
  { id: 'delete-data', key: 'deleteData', paragraphs: ['p1', 'p2'] },
  { id: 'storage', key: 'storage', paragraphs: ['p1', 'p2', 'p3', 'p4'] },
  // The footer's "Cookie preferences" and the settings link to /privacy#ads.
  { id: 'ads', key: 'ads', paragraphs: ['p1', 'p2', 'p3', 'p4', 'p5'] },
  // GDPR in English, KVKK in Turkish: each locale carries the law that fits its readers.
  { id: 'rights', key: 'rights', paragraphs: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'] },
] as const satisfies readonly LegalSectionDef[];

/** Short restatements of the privacy text, each pointing at the section that says it in full. */
export const PRIVACY_GLANCE = [
  { key: 'store', target: 'data' },
  { key: 'guest', target: 'data' },
  { key: 'sandbox', target: 'data' },
  { key: 'delete', target: 'delete-data' },
  { key: 'ads', target: 'ads' },
  { key: 'rights', target: 'rights' },
] as const satisfies readonly GlanceDef[];

export const TERMS_SECTIONS = [
  { id: 'service', key: 'service', paragraphs: ['p1', 'p2'] },
  { id: 'accounts', key: 'accounts', paragraphs: ['p1', 'p2', 'p3'] },
  { id: 'fairPlay', key: 'fairPlay', paragraphs: ['p1', 'p2', 'p3'] },
  { id: 'names', key: 'names', paragraphs: ['p1', 'p2'] },
  { id: 'ads', key: 'ads', paragraphs: ['p1', 'p2', 'p3', 'p4'] },
  { id: 'rights', key: 'rights', paragraphs: ['p1', 'p2'] },
  { id: 'liability', key: 'liability', paragraphs: ['p1', 'p2'] },
  { id: 'changes', key: 'changes', paragraphs: ['p1'] },
] as const satisfies readonly LegalSectionDef[];

/** Short restatements of the terms, each pointing at the section that says it in full. */
export const TERMS_GLANCE = [
  { key: 'free', target: 'service' },
  { key: 'guest', target: 'accounts' },
  { key: 'fairPlay', target: 'fairPlay' },
  { key: 'names', target: 'names' },
  { key: 'ads', target: 'ads' },
  { key: 'removeAds', target: 'ads' },
] as const satisfies readonly GlanceDef[];

/** Every anchor of a page in reading order: its sections, then the contact section. */
export function legalAnchors(sections: readonly LegalSectionDef[]): string[] {
  return [...sections.map((section) => section.id), CONTACT_ID];
}

/** The `mailto:` address for a contact, or null when there is none to write to. */
export function mailtoHref(email: string): string | null {
  const address = email.trim();
  return address ? `mailto:${address}` : null;
}
