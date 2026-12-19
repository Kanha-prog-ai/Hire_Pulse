import { describe, it, expect } from 'vitest';
import { canTransition } from '../src/services/statusMachine.js';

describe('status machine', () => {
  it('allows the normal forward path', () => {
    expect(canTransition('APPLIED', 'SHORTLISTED')).toBe(true);
    expect(canTransition('SHORTLISTED', 'INTERVIEW')).toBe(true);
    expect(canTransition('INTERVIEW', 'OFFERED')).toBe(true);
  });

  it('allows rejection before an offer', () => {
    expect(canTransition('APPLIED', 'REJECTED')).toBe(true);
    expect(canTransition('INTERVIEW', 'REJECTED')).toBe(true);
  });

  it('blocks skipping stages', () => {
    expect(canTransition('APPLIED', 'INTERVIEW')).toBe(false);
    expect(canTransition('APPLIED', 'OFFERED')).toBe(false);
  });

  it('blocks moving backwards and leaving final states', () => {
    expect(canTransition('SHORTLISTED', 'APPLIED')).toBe(false);
    expect(canTransition('OFFERED', 'REJECTED')).toBe(false);
    expect(canTransition('REJECTED', 'APPLIED')).toBe(false);
  });
});