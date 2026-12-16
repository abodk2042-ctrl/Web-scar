import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AdminStudio } from './components/AdminStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileView } from './components/ProfileView';
import { fetchDiscordPresence, fetchYouTubeLatest } from './lib/feeds';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  AvatarShape,
  BackdropTheme,
  BackgroundBlur,
  CardRadius,
  CardStyle,
  DEFAULT_SITE_CONFIG,
  DEFAULT_SOCIAL_LINKS,
  DiscordPresenceData,
  DiscordStatus,
  GlowIntensity,
  IconStyle,
  PresenceIconMode,
  SECRET_ADMIN_CODE,
  SiteConfigData,
  SocialLinkItem,
  SocialPlatform,
  YouTubeVideoItem,
} from './types/site';

function checkIsSecretAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === `#${SECRET_ADMIN_CODE}` ||
    window.location.pathname === `/${SECRET_ADMIN_CODE}`
  );
}

function AppContent() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => checkIsSecretAdminRoute());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const [siteConfig, setSiteConfig] = useState<SiteConfigData>(DEFAULT_SITE_CONFIG);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(DEFAULT_SOCIAL_LINKS);
  const [hasRemoteConfig, setHasRemoteConfig] = useState<boolean>(false);
  const [views, setViews] = useState<number>(167);

  const [youtubeVideos, setYoutubeVideos] = useState<YouTubeVideoItem[]>([]);
  const [videosLoading, setVideosLoading] = useState<boolean>(true);
  const [liveDiscord, setLiveDiscord] = useState<DiscordPresenceData | null>(null);

  useEffect(() => {
    const handleRouteChange = () => {
      setIsAdminRoute(checkIsSecretAdminRoute());
    };
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Live sync public siteConfig/main with full defaults fallback
  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'siteConfig', 'main'),
      (snap) => {
        if (!snap.exists()) {
          setHasRemoteConfig(false);
          return;
        }
        setHasRemoteConfig(true);
        const d = snap.data();
        setSiteConfig({
          displayName: String(d.displayName ?? DEFAULT_SITE_CONFIG.displayName),
          bioLine1: String(d.bioLine1 ?? ''),
          bioLine2: String(d.bioLine2 ?? ''),
          location: String(d.location ?? ''),
          avatarUrl: String(d.avatarUrl ?? DEFAULT_SITE_CONFIG.avatarUrl),
          avatarShape: (d.avatarShape as AvatarShape) ?? DEFAULT_SITE_CONFIG.avatarShape,
          discordUsername: String(d.discordUsername ?? DEFAULT_SITE_CONFIG.discordUsername),
          discordUserId: String(d.discordUserId ?? ''),
          discordStatus: (d.discordStatus as DiscordStatus) ?? DEFAULT_SITE_CONFIG.discordStatus,
          activityLine1: String(d.activityLine1 ?? ''),
          activityLine2: String(d.activityLine2 ?? ''),
          presenceIconMode:
            (d.presenceIconMode as PresenceIconMode) ?? DEFAULT_SITE_CONFIG.presenceIconMode,
          presenceCustomIconUrl: String(d.presenceCustomIconUrl ?? ''),
          youtubeHandle: String(d.youtubeHandle ?? DEFAULT_SITE_CONFIG.youtubeHandle),
          showYoutubeFeed:
            typeof d.showYoutubeFeed === 'boolean' ? d.showYoutubeFeed : true,
          backdropTheme: (d.backdropTheme as BackdropTheme) ?? DEFAULT_SITE_CONFIG.backdropTheme,
          backgroundUrl: String(d.backgroundUrl ?? ''),
          backgroundBlur:
            (d.backgroundBlur as BackgroundBlur) ?? DEFAULT_SITE_CONFIG.backgroundBlur,
          accentColor: String(d.accentColor ?? DEFAULT_SITE_CONFIG.accentColor),
          cardStyle: (d.cardStyle as CardStyle) ?? DEFAULT_SITE_CONFIG.cardStyle,
          cardRadius: (d.cardRadius as CardRadius) ?? DEFAULT_SITE_CONFIG.cardRadius,
          iconStyle: (d.iconStyle as IconStyle) ?? DEFAULT_SITE_CONFIG.iconStyle,
          glowIntensity: (d.glowIntensity as GlowIntensity) ?? DEFAULT_SITE_CONFIG.glowIntensity,
          audioUrl: String(d.audioUrl ?? ''),
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'siteConfig/main');
      }
    );
    return unsubConfig;
  }, []);

  // Live sync public enabled socialLinks
  useEffect(() => {
    const linksQuery = query(
      collection(db, 'socialLinks'),
      where('enabled', '==', true),
      limit(50)
    );
    const unsubLinks = onSnapshot(
      linksQuery,
      (snap) => {
        if (snap.empty && !hasRemoteConfig) return;
        const loaded: SocialLinkItem[] = snap.docs
          .map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              label: String(data.label ?? ''),
              platform: (data.platform as SocialPlatform) ?? 'website',
              url: String(data.url ?? ''),
              customIconUrl: String(data.customIconUrl ?? ''),
              iconColor: String(data.iconColor ?? '#FFFFFF'),
              order: typeof data.order === 'number' ? data.order : 0,
              enabled: Boolean(data.enabled),
            };
          })
          .sort((a, b) => a.order - b.order);
        setSocialLinks(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'socialLinks');
      }
    );
    return unsubLinks;
  }, [hasRemoteConfig]);

  // Increment view counter once per session
  useEffect(() => {
    let active = true;
    async function syncViews() {
      const metricRef = doc(db, 'siteMetrics', 'views');
      try {
        const snap = await getDoc(metricRef);
        if (!snap.exists()) return;
        const currentCount = typeof snap.data().count === 'number' ? snap.data().count : 167;
        if (active) setViews(currentCount);

        if (!isAdminRoute && !sessionStorage.getItem('scar7_counted_view')) {
          sessionStorage.setItem('scar7_counted_view', '1');
          await updateDoc(metricRef, {
            count: increment(1),
            updatedAt: serverTimestamp(),
          });
          if (active) setViews(currentCount + 1);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'siteMetrics/views');
      }
    }
    void syncViews();
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  const fetchFeeds = useCallback(
    async (handleOverride?: string, discordIdOverride?: string, forceRefreshYt = false) => {
      const targetHandle = (handleOverride ?? siteConfig.youtubeHandle) || '@SCAR7000';
      const targetDiscordId = (discordIdOverride ?? siteConfig.discordUserId).trim();

      try {
        const latest = await fetchYouTubeLatest(targetHandle, forceRefreshYt);
        setYoutubeVideos(latest);
      } finally {
        setVideosLoading(false);
      }

      if (/^[0-9]{15,22}$/.test(targetDiscordId)) {
        const presence = await fetchDiscordPresence(targetDiscordId);
        setLiveDiscord(presence);
      } else {
        setLiveDiscord(null);
      }
    },
    [siteConfig.youtubeHandle, siteConfig.discordUserId]
  );

  // Initial load + automatic polling (YouTube every 2 min, Discord presence every 25s)
  useEffect(() => {
    void fetchFeeds();
    const ytInterval = window.setInterval(() => {
      void fetchFeeds(siteConfig.youtubeHandle, siteConfig.discordUserId, false);
    }, 120_000);
    return () => window.clearInterval(ytInterval);
  }, [fetchFeeds, siteConfig.youtubeHandle, siteConfig.discordUserId]);

  useEffect(() => {
    if (!/^[0-9]{15,22}$/.test(siteConfig.discordUserId.trim())) return;
    const dcInterval = window.setInterval(() => {
      void fetchFeeds(siteConfig.youtubeHandle, siteConfig.discordUserId, false);
    }, 25_000);
    return () => window.clearInterval(dcInterval);
  }, [fetchFeeds, siteConfig.youtubeHandle, siteConfig.discordUserId]);

  const handleExitAdmin = () => {
    window.history.replaceState(null, '', '/');
    setIsAdminRoute(false);
  };

  if (isAdminRoute) {
    return (
      <AdminStudio
        user={user}
        authReady={authReady}
        initialConfig={siteConfig}
        initialLinks={socialLinks}
        views={views}
        videos={youtubeVideos}
        liveDiscord={liveDiscord}
        onRefreshFeeds={(yt, dc) => fetchFeeds(yt, dc, true)}
        onExitAdmin={handleExitAdmin}
      />
    );
  }

  return (
    <ProfileView
      config={siteConfig}
      links={socialLinks}
      views={views}
      videos={youtubeVideos}
      videosLoading={videosLoading}
      liveDiscord={liveDiscord}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
