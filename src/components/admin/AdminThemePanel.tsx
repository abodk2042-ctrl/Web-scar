import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BackdropTheme,
  BackgroundBlur,
  CardRadius,
  CardStyle,
  DEFAULT_SITE_CONFIG,
  FIELD_LIMITS,
  GlowIntensity,
  IconStyle,
  SiteConfigData,
} from '../../types/site';

interface AdminThemePanelProps {
  lang: 'ar' | 'en';
  draftConfig: SiteConfigData;
  onChange: React.Dispatch<React.SetStateAction<SiteConfigData>>;
}

const ACCENT_SWATCHES = [
  '#F97316', // SCAR7 Orange
  '#EF4444', // Crimson
  '#A855F7', // Royal Purple
  '#3B82F6', // Electric Blue
  '#10B981', // Emerald
  '#EC4899', // Neon Rose
  '#EAB308', // Amber Gold
  '#FFFFFF', // Pure White
];

export const AdminThemePanel: React.FC<AdminThemePanelProps> = ({
  lang,
  draftConfig,
  onChange,
}) => {
  const isAr = lang === 'ar';

  return (
    <div className="space-y-6">
      {/* Accent Color & Glow */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-white">
            {isAr ? 'اللون الرئيسي والتوهج' : 'Accent Color & Glow'}
          </h3>
          <p className="mt-1 text-xs text-zinc-400">
            {isAr
              ? 'يؤثر على توهج الاسم، أيقونة الموقع، الإطار النيون، والشارة.'
              : 'Controls title glow, pin icon, neon borders, and custom emblem.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {ACCENT_SWATCHES.map((hex) => {
            const active = draftConfig.accentColor.toUpperCase() === hex.toUpperCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() => onChange((prev) => ({ ...prev, accentColor: hex }))}
                aria-label={`Select color ${hex}`}
                className={`h-9 w-9 rounded-xl border transition-transform hover:scale-105 cursor-pointer ${
                  active ? 'border-white ring-2 ring-white/40 scale-105' : 'border-zinc-700'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}

          <label className="inline-flex min-h-[36px] items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs text-zinc-300 cursor-pointer">
            <input
              type="color"
              value={
                FIELD_LIMITS.hexColorPattern.test(draftConfig.accentColor)
                  ? draftConfig.accentColor
                  : '#F97316'
              }
              onChange={(e) =>
                onChange((prev) => ({ ...prev, accentColor: e.target.value.toUpperCase() }))
              }
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span dir="ltr" className="font-mono text-xs text-white">
              {draftConfig.accentColor.toUpperCase()}
            </span>
          </label>
        </div>

        <div className="border-t border-zinc-800/80 pt-5">
          <label className="mb-3 block text-sm font-semibold text-white">
            {isAr ? 'قوة التوهج الأبيض' : 'White Glow Intensity'}
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(['subtle', 'medium', 'high'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, glowIntensity: g as GlowIntensity }))
                }
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium capitalize transition-colors cursor-pointer ${
                  draftConfig.glowIntensity === g
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Card Surface, Radius & Social Icon Style */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-5">
        <div>
          <label className="mb-3 block text-sm font-semibold text-white">
            {isAr ? 'شكل البطاقات (ديسكورد واليوتيوب)' : 'Card Surface Style'}
          </label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                { key: 'glass', ar: 'زجاجي شفاف', en: 'Glass' },
                { key: 'solid', ar: 'داكن صلب', en: 'Solid' },
                { key: 'outline', ar: 'إطار خفيف', en: 'Outline' },
                { key: 'neon', ar: 'توهج نيون', en: 'Neon' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, cardStyle: opt.key as CardStyle }))
                }
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  draftConfig.cardStyle === opt.key
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-5">
          <label className="mb-3 block text-sm font-semibold text-white">
            {isAr ? 'استدارة الحواف' : 'Card Corner Radius'}
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { key: 'sharp', ar: 'حاد', en: 'Sharp' },
                { key: 'smooth', ar: 'ناعم (افتراضي)', en: 'Smooth' },
                { key: 'pill', ar: 'دائري', en: 'Rounded' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, cardRadius: opt.key as CardRadius }))
                }
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  draftConfig.cardRadius === opt.key
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-5">
          <label className="mb-3 block text-sm font-semibold text-white">
            {isAr ? 'نمط عرض أيقونات الروابط' : 'Social Icon Display Style'}
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { key: 'glow', ar: 'متوهجة (guns.lol)', en: 'Glowing' },
                { key: 'boxed', ar: 'داخل مربعات', en: 'Boxed' },
                { key: 'labeled', ar: 'أيقونة + اسم', en: 'With Labels' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, iconStyle: opt.key as IconStyle }))
                }
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  draftConfig.iconStyle === opt.key
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {isAr ? opt.ar : opt.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Backdrop Theme, Custom Wallpaper & Audio */}
      <div className="rounded-2xl border border-zinc-800 bg-[#111114] p-6 space-y-5">
        <div>
          <label className="mb-3 block text-sm font-semibold text-white">
            {isAr ? 'خلفية الموقع الليلية' : 'Night Backdrop Style'}
          </label>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { key: 'night_road', label: 'Night Road (Default)' },
                { key: 'crimson_drift', label: 'Crimson Drift' },
                { key: 'amber_street', label: 'Amber Street' },
                { key: 'obsidian_mist', label: 'Obsidian Mist' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    backdropTheme: opt.key as BackdropTheme,
                  }))
                }
                className={`min-h-[46px] rounded-xl border px-4 py-2.5 text-start text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  draftConfig.backdropTheme === opt.key
                    ? 'border-orange-500 bg-orange-500/15 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-5 space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs text-zinc-300">
                {isAr
                  ? 'رابط صورة خلفية مخصصة (اختياري https://...)'
                  : 'Custom Background Image URL (optional https://...)'}
              </label>
              {draftConfig.backgroundUrl && (
                <button
                  type="button"
                  onClick={() => onChange((prev) => ({ ...prev, backgroundUrl: '' }))}
                  className="inline-flex items-center gap-1 text-xs text-orange-400 hover:text-orange-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>{isAr ? 'إزالة الخلفية' : 'Clear'}</span>
                </button>
              )}
            </div>
            <input
              type="url"
              dir="ltr"
              maxLength={FIELD_LIMITS.backgroundUrlMax}
              value={draftConfig.backgroundUrl}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, backgroundUrl: e.target.value }))
              }
              placeholder="https://images.unsplash.com/..."
              className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs text-zinc-300">
              {isAr ? 'درجة ضبابية الخلفية (Blur)' : 'Background Blur Level'}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['none', 'soft', 'medium', 'heavy'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, backgroundBlur: b as BackgroundBlur }))
                  }
                  className={`min-h-[38px] rounded-lg border px-2 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    draftConfig.backgroundBlur === b
                      ? 'border-orange-500 bg-orange-500/15 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-zinc-300">
              {isAr
                ? 'رابط صوت/موسيقى في الخلفية (اختياري mp3 https://...)'
                : 'Optional Background Audio URL (https://...mp3)'}
            </label>
            <input
              type="url"
              dir="ltr"
              maxLength={FIELD_LIMITS.audioUrlMax}
              value={draftConfig.audioUrl}
              onChange={(e) => onChange((prev) => ({ ...prev, audioUrl: e.target.value }))}
              placeholder="https://..."
              className="min-h-[42px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-white placeholder:text-zinc-600 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="border-t border-zinc-800/80 pt-4">
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                backdropTheme: DEFAULT_SITE_CONFIG.backdropTheme,
                backgroundUrl: '',
                backgroundBlur: DEFAULT_SITE_CONFIG.backgroundBlur,
                accentColor: DEFAULT_SITE_CONFIG.accentColor,
                cardStyle: DEFAULT_SITE_CONFIG.cardStyle,
                cardRadius: DEFAULT_SITE_CONFIG.cardRadius,
                iconStyle: DEFAULT_SITE_CONFIG.iconStyle,
                glowIntensity: DEFAULT_SITE_CONFIG.glowIntensity,
                avatarShape: DEFAULT_SITE_CONFIG.avatarShape,
              }))
            }
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-orange-400 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isAr ? 'استعادة مظهر guns.lol الافتراضي' : 'Reset to default guns.lol look'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
