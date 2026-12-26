export const PREF_SFX_VOLUME_KEY = 'canyon_dash_pref_sfx_volume';
export const PREF_MUSIC_VOLUME_KEY = 'canyon_dash_pref_music_volume';
export const PREF_AMBIENT_VOLUME_KEY = 'canyon_dash_pref_ambient_volume';
export const DEFAULT_VOLUME = 1;
export const DEFAULT_AMBIENT_VOLUME = 0.7;

export type AmbientAudioProfile = 'breeze' | 'dust' | 'ash' | 'snow';

export interface AmbientMix {
  profile: AmbientAudioProfile;
  filterType: 'lowpass' | 'bandpass';
  frequency: number;
  q: number;
  gain: number;
}

export function computeAmbientMix(
  weatherKind: 'clear' | 'dust' | 'ash',
  weatherIntensity: number,
  terrainId: string
): AmbientMix {
  const intensity = clampVolume(weatherIntensity, 0);
  if (terrainId === 'christmas' || terrainId === 'glacier') {
    return {
      profile: 'snow',
      filterType: 'bandpass',
      frequency: 1050,
      q: 1.4,
      gain: 0.048,
    };
  }
  if (weatherKind === 'dust') {
    return {
      profile: 'dust',
      filterType: 'bandpass',
      frequency: 410 + intensity * 230,
      q: 1.1,
      gain: 0.032 + intensity * 0.075,
    };
  }
  if (weatherKind === 'ash') {
    return {
      profile: 'ash',
      filterType: 'lowpass',
      frequency: 280 + intensity * 160,
      q: 0.9,
      gain: 0.034 + intensity * 0.068,
    };
  }
  return {
    profile: 'breeze',
    filterType: 'lowpass',
    frequency: 420,
    q: 0.7,
    gain: 0.022,
  };
}

export function clampVolume(value: number, fallback = DEFAULT_VOLUME): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export function parseStoredVolume(raw: string | null, fallback = DEFAULT_VOLUME): number {
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return clampVolume(parsed, fallback);
}

export function formatVolumePercent(value: number): string {
  return `${Math.round(clampVolume(value, 0) * 100)}%`;
}

export function getEffectiveGain(channelVolume: number, muted: boolean): number {
  if (muted) return 0;
  return clampVolume(channelVolume, 0);
}

export function loadVolumePref(key: string, fallback = DEFAULT_VOLUME): number {
  if (typeof window === 'undefined') return fallback;
  try {
    return parseStoredVolume(window.localStorage.getItem(key), fallback);
  } catch {
    return fallback;
  }
}

export function saveVolumePref(key: string, value: number): void {
  if (typeof window === 'undefined') return;
  try {
    const safe = Math.round(clampVolume(value) * 100) / 100;
    window.localStorage.setItem(key, String(safe));
  } catch {
    // Ignore storage quota errors
  }
}
