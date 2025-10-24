import { NextApiRequest, NextApiResponse } from 'next'
import { Server as ServerIO } from 'socket.io'
import { Server as NetServer } from 'http'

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
}

const rooms = new Map<string, Room>()

const SocketHandler = (req: NextApiRequest, res: NextApiResponse & { socket: any }) => {
  if (res.socket.server.io) {
    console.log('Socket is already running')
  } else {
    console.log('Socket is initializing')
    const httpServer: NetServer = res.socket.server as any
    const io = new ServerIO(httpServer, {
      path: '/api/socket/io',
      addTrailingSlash: false,
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    })

    res.socket.server.io = io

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
        
        console.log(`User ${username} joined room ${roomId}`)
      })

      socket.on('send-message', ({ roomId, message }: { roomId: string; message: Message }) => {
        const room = rooms.get(roomId)
        if (room) {
          room.messages.push(message)
          io.to(roomId).emit('message', message)
          console.log(`Message in room ${roomId}: ${message.username}: ${message.text}`)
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
  res.end()
}

export default SocketHandler