import { useId } from 'react';
import { formatVolumePercent } from '../game/audioPrefs';
import { SoundIcon } from './GameIcons';

interface AudioSettingsPanelProps {
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
  ambientVolume: number;
  onToggleMute: () => void;
  onChangeSfxVolume: (value: number) => void;
  onChangeMusicVolume: (value: number) => void;
  onChangeAmbientVolume: (value: number) => void;
  compact?: boolean;
}

export function AudioSettingsPanel({
  muted,
  sfxVolume,
  musicVolume,
  ambientVolume,
  onToggleMute,
  onChangeSfxVolume,
  onChangeMusicVolume,
  onChangeAmbientVolume,
  compact = false,
}: AudioSettingsPanelProps) {
  const sfxId = useId();
  const musicId = useId();
  const ambientId = useId();

  const sfxPct = Math.round(sfxVolume * 100);
  const musicPct = Math.round(musicVolume * 100);
  const ambientPct = Math.round(ambientVolume * 100);

  return (
    <div className={`flex w-full flex-col ${compact ? 'gap-2.5' : 'gap-3'} text-left`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-sm font-bold text-[#2B1B14] sm:text-base">
          Audio Settings
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-pressed={muted}
          aria-label={muted ? 'Unmute all audio' : 'Mute all audio'}
          className={`font-display flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2B1B14] px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
            muted
              ? 'bg-[#E85D3F] text-[#FFF8EB]'
              : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
          }`}
        >
          <SoundIcon muted={muted} />
          <span>{muted ? 'Muted' : 'Sound On'}</span>
        </button>
      </div>

      {/* Sound Effects Slider */}
      <div className={`flex flex-col gap-0.5 transition-opacity ${muted ? 'opacity-60' : 'opacity-100'}`}>
        <div className="flex items-center justify-between text-xs font-extrabold text-[#2B1B14]">
          <label htmlFor={sfxId} className="cursor-pointer">
            Sound Effects
          </label>
          <span className="tabular-nums text-[#186A5E]">
            {formatVolumePercent(sfxVolume)}{muted ? ' · Muted' : ''}
          </span>
        </div>
        <div className="relative flex h-8 items-center">
          <div className="pointer-events-none absolute inset-x-0 h-3 overflow-hidden rounded-full border-2 border-[#2B1B14] bg-[#F2E3CC]">
            <div
              className="h-full bg-[#2A9D8F]"
              style={{ width: `${sfxPct}%` }}
            />
          </div>
          <input
            id={sfxId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={sfxPct}
            aria-label="Sound effects volume"
            aria-valuetext={`${sfxPct}%${muted ? ' (muted)' : ''}`}
            onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
            className="comic-slider relative z-10 h-9 border-0 bg-transparent"
          />
        </div>
      </div>

      {/* Music Slider */}
      <div className={`flex flex-col gap-0.5 transition-opacity ${muted ? 'opacity-60' : 'opacity-100'}`}>
        <div className="flex items-center justify-between text-xs font-extrabold text-[#2B1B14]">
          <label htmlFor={musicId} className="cursor-pointer">
            Music
          </label>
          <span className="tabular-nums text-[#9A5D0A]">
            {formatVolumePercent(musicVolume)}{muted ? ' · Muted' : ''}
          </span>
        </div>
        <div className="relative flex h-8 items-center">
          <div className="pointer-events-none absolute inset-x-0 h-3 overflow-hidden rounded-full border-2 border-[#2B1B14] bg-[#F2E3CC]">
            <div
              className="h-full bg-[#F4A236]"
              style={{ width: `${musicPct}%` }}
            />
          </div>
          <input
            id={musicId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={musicPct}
            aria-label="Music volume"
            aria-valuetext={`${musicPct}%${muted ? ' (muted)' : ''}`}
            onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
            className="comic-slider relative z-10 h-9 border-0 bg-transparent"
          />
        </div>
      </div>

      {/* Ambient Weather Slider */}
      <div className={`flex flex-col gap-0.5 transition-opacity ${muted ? 'opacity-60' : 'opacity-100'}`}>
        <div className="flex items-center justify-between text-xs font-extrabold text-[#2B1B14]">
          <label htmlFor={ambientId} className="cursor-pointer">
            Ambient Weather
          </label>
          <span className="tabular-nums text-[#2F5D7A]">
            {formatVolumePercent(ambientVolume)}{muted ? ' · Muted' : ''}
          </span>
        </div>
        <div className="relative flex h-8 items-center">
          <div className="pointer-events-none absolute inset-x-0 h-3 overflow-hidden rounded-full border-2 border-[#2B1B14] bg-[#F2E3CC]">
            <div
              className="h-full bg-[#4A7C9B]"
              style={{ width: `${ambientPct}%` }}
            />
          </div>
          <input
            id={ambientId}
            type="range"
            min={0}
            max={100}
            step={5}
            value={ambientPct}
            aria-label="Ambient weather volume"
            aria-valuetext={`${ambientPct}%${muted ? ' (muted)' : ''}`}
            onChange={(e) => onChangeAmbientVolume(Number(e.target.value) / 100)}
            className="comic-slider relative z-10 h-9 border-0 bg-transparent"
          />
        </div>
      </div>
    </div>
  );
}
