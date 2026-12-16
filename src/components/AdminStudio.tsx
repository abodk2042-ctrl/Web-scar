import React, { useCallback, useEffect, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { fetchDiscordPresence } from '../lib/feeds';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  AvatarShape,
  DEFAULT_AVATAR_PATH,
  DEFAULT_SITE_CONFIG,
  DEFAULT_SOCIAL_LINKS,
  DiscordPresenceData,
  DiscordStatus,
  FIELD_LIMITS,
  PresenceIconMode,
  SECRET_ADMIN_CODE,
  SiteConfigData,
  SocialLinkItem,
  SocialPlatform,
  YouTubeVideoItem,
} from '../types/site';
import { PlatformIcon } from './BrandIcons';
import { ProfileView } from './ProfileView';
import { AdminHostingPanel } from './admin/AdminHostingPanel';
import { AdminThemePanel } from './admin/AdminThemePanel';

type AdminTab = 'links' | 'profile' | 'theme' | 'access';
type AdminLang = 'ar' | 'en';

interface AdminEntry {
  uid: string;
  note: string;
}

interface AdminStudioProps {
  user: User | null;
  authReady: boolean;
  initialConfig: SiteConfigData;
  initialLinks: SocialLinkItem[];
  views: number;
  videos: YouTubeVideoItem[];
  liveDiscord: DiscordPresenceData | null;
  onRefreshFeeds: (youtubeHandle?: string, discordUserId?: string) => Promise<void>;
  onExitAdmin: () => void;
}

const PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: 'discord', label: 'Discord' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'kick', label: 'Kick' },
  { value: 'twitch', label: 'Twitch' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'snapchat', label: 'Snapchat' },
  { value: 'spotify', label: 'Spotify' },
  { value: 'github', label: 'GitHub' },
  { value: 'steam', label: 'Steam' },
  { value: 'website', label: 'Website' },
];

const TEXT = {
  ar: {
    brand: 'لوحة تحكم SCAR7',
    tabLinks: 'الروابط والأيقونات',
    tabProfile: 'الملف وديسكورد واليوتيوب',
    tabTheme: 'المظهر والألوان',
    tabAccess: 'الاستضافة والصلاحيات',
    publishBtn: 'نشر التعديلات',
    publishing: 'جاري النشر...',
    publishedOk: 'تم النشر بنجاح على الموقع الرئيسي',
    viewPublic: 'فتح الموقع الرئيسي',
    copyAdminUrl: 'نسخ رابط اللوحة السري',
    copied: 'تم النسخ',
    signOut: 'تسجيل الخروج',
    deniedTitle: 'حساب غير مصرّح له بالإدارة',
    addLinkTitle: 'إضافة رابط / أيقونة جديدة',
    platformLabel: 'المنصة',
    nameLabel: 'اسم العرض',
    urlLabel: 'الرابط (https://...)',
    iconColorLabel: 'لون الأيقونة',
    customIconLabel: 'رابط أيقونة مخصصة (اختياري https://...)',
    addLinkBtn: 'إضافة ونشر الرابط',
    existingLinksTitle: 'الروابط المنشورة',
    noLinks: 'لا توجد روابط بعد.',
    saveLink: 'حفظ',
    displayName: 'الاسم الظاهر',
    bioLine1: 'السطر الأول للنبذة',
    bioLine2: 'السطر الثاني للنبذة',
    location: 'الموقع',
    avatarUrl: 'رابط الصورة الشخصية',
    avatarShape: 'شكل إطار الصورة الشخصية',
    resetAvatar: 'استعادة الصورة الافتراضية',
    discordSectionTitle: 'حالة ديسكورد المباشرة (53.r)',
    discordUserIdLabel: 'معرّف حساب ديسكورد الرقمي (Discord User ID)',
    discordUserIdHint:
      'لتظهر لعبتك الحالية تلقائياً (مثل Minecraft): انضم لسيرفر discord.gg/lanyard ثم الصق رقم ID حسابك هنا.',
    testDiscordBtn: 'فحص الحالة المباشرة',
    discordUsername: 'اسم المستخدم في ديسكورد',
    discordStatus: 'الحالة الاحتياطية',
    activityLine1: 'النشاط الاحتياطي (السطر 1)',
    activityLine2: 'النشاط الاحتياطي (السطر 2)',
    presenceIconMode: 'أيقونة اللعبة / الشارة ببطاقة ديسكورد',
    presenceCustomIconUrl: 'رابط صورة مخصصة للشارة (عند اختيار Custom)',
    youtubeSectionTitle: 'مزامنة يوتيوب التلقائية (أحدث 3 مقاطع)',
    youtubeHandleLabel: 'معرّف قناة يوتيوب (@handle أو UC...)',
    youtubeToggleLabel:
      'عرض أحدث 3 فيديوهات يوتيوب تلقائياً بالموقع (عند نشر فيديو 4 ينحذف 1 تلقائياً)',
    syncYoutubeBtn: 'تحديث الفيديوهات الآن',
    previewLabel: 'معاينة حية للموقع الرئيسي',
  },
  en: {
    brand: 'SCAR7 Studio',
    tabLinks: 'Links & Icons',
    tabProfile: 'Profile, Discord & YouTube',
    tabTheme: 'Theme & Colors',
    tabAccess: 'Hosting & Access',
    publishBtn: 'Publish Changes',
    publishing: 'Publishing...',
    publishedOk: 'Published live to site',
    viewPublic: 'Open Public Site',
    copyAdminUrl: 'Copy Secret Panel URL',
    copied: 'Copied',
    signOut: 'Sign Out',
    deniedTitle: 'Admin Access Required',
    addLinkTitle: 'Add New Link / Icon',
    platformLabel: 'Platform',
    nameLabel: 'Label',
    urlLabel: 'URL (https://...)',
    iconColorLabel: 'Icon Color',
    customIconLabel: 'Custom Icon Image URL (optional https://...)',
    addLinkBtn: 'Add & Publish Link',
    existingLinksTitle: 'Published Links',
    noLinks: 'No links yet.',
    saveLink: 'Save',
    displayName: 'Display Name',
    bioLine1: 'Bio Line 1',
    bioLine2: 'Bio Line 2',
    location: 'Location',
    avatarUrl: 'Avatar URL / Path',
    avatarShape: 'Avatar Frame Shape',
    resetAvatar: 'Use Default Avatar',
    discordSectionTitle: 'Live Discord Presence (53.r)',
    discordUserIdLabel: 'Numeric Discord User ID (Snowflake)',
    discordUserIdHint:
      'To auto-sync your live game (e.g. Minecraft): join discord.gg/lanyard once, then paste your Discord User ID here.',
    testDiscordBtn: 'Test Live Presence',
    discordUsername: 'Discord Username',
    discordStatus: 'Fallback Status',
    activityLine1: 'Fallback Activity Line 1',
    activityLine2: 'Fallback Activity Line 2',
    presenceIconMode: 'Presence Right-Side Badge Tile',
    presenceCustomIconUrl: 'Custom Badge Image URL (for Custom mode)',
    youtubeSectionTitle: 'YouTube Auto-Sync (Latest 3 Videos)',
    youtubeHandleLabel: 'YouTube Channel Handle (@handle or UC...)',
    youtubeToggleLabel:
      'Show latest 3 YouTube uploads automatically (4th upload replaces 1st)',
    syncYoutubeBtn: 'Sync Videos Now',
    previewLabel: 'Live Site Preview',
  },
} as const;

