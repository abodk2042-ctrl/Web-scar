import React from 'react';
import { Check, Copy, Download, Globe, ShieldCheck, UserPlus } from 'lucide-react';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  PRIMARY_DOMAIN,
  SECRET_ADMIN_CODE,
  SiteConfigData,
  SocialLinkItem,
} from '../../types/site';

interface AdminEntry {
  uid: string;
  note: string;
}

interface AdminHostingPanelProps {
  lang: 'ar' | 'en';
  draftConfig: SiteConfigData;
  links: SocialLinkItem[];
  adminsList: AdminEntry[];
  newAdminUid: string;
  newAdminNote: string;
  copiedFlag: string | null;
  onCopy: (value: string, key: string) => void;
  onNewAdminUidChange: (val: string) => void;
  onNewAdminNoteChange: (val: string) => void;
  onAddAdmin: (e: React.FormEvent) => void;
  onRemoveAdmin: (uid: string) => void;
}

export const AdminHostingPanel: React.FC<AdminHostingPanelProps> = ({
  lang,
  draftConfig,
  links,
  adminsList,
  newAdminUid,
  newAdminNote,
  copiedFlag,
  onCopy,
  onNewAdminUidChange,
  onNewAdminNoteChange,
  onAddAdmin,
  onRemoveAdmin,
}) => {
  const isAr = lang === 'ar';
  const productionAdminUrl = `${PRIMARY_DOMAIN}/#${SECRET_ADMIN_CODE}`;

  const handleDownloadBackup = () => {
    const payload = {
      domain: PRIMARY_DOMAIN,
      exportedAt: new Date().toISOString(),
      siteConfig: draftConfig,
      socialLinks: links,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scar7-config-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Hosting & Domain Info (scar7.min3.fr) */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-orange-400 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-bold text-white">
            {isAr ? 'الاستضافة على scar7.min3.fr والنسخ الاحتياطي' : 'scar7.min3.fr Hosting & Backup'}
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-zinc-400">
          {isAr
            ? 'الموقع مهيأ للعمل مباشرة على دومين scar7.min3.fr سواءً رفعت مجلد dist/ على استضافة ثابتة (Cloudflare Pages / Netlify / GitHub Pages) أو شغلته عبر Node (npm run build ثم npm start).'
            : 'Ready for scar7.min3.fr on either static hosting (upload dist/ after npm run build) or Node hosting (npm start).'}
        </p>

        <div className="space-y-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
          <p className="text-[11px] font-medium text-zinc-400">
            {isAr ? 'رابط لوحة التحكم السرية على الدومين:' : 'Production Secret Admin URL:'}
          </p>
          <div className="flex items-center justify-between gap-2">
            <code dir="ltr" className="truncate text-xs text-orange-300">
              {productionAdminUrl}
            </code>
            <button
              type="button"
              onClick={() => onCopy(productionAdminUrl, 'prod-admin-url')}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs font-medium text-white hover:border-orange-500 cursor-pointer"
            >
              {copiedFlag === 'prod-admin-url' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copiedFlag === 'prod-admin-url' ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3.5 text-xs text-zinc-300 space-y-1.5">
          <p className="font-semibold text-white">
            {isAr ? 'ملاحظة مهمة بعد رفع الملفات على scar7.min3.fr:' : 'Post-Deploy Firebase Checklist:'}
          </p>
          <p className="leading-relaxed text-zinc-400">
            {isAr
              ? 'لتسجيل دخول Google عند النشر من الدومين الجديد، أضف scar7.min3.fr إلى Authorized domains داخل Firebase Console → Authentication → Settings.'
              : 'Add scar7.min3.fr under Firebase Console → Authentication → Settings → Authorized domains so Google Sign-In works on your live domain.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:border-orange-500 transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 text-orange-400" aria-hidden="true" />
          <span>{isAr ? 'تحميل نسخة احتياطية للإعدادات (JSON)' : 'Download Config Backup (JSON)'}</span>
        </button>
      </div>

      {/* Authorized Admins */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-orange-400 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-white">
              {isAr ? 'إدارة المدراء المصرّح لهم' : 'Authorized Admins'}
            </h2>
          </div>
        </div>
        <p className="text-xs sm:text-sm text-zinc-400">
          {isAr
            ? 'يمكن للمالك إضافة معرّف (UID) أي حساب Google موثّق لمنحه صلاحية النشر والتعديل.'
            : 'Grant publishing access to another verified Google account by entering their Firebase UID.'}
        </p>

        <form onSubmit={onAddAdmin} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            dir="ltr"
            value={newAdminUid}
            onChange={(e) => onNewAdminUidChange(e.target.value)}
            placeholder={isAr ? 'معرّف المستخدم (UID)' : 'User UID'}
            className="min-h-[42px] rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white sm:col-span-6"
          />
          <input
            type="text"
            maxLength={100}
            value={newAdminNote}
            onChange={(e) => onNewAdminNoteChange(e.target.value)}
            placeholder={isAr ? 'ملاحظة (مثال: صديقي)' : 'Label (optional)'}
            className="min-h-[42px] rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white sm:col-span-4"
          />
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-3 text-xs font-semibold text-white hover:bg-orange-600 sm:col-span-2 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'منح' : 'Add'}</span>
          </button>
        </form>

        <div className="divide-y divide-zinc-800/80 border-t border-zinc-800/80">
          <div className="flex items-center justify-between py-3 text-xs">
            <span className="font-mono text-zinc-200">{ADMIN_BOOTSTRAP_EMAIL}</span>
            <span className="text-orange-400">Owner</span>
          </div>
          {adminsList.map((entry) => (
            <div key={entry.uid} className="flex items-center justify-between gap-3 py-3 text-xs">
              <div className="min-w-0">
                <p className="truncate font-mono text-zinc-200">{entry.uid}</p>
                {entry.note && <p className="text-zinc-500">{entry.note}</p>}
              </div>
              <button
                type="button"
                onClick={() => onRemoveAdmin(entry.uid)}
                className="text-red-400 hover:text-red-300 cursor-pointer"
              >
                {isAr ? 'إزالة' : 'Remove'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
