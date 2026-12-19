// APPLIED -> SHORTLISTED -> INTERVIEW -> OFFERED | REJECTED
// A candidate can be REJECTED from any stage before OFFERED.
export const TRANSITIONS = {
  APPLIED: ['SHORTLISTED', 'REJECTED'],
  SHORTLISTED: ['INTERVIEW', 'REJECTED'],
  INTERVIEW: ['OFFERED', 'REJECTED'],
  OFFERED: [],
  REJECTED: [],
};

export const STATUSES = Object.keys(TRANSITIONS);

export const canTransition = (from, to) =>
  Boolean(TRANSITIONS[from] && TRANSITIONS[from].includes(to));