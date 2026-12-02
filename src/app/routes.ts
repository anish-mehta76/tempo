/** Route paths (hash routing). Feature screens navigate with these constants only. */
export const routes = {
  today: '/',
  onboarding: '/onboarding',
  intervene: '/intervene',
  review: '/review',
  unlock: '/unlock',
  decks: '/decks',
  deck: (id: string) => `/decks/${id}`,
  social: '/social',
  settings: '/settings',
} as const;
