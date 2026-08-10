export interface FormState {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  /** Echoed back so a failed submit can repopulate the form. */
  values?: Record<string, string>;
}

export const idleState: FormState = { ok: false };
