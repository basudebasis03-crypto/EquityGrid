export function deriveInitials(name = '', email = '') {
  const cleaned = String(name).trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase();
  }
  return (String(email).split('@')[0] || 'EG').slice(0, 2).toUpperCase();
}

export function toPublicUserDto(user) {
  if (!user) return null;
  const permissions = Array.isArray(user.role?.permissions)
    ? user.role.permissions.map((rp) => rp.permission?.code).filter(Boolean)
    : [];

  return {
    id: user.id,
    email: user.email,
    role: user.role?.name || 'USER',
    permissions,
    emailVerified: Boolean(user.emailVerified),
    fullName: user.profile?.fullName || user.email.split('@')[0],
    initials: user.profile?.initials || deriveInitials('', user.email),
    bio: user.profile?.bio || '',
    experienceLevel: user.profile?.experienceLevel || 'BEGINNER',
    country: user.profile?.country || 'US',
    subscriptionTier: user.profile?.subscriptionTier || 'FREE',
    monthlyAiLimit: user.profile?.monthlyAiLimit ?? 50,
    preferences: user.preferences || {
      theme: 'dark',
      currency: 'USD',
      defaultMarket: 'GLOBAL',
      guidanceLevel: 'BEGINNER',
      hideFlaggedRumours: false,
      emailNotifications: true,
    },
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}