export const AdminStudio: React.FC<AdminStudioProps> = ({
  user,
  authReady,
  initialConfig,
  initialLinks,
  views,
  videos,
  liveDiscord,
  onRefreshFeeds,
  onExitAdmin,
}) => {
  const [lang, setLang] = useState<AdminLang>('ar');
  const [tab, setTab] = useState<AdminTab>('links');

  const [draftConfig, setDraftConfig] = useState<SiteConfigData>(initialConfig);
  const [links, setLinks] = useState<SocialLinkItem[]>(initialLinks);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    label: string;
    platform: SocialPlatform;
    url: string;
    customIconUrl: string;
    iconColor: string;
  }>({
    label: '',
    platform: 'discord',
    url: '',
    customIconUrl: '',
    iconColor: '#FFFFFF',
  });

  const [newPlatform, setNewPlatform] = useState<SocialPlatform>('kick');
  const [newLabel, setNewLabel] = useState<string>('');
  const [newUrl, setNewUrl] = useState<string>('');
  const [newIconColor, setNewIconColor] = useState<string>('#FFFFFF');
  const [newCustomIconUrl, setNewCustomIconUrl] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const [publishing, setPublishing] = useState<boolean>(false);
  const [syncingFeed, setSyncingFeed] = useState<boolean>(false);
  const [testingDiscord, setTestingDiscord] = useState<boolean>(false);
  const [liveTestResult, setLiveTestResult] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);

  const [adminsList, setAdminsList] = useState<AdminEntry[]>([]);
  const [newAdminUid, setNewAdminUid] = useState<string>('');
  const [newAdminNote, setNewAdminNote] = useState<string>('');

  const t = TEXT[lang];

  useEffect(() => {
    setDraftConfig(initialConfig);
  }, [initialConfig]);

  useEffect(() => {
    setLinks(initialLinks);
  }, [initialLinks]);

  const loadAdminData = useCallback(async () => {
    try {
      const linksSnap = await getDocs(
        query(collection(db, 'socialLinks'), orderBy('order', 'asc'), limit(50))
      );
      const loadedLinks: SocialLinkItem[] = linksSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          label: String(data.label ?? ''),
          platform: (data.platform as SocialPlatform) ?? 'website',
          url: String(data.url ?? ''),
          customIconUrl: String(data.customIconUrl ?? ''),
          iconColor: String(data.iconColor ?? '#FFFFFF'),
          order: typeof data.order === 'number' ? data.order : 0,
          enabled: Boolean(data.enabled),
        };
      });
      if (loadedLinks.length > 0) {
        setLinks(loadedLinks);
      }

      const adminsSnap = await getDocs(query(collection(db, 'admins'), limit(50)));
      setAdminsList(
        adminsSnap.docs.map((d) => ({
          uid: d.id,
          note: String(d.data().note ?? ''),
        }))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'socialLinks');
    }
  }, []);

  const ensureSeeded = useCallback(async () => {
    try {
      const configRef = doc(db, 'siteConfig', 'main');
      const configSnap = await getDoc(configRef);
      if (!configSnap.exists()) {
        await setDoc(configRef, {
          ...DEFAULT_SITE_CONFIG,
          updatedAt: serverTimestamp(),
        });
      }

      const metricRef = doc(db, 'siteMetrics', 'views');
      const metricSnap = await getDoc(metricRef);
      if (!metricSnap.exists()) {
        await setDoc(metricRef, {
          count: 167,
          updatedAt: serverTimestamp(),
        });
      }

      const existingLinksSnap = await getDocs(query(collection(db, 'socialLinks'), limit(5)));
      if (existingLinksSnap.empty) {
        for (const item of DEFAULT_SOCIAL_LINKS) {
          await setDoc(doc(db, 'socialLinks', item.id), {
            label: item.label,
            platform: item.platform,
            url: item.url,
            customIconUrl: item.customIconUrl ?? '',
            iconColor: item.iconColor ?? '#FFFFFF',
            order: item.order,
            enabled: item.enabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteConfig/main');
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function syncIfSignedIn() {
      if (!authReady || !user) return;
      try {
        let allowed = Boolean(user.emailVerified && user.email === ADMIN_BOOTSTRAP_EMAIL);
        if (!allowed && user.emailVerified) {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          allowed = adminDoc.exists();
        }
        if (allowed && active) {
          await ensureSeeded();
          await loadAdminData();
        }
      } catch {
        // Ignore silent preload check errors
      }
    }
    void syncIfSignedIn();
    return () => {
      active = false;
    };
  }, [authReady, user, ensureSeeded, loadAdminData]);

  const ensureAuthorizedForWrite = useCallback(async (): Promise<boolean> => {
    let activeUser = auth.currentUser;
    if (!activeUser) {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
      } catch (error) {
        setFormError(error instanceof Error ? error.message : 'Sign-in cancelled');
        return false;
      }
    }

    if (!activeUser.emailVerified) {
      setFormError(t.deniedTitle);
      return false;
    }

    let allowed = activeUser.email === ADMIN_BOOTSTRAP_EMAIL;
    if (!allowed) {
      const adminDoc = await getDoc(doc(db, 'admins', activeUser.uid));
      allowed = adminDoc.exists();
    }

    if (!allowed) {
      setFormError(`${t.deniedTitle} (${activeUser.email ?? activeUser.uid})`);
      return false;
    }

    await ensureSeeded();
    return true;
  }, [ensureSeeded, t.deniedTitle]);

  const handleCopyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard fallback
    }
    setCopiedFlag(key);
    window.setTimeout(() => setCopiedFlag(null), 1800);
  };

  const showSuccess = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner(null), 2600);
  };

  const handlePublishConfig = async () => {
    setFormError(null);
    const trimmedName = draftConfig.displayName.trim().slice(0, FIELD_LIMITS.displayNameMax);
    const trimmedBio1 = draftConfig.bioLine1.trim().slice(0, FIELD_LIMITS.bioLineMax);
    const trimmedBio2 = draftConfig.bioLine2.trim().slice(0, FIELD_LIMITS.bioLineMax);
    const trimmedLoc = draftConfig.location.trim().slice(0, FIELD_LIMITS.locationMax);
    const trimmedAvatar = (draftConfig.avatarUrl.trim() || DEFAULT_AVATAR_PATH).slice(
      0,
      FIELD_LIMITS.avatarUrlMax
    );
    const trimmedDiscord = draftConfig.discordUsername
      .trim()
      .slice(0, FIELD_LIMITS.discordUsernameMax);
    const trimmedDiscordId = draftConfig.discordUserId
      .trim()
      .slice(0, FIELD_LIMITS.discordUserIdMax);
    const trimmedAct1 = draftConfig.activityLine1.trim().slice(0, FIELD_LIMITS.activityLineMax);
    const trimmedAct2 = draftConfig.activityLine2.trim().slice(0, FIELD_LIMITS.activityLineMax);
    const trimmedPresenceCustom = draftConfig.presenceCustomIconUrl
      .trim()
      .slice(0, FIELD_LIMITS.presenceCustomIconUrlMax);
    const trimmedYt = draftConfig.youtubeHandle.trim().slice(0, FIELD_LIMITS.youtubeHandleMax);
    const trimmedBgUrl = draftConfig.backgroundUrl.trim().slice(0, FIELD_LIMITS.backgroundUrlMax);
    const trimmedAudioUrl = draftConfig.audioUrl.trim().slice(0, FIELD_LIMITS.audioUrlMax);
    const safeAccent = FIELD_LIMITS.hexColorPattern.test(draftConfig.accentColor.trim())
      ? draftConfig.accentColor.trim().toUpperCase()
      : '#F97316';

    if (!trimmedName || !trimmedDiscord) {
      setFormError(
        lang === 'ar'
          ? 'الاسم الظاهر واسم الديسكورد مطلوبان.'
          : 'Display name and Discord username are required.'
      );
      return;
    }

    if (!FIELD_LIMITS.avatarPattern.test(trimmedAvatar)) {
      setFormError(
        lang === 'ar'
          ? 'رابط الصورة يجب أن يبدأ بـ https:// أو /assets/'
          : 'Avatar URL must start with https:// or /assets/'
      );
      return;
    }

    if (trimmedPresenceCustom && !FIELD_LIMITS.urlPattern.test(trimmedPresenceCustom)) {
      setFormError(
        lang === 'ar'
          ? 'رابط أيقونة الشارة المخصصة يجب أن يبدأ بـ https:// أو http://'
          : 'Custom presence icon URL must start with https://'
      );
      return;
    }

    if (trimmedBgUrl && !FIELD_LIMITS.urlPattern.test(trimmedBgUrl)) {
      setFormError(
        lang === 'ar'
          ? 'رابط صورة الخلفية المخصصة يجب أن يبدأ بـ https:// أو http://'
          : 'Custom background URL must start with https://'
      );
      return;
    }

    if (trimmedAudioUrl && !FIELD_LIMITS.urlPattern.test(trimmedAudioUrl)) {
      setFormError(
        lang === 'ar'
          ? 'رابط الصوت يجب أن يبدأ بـ https:// أو http://'
          : 'Audio URL must start with https://'
      );
      return;
    }

    if (!FIELD_LIMITS.discordUserIdPattern.test(trimmedDiscordId)) {
      setFormError(
        lang === 'ar'
          ? 'معرّف حساب ديسكورد الرقمي يجب أن يتكون من أرقام فقط (15 إلى 22 رقماً).'
          : 'Discord User ID must be a 15–22 digit number or left blank.'
      );
      return;
    }

    setPublishing(true);
    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) {
        setPublishing(false);
        return;
      }
      const sanitized: SiteConfigData = {
        ...draftConfig,
        displayName: trimmedName,
        bioLine1: trimmedBio1,
        bioLine2: trimmedBio2,
        location: trimmedLoc,
        avatarUrl: trimmedAvatar,
        discordUsername: trimmedDiscord,
        discordUserId: trimmedDiscordId,
        activityLine1: trimmedAct1,
        activityLine2: trimmedAct2,
        presenceCustomIconUrl: trimmedPresenceCustom,
        youtubeHandle: trimmedYt || '@SCAR7000',
        backgroundUrl: trimmedBgUrl,
        accentColor: safeAccent,
        audioUrl: trimmedAudioUrl,
      };
      await setDoc(doc(db, 'siteConfig', 'main'), {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
      setDraftConfig(sanitized);
      await onRefreshFeeds(sanitized.youtubeHandle, sanitized.discordUserId);
      showSuccess(t.publishedOk);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteConfig/main');
    } finally {
      setPublishing(false);
    }
  };

  const handleTestLiveDiscord = async () => {
    const cleanId = draftConfig.discordUserId.trim();
    if (!/^[0-9]{15,22}$/.test(cleanId)) {
      setLiveTestResult(
        lang === 'ar'
          ? 'أدخل رقم Discord User ID صحيحاً أولاً (15-22 رقماً).'
          : 'Enter a valid 15-22 digit Discord User ID first.'
      );
      return;
    }
    setTestingDiscord(true);
    setLiveTestResult(null);
    try {
      const data = await fetchDiscordPresence(cleanId);
      if (data.connected) {
        setLiveTestResult(
          `${data.username ?? 'Discord'} (${data.discordStatus}) — ${data.activityName ?? 'Online'}`
        );
        await onRefreshFeeds(draftConfig.youtubeHandle, cleanId);
      } else {
        setLiveTestResult(data.reason || 'Not connected to Lanyard yet');
      }
    } catch {
      setLiveTestResult('Unable to reach live presence API');
    } finally {
      setTestingDiscord(false);
    }
  };

  const handleSyncYouTubeNow = async () => {
    setSyncingFeed(true);
    try {
      await onRefreshFeeds(draftConfig.youtubeHandle || '@SCAR7000', draftConfig.discordUserId);
      showSuccess(
        lang === 'ar'
          ? `تم فحص قناة ${draftConfig.youtubeHandle || '@SCAR7000'} بنجاح`
          : `Synced ${draftConfig.youtubeHandle || '@SCAR7000'} successfully`
      );
    } finally {
      setSyncingFeed(false);
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanLabel = newLabel.trim().slice(0, FIELD_LIMITS.linkLabelMax);
    const cleanUrl = newUrl.trim().slice(0, FIELD_LIMITS.linkUrlMax);
    const cleanCustomIcon = newCustomIconUrl.trim().slice(0, FIELD_LIMITS.customIconUrlMax);
    const safeColor = FIELD_LIMITS.hexColorPattern.test(newIconColor.trim())
      ? newIconColor.trim().toUpperCase()
      : '#FFFFFF';

    if (!cleanLabel) {
      setFormError(lang === 'ar' ? 'يرجى كتابة اسم الرابط.' : 'Please enter a label.');
      return;
    }
    if (cleanUrl.length < FIELD_LIMITS.linkUrlMin || !FIELD_LIMITS.urlPattern.test(cleanUrl)) {
      setFormError(
        lang === 'ar'
          ? 'الرابط يجب أن يبدأ بـ https:// أو http://'
          : 'URL must start with https:// or http://'
      );
      return;
    }
    if (cleanCustomIcon && !FIELD_LIMITS.urlPattern.test(cleanCustomIcon)) {
      setFormError(
        lang === 'ar'
          ? 'رابط الأيقونة المخصصة يجب أن يبدأ بـ https:// أو http://'
          : 'Custom icon URL must start with https:// or http://'
      );
      return;
    }

    const nextOrder = links.length > 0 ? Math.max(...links.map((l) => l.order)) + 1 : 0;
    const safeOrder = Math.min(nextOrder, 100);
    const newId = `link_${Date.now()}`;

    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      await setDoc(doc(db, 'socialLinks', newId), {
        label: cleanLabel,
        platform: newPlatform,
        url: cleanUrl,
        customIconUrl: cleanCustomIcon,
        iconColor: safeColor,
        order: safeOrder,
        enabled: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLinks((prev) => [
        ...prev,
        {
          id: newId,
          label: cleanLabel,
          platform: newPlatform,
          url: cleanUrl,
          customIconUrl: cleanCustomIcon,
          iconColor: safeColor,
          order: safeOrder,
          enabled: true,
        },
      ]);
      setNewLabel('');
      setNewUrl('');
      setNewCustomIconUrl('');
      setNewIconColor('#FFFFFF');
      showSuccess(t.publishedOk);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `socialLinks/${newId}`);
    }
  };

  const handleSaveLinkEdit = async (id: string) => {
    setFormError(null);
    const cleanLabel = editDraft.label.trim().slice(0, FIELD_LIMITS.linkLabelMax);
    const cleanUrl = editDraft.url.trim().slice(0, FIELD_LIMITS.linkUrlMax);
    const cleanCustomIcon = editDraft.customIconUrl
      .trim()
      .slice(0, FIELD_LIMITS.customIconUrlMax);
    const safeColor = FIELD_LIMITS.hexColorPattern.test(editDraft.iconColor.trim())
      ? editDraft.iconColor.trim().toUpperCase()
      : '#FFFFFF';

    if (!cleanLabel || !FIELD_LIMITS.urlPattern.test(cleanUrl)) {
      setFormError(
        lang === 'ar'
          ? 'تأكد من صحة الاسم والرابط (https://).'
          : 'Check label and valid https:// URL.'
      );
      return;
    }
    if (cleanCustomIcon && !FIELD_LIMITS.urlPattern.test(cleanCustomIcon)) {
      setFormError(
        lang === 'ar'
          ? 'رابط الأيقونة المخصصة يجب أن يبدأ بـ https://'
          : 'Custom icon URL must start with https://'
      );
      return;
    }

    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      await updateDoc(doc(db, 'socialLinks', id), {
        label: cleanLabel,
        platform: editDraft.platform,
        url: cleanUrl,
        customIconUrl: cleanCustomIcon,
        iconColor: safeColor,
        updatedAt: serverTimestamp(),
      });
      setLinks((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                label: cleanLabel,
                platform: editDraft.platform,
                url: cleanUrl,
                customIconUrl: cleanCustomIcon,
                iconColor: safeColor,
              }
            : item
        )
      );
      setEditingLinkId(null);
      showSuccess(t.publishedOk);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `socialLinks/${id}`);
    }
  };

  const handleToggleLink = async (item: SocialLinkItem) => {
    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      const nextEnabled = !item.enabled;
      await updateDoc(doc(db, 'socialLinks', item.id), {
        enabled: nextEnabled,
        updatedAt: serverTimestamp(),
      });
      setLinks((prev) =>
        prev.map((l) => (l.id === item.id ? { ...l, enabled: nextEnabled } : l))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `socialLinks/${item.id}`);
    }
  };

  const handleMoveLink = async (index: number, direction: -1 | 1) => {
    const sorted = [...links].sort((a, b) => a.order - b.order);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const currentItem = sorted[index];
    const swapItem = sorted[targetIndex];
    const newOrderA = swapItem.order === currentItem.order ? targetIndex : swapItem.order;
    const newOrderB = currentItem.order === swapItem.order ? index : currentItem.order;

    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      await updateDoc(doc(db, 'socialLinks', currentItem.id), {
        order: newOrderA,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'socialLinks', swapItem.id), {
        order: newOrderB,
        updatedAt: serverTimestamp(),
      });
      setLinks(
        sorted.map((item) => {
          if (item.id === currentItem.id) return { ...item, order: newOrderA };
          if (item.id === swapItem.id) return { ...item, order: newOrderB };
          return item;
        })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `socialLinks/${currentItem.id}`);
    }
  };

  const handleDeleteLink = async (id: string) => {
    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      await deleteDoc(doc(db, 'socialLinks', id));
      setLinks((prev) => prev.filter((item) => item.id !== id));
      showSuccess(t.publishedOk);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `socialLinks/${id}`);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanUid = newAdminUid.trim();
    const cleanNote = newAdminNote.trim().slice(0, 100);
    if (!FIELD_LIMITS.idPattern.test(cleanUid) || cleanUid.length > 128) {
      setFormError(lang === 'ar' ? 'صيغة المعرّف (UID) غير صالحة.' : 'Invalid UID format.');
      return;
    }
    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      await setDoc(doc(db, 'admins', cleanUid), {
        note: cleanNote,
        createdAt: serverTimestamp(),
      });
      setAdminsList((prev) => [
        ...prev.filter((a) => a.uid !== cleanUid),
        { uid: cleanUid, note: cleanNote },
      ]);
      setNewAdminUid('');
      setNewAdminNote('');
      showSuccess(t.publishedOk);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `admins/${cleanUid}`);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      const ok = await ensureAuthorizedForWrite();
      if (!ok) return;
      await deleteDoc(doc(db, 'admins', uid));
      setAdminsList((prev) => prev.filter((a) => a.uid !== uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
    }
  };

  const sortedLinks = [...links].sort((a, b) => a.order - b.order);
  const adminUrl = `${window.location.origin}/#${SECRET_ADMIN_CODE}`;

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* Top Bar Contract (3 zones) */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            {t.brand}
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            {(
              [
                { key: 'links', label: t.tabLinks },
                { key: 'profile', label: t.tabProfile },
                { key: 'theme', label: t.tabTheme },
                { key: 'access', label: t.tabAccess },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  tab === item.key
                    ? 'text-white underline underline-offset-8 decoration-orange-500'
                    : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublishConfig}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{publishing ? t.publishing : t.publishBtn}</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Utility Toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex md:hidden items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1">
              {(
                [
                  { key: 'links', label: t.tabLinks },
                  { key: 'profile', label: t.tabProfile },
                  { key: 'theme', label: t.tabTheme },
                  { key: 'access', label: t.tabAccess },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    tab === item.key ? 'bg-zinc-800 text-white' : 'text-zinc-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-700 cursor-pointer"
            >
              <span>{t.viewPublic}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleCopyText(adminUrl, 'admin-url')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-700 cursor-pointer"
            >
              {copiedFlag === 'admin-url' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedFlag === 'admin-url' ? t.copied : t.copyAdminUrl}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="min-h-[38px] rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
            >
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-red-400 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.signOut}</span>
              </button>
            )}
          </div>
        </div>

        {/* Status / Validation Feedback */}
        {formError && (
          <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs sm:text-sm text-red-300">
            {formError}
          </div>
        )}
        {statusBanner && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-300">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{statusBanner}</span>
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            {tab === 'links' && (
              <>
                <form
                  onSubmit={handleAddLink}
                  className="rounded-2xl border border-zinc-800 bg-[#111114] p-6"
                >
                  <h2 className="text-base font-bold text-white">{t.addLinkTitle}</h2>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.platformLabel}
                      </label>
                      <select
                        value={newPlatform}
                        onChange={(e) => setNewPlatform(e.target.value as SocialPlatform)}
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-orange-500 focus:outline-none"
                      >
                        {PLATFORMS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-5">
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.nameLabel}
                      </label>
                      <input
                        type="text"
                        maxLength={FIELD_LIMITS.linkLabelMax}
                        value={newLabel}
                        onChange={(e) => setNewLabel(e.target.value)}
                        placeholder="Telegram / Kick / Spotify"
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.iconColorLabel}
                      </label>
                      <input
                        type="color"
                        value={newIconColor}
                        onChange={(e) => setNewIconColor(e.target.value.toUpperCase())}
                        className="h-[42px] w-full cursor-pointer rounded-xl border border-zinc-800 bg-zinc-950 p-1"
                      />
                    </div>
                    <div className="sm:col-span-12">
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.urlLabel}</label>
                      <input
                        type="url"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.linkUrlMax}
                        value={newUrl}
                        onChange={(e) => setNewUrl(e.target.value)}
                        placeholder="https://..."
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-12">
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.customIconLabel}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.customIconUrlMax}
                        value={newCustomIconUrl}
                        onChange={(e) => setNewCustomIconUrl(e.target.value)}
                        placeholder="https://.../icon.png"
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 hover:bg-orange-500 hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{t.addLinkBtn}</span>
                  </button>
                </form>

                <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6">
                  <h2 className="text-base font-bold text-white">{t.existingLinksTitle}</h2>
                  {sortedLinks.length === 0 ? (
                    <p className="mt-4 text-sm text-zinc-500">{t.noLinks}</p>
                  ) : (
                    <div className="mt-4 divide-y divide-zinc-800/80 border-t border-zinc-800/80">
                      {sortedLinks.map((item, idx) => {
                        const isEditing = editingLinkId === item.id;
                        return (
                          <div key={item.id} className="py-4">
                            {isEditing ? (
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                                  <select
                                    value={editDraft.platform}
                                    onChange={(e) =>
                                      setEditDraft((prev) => ({
                                        ...prev,
                                        platform: e.target.value as SocialPlatform,
                                      }))
                                    }
                                    className="min-h-[40px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-white sm:col-span-5"
                                  >
                                    {PLATFORMS.map((p) => (
                                      <option key={p.value} value={p.value}>
                                        {p.label}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="text"
                                    maxLength={FIELD_LIMITS.linkLabelMax}
                                    value={editDraft.label}
                                    onChange={(e) =>
                                      setEditDraft((prev) => ({ ...prev, label: e.target.value }))
                                    }
                                    className="min-h-[40px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-white sm:col-span-5"
                                  />
                                  <input
                                    type="color"
                                    value={editDraft.iconColor}
                                    onChange={(e) =>
                                      setEditDraft((prev) => ({
                                        ...prev,
                                        iconColor: e.target.value.toUpperCase(),
                                      }))
                                    }
                                    className="h-[40px] w-full cursor-pointer rounded-lg border border-zinc-800 bg-zinc-950 p-1 sm:col-span-2"
                                  />
                                </div>
                                <input
                                  type="url"
                                  dir="ltr"
                                  maxLength={FIELD_LIMITS.linkUrlMax}
                                  value={editDraft.url}
                                  onChange={(e) =>
                                    setEditDraft((prev) => ({ ...prev, url: e.target.value }))
                                  }
                                  className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-white"
                                />
                                <input
                                  type="url"
                                  dir="ltr"
                                  maxLength={FIELD_LIMITS.customIconUrlMax}
                                  value={editDraft.customIconUrl}
                                  onChange={(e) =>
                                    setEditDraft((prev) => ({
                                      ...prev,
                                      customIconUrl: e.target.value,
                                    }))
                                  }
                                  placeholder={t.customIconLabel}
                                  className="min-h-[40px] w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-white placeholder:text-zinc-600"
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveLinkEdit(item.id)}
                                    className="rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 cursor-pointer"
                                  >
                                    {t.saveLink}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingLinkId(null)}
                                    className="rounded-lg border border-zinc-800 px-3.5 py-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-3">
                                  <div
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950"
                                    style={{ color: item.iconColor || '#FFFFFF' }}
                                  >
                                    {item.customIconUrl?.trim() ? (
                                      <img
                                        src={item.customIconUrl.trim()}
                                        alt=""
                                        referrerPolicy="no-referrer"
                                        className="h-5 w-5 rounded object-contain"
                                      />
                                    ) : (
                                      <PlatformIcon platform={item.platform} className="h-5 w-5" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-white">
                                      {item.label}
                                    </p>
                                    <p dir="ltr" className="truncate text-xs font-mono text-zinc-400">
                                      {item.url}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleMoveLink(idx, -1)}
                                    disabled={idx === 0}
                                    aria-label="Move up"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveLink(idx, 1)}
                                    disabled={idx === sortedLinks.length - 1}
                                    aria-label="Move down"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleLink(item)}
                                    aria-label="Toggle visibility"
                                    className={`flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 cursor-pointer ${
                                      item.enabled ? 'text-emerald-400' : 'text-zinc-500'
                                    }`}
                                  >
                                    {item.enabled ? (
                                      <Eye className="h-4 w-4" aria-hidden="true" />
                                    ) : (
                                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingLinkId(item.id);
                                      setEditDraft({
                                        label: item.label,
                                        platform: item.platform,
                                        url: item.url,
                                        customIconUrl: item.customIconUrl ?? '',
                                        iconColor: item.iconColor ?? '#FFFFFF',
                                      });
                                    }}
                                    className="min-h-[36px] rounded-lg border border-zinc-800 px-3 text-xs font-medium text-zinc-200 hover:border-orange-500/60 cursor-pointer"
                                  >
                                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLink(item.id)}
                                    aria-label="Delete link"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 text-zinc-500 hover:text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {tab === 'profile' && (
              <div className="space-y-6">
                {/* Identity Block */}
                <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.displayName}</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.displayNameMax}
                        value={draftConfig.displayName}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, displayName: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.location}</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.locationMax}
                        value={draftConfig.location}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, location: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.bioLine1}</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.bioLineMax}
                        value={draftConfig.bioLine1}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, bioLine1: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.bioLine2}</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.bioLineMax}
                        value={draftConfig.bioLine2}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, bioLine2: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label className="text-xs text-zinc-400">{t.avatarUrl}</label>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftConfig((prev) => ({ ...prev, avatarUrl: DEFAULT_AVATAR_PATH }))
                        }
                        className="inline-flex items-center gap-1 text-xs text-orange-400 hover:text-orange-300 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>{t.resetAvatar}</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={FIELD_LIMITS.avatarUrlMax}
                      value={draftConfig.avatarUrl}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, avatarUrl: e.target.value }))
                      }
                      className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-zinc-400">{t.avatarShape}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { key: 'circle', ar: 'دائري', en: 'Circle' },
                          { key: 'squircle', ar: 'مربع ناعم', en: 'Squircle' },
                          { key: 'square', ar: 'مربع', en: 'Square' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() =>
                            setDraftConfig((prev) => ({
                              ...prev,
                              avatarShape: opt.key as AvatarShape,
                            }))
                          }
                          className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                            draftConfig.avatarShape === opt.key
                              ? 'border-orange-500 bg-orange-500/15 text-white'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {lang === 'ar' ? opt.ar : opt.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Discord Presence Block */}
                <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-4">
                  <h3 className="text-base font-bold text-white">{t.discordSectionTitle}</h3>
                  <p className="text-xs leading-relaxed text-zinc-400">{t.discordUserIdHint}</p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.discordUserIdLabel}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.discordUserIdMax}
                        value={draftConfig.discordUserId}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, discordUserId: e.target.value }))
                        }
                        placeholder="e.g. 94490510688792576"
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-end sm:col-span-4">
                      <button
                        type="button"
                        disabled={testingDiscord}
                        onClick={handleTestLiveDiscord}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-white hover:border-orange-500 cursor-pointer"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${testingDiscord ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{t.testDiscordBtn}</span>
                      </button>
                    </div>
                  </div>

                  {liveTestResult && (
                    <p className="rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-zinc-300">
                      {liveTestResult}
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-4 border-t border-zinc-800/80 pt-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.discordUsername}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.discordUsernameMax}
                        value={draftConfig.discordUsername}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, discordUsername: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.discordStatus}</label>
                      <select
                        value={draftConfig.discordStatus}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            discordStatus: e.target.value as DiscordStatus,
                          }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-orange-500 focus:outline-none"
                      >
                        <option value="dnd">Do Not Disturb (Red)</option>
                        <option value="online">Online (Green)</option>
                        <option value="idle">Idle (Yellow)</option>
                        <option value="offline">Offline (Gray)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.activityLine1}</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.activityLineMax}
                        value={draftConfig.activityLine1}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, activityLine1: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-zinc-400">{t.activityLine2}</label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.activityLineMax}
                        value={draftConfig.activityLine2}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, activityLine2: e.target.value }))
                        }
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-3 border-t border-zinc-800/80 pt-3">
                      <label className="block text-xs text-zinc-400">{t.presenceIconMode}</label>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {(
                          [
                            { key: 'auto', label: 'Auto' },
                            { key: 'oneclient', label: 'OneClient' },
                            { key: 'minecraft', label: 'Minecraft' },
                            { key: 'scar7', label: 'SCAR7' },
                            { key: 'custom', label: 'Custom' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              setDraftConfig((prev) => ({
                                ...prev,
                                presenceIconMode: opt.key as PresenceIconMode,
                              }))
                            }
                            className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-medium cursor-pointer ${
                              draftConfig.presenceIconMode === opt.key
                                ? 'border-orange-500 bg-orange-500/15 text-white'
                                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {draftConfig.presenceIconMode === 'custom' && (
                        <div>
                          <label className="mb-1.5 block text-xs text-zinc-400">
                            {t.presenceCustomIconUrl}
                          </label>
                          <input
                            type="url"
                            dir="ltr"
                            maxLength={FIELD_LIMITS.presenceCustomIconUrlMax}
                            value={draftConfig.presenceCustomIconUrl}
                            onChange={(e) =>
                              setDraftConfig((prev) => ({
                                ...prev,
                                presenceCustomIconUrl: e.target.value,
                              }))
                            }
                            placeholder="https://.../badge.png"
                            className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* YouTube Auto-Sync Block */}
                <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-4">
                  <h3 className="text-base font-bold text-white">{t.youtubeSectionTitle}</h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <label className="mb-1.5 block text-xs text-zinc-400">
                        {t.youtubeHandleLabel}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={FIELD_LIMITS.youtubeHandleMax}
                        value={draftConfig.youtubeHandle}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, youtubeHandle: e.target.value }))
                        }
                        placeholder="@SCAR7000"
                        className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 font-mono text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-end sm:col-span-4">
                      <button
                        type="button"
                        disabled={syncingFeed}
                        onClick={handleSyncYouTubeNow}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-white hover:border-orange-500 cursor-pointer"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${syncingFeed ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{t.syncYoutubeBtn}</span>
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-3 pt-1 text-xs sm:text-sm text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftConfig.showYoutubeFeed}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          showYoutubeFeed: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-orange-500"
                    />
                    <span>{t.youtubeToggleLabel}</span>
                  </label>
                </div>
              </div>
            )}

            {tab === 'theme' && (
              <AdminThemePanel
                lang={lang}
                draftConfig={draftConfig}
                onChange={setDraftConfig}
              />
            )}

            {tab === 'access' && (
              <AdminHostingPanel
                lang={lang}
                draftConfig={draftConfig}
                links={sortedLinks}
                adminsList={adminsList}
                newAdminUid={newAdminUid}
                newAdminNote={newAdminNote}
                copiedFlag={copiedFlag}
                onCopy={handleCopyText}
                onNewAdminUidChange={setNewAdminUid}
                onNewAdminNoteChange={setNewAdminNote}
                onAddAdmin={handleAddAdmin}
                onRemoveAdmin={handleRemoveAdmin}
              />
            )}
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-6">
            <div className="sticky top-24 rounded-2xl border border-zinc-800 bg-[#111114] p-4">
              <p className="mb-3 text-xs font-medium text-zinc-400">{t.previewLabel}</p>
              <div className="overflow-hidden rounded-xl border border-zinc-800">
                <ProfileView
                  config={draftConfig}
                  links={sortedLinks}
                  views={views}
                  videos={videos}
                  liveDiscord={liveDiscord}
                  previewMode
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
