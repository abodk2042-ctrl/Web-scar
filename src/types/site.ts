export type DiscordStatus = 'dnd' | 'online' | 'idle' | 'offline';
export type BackdropTheme = 'night_road' | 'crimson_drift' | 'amber_street' | 'obsidian_mist';
export type GlowIntensity = 'subtle' | 'medium' | 'high';
export type AvatarShape = 'circle' | 'squircle' | 'square';
export type PresenceIconMode = 'auto' | 'oneclient' | 'minecraft' | 'scar7' | 'custom';
export type BackgroundBlur = 'none' | 'soft' | 'medium' | 'heavy';
export type CardStyle = 'glass' | 'solid' | 'outline' | 'neon';
export type CardRadius = 'sharp' | 'smooth' | 'pill';
export type IconStyle = 'glow' | 'boxed' | 'labeled';

export type SocialPlatform =
  | 'discord'
  | 'tiktok'
  | 'youtube'
  | 'kick'
  | 'twitch'
  | 'instagram'
  | 'x'
  | 'telegram'
  | 'snapchat'
  | 'spotify'
  | 'github'
  | 'steam'
  | 'website';

export interface SiteConfigData {
  displayName: string;
  bioLine1: string;
  bioLine2: string;
  location: string;
  avatarUrl: string;
  avatarShape: AvatarShape;
  discordUsername: string;
  discordUserId: string;
  discordStatus: DiscordStatus;
  activityLine1: string;
  activityLine2: string;
  presenceIconMode: PresenceIconMode;
  presenceCustomIconUrl: string;
  youtubeHandle: string;
  showYoutubeFeed: boolean;
  backdropTheme: BackdropTheme;
  backgroundUrl: string;
  backgroundBlur: BackgroundBlur;
  accentColor: string;
  cardStyle: CardStyle;
  cardRadius: CardRadius;
  iconStyle: IconStyle;
  glowIntensity: GlowIntensity;
  audioUrl: string;
}

export interface SocialLinkItem {
  id: string;
  label: string;
  platform: SocialPlatform;
  url: string;
  customIconUrl?: string;
  iconColor?: string;
  order: number;
  enabled: boolean;
}

export interface YouTubeVideoItem {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
}

export interface DiscordPresenceData {
  connected: boolean;
  reason?: string;
  discordStatus?: DiscordStatus;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  activityName?: string;
  activityDetails?: string;
  activityState?: string;
  activityImageUrl?: string;
  activityStartMs?: number;
}

export const FIELD_LIMITS = {
  displayNameMax: 40,
  bioLineMax: 80,
  locationMax: 40,
  avatarUrlMax: 500,
  discordUsernameMax: 40,
  discordUserIdMax: 32,
  activityLineMax: 60,
  presenceCustomIconUrlMax: 500,
  youtubeHandleMax: 60,
  backgroundUrlMax: 500,
  audioUrlMax: 300,
  linkLabelMax: 40,
  linkUrlMax: 300,
  linkUrlMin: 8,
  customIconUrlMax: 300,
  urlPattern: /^https?:\/\/.+/,
  avatarPattern: /^(https?:\/\/.+|\/assets\/.+)/,
  hexColorPattern: /^#[0-9a-fA-F]{6}$/,
  discordUserIdPattern: /^([0-9]{15,22})?$/,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export const DEFAULT_AVATAR_PATH = '/assets/aistudio/Screenshot_20261217_005929_fd8597e7.jpg';
export const PRIMARY_DOMAIN = 'https://scar7.min3.fr';

export const DEFAULT_SITE_CONFIG: SiteConfigData = {
  displayName: 's.c.a.r.7',
  bioLine1: 'MY DISCORD LINKS + MINECRAFT',
  bioLine2: 'SERVER',
  location: 'iraq',
  avatarUrl: DEFAULT_AVATAR_PATH,
  avatarShape: 'circle',
  discordUsername: '53.r',
  discordUserId: '',
  discordStatus: 'dnd',
  activityLine1: 'Playing OneClient',
  activityLine2: 'Playing Minecraft',
  presenceIconMode: 'auto',
  presenceCustomIconUrl: '',
  youtubeHandle: '@SCAR7000',
  showYoutubeFeed: true,
  backdropTheme: 'night_road',
  backgroundUrl: '',
  backgroundBlur: 'soft',
  accentColor: '#F97316',
  cardStyle: 'glass',
  cardRadius: 'smooth',
  iconStyle: 'glow',
  glowIntensity: 'medium',
  audioUrl: '',
};

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'discord-main',
    label: 'Discord',
    platform: 'discord',
    url: 'https://discord.gg/UYx8Ta8dPV',
    customIconUrl: '',
    iconColor: '#FFFFFF',
    order: 0,
    enabled: true,
  },
  {
    id: 'tiktok-main',
    label: 'TikTok',
    platform: 'tiktok',
    url: 'https://tiktok.com/@scar7004',
    customIconUrl: '',
    iconColor: '#FFFFFF',
    order: 1,
    enabled: true,
  },
  {
    id: 'youtube-main',
    label: 'YouTube',
    platform: 'youtube',
    url: 'https://youtube.com/@SCAR7000',
    customIconUrl: '',
    iconColor: '#FFFFFF',
    order: 2,
    enabled: true,
  },
];

export const ADMIN_BOOTSTRAP_EMAIL = 'ii3179050@gmail.com';
export const SECRET_ADMIN_CODE = 'sC7xK9mP4qW8vZ2nL6bT3yH5jD1fG0pR8aM4z';
