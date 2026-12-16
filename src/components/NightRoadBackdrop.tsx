import React, { useState } from 'react';
import { BackdropTheme, BackgroundBlur } from '../types/site';

interface NightRoadBackdropProps {
  theme?: BackdropTheme;
  backgroundUrl?: string;
  backgroundBlur?: BackgroundBlur;
  accentColor?: string;
  contained?: boolean;
}

export const NightRoadBackdrop: React.FC<NightRoadBackdropProps> = ({
  theme = 'night_road',
  backgroundUrl = '',
  backgroundBlur = 'soft',
  accentColor = '#F97316',
  contained = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const positionClass = contained ? 'absolute inset-0' : 'fixed inset-0 -z-10';

  const blurClass: Record<BackgroundBlur, string> = {
    none: 'blur-none scale-100',
    soft: 'blur-[4px] scale-105',
    medium: 'blur-[10px] scale-105',
    heavy: 'blur-[20px] scale-110',
  };

  const gradients: Record<BackdropTheme, string> = {
    night_road:
      'radial-gradient(ellipse 90% 60% at 50% 85%, rgba(84, 54, 22, 0.52) 0%, rgba(28, 20, 12, 0.58) 45%, rgba(7, 6, 5, 0.98) 100%)',
    crimson_drift:
      'radial-gradient(ellipse 95% 65% at 50% 78%, rgba(120, 22, 22, 0.45) 0%, rgba(28, 10, 12, 0.65) 48%, rgba(6, 5, 7, 0.98) 100%)',
    amber_street:
      'radial-gradient(ellipse 90% 65% at 50% 80%, rgba(140, 74, 16, 0.46) 0%, rgba(30, 18, 8, 0.62) 48%, rgba(7, 6, 5, 0.98) 100%)',
    obsidian_mist:
      'radial-gradient(ellipse 90% 60% at 50% 70%, rgba(54, 62, 78, 0.34) 0%, rgba(16, 18, 24, 0.65) 50%, rgba(5, 6, 8, 0.99) 100%)',
  };

  const hasCustomBg = Boolean(backgroundUrl.trim()) && !imgFailed;

  return (
    <div aria-hidden="true" className={`${positionClass} overflow-hidden bg-[#080706]`}>
      {hasCustomBg ? (
        <>
          <img
            src={backgroundUrl.trim()}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover transition-all duration-300 ${blurClass[backgroundBlur]}`}
          />
          <div className="absolute inset-0 bg-black/55" />
        </>
      ) : (
        <>
          <div
            className="absolute inset-0 transition-all duration-500"
            style={{ background: gradients[theme] }}
          />
          {/* Streetlamp bokeh orbs */}
          <div
            className={`absolute -top-10 right-[10%] h-48 w-48 rounded-full blur-[60px] ${
              theme === 'obsidian_mist'
                ? 'bg-sky-200/10'
                : theme === 'crimson_drift'
                  ? 'bg-red-400/12'
                  : 'bg-amber-300/12'
            }`}
          />
          <div
            className={`absolute top-[18%] right-[4%] h-24 w-24 rounded-full blur-[32px] ${
              theme === 'obsidian_mist' ? 'bg-slate-200/15' : 'bg-amber-200/22'
            }`}
          />
          <div className="absolute top-[36%] right-[8%] h-16 w-16 rounded-full bg-amber-100/18 blur-[24px]" />

          {/* Blurred road floor */}
          <div
            className="absolute inset-x-0 bottom-0 h-[48%] blur-[16px]"
            style={{
              background:
                theme === 'crimson_drift'
                  ? 'linear-gradient(180deg, rgba(16,8,10,0) 0%, rgba(52,16,18,0.44) 55%, rgba(70,18,22,0.52) 100%)'
                  : theme === 'obsidian_mist'
                    ? 'linear-gradient(180deg, rgba(10,12,16,0) 0%, rgba(28,32,42,0.42) 55%, rgba(36,42,54,0.48) 100%)'
                    : 'linear-gradient(180deg, rgba(16,13,9,0) 0%, rgba(42,31,17,0.42) 55%, rgba(62,45,24,0.52) 100%)',
            }}
          />

          {/* Blurred car silhouette & taillights */}
          <div className="absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[540px] max-w-[92vw] h-[220px] opacity-80 blur-[18px]">
            <div className="mx-auto mt-6 h-32 w-[82%] rounded-[48px] bg-black/90" />
            <div className="absolute left-[14%] top-[44%] h-6 w-16 rounded-full bg-red-600/60 blur-[10px]" />
            <div className="absolute right-[16%] top-[46%] h-6 w-16 rounded-full bg-red-600/55 blur-[10px]" />
            <div className="absolute left-1/2 top-[56%] -translate-x-1/2 h-4 w-20 rounded bg-amber-100/15 blur-[8px]" />
          </div>
        </>
      )}

      {/* Dynamic Custom Accent Ambient Glow */}
      <div
        className="absolute left-1/2 top-[28%] h-64 w-80 -translate-x-1/2 rounded-full opacity-20 blur-[105px] transition-colors duration-300"
        style={{ backgroundColor: accentColor }}
      />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, transparent 20%, rgba(0, 0, 0, 0.65) 100%)',
        }}
      />
    </div>
  );
};
