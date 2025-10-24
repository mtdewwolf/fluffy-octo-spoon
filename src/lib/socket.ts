import { Server as NetServer } from 'http'
import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'

export const config = {
  api: {
    bodyParser: false,
  },
}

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

interface Room {
  id: string
  users: User[]
  messages: Message[]
  videoState: {
    time: number
    playing: boolean
  }
  currentMedia?: {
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
}

const rooms = new Map<string, Room>()

export const setupSocket = (io: ServerIO) => {
  io.on('connection', (socket) => {
      console.log('Client connected:', socket.id)

      socket.on('join-room', ({ roomId, username }: { roomId: string; username: string }) => {
        socket.join(roomId)
        
        // Initialize room if it doesn't exist
        if (!rooms.has(roomId)) {
          rooms.set(roomId, {
            id: roomId,
            users: [],
            messages: [],
            videoState: {
              time: 0,
              playing: false
            }
          })
        }

        const room = rooms.get(roomId)!
        
        // Add user to room
        const user: User = {
          id: socket.id,
          username
        }
        
        room.users.push(user)
        
        // Notify room about new user
        io.to(roomId).emit('users-update', room.users)
        
        // Send current room state to new user
        socket.emit('room-messages', room.messages)
        socket.emit('video-sync', room.videoState)
        if (room.currentMedia) {
          socket.emit('media-change', room.currentMedia)
        }
        
        console.log(`User ${username} joined room ${roomId}`)
      })

      socket.on('send-message', ({ roomId, message }: { roomId: string; message: Message }) => {
        const room = rooms.get(roomId)
        if (room) {
          // Ensure timestamp is a Date object and properly serialized
          const processedMessage = {
            ...message,
            timestamp: new Date(message.timestamp)
          }
          room.messages.push(processedMessage)
          io.to(roomId).emit('message', processedMessage)
          console.log(`Message in room ${roomId}: ${message.username}: ${message.text}`)
        }
      })

      socket.on('media-change', ({ roomId, media }: { roomId: string; media: any }) => {
        const room = rooms.get(roomId)
        if (room) {
          room.currentMedia = media
          room.videoState = { time: 0, playing: false }
          io.to(roomId).emit('media-change', media)
          io.to(roomId).emit('video-sync', { time: 0, playing: false })
          console.log(`Media changed in room ${roomId}: ${media.title}`)
        }
      })

      socket.on('video-control', ({ roomId, playing, time }: { roomId: string; playing: boolean; time: number }) => {
        const room = rooms.get(roomId)
        if (room) {
          room.videoState = { time, playing }
          socket.to(roomId).emit('video-sync', { time, playing })
          console.log(`Video sync in room ${roomId}: playing=${playing}, time=${time}`)
        }
      })

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id)
        
        // Remove user from all rooms
        rooms.forEach((room, roomId) => {
          const userIndex = room.users.findIndex(user => user.id === socket.id)
          if (userIndex !== -1) {
            const disconnectedUser = room.users[userIndex]
            room.users.splice(userIndex, 1)
            
            // Notify room about user leaving
            io.to(roomId).emit('users-update', room.users)
            console.log(`User ${disconnectedUser.username} left room ${roomId}`)
            
            // Clean up empty rooms
            if (room.users.length === 0) {
              rooms.delete(roomId)
              console.log(`Room ${roomId} deleted (empty)`)
            }
          }
        })
      })
    })
}