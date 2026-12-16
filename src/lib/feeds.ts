import { DiscordPresenceData, DiscordStatus, YouTubeVideoItem } from '../types/site';

const KNOWN_HANDLE_CHANNEL_IDS: Record<string, string> = {
  '@scar7000': 'UCYjjqPTEXK76m2PL5Ble_QQ',
};

function extractYouTubeIdFromUrl(url: string, guid = ''): string {
  const fromGuid = guid.match(/yt:video:([a-zA-Z0-9_-]{6,})/);
  if (fromGuid?.[1]) return fromGuid[1];
  const fromWatch = url.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (fromWatch?.[1]) return fromWatch[1];
  const fromShort = url.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (fromShort?.[1]) return fromShort[1];
  const fromShorts = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
  return fromShorts?.[1] ?? '';
}

function resolveChannelIdFallback(handleOrId: string): string | null {
  const trimmed = handleOrId.trim();
  if (/^UC[a-zA-Z0-9_-]{18,}$/.test(trimmed)) return trimmed;
  const normalized = trimmed.startsWith('@') ? trimmed.toLowerCase() : `@${trimmed.toLowerCase()}`;
  return KNOWN_HANDLE_CHANNEL_IDS[normalized] ?? null;
}

export async function fetchYouTubeLatest(
  handle: string,
  forceRefresh = false
): Promise<YouTubeVideoItem[]> {
  const target = handle.trim() || '@SCAR7000';
  try {
    const apiUrl = `/api/youtube/latest?handle=${encodeURIComponent(target)}${
      forceRefresh ? '&refresh=1' : ''
    }`;
    const res = await fetch(apiUrl);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { videos?: YouTubeVideoItem[] };
      if (Array.isArray(data.videos)) {
        return data.videos.slice(0, 3);
      }
    }
  } catch {
    // Fall through to client-side static host RSS fallback
  }

  const channelId = resolveChannelIdFallback(target);
  if (!channelId) return [];

  try {
    const rssFeedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(
      channelId
    )}`;
    const fallbackUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(
      rssFeedUrl
    )}`;
    const rssRes = await fetch(fallbackUrl);
    if (!rssRes.ok) return [];
    const json = (await rssRes.json()) as {
      status?: string;
      items?: Array<{
        title?: string;
        link?: string;
        guid?: string;
        pubDate?: string;
        thumbnail?: string;
      }>;
    };
    if (json.status !== 'ok' || !Array.isArray(json.items)) return [];

    return json.items
      .map((item) => {
        const videoId = extractYouTubeIdFromUrl(item.link ?? '', item.guid ?? '');
        if (!videoId) return null;
        return {
          id: videoId,
          title: item.title || 'YouTube Video',
          url: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        };
      })
      .filter((v): v is YouTubeVideoItem => v !== null)
      .slice(0, 3);
  } catch {
    return [];
  }
}

interface LanyardActivity {
  type?: number;
  name?: string;
  details?: string;
  state?: string;
  application_id?: string;
  assets?: {
    large_image?: string;
    small_image?: string;
  };
  timestamps?: {
    start?: number;
  };
}

interface LanyardPayload {
  success?: boolean;
  data?: {
    discord_status?: DiscordStatus;
    discord_user?: {
      id?: string;
      username?: string;
      global_name?: string;
      avatar?: string;
    };
    activities?: LanyardActivity[];
  };
}

function resolveLanyardAssetUrl(applicationId?: string, imageKey?: string): string | undefined {
  if (!imageKey) return undefined;
  if (imageKey.startsWith('mp:external/')) {
    const idx = imageKey.indexOf('/https/');
    if (idx !== -1) return `https://${imageKey.slice(idx + 7)}`;
    const httpIdx = imageKey.indexOf('/http/');
    if (httpIdx !== -1) return `http://${imageKey.slice(httpIdx + 6)}`;
    return undefined;
  }
  if (imageKey.startsWith('https://')) return imageKey;
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${imageKey}.png`;
  }
  return undefined;
}

export async function fetchDiscordPresence(userId: string): Promise<DiscordPresenceData> {
  const cleanId = userId.trim();
  if (!/^[0-9]{15,22}$/.test(cleanId)) {
    return { connected: false, reason: 'Invalid Discord User ID' };
  }

  try {
    const apiRes = await fetch(`/api/discord/presence?userId=${encodeURIComponent(cleanId)}`);
    const contentType = apiRes.headers.get('content-type') || '';
    if (apiRes.ok && contentType.includes('application/json')) {
      return (await apiRes.json()) as DiscordPresenceData;
    }
  } catch {
    // Fall through to direct browser Lanyard API call for static hosting
  }

  try {
    const lanyardRes = await fetch(`https://api.lanyard.rest/v1/users/${encodeURIComponent(cleanId)}`);
    if (!lanyardRes.ok) {
      return { connected: false, reason: 'User is not monitored by Lanyard yet' };
    }
    const payload = (await lanyardRes.json()) as LanyardPayload;
    if (!payload.success || !payload.data) {
      return { connected: false, reason: 'Not found in Lanyard' };
    }
    const d = payload.data;
    const activities = Array.isArray(d.activities) ? d.activities : [];
    const primary = activities.find((a) => a.type !== 4) ?? activities[0];
    const userObj = d.discord_user;
    const avatarUrl =
      userObj?.id && userObj?.avatar
        ? `https://cdn.discordapp.com/avatars/${userObj.id}/${userObj.avatar}.${
            userObj.avatar.startsWith('a_') ? 'gif' : 'png'
          }?size=256`
        : undefined;

    return {
      connected: true,
      discordStatus: d.discord_status ?? 'offline',
      username: userObj?.username,
      displayName: userObj?.global_name || userObj?.username,
      avatarUrl,
      activityName: primary?.name,
      activityDetails: primary?.details,
      activityState: primary?.state,
      activityImageUrl: resolveLanyardAssetUrl(
        primary?.application_id,
        primary?.assets?.large_image ?? primary?.assets?.small_image
      ),
      activityStartMs: primary?.timestamps?.start,
    };
  } catch {
    return { connected: false, reason: 'Unable to reach Discord presence service' };
  }
}
