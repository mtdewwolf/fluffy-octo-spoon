# Watch Party Platform

A real-time synchronized video watching platform where users can watch shows or movies together while chatting.

## Features

### 🎬 **Synchronized Video Playback**
- Real-time video synchronization across all users in a room
- Play/pause controls that sync instantly
- Seek/scrub functionality that updates for everyone
- Time progress tracking
- Support for both regular video files and YouTube videos

### 📚 **Media Library**
- Built-in library with sample movies and shows
- Search functionality to find content quickly
- Rich metadata display (title, description, thumbnail, category, year, rating)
- Multiple video sources supported
- Organized by categories (Animation, Sci-Fi, Documentary, etc.)

### 🎥 **YouTube Integration**
- Add any YouTube video by URL
- Automatic thumbnail extraction
- Full YouTube player controls
- Synchronized playback for YouTube videos
- Support for all YouTube URL formats

### 💬 **Real-time Chat**
- Instant text messaging while watching
- User identification with timestamps
- Persistent chat history within a session
- Auto-scrolling chat interface

### 👥 **Multi-User Support**
- Room-based system for multiple watch parties
- Live participant list showing who's watching
- User presence indicators
- Automatic cleanup when users leave

### 🎨 **Modern UI/UX**
- Responsive design for all devices
- Clean, intuitive interface using shadcn/ui components
- Dark/light theme support
- Mobile-friendly layout

## How to Use

### 1. **Join a Room**
   - Enter your username
   - Specify a room ID (or use the default "room-1")
   - Click "Join Room"

### 2. **Select Media**
   - Click "Media Library" to browse available content
   - Use the search bar to find specific movies/shows
   - Add YouTube videos by pasting URLs
   - Click "Select" to choose media for the room

### 3. **Watch Together**
   - Use the play/pause button to control video playback
   - Drag the progress bar to seek to specific times
   - All actions are synchronized with other users in the room
   - Media changes are instantly reflected for all participants

### 4. **Chat While Watching**
   - Type messages in the chat input
   - Press Enter or click Send to post
   - See real-time messages from other participants

### 5. **View Participants**
   - Check the participant list to see who's in the room
   - User count updates in real-time

## Media Library Content

The platform includes a variety of sample content:

### **Movies & Shows**
- **Big Buck Bunny** (2008) - Animated short film
- **Elephants Dream** (2006) - Surreal animation
- **Sintel** (2010) - Fantasy animation
- **Tears of Steel** (2012) - Science fiction
- **For Bigger Blazes/Escapes** (2010) - Short commercials
- **We Are Going On Bullrun** (2010) - Documentary

### **Categories**
- Animation
- Sci-Fi
- Documentary
- Commercial
- YouTube (user-added content)

### **YouTube Support**
- Paste any YouTube URL (youtube.com, youtu.be)
- Automatic video ID extraction
- Thumbnail preview
- Full playback synchronization

## YouTube URL Formats Supported

- `https://www.youtube.com/watch?v=VIDEO_ID`
- `https://youtu.be/VIDEO_ID`
- `https://www.youtube.com/embed/VIDEO_ID`
- Any YouTube URL with video parameters

## Technical Implementation

### Frontend
- **Next.js 15** with App Router
- **TypeScript** for type safety
- **Tailwind CSS** for styling
- **shadcn/ui** component library
- **Socket.IO Client** for real-time communication
- **YouTube IFrame API** for YouTube integration

### Backend
- **Socket.IO** for WebSocket connections
- **In-memory room management** for session persistence
- **Real-time event broadcasting** for synchronization
- **Media state management** across users

### Key Features
- **Video Synchronization**: When any user controls the video (play/pause/seek), it broadcasts to all users in the room
- **Media Synchronization**: When media is changed, all users see the new content immediately
- **Chat System**: Messages are instantly delivered to all participants
- **Room Management**: Users can join different rooms, each with isolated state
- **User Presence**: Real-time tracking of who's online in each room
- **Multi-Source Support**: Handles both direct video files and YouTube embeds

## Room Events

### Client → Server
- `join-room`: Join a watch party room
- `send-message`: Send a chat message
- `video-control`: Control video playback (play/pause/seek)
- `media-change`: Change the current media for the room

### Server → Client
- `message`: Receive chat messages
- `video-sync`: Sync video state across users
- `media-change`: Notify about media changes
- `users-update`: Update participant list
- `room-messages`: Initial chat history when joining

## Media Management

### Media Item Structure
```typescript
interface MediaItem {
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
```

### Adding Custom Media
- Add items to `sampleMediaLibrary` in `src/lib/media-library.ts`
- Use YouTube URL input for dynamic content
- Media changes are synchronized across all room participants

## Future Enhancements

- User authentication and profiles
- Video upload and hosting
- Multiple video sources (Vimeo, Dailymotion, etc.)
- Room moderation tools
- Persistent chat history
- Video quality controls
- Screen sharing capabilities
- Voice chat integration
- Watchlist and favorites
- Media recommendations
- Watch statistics and analytics