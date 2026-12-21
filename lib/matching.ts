export type MatchProfile = {
  id: string; full_name: string; role?: string; location?: string; skills?: string[];
  interests?: string[]; industries?: string[]; looking_for?: string[]; can_offer?: string[];
  availability?: string; meeting_preference?: string; connection_types?: string[];
};
export type MatchIntent = {
  title: string; description?: string; person_needed?: string; skills?: string[];
  location_preference?: string; meeting_preference?: string; tags?: string[];
};
const overlap = (a: string[] = [], b: string[] = []) => {
  const right = new Set(b.map(x => x.toLowerCase()));
  return a.filter(x => right.has(x.toLowerCase())).length;
};
export function scoreMatch(profile: MatchProfile, intent: MatchIntent) {
  const desired = [...(intent.skills ?? []), ...(intent.tags ?? [])];
  const skillHit = overlap(desired, [...(profile.skills ?? []), ...(profile.can_offer ?? [])]);
  const interestHit = overlap(intent.tags ?? [], profile.interests ?? []);
  const roleHit = intent.person_needed && [profile.role ?? "", ...(profile.looking_for ?? []), ...(profile.connection_types ?? [])].join(" ").toLowerCase().includes(intent.person_needed.toLowerCase()) ? 1 : 0;
  const locationHit = !intent.location_preference || intent.location_preference.toLowerCase() === "anywhere" || (profile.location ?? "").toLowerCase().includes(intent.location_preference.toLowerCase()) ? 1 : 0;
  const modeHit = !intent.meeting_preference || intent.meeting_preference === "Either" || profile.meeting_preference === "Either" || profile.meeting_preference === intent.meeting_preference ? 1 : 0;
  const score = Math.min(99, Math.round((skillHit * 14) + (interestHit * 7) + (roleHit * 22) + (locationHit * 12) + (modeHit * 8) + 28));
  return { score, reasons: [skillHit ? "Relevant skills or offerings" : "", interestHit ? "Shared interests" : "", roleHit ? "Role aligns with your intent" : "", locationHit ? "Location preference fits" : "", modeHit ? "Meeting preference fits" : ""].filter(Boolean) };
}
