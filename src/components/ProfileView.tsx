import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Eye, MapPin, Play, Volume2, VolumeX, X } from 'lucide-react';
import {
  AvatarShape,
  CardRadius,
  CardStyle,
  DEFAULT_AVATAR_PATH,
  DiscordPresenceData,
  DiscordStatus,
  GlowIntensity,
  SiteConfigData,
  SocialLinkItem,
  YouTubeVideoItem,
} from '../types/site';
import {
  DiscordOrbBadge,
  DiscordShieldBadge,
  MinecraftBlockMark,
  OneClientMark,
  PlatformIcon,
  Scar7EmblemMark,
  YouTubeMark,
} from './BrandIcons';
import { NightRoadBackdrop } from './NightRoadBackdrop';

interface ProfileViewProps {
  config: SiteConfigData;
  links: SocialLinkItem[];
  views: number;
  videos?: YouTubeVideoItem[];
  videosLoading?: boolean;
  liveDiscord?: DiscordPresenceData | null;
  previewMode?: boolean;
}

function formatElapsed(startMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  config,
  links,
  views,
  videos = [],
  videosLoading = false,
  liveDiscord = null,
  previewMode = false,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [gameImgFailed, setGameImgFailed] = useState(false);
  const [customPresenceImgFailed, setCustomPresenceImgFailed] = useState(false);
  const [copiedTag, setCopiedTag] = useState(false);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoItem | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const hasLiveDiscord = Boolean(liveDiscord?.connected);

  useEffect(() => {
    setAvatarFailed(false);
  }, [config.avatarUrl, liveDiscord?.avatarUrl]);

  useEffect(() => {
    setGameImgFailed(false);
  }, [liveDiscord?.activityImageUrl]);

  useEffect(() => {
    setCustomPresenceImgFailed(false);
  }, [config.presenceCustomIconUrl]);

  useEffect(() => {
    if (!hasLiveDiscord || !liveDiscord?.activityStartMs) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasLiveDiscord, liveDiscord?.activityStartMs]);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveVideo(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeVideo]);

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (audioPlaying) {
      audioRef.current.pause();
      setAudioPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setAudioPlaying(true))
        .catch(() => setAudioPlaying(false));
    }
  };

  const visibleLinks = [...links]
    .filter((item) => item.enabled)
    .sort((a, b) => a.order - b.order);

  const displayedUsername =
    hasLiveDiscord && liveDiscord?.username ? liveDiscord.username : config.discordUsername;

  const displayedStatus: DiscordStatus =
    hasLiveDiscord && liveDiscord?.discordStatus
      ? liveDiscord.discordStatus
      : config.discordStatus;

  const displayedLine1 = hasLiveDiscord
    ? liveDiscord?.activityName || (displayedStatus === 'offline' ? 'Currently Offline' : 'Online on Discord')
    : config.activityLine1;

  const displayedLine2 = hasLiveDiscord
    ? liveDiscord?.activityDetails || liveDiscord?.activityState || ''
    : config.activityLine2;

  const resolvedAvatar =
    (hasLiveDiscord && liveDiscord?.avatarUrl) ||
    config.avatarUrl.trim() ||
    DEFAULT_AVATAR_PATH;

  const handleCopyTag = useCallback(async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(displayedUsername);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = displayedUsername;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
    } catch {
      // Ignore clipboard failures
    }
    setCopiedTag(true);
    window.setTimeout(() => setCopiedTag(false), 1800);
  }, [displayedUsername]);

  const accent = config.accentColor || '#F97316';

  const titleGlowStyle: Record<GlowIntensity, string> = {
    subtle: `0 0 14px rgba(255, 255, 255, 0.42)`,
    medium: `0 0 24px rgba(255, 255, 255, 0.78), 0 0 48px ${accent}44`,
    high: `0 0 30px rgba(255, 255, 255, 0.95), 0 0 62px ${accent}77`,
  };

  const iconGlowClass: Record<GlowIntensity, string> = {
    subtle: 'drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]',
    medium: 'drop-shadow-[0_0_12px_rgba(255,255,255,0.68)]',
    high: 'drop-shadow-[0_0_18px_rgba(255,255,255,0.9)]',
  };

  const radiusClass: Record<CardRadius, string> = {
    sharp: 'rounded-lg',
    smooth: 'rounded-[22px]',
    pill: 'rounded-[30px]',
  };

  const avatarRadiusClass: Record<AvatarShape, string> = {
    circle: 'rounded-full',
    squircle: 'rounded-2xl',
    square: 'rounded-lg',
  };

  const cardSurfaceClass: Record<CardStyle, string> = {
    glass:
      'border border-white/[0.12] bg-black/45 backdrop-blur-2xl shadow-[0_18px_50px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.09)]',
    solid:
      'border border-zinc-800/90 bg-[#0E0E12] shadow-[0_18px_45px_rgba(0,0,0,0.65)]',
    outline:
      'border border-white/25 bg-black/15 backdrop-blur-md',
    neon:
      'border bg-black/50 backdrop-blur-2xl',
  };

  const neonCardInlineStyle =
    config.cardStyle === 'neon'
      ? {
          borderColor: `${accent}88`,
          boxShadow: `0 0 34px ${accent}33, inset 0 1px 0 rgba(255,255,255,0.1)`,
        }
      : undefined;

  const renderStatusDot = (status: DiscordStatus) => {
    if (status === 'dnd') {
      return (
        <span
          title="Do Not Disturb"
          aria-label="Do Not Disturb"
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F23F43] ring-[3px] ring-[#15120f]"
        >
          <span className="h-[2.5px] w-2 rounded-full bg-[#15120f]" />
        </span>
      );
    }
    if (status === 'online') {
      return (
        <span
          title="Online"
          aria-label="Online"
          className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#23A55A] ring-[3px] ring-[#15120f]"
        />
      );
    }
    if (status === 'idle') {
      return (
        <span
          title="Idle"
          aria-label="Idle"
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F0B232] ring-[3px] ring-[#15120f]"
        >
          <span className="h-2 w-2 -translate-x-0.5 -translate-y-0.5 rounded-full bg-[#15120f]" />
        </span>
      );
    }
    return (
      <span
        title="Offline"
        aria-label="Offline"
        className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#80848E] ring-[3px] ring-[#15120f]"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[#15120f]" />
      </span>
    );
  };

  const renderPresenceBadgeTile = () => {
    if (
      config.presenceIconMode === 'custom' &&
      config.presenceCustomIconUrl.trim() &&
      !customPresenceImgFailed
    ) {
      return (
        <img
          src={config.presenceCustomIconUrl.trim()}
          alt="Presence icon"
          referrerPolicy="no-referrer"
          onError={() => setCustomPresenceImgFailed(true)}
          className="h-full w-full object-cover"
        />
      );
    }
    if (
      config.presenceIconMode === 'auto' &&
      hasLiveDiscord &&
      liveDiscord?.activityImageUrl &&
      !gameImgFailed
    ) {
      return (
        <img
          src={liveDiscord.activityImageUrl}
          alt={displayedLine1 || 'Discord activity'}
          referrerPolicy="no-referrer"
          onError={() => setGameImgFailed(true)}
          className="h-full w-full object-cover"
        />
      );
    }
    if (config.presenceIconMode === 'minecraft') {
      return <MinecraftBlockMark className="h-10 w-10" />;
    }
    if (config.presenceIconMode === 'scar7') {
      return <Scar7EmblemMark className="h-10 w-10" color={accent} />;
    }
    return <OneClientMark className="h-9 w-9" />;
  };

  const youtubeChannelUrl = config.youtubeHandle
    ? config.youtubeHandle.startsWith('UC')
      ? `https://youtube.com/channel/${config.youtubeHandle}`
      : `https://youtube.com/${config.youtubeHandle.startsWith('@') ? config.youtubeHandle : `@${config.youtubeHandle}`}`
    : 'https://youtube.com/@SCAR7000';

  const latestVideos = videos.slice(0, 3);

  return (
    <div
      dir="ltr"
      className={`relative flex w-full flex-col items-center justify-center px-5 text-white ${
        previewMode ? 'min-h-[650px] overflow-hidden rounded-2xl py-10' : 'min-h-screen py-14'
      }`}
    >
      <NightRoadBackdrop
        theme={config.backdropTheme}
        backgroundUrl={config.backgroundUrl}
        backgroundBlur={config.backgroundBlur}
        accentColor={accent}
        contained={previewMode}
      />

      {/* Optional Ambient Audio Player (only shown when admin sets audioUrl) */}
      {config.audioUrl.trim() && !previewMode && (
        <>
          <audio ref={audioRef} src={config.audioUrl.trim()} loop preload="none" />
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={audioPlaying ? 'Mute audio' : 'Play background audio'}
            className="fixed right-5 top-5 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/45 text-white backdrop-blur-md hover:border-white/35 transition-colors cursor-pointer"
          >
            {audioPlaying ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-white/70" aria-hidden="true" />
            )}
          </button>
        </>
      )}

      <main className="relative z-10 flex w-full max-w-[820px] flex-col items-center">
        {/* Core Identity Stack */}
        <div className="flex w-full max-w-[420px] flex-col items-center">
          <h1
            style={{ textShadow: titleGlowStyle[config.glowIntensity] }}
            className="text-center text-[46px] sm:text-[56px] font-semibold leading-none tracking-[0.01em] text-white"
          >
            {config.displayName}
          </h1>

          {(config.bioLine1 || config.bioLine2) && (
            <p className="mt-5 text-center text-[13px] sm:text-[14px] font-bold uppercase tracking-[0.07em] leading-[1.65] text-white/95">
              {config.bioLine1}
              {config.bioLine1 && config.bioLine2 && <br />}
              {config.bioLine2}
            </p>
          )}

          {config.location && (
            <div className="mt-4 flex items-center justify-center gap-1.5 text-[14px] font-medium text-white/95">
              <MapPin
                className="h-4 w-4"
                style={{ color: accent, fill: accent }}
                aria-hidden="true"
              />
              <span>{config.location}</span>
            </div>
          )}

          {/* Customizable Discord Presence Card */}
          <section
            aria-label="Discord Presence"
            style={neonCardInlineStyle}
            className={`mt-6 w-full px-4 py-4 transition-transform duration-200 hover:-translate-y-0.5 ${radiusClass[config.cardRadius]} ${cardSurfaceClass[config.cardStyle]}`}
          >
            <div className="flex items-center justify-between gap-3.5">
              <div className="relative h-[62px] w-[62px] shrink-0">
                {!avatarFailed ? (
                  <img
                    src={resolvedAvatar}
                    alt={`${config.displayName} avatar`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className={`h-full w-full object-cover object-center ring-1 ring-white/20 ${avatarRadiusClass[config.avatarShape]}`}
                  />
                ) : (
                  <div
                    className={`flex h-full w-full items-center justify-center text-lg font-bold text-white ${avatarRadiusClass[config.avatarShape]}`}
                    style={{ backgroundColor: accent }}
                  >
                    S7
                  </div>
                )}
                {renderStatusDot(displayedStatus)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyTag}
                    title={`Copy Discord username: ${displayedUsername}`}
                    className="truncate text-[16px] font-semibold leading-tight text-white hover:opacity-80 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded"
                  >
                    {displayedUsername}
                  </button>
                  <DiscordShieldBadge className="h-4 w-4 shrink-0" />
                  <DiscordOrbBadge className="h-4 w-4 shrink-0" />
                  {copiedTag && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-400 shrink-0">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      copied
                    </span>
                  )}
                </div>

                {displayedLine1 && (
                  <p className="mt-1 truncate text-[12.5px] font-medium leading-snug text-white/90">
                    {displayedLine1}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[12px] leading-snug text-white/70">
                  {displayedLine2 && <span className="truncate">{displayedLine2}</span>}
                  {hasLiveDiscord && liveDiscord?.activityStartMs && (
                    <span className="font-mono text-[11px] text-emerald-400 tabular-nums shrink-0">
                      {formatElapsed(liveDiscord.activityStartMs, nowMs)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-white shadow-md">
                {renderPresenceBadgeTile()}
              </div>
            </div>
          </section>

          {/* Customizable Social Links Row */}
          {visibleLinks.length > 0 && (
            <nav
              aria-label="Social Links"
              className={`mt-6 flex flex-wrap items-center justify-center ${
                config.iconStyle === 'labeled' ? 'gap-3' : 'gap-4 sm:gap-5'
              }`}
            >
              {visibleLinks.map((item) => {
                const iconColor = item.iconColor || '#FFFFFF';
                const hasCustomIcon = Boolean(item.customIconUrl?.trim());

                const renderItemIcon = (sizeClass: string) =>
                  hasCustomIcon ? (
                    <img
                      src={item.customIconUrl!.trim()}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`${sizeClass} rounded-md object-contain`}
                    />
                  ) : (
                    <PlatformIcon platform={item.platform} className={sizeClass} />
                  );

                if (config.iconStyle === 'labeled') {
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2.5 rounded-xl border border-white/15 bg-black/40 px-4 py-2 text-xs sm:text-sm font-medium text-white backdrop-blur-md transition-transform duration-150 hover:-translate-y-0.5 hover:border-white/35"
                    >
                      <span style={{ color: iconColor }}>{renderItemIcon('h-5 w-5')}</span>
                      <span>{item.label}</span>
                    </a>
                  );
                }

                if (config.iconStyle === 'boxed') {
                  return (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={item.label}
                      title={item.label}
                      className="group relative flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-black/45 backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 hover:border-white/40"
                      style={{ color: iconColor }}
                    >
                      {renderItemIcon('h-6 w-6')}
                      <span className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-white/85 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                        {item.label}
                      </span>
                    </a>
                  );
                }

                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    title={item.label}
                    style={{ color: iconColor }}
                    className={`group relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl transition-transform duration-150 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${iconGlowClass[config.glowIntensity]}`}
                  >
                    {renderItemIcon('h-9 w-9 sm:h-10 sm:w-10')}
                    <span className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-medium text-white/85 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                      {item.label}
                    </span>
                  </a>
                );
              })}
            </nav>
          )}

          {/* View Counter */}
          <div className="mt-7 flex w-full items-center justify-between px-1 text-[13px] font-medium text-white/90 tabular-nums">
            <div className="flex items-center gap-1.5">
              <Eye className="h-4 w-4 text-white/90" aria-hidden="true" />
              <span>{views}</span>
            </div>
            {hasLiveDiscord && (
              <span className="text-[11px] text-white/60">
                Discord Live · {displayedStatus}
              </span>
            )}
          </div>
        </div>

        {/* Automatic Latest 3 YouTube Videos Showcase */}
        {config.showYoutubeFeed && (
          <section
            aria-label="Latest YouTube Videos"
            style={neonCardInlineStyle}
            className={`mt-10 w-full p-4 sm:p-5 ${radiusClass[config.cardRadius]} ${cardSurfaceClass[config.cardStyle]}`}
          >
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <YouTubeMark className="h-5 w-5 shrink-0 text-white" />
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-white">
                    Latest YouTube Uploads
                  </h2>
                  <p className="truncate text-[11px] text-white/60">
                    {config.youtubeHandle || '@SCAR7000'} · Auto-synced top 3 videos
                  </p>
                </div>
              </div>
              <a
                href={youtubeChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <span>YouTube</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            {videosLoading ? (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="aspect-video rounded-xl bg-white/5 animate-pulse"
                  />
                ))}
              </div>
            ) : latestVideos.length > 0 ? (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  latestVideos.length === 1
                    ? 'sm:grid-cols-1 max-w-md mx-auto'
                    : latestVideos.length === 2
                      ? 'sm:grid-cols-2'
                      : 'sm:grid-cols-3'
                }`}
              >
                {latestVideos.map((video) => (
                  <button
                    key={video.id}
                    type="button"
                    onClick={() => !previewMode && setActiveVideo(video)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-black/40 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-white/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white ring-1 ring-white/25 backdrop-blur-sm transition-transform duration-150 group-hover:scale-110">
                          <Play className="h-4 w-4 fill-white translate-x-0.5" aria-hidden="true" />
                        </span>
                      </span>
                    </div>
                    <div className="p-3">
                      <p className="line-clamp-2 text-xs font-semibold leading-snug text-white">
                        {video.title}
                      </p>
                      <p className="mt-1.5 text-[11px] text-white/55">
                        {formatRelativeTime(video.publishedAt)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <p className="text-xs sm:text-sm font-medium text-white/85">
                  No public uploads on {config.youtubeHandle || '@SCAR7000'} yet
                </p>
                <p className="mt-1 max-w-md text-[11px] sm:text-xs text-white/55">
                  As soon as a new video is published on YouTube, it automatically appears here within minutes — always keeping the latest 3 videos.
                </p>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Video Player Theater Modal */}
      {activeVideo && !previewMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.title}
          onClick={() => setActiveVideo(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#0C0B0A] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
              <p className="truncate text-sm font-semibold text-white">{activeVideo.title}</p>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activeVideo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 px-3 py-1 text-xs font-medium text-white hover:bg-white/10"
                >
                  <span>YouTube</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  aria-label="Close video"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.id}?autoplay=1`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
