export interface PexelsPreset {
  label: string;
  url: string;
}

export const PEXELS_CATEGORY_IMAGES: Record<string, string> = {
  Music:
    'https://images.pexels.com/photos/1763075/pexels-photo-1763075.jpeg?auto=compress&cs=tinysrgb&w=1400',
  'Conference & Training':
    'https://images.pexels.com/photos/2774556/pexels-photo-2774556.jpeg?auto=compress&cs=tinysrgb&w=1400',
  Festival:
    'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?auto=compress&cs=tinysrgb&w=1400',
  'Business & Networking':
    'https://images.pexels.com/photos/1181406/pexels-photo-1181406.jpeg?auto=compress&cs=tinysrgb&w=1400',
  'Sports & Fitness':
    'https://images.pexels.com/photos/46798/the-ball-stadion-football-the-pitch-46798.jpeg?auto=compress&cs=tinysrgb&w=1400',
  'Theatre & Comedy':
    'https://images.pexels.com/photos/713149/pexels-photo-713149.jpeg?auto=compress&cs=tinysrgb&w=1400',
};

export const DEFAULT_PEXELS_EVENT_IMAGE =
  'https://images.pexels.com/photos/2263436/pexels-photo-2263436.jpeg?auto=compress&cs=tinysrgb&w=1400';

export const PEXELS_PRESETS: PexelsPreset[] = [
  { label: 'Concert Stage', url: PEXELS_CATEGORY_IMAGES.Music },
  { label: 'Tech Summit', url: PEXELS_CATEGORY_IMAGES['Conference & Training'] },
  { label: 'Live Festival', url: PEXELS_CATEGORY_IMAGES.Festival },
  { label: 'Business Forum', url: PEXELS_CATEGORY_IMAGES['Business & Networking'] },
  { label: 'Stadium Arena', url: PEXELS_CATEGORY_IMAGES['Sports & Fitness'] },
  { label: 'Theatre Spotlight', url: PEXELS_CATEGORY_IMAGES['Theatre & Comedy'] },
];

export function resolveEventBannerUrl(bannerUrl?: string, category?: string): string {
  if (bannerUrl && bannerUrl.trim().length > 0) {
    return bannerUrl.trim();
  }
  if (category && PEXELS_CATEGORY_IMAGES[category]) {
    return PEXELS_CATEGORY_IMAGES[category];
  }
  return DEFAULT_PEXELS_EVENT_IMAGE;
}
