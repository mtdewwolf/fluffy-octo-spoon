export interface MediaItem {
  id: string
  title: string
  description: string
  thumbnail: string
  duration: number
  type: 'movie' | 'show' | 'youtube'
  source: string
  category?: string
  year?: number
  rating?: string
}

export const sampleMediaLibrary: MediaItem[] = [
  {
    id: 'big-buck-bunny',
    title: 'Big Buck Bunny',
    description: 'A computer-animated short film about a giant rabbit who gets revenge on three rodents.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/BigBuckBunny.jpg',
    duration: 596,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    category: 'Animation',
    year: 2008,
    rating: 'G'
  },
  {
    id: 'elephant-dream',
    title: 'Elephants Dream',
    description: 'Two characters, Emo and Proog, explore a strange and surreal machine world.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
    duration: 654,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    category: 'Animation',
    year: 2006,
    rating: 'PG'
  },
  {
    id: 'for-bigger-blazes',
    title: 'For Bigger Blazes',
    description: 'A Google Chrome commercial showcasing the browser\'s capabilities.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg',
    duration: 15,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    category: 'Commercial',
    year: 2010,
    rating: 'G'
  },
  {
    id: 'for-bigger-escapes',
    title: 'For Bigger Escapes',
    description: 'Another Google Chrome commercial demonstrating web browsing.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerEscapes.jpg',
    duration: 15,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    category: 'Commercial',
    year: 2010,
    rating: 'G'
  },
  {
    id: 'sintel',
    title: 'Sintel',
    description: 'A young girl named Sintel searches for her pet dragon, Scales.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/Sintel.jpg',
    duration: 888,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    category: 'Animation',
    year: 2010,
    rating: 'PG'
  },
  {
    id: 'tears-of-steel',
    title: 'Tears of Steel',
    description: 'A science fiction film about a group of soldiers in a post-apocalyptic world.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/TearsOfSteel.jpg',
    duration: 734,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    category: 'Sci-Fi',
    year: 2012,
    rating: 'PG-13'
  },
  {
    id: 'we-are-going-on-bullrun',
    title: 'We Are Going On Bullrun',
    description: 'A documentary-style film about a cross-country road race.',
    thumbnail: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/WeAreGoingOnBullrun.jpg',
    duration: 147,
    type: 'movie',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    category: 'Documentary',
    year: 2010,
    rating: 'PG'
  }
]

export function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/,
    /youtu\.be\/([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) {
      return match[1]
    }
  }

  return null
}

export function getYouTubeEmbedUrl(videoId: string): string {
  if (typeof window !== 'undefined') {
    return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=${window.location.origin}`
  }
  return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&origin=http://localhost:3000`
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
}