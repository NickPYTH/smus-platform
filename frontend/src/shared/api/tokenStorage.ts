export type Tokens = { access: string; refresh: string };

const CURRENT = 'smus.tokens';
const MEMBER = 'smus.member-tokens';

const read = (key: string): Tokens | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as Tokens | null;
  } catch {
    return null;
  }
};

export const tokenStorage = {
  get: () => read(CURRENT),
  set: (tokens: Tokens) => localStorage.setItem(CURRENT, JSON.stringify(tokens)),
  clear: () => localStorage.removeItem(CURRENT),

  /** На показе организатор возвращается в тот же аккаунт участника, из которого вышел. */
  getMember: () => read(MEMBER),
  setMember: (tokens: Tokens) => localStorage.setItem(MEMBER, JSON.stringify(tokens)),
  clearMember: () => localStorage.removeItem(MEMBER),
};
