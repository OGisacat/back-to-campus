import { validYear, validClass } from './return-data.mjs';

// Decide what happens *after* the shared page is received. The incoming
// address is also the iOS signing URL, so never redirect it or strip queries.
export function needsOpening(query, pathname, cover) {
  if (query.has('tour')) return false;
  // Explicit locations still open at their destination. Old diagnostic
  // links cannot bypass the waking sequence on invitations or the home page.
  if (query.has('opening') && query.get('opening') !== '0') return true;
  if (query.has('wxcheck')) return false;

  // Class invitations reuse the card form URL. Only a valid pair of
  // prefilled fields distinguishes a shared card from the plain form.
  if (query.has('book')) {
    return (
      query.get('book') === 'card' &&
      validYear(Number(query.get('year'))) &&
      validClass(Number(query.get('group')))
    );
  }
  if (['walk', 'view', 'class', 'room', 'feedback', 'bells'].some((k) => query.has(k))) return false;
  const invited = query.has('share') || cover === 'track' || cover === 'classroom';
  if (invited || /\/(?:classroom|track)(?:\/index\.html|\/)?$/.test(pathname)) return true;

  // Explicit map bookmarks and comparisons retain their one-step navigation.
  return !query.has('spot') && !query.has('event');
}
