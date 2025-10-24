'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Play, Pause, RotateCcw, Users, Send, Film, Library, Youtube, Search, X } from 'lucide-react'
import { io, Socket } from 'socket.io-client'
import { MediaItem, sampleMediaLibrary, extractYouTubeVideoId, getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '@/lib/media-library'

interface Message {
  id: string
  username: string
  text: string
  timestamp: Date
}

interface User {
  id: string
  username: string
}

export default function WatchParty() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [username, setUsername] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [socket, setSocket] = useState<Socket | null>(null)
  const [roomId, setRoomId] = useState('room-1')
  const [isJoined, setIsJoined] = useState(false)
  const [currentMedia, setCurrentMedia] = useState<MediaItem | null>(null)
  const [showLibrary, setShowLibrary] = useState(false)
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Load YouTube IFrame API
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    const firstScriptTag = document.getElementsByTagName('script')[0]
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag)

    const socketInstance = io({
      path: '/api/socketio',
    })
    setSocket(socketInstance)

    socketInstance.on('connect', () => {
      console.log('Connected to server')
    })

    socketInstance.on('message', (message: Message) => {
      // Ensure timestamp is a Date object
      const processedMessage = {
        ...message,
        timestamp: new Date(message.timestamp)
      }
      setMessages(prev => [...prev, processedMessage])
    })

    socketInstance.on('video-sync', (data: { time: number; playing: boolean }) => {
      if (currentMedia?.type === 'youtube') {
        // Handle YouTube video sync
        if (iframeRef.current && iframeRef.current.contentWindow) {
          if (data.playing) {
            iframeRef.current.contentWindow.postMessage('{"event":"command","func":"playVideo","args":[]}', '*')
          } else {
            iframeRef.current.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":[]}', '*')
          }
          iframeRef.current.contentWindow.postMessage(`{"event":"command","func":"seekTo","args":[${data.time}, true]}`, '*')
        }
      } else if (videoRef.current) {
        videoRef.current.currentTime = data.time
        if (data.playing) {
          videoRef.current.play()
        } else {
          videoRef.current.pause()
        }
      }
    })

    socketInstance.on('media-change', (media: MediaItem) => {
      setCurrentMedia(media)
      setIsPlaying(false)
      setCurrentTime(0)
      setDuration(0)
      
      // Force reload video/iframe after a short delay
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.load()
        }
      }, 100)
    })

    socketInstance.on('users-update', (usersList: User[]) => {
      setUsers(usersList)
    })

    return () => {
      socketInstance.disconnect()
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    // Reset video state when media changes
    if (currentMedia) {
      setIsPlaying(false)
      setCurrentTime(0)
      setDuration(0)
      
      // Force reload after component update
      const timer = setTimeout(() => {
        if (videoRef.current && currentMedia.type !== 'youtube') {
          videoRef.current.load()
        }
      }, 50)
      
      return () => clearTimeout(timer)
    }
  }, [currentMedia])

  const handleJoinRoom = () => {
    if (username.trim() && socket) {
      socket.emit('join-room', { roomId, username })
      setIsJoined(true)
    }
  }

  const handleSelectMedia = (media: MediaItem) => {
    setCurrentMedia(media)
    setShowLibrary(false)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    
    // Force reload video/iframe
    if (videoRef.current) {
      videoRef.current.load()
    }
    
    socket?.emit('media-change', { roomId, media })
  }

  const handleAddYouTubeVideo = () => {
    const videoId = extractYouTubeVideoId(youtubeUrl)
    if (videoId) {
      const youtubeMedia: MediaItem = {
        id: videoId,
        title: `YouTube Video - ${videoId}`,
        description: `Added from URL: ${youtubeUrl}`,
        thumbnail: getYouTubeThumbnailUrl(videoId),
        duration: 0,
        type: 'youtube',
        source: getYouTubeEmbedUrl(videoId),
        category: 'YouTube'
      }
      handleSelectMedia(youtubeMedia)
      setYoutubeUrl('')
    }
  }

  const handlePlayPause = () => {
    if (currentMedia?.type === 'youtube') {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        if (isPlaying) {
          iframeRef.current.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":[]}', '*')
        } else {
          iframeRef.current.contentWindow.postMessage('{"event":"command","func":"playVideo","args":[]}', '*')
        }
      }
      setIsPlaying(!isPlaying)
    } else if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
    
    socket?.emit('video-control', {
      roomId,
      playing: !isPlaying,
      time: currentTime
    })
  }

  const handleSeek = (time: number) => {
    if (currentMedia?.type === 'youtube') {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(`{"event":"command","func":"seekTo","args":[${time}, true]}`, '*')
      }
    } else if (videoRef.current) {
      videoRef.current.currentTime = time
    }
    setCurrentTime(time)
    
    socket?.emit('video-control', {
      roomId,
      playing: isPlaying,
      time
    })
  }

  const handleSendMessage = () => {
    if (newMessage.trim() && socket) {
      const message: Message = {
        id: Date.now().toString(),
        username,
        text: newMessage,
        timestamp: new Date()
      }
      
      socket.emit('send-message', { roomId, message })
      setNewMessage('')
    }
  }

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatTimestamp = (timestamp: Date | string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString()
  }

  const filteredMedia = sampleMediaLibrary.filter(media =>
    media.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    media.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    media.category?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (!isJoined) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2 text-2xl">
              <Film className="w-8 h-8" />
              Watch Party
            </CardTitle>
            <p className="text-muted-foreground">Join a room to watch together</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Your Name</label>
              <Input
                placeholder="Enter your name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleJoinRoom()}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Room ID</label>
              <Input
                placeholder="room-1"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
              />
            </div>
            <Button 
              onClick={handleJoinRoom} 
              className="w-full"
              disabled={!username.trim()}
            >
              Join Room
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Film className="w-6 h-6" />
              <h1 className="text-xl font-bold">Watch Party</h1>
              <Badge variant="secondary">Room: {roomId}</Badge>
              {currentMedia && (
                <Badge variant="outline" className="max-w-xs truncate">
                  {currentMedia.title}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Dialog open={showLibrary} onOpenChange={setShowLibrary}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Library className="w-4 h-4 mr-2" />
                    Media Library
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh]">
                  <DialogHeader>
                    <DialogTitle>Media Library</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          placeholder="Search media..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="font-semibold">Add YouTube Video</h3>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Paste YouTube URL..."
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          className="flex-1"
                        />
                        <Button onClick={handleAddYouTubeVideo} disabled={!youtubeUrl.trim()}>
                          <Youtube className="w-4 h-4 mr-2" />
                          Add
                        </Button>
                      </div>
                    </div>

                    <ScrollArea className="h-96">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredMedia.map((media) => (
                          <Card key={media.id} className="cursor-pointer hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                              <div className="aspect-video bg-muted rounded-md mb-3 relative overflow-hidden">
                                <img
                                  src={media.thumbnail}
                                  alt={media.title}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.src = '/placeholder-video.png'
                                  }}
                                />
                                {media.type === 'youtube' && (
                                  <div className="absolute top-2 right-2">
                                    <Badge variant="secondary" className="text-xs">
                                      <Youtube className="w-3 h-3 mr-1" />
                                      YouTube
                                    </Badge>
                                  </div>
                                )}
                              </div>
                              <h3 className="font-semibold text-sm mb-1 line-clamp-1">{media.title}</h3>
                              <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{media.description}</p>
                              <div className="flex items-center justify-between">
                                <div className="flex gap-1">
                                  {media.category && (
                                    <Badge variant="outline" className="text-xs">{media.category}</Badge>
                                  )}
                                  {media.year && (
                                    <Badge variant="outline" className="text-xs">{media.year}</Badge>
                                  )}
                                </div>
                                <Button
                                  size="sm"
                                  onClick={() => handleSelectMedia(media)}
                                  className="text-xs"
                                >
                                  Select
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </DialogContent>
              </Dialog>
              
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span className="text-sm">{users.length} watching</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Section */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="p-6">
                {!currentMedia ? (
                  <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <Film className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">No Media Selected</h3>
                      <p className="text-muted-foreground mb-4">Choose a video from the media library to start watching together</p>
                      <Button onClick={() => setShowLibrary(true)}>
                        <Library className="w-4 h-4 mr-2" />
                        Browse Media Library
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="aspect-video bg-black rounded-lg mb-4 relative overflow-hidden">
                      {currentMedia.type === 'youtube' ? (
                        <iframe
                          key={currentMedia.id}
                          ref={iframeRef}
                          src={currentMedia.source}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          key={currentMedia.id}
                          ref={videoRef}
                          className="w-full h-full"
                          onTimeUpdate={handleTimeUpdate}
                          onLoadedMetadata={handleLoadedMetadata}
                          onPlay={() => setIsPlaying(true)}
                          onPause={() => setIsPlaying(false)}
                        >
                          <source src={currentMedia.source} type="video/mp4" />
                          Your browser does not support the video tag.
                        </video>
                      )}
                    </div>

                    {/* Media Info */}
                    <div className="mb-4">
                      <h2 className="text-xl font-semibold mb-2">{currentMedia.title}</h2>
                      <p className="text-muted-foreground text-sm mb-2">{currentMedia.description}</p>
                      <div className="flex gap-2">
                        {currentMedia.category && (
                          <Badge variant="outline">{currentMedia.category}</Badge>
                        )}
                        {currentMedia.year && (
                          <Badge variant="outline">{currentMedia.year}</Badge>
                        )}
                        {currentMedia.rating && (
                          <Badge variant="outline">{currentMedia.rating}</Badge>
                        )}
                        {currentMedia.type === 'youtube' && (
                          <Badge variant="secondary">
                            <Youtube className="w-3 h-3 mr-1" />
                            YouTube
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Video Controls */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <Button
                          onClick={handlePlayPause}
                          size="sm"
                          variant="outline"
                        >
                          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        </Button>
                        
                        <div className="flex-1">
                          <input
                            type="range"
                            min="0"
                            max={duration}
                            value={currentTime}
                            onChange={(e) => handleSeek(Number(e.target.value))}
                            className="w-full"
                          />
                          <div className="flex justify-between text-xs text-muted-foreground mt-1">
                            <span>{formatTime(currentTime)}</span>
                            <span>{formatTime(duration)}</span>
                          </div>
                        </div>

                        <Button
                          onClick={() => handleSeek(0)}
                          size="sm"
                          variant="outline"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Participants */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Participants ({users.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {users.map((user) => (
                    <Badge key={user.id} variant="secondary">
                      {user.username}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Chat Section */}
          <div className="lg:col-span-1">
            <Card className="h-[600px] flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg">Chat</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col p-0">
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <div key={message.id} className="space-y-1">
                        <div className="flex items-baseline gap-2">
                          <span className="font-semibold text-sm">{message.username}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatTimestamp(message.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm break-words">{message.text}</p>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
                
                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      className="flex-1"
                    />
                    <Button onClick={handleSendMessage} size="sm">
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}