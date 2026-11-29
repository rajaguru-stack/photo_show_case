export interface PhotoMetadata {
  camera: string;
  lens: string;
  focalLength: string;
  aperture: string;
  shutterSpeed: string;
  iso: string;
  location: string;
  year: string;
}

export interface Photo {
  id: string;
  title: string;
  category: string;
  orientation?: 'landscape' | 'portrait' | 'square';
  timeMood?: 'golden-hour' | 'daylight' | 'dusk-night' | string;
  tags?: string[];
  filename: string;
  originalFilename: string;
  path: string;
  thumbPath: string;
  mobilePath?: string;
  width: number;
  height: number;
  aspectRatio: number;
  blurDataUrl?: string;
  dominantColor?: string;
  dateTaken?: string;
  timeTaken?: string;
  isHeroFeatured?: boolean;
  metadata?: PhotoMetadata;
}

export interface PhotosManifest {
  photographer: string;
  brand: string;
  instagram: string;
  contactEmail: string;
  generatedAt: string;
  totalPhotos: number;
  totalHeroes?: number;
  categories: string[];
  heroes?: Photo[];
  heroPhotos?: Photo[];
  photos: Photo[];
}
