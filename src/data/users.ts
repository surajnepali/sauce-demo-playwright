const password = process.env.SAUCE_PASSWORD ?? 'secret_sauce';

export interface User {
  username: string;
  password: string;
}

export const users = {
  standard: { username: 'standard_user', password },
  lockedOut: { username: 'locked_out_user', password },
  problem: { username: 'problem_user', password },
  performanceGlitch: { username: 'performance_glitch_user', password },
  error: { username: 'error_user', password },
  visual: { username: 'visual_user', password },
} satisfies Record<string, User>;

export const invalidUser: User = { username: 'not_a_real_user', password: 'wrong_password' };
