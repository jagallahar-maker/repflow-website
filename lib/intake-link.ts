/**
 * A lead after its person joined (linkCoachByInviteCode with the lead's
 * code): the lead is deleted and its answers move to
 * coaches/{c}/clients/{uid}/intake/answers, which keeps `leadId` (since
 * 2026-12-08; older copies were filled in by
 * functions/scripts/link-converted-leads.js). /leads/{leadId}, linked
 * from the "New client form" email, then redirects to the client's page.
 */

/** How long a new client's page opens the Intake form card by itself. */
export const INTAKE_OPEN_DAYS = 14;

/**
 * The client id from an intake copy's path, only under this coach:
 * coaches/{coachId}/clients/{uid}/intake/answers. Anything else is null,
 * so one coach's lead id can never lead to another coach's client.
 */
export function clientIdFromIntakePath(path: string, coachId: string): string | null {
  const s = path.split("/");
  if (s.length !== 6) return null;
  const [coaches, c, clients, uid, intake, doc] = s;
  if (coaches !== "coaches" || c !== coachId || clients !== "clients" || intake !== "intake" || doc !== "answers") {
    return null;
  }
  return uid || null;
}

/**
 * Where /leads/{id} sends a converted lead: their page's Plan tab (the
 * Intake form lives there since the client page split into tabs), the
 * card open.
 */
export function clientIntakeHref(clientId: string): string {
  return `/clients/${encodeURIComponent(clientId)}/plan?intake=1`;
}

/**
 * The Intake form card is open when asked for, or for a new client.
 * nowMs defaults to the clock (tests pass one).
 */
export function intakeOpenByDefault(a: { asked: boolean; joinedAt: string | null; nowMs?: number }): boolean {
  if (a.asked) return true;
  const joined = a.joinedAt ? Date.parse(a.joinedAt) : NaN;
  const now = a.nowMs ?? Date.now();
  return Number.isFinite(joined) && now - joined < INTAKE_OPEN_DAYS * 24 * 60 * 60 * 1000;
}
