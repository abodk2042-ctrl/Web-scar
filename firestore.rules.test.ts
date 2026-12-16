/**
 * Security Rules Verification Spec for SCAR7 Social Hub
 * Covers the 12 Dirty Dozen adversarial test payloads against DRAFT_firestore.rules / firestore.rules.
 */
export interface RuleTestExpectation {
  id: number;
  name: string;
  path: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_CASES: RuleTestExpectation[] = [
  { id: 1, name: 'Unauthenticated write to siteConfig/main', path: 'siteConfig/main', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Non-admin authenticated create on socialLinks', path: 'socialLinks/evil', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified admin email spoof on siteConfig/main', path: 'siteConfig/main', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Self-privilege escalation on admins collection', path: 'admins/attacker', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection in siteConfig', path: 'siteConfig/main', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Ghost field injection in socialLinks', path: 'socialLinks/youtube', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'JavaScript URI injection in socialLinks url', path: 'socialLinks/xss', operation: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized 1MB string resource poisoning', path: 'siteConfig/main', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Client-spoofed updatedAt timestamp', path: 'siteConfig/main', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable createdAt mutation on socialLinks', path: 'socialLinks/youtube', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Public view counter tampering (+9999)', path: 'siteMetrics/views', operation: 'update', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Public list query attempting to read disabled socialLinks', path: 'socialLinks', operation: 'list', expected: 'PERMISSION_DENIED' },
];
