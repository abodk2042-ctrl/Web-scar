import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface YouTubeVideoItem {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  publishedAt: string;
}

interface YouTubeFeedPayload {
  channelId: string;
  channelTitle: string;
  videos: YouTubeVideoItem[];
  fetchedAt: string;
}

interface DiscordPresencePayload {
  connected: boolean;
  reason?: string;
  discordStatus?: 'online' | 'dnd' | 'idle' | 'offline';
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  activityName?: string;
  activityDetails?: string;
  activityState?: string;
  activityImageUrl?: string;
  activityStartMs?: number;
}

const channelIdCache = new Map<string, { channelId: string; expiresAt: number }>();
const youtubeFeedCache = new Map<string, { payload: YouTubeFeedPayload; expiresAt: number }>();
const discordCache = new Map<string, { payload: DiscordPresencePayload; expiresAt: number }>();

const YOUTUBE_CACHE_TTL_MS = 90 * 1000;
const CHANNEL_ID_TTL_MS = 60 * 60 * 1000;
const DISCORD_CACHE_TTL_MS = 15 * 1000;

function decodeXmlEntities(text: string): string {
  return text
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&apos;', "'");
}

async function resolveYouTubeChannelId(handleInput: string): Promise<string> {
  const clean = handleInput.trim();
  if (/^UC[a-zA-Z0-9_-]{22}$/.test(clean)) {
    return clean;
  }

  const normalizedHandle = clean.startsWith('@') ? clean : `@${clean}`;
  const cached = channelIdCache.get(normalizedHandle.toLowerCase());
  if (cached && cached.expiresAt > Date.now()) {
    return cached.channelId;
  }

  if (normalizedHandle.toLowerCase() === '@scar7000') {
    const knownId = 'UCYjjqPTEXK76m2PL5Ble_QQ';
    channelIdCache.set(normalizedHandle.toLowerCase(), {
      channelId: knownId,
      expiresAt: Date.now() + CHANNEL_ID_TTL_MS,
    });
    return knownId;
  }

  const res = await fetch(`https://www.youtube.com/${encodeURIComponent(normalizedHandle)}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  if (!res.ok) {
    throw new Error(`Unable to resolve YouTube handle (${res.status})`);
  }

  const html = await res.text();
  const match =
    html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/) ??
    html.match(/channel_id=(UC[a-zA-Z0-9_-]{22})/);

  if (!match || !match[1]) {
    throw new Error('YouTube channel ID not found');
  }

  const resolvedId = match[1];
  channelIdCache.set(normalizedHandle.toLowerCase(), {
    channelId: resolvedId,
    expiresAt: Date.now() + CHANNEL_ID_TTL_MS,
  });
  return resolvedId;
}

function parseYouTubeRss(xml: string, channelId: string): YouTubeFeedPayload {
  const titleMatch = xml.match(/<feed[^>]*>[\s\S]*?<title>([\s\S]*?)<\/title>/);
  const channelTitle = titleMatch ? decodeXmlEntities(titleMatch[1].trim()) : 'SCAR7';

  const entryMatches = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const parsed: YouTubeVideoItem[] = [];

  for (const entryXml of entryMatches) {
    const idMatch = entryXml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const entryTitleMatch = entryXml.match(/<title>([\s\S]*?)<\/title>/);
    const publishedMatch = entryXml.match(/<published>([^<]+)<\/published>/);
    const thumbMatch = entryXml.match(/<media:thumbnail[^>]*url="([^"]+)"/);

    if (!idMatch?.[1]) continue;
    const videoId = idMatch[1].trim();
    const title = entryTitleMatch ? decodeXmlEntities(entryTitleMatch[1].trim()) : 'Untitled Video';
    const publishedAt = publishedMatch?.[1]?.trim() ?? new Date().toISOString();
    const thumbnail =
      thumbMatch?.[1]?.trim() ?? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    parsed.push({
      id: videoId,
      title,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail,
      publishedAt,
    });
  }

  // Sort newest first and keep strictly the latest 3 videos (sliding window: 4th drops #1)
  parsed.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return {
    channelId,
    channelTitle,
    videos: parsed.slice(0, 3),
    fetchedAt: new Date().toISOString(),
  };
}

function resolveDiscordAssetUrl(appId: string | undefined, assetKey: string | undefined): string | undefined {
  if (!assetKey) return undefined;
  if (assetKey.startsWith('mp:external/')) {
    const externalPart = assetKey.replace('mp:external/', '');
    const slashIdx = externalPart.indexOf('/');
    if (slashIdx !== -1) {
      const rest = externalPart.slice(slashIdx + 1);
      if (rest.startsWith('https/')) return `https://${rest.slice(6)}`;
      if (rest.startsWith('http/')) return `http://${rest.slice(5)}`;
    }
    return undefined;
  }
  if (appId) {
    return `https://cdn.discordapp.com/app-assets/${appId}/${assetKey}.png`;
  }
  return undefined;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/youtube/latest', async (req: Request, res: Response) => {
    const rawHandle = typeof req.query.handle === 'string' ? req.query.handle.trim() : '@SCAR7000';
    const safeHandle = /^@?[a-zA-Z0-9._-]{2,60}$/.test(rawHandle) ? rawHandle : '@SCAR7000';
    const forceRefresh = req.query.refresh === '1';

    try {
      const channelId = await resolveYouTubeChannelId(safeHandle);
      const cached = youtubeFeedCache.get(channelId);
      if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
        res.json(cached.payload);
        return;
      }

      const rssRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; SCAR7Hub/1.0)',
          },
        }
      );

      if (!rssRes.ok) {
        throw new Error(`YouTube RSS returned ${rssRes.status}`);
      }

      const xml = await rssRes.text();
      const payload = parseYouTubeRss(xml, channelId);
      youtubeFeedCache.set(channelId, {
        payload,
        expiresAt: Date.now() + YOUTUBE_CACHE_TTL_MS,
      });
      res.json(payload);
    } catch (error) {
      res.status(502).json({
        error: error instanceof Error ? error.message : 'Failed to load YouTube feed',
        channelId: '',
        channelTitle: 'SCAR7',
        videos: [],
        fetchedAt: new Date().toISOString(),
      });
    }
  });

  app.get('/api/discord/presence', async (req: Request, res: Response) => {
    const userId = typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
    if (!/^[0-9]{15,22}$/.test(userId)) {
      res.status(400).json({ connected: false, reason: 'Invalid Discord User ID' });
      return;
    }

    const cached = discordCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    try {
      const lanyardRes = await fetch(`https://api.lanyard.rest/v1/users/${userId}`);
      if (!lanyardRes.ok) {
        const failPayload: DiscordPresencePayload = {
          connected: false,
          reason:
            lanyardRes.status === 404
              ? 'User not found in Lanyard (join discord.gg/lanyard to activate live sync)'
              : `Lanyard status ${lanyardRes.status}`,
        };
        res.json(failPayload);
        return;
      }

      const json = (await lanyardRes.json()) as {
        success?: boolean;
        data?: {
          discord_status?: 'online' | 'dnd' | 'idle' | 'offline';
          discord_user?: {
            id?: string;
            username?: string;
            global_name?: string | null;
            avatar?: string | null;
          };
          activities?: Array<{
            type?: number;
            name?: string;
            details?: string;
            state?: string;
            application_id?: string;
            assets?: { large_image?: string };
            timestamps?: { start?: number };
          }>;
          listening_to_spotify?: boolean;
          spotify?: {
            song?: string;
            artist?: string;
            album_art_url?: string;
          } | null;
        };
      };

      const data = json.data;
      if (!json.success || !data) {
        res.json({ connected: false, reason: 'Unavailable' });
        return;
      }

      const activities = Array.isArray(data.activities) ? data.activities : [];
      // Prefer type 0 (Playing game like Minecraft / OneClient) over custom status (type 4)
      const gameActivity =
        activities.find((a) => a.type === 0) ??
        activities.find((a) => a.type === 1 || a.type === 3) ??
        activities.find((a) => a.type !== 4);

      const customStatus = activities.find((a) => a.type === 4);

      const avatarHash = data.discord_user?.avatar;
      const resolvedAvatarUrl =
        avatarHash && data.discord_user?.id
          ? `https://cdn.discordapp.com/avatars/${data.discord_user.id}/${avatarHash}.${
              avatarHash.startsWith('a_') ? 'gif' : 'png'
            }?size=256`
          : undefined;

      let activityName: string | undefined;
      let activityDetails: string | undefined;
      let activityState: string | undefined;
      let activityImageUrl: string | undefined;
      let activityStartMs: number | undefined;

      if (gameActivity) {
        activityName = gameActivity.name ? `Playing ${gameActivity.name}` : undefined;
        activityDetails = gameActivity.details || gameActivity.state || undefined;
        activityState =
          gameActivity.details && gameActivity.state ? gameActivity.state : undefined;
        activityImageUrl = resolveDiscordAssetUrl(
          gameActivity.application_id,
          gameActivity.assets?.large_image
        );
        activityStartMs = gameActivity.timestamps?.start;
      } else if (data.listening_to_spotify && data.spotify?.song) {
        activityName = `Listening to ${data.spotify.song}`;
        activityDetails = data.spotify.artist;
        activityImageUrl = data.spotify.album_art_url;
      } else if (customStatus?.state) {
        activityName = customStatus.state;
      }

      const payload: DiscordPresencePayload = {
        connected: true,
        discordStatus: data.discord_status ?? 'offline',
        username: data.discord_user?.username,
        displayName: data.discord_user?.global_name ?? data.discord_user?.username,
        avatarUrl: resolvedAvatarUrl,
        activityName,
        activityDetails,
        activityState,
        activityImageUrl,
        activityStartMs,
      };

      discordCache.set(userId, {
        payload,
        expiresAt: Date.now() + DISCORD_CACHE_TTL_MS,
      });
      res.json(payload);
    } catch (error) {
      res.json({
        connected: false,
        reason: error instanceof Error ? error.message : 'Presence lookup failed',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SCAR7 server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
