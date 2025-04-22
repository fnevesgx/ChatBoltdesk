import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  insertMessageSchema, 
  insertUserSchema, 
  insertTagSchema,
  insertContactTagSchema
} from "@shared/schema";
import { transcribeAudio } from "./openai";
import fs from "fs";
import multer from "multer";
import path from "path";
import { log } from "./vite";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Configure multer for file uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    },
  });
  
  // We'll implement a polling mechanism for real-time updates
  // instead of WebSockets to avoid conflicts with Vite

  // API routes
  app.get('/api/users/:id', async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't return password in API response
    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  });

  app.get('/api/users', async (req, res) => {
    const username = req.query.username as string;
    if (username) {
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const { password, ...userWithoutPassword } = user;
      return res.json(userWithoutPassword);
    }

    res.status(400).json({ message: 'Username parameter is required' });
  });

  app.post('/api/users', async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const newUser = await storage.createUser(userData);
      
      // Don't return password in API response
      const { password, ...userWithoutPassword } = newUser;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid user data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating user' });
    }
  });

  app.get('/api/users/:id/contacts', async (req, res) => {
    const userId = parseInt(req.params.id);
    if (isNaN(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    const contacts = await storage.getContacts(userId);
    
    // Enrich contacts with additional info like unread counts
    const enrichedContacts = await Promise.all(contacts.map(async (contact) => {
      const contactRelation = await storage.getContact(userId, contact.id);
      return {
        ...contact,
        unreadCount: contactRelation?.unreadCount || 0,
        isGroup: contactRelation?.isGroup || false
      };
    }));
    
    res.json(enrichedContacts);
  });

  app.get('/api/messages', async (req, res) => {
    const senderId = parseInt(req.query.senderId as string);
    const receiverId = parseInt(req.query.receiverId as string);
    
    if (isNaN(senderId) || isNaN(receiverId)) {
      return res.status(400).json({ message: 'Invalid sender or receiver ID' });
    }

    const messages = await storage.getMessages(senderId, receiverId);
    res.json(messages);
  });

  app.post('/api/messages', async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const newMessage = await storage.createMessage(messageData);
      
      // Update contact's last message and unread count
      const contact = await storage.getContact(messageData.receiverId, messageData.senderId);
      if (contact) {
        await storage.updateUnreadCount(
          messageData.receiverId, 
          messageData.senderId,
          (contact.unreadCount || 0) + 1
        );
      }

      // If this message contains media, add it to shared media
      if (messageData.mediaUrl && (messageData.mediaType === 'image' || messageData.mediaType === 'file')) {
        await storage.createSharedMedia({
          messageId: newMessage.id,
          mediaUrl: messageData.mediaUrl,
          mediaType: messageData.mediaType,
          timestamp: messageData.timestamp || new Date()
        });
      }
      
      // We'll implement a different approach for real-time updates
      
      res.status(201).json(newMessage);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid message data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating message' });
    }
  });

  app.patch('/api/messages/:id/read', async (req, res) => {
    const messageId = parseInt(req.params.id);
    if (isNaN(messageId)) {
      return res.status(400).json({ message: 'Invalid message ID' });
    }

    const updatedMessage = await storage.markMessageAsRead(messageId);
    if (!updatedMessage) {
      return res.status(404).json({ message: 'Message not found' });
    }

    // You might also want to update unread counts for the contact

    res.json(updatedMessage);
  });
  
  // Audio transcription route
  app.post('/api/messages/:id/transcribe', upload.single('audio'), async (req, res) => {
    try {
      const messageId = parseInt(req.params.id);
      if (isNaN(messageId)) {
        return res.status(400).json({ message: 'Invalid message ID' });
      }
      
      const message = await storage.getMessageById(messageId);
      if (!message) {
        return res.status(404).json({ message: 'Message not found' });
      }
      
      if (!req.file) {
        return res.status(400).json({ message: 'No audio file provided' });
      }
      
      // Create a temporary file
      const tempFilePath = path.join(__dirname, '..', 'temp', `${Date.now()}.webm`);
      const dir = path.dirname(tempFilePath);
      
      // Ensure temp directory exists
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Write buffer to temp file
      fs.writeFileSync(tempFilePath, req.file.buffer);
      
      try {
        // Transcribe the audio file
        log(`Transcribing audio file for message ${messageId}...`, 'routes');
        const transcription = await transcribeAudio(req.file.buffer, tempFilePath);
        
        // Update the message with the transcription
        const updatedMessage = await storage.updateMessageTranscription(messageId, transcription);
        
        // Clean up the temp file
        fs.unlinkSync(tempFilePath);
        
        res.json({ 
          success: true, 
          message: updatedMessage 
        });
      } catch (error) {
        // Clean up the temp file if it exists
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
        
        console.error('Transcription error:', error);
        res.status(500).json({ 
          success: false, 
          message: 'Error transcribing audio',
          error: error.message 
        });
      }
    } catch (error) {
      console.error('Route error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Server error',
        error: error.message 
      });
    }
  });

  app.get('/api/users/:userId/contacts/:contactId/media', async (req, res) => {
    const userId = parseInt(req.params.userId);
    const contactId = parseInt(req.params.contactId);
    
    if (isNaN(userId) || isNaN(contactId)) {
      return res.status(400).json({ message: 'Invalid user or contact ID' });
    }

    const media = await storage.getSharedMedia(userId, contactId);
    res.json(media);
  });
  
  // Tag routes
  app.get('/api/users/:userId/tags', async (req, res) => {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    
    const tags = await storage.getTags(userId);
    res.json(tags);
  });
  
  app.post('/api/users/:userId/tags', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: 'Invalid user ID' });
      }
      
      const tagData = insertTagSchema.parse({
        ...req.body,
        userId,
        createdAt: new Date()
      });
      
      const newTag = await storage.createTag(tagData);
      res.status(201).json(newTag);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: 'Invalid tag data', errors: error.errors });
      }
      res.status(500).json({ message: 'Error creating tag' });
    }
  });
  
  app.get('/api/contacts/:contactId/tags', async (req, res) => {
    const contactId = parseInt(req.params.contactId);
    if (isNaN(contactId)) {
      return res.status(400).json({ message: 'Invalid contact ID' });
    }
    
    const tags = await storage.getContactTags(contactId);
    res.json(tags);
  });
  
  app.post('/api/contacts/:contactId/tags/:tagId', async (req, res) => {
    try {
      const contactId = parseInt(req.params.contactId);
      const tagId = parseInt(req.params.tagId);
      
      if (isNaN(contactId) || isNaN(tagId)) {
        return res.status(400).json({ message: 'Invalid contact or tag ID' });
      }
      
      const tag = await storage.getTag(tagId);
      if (!tag) {
        return res.status(404).json({ message: 'Tag not found' });
      }
      
      const contactTag = await storage.addTagToContact(contactId, tagId);
      res.status(201).json(contactTag);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Error adding tag to contact' });
    }
  });
  
  app.delete('/api/contacts/:contactId/tags/:tagId', async (req, res) => {
    const contactId = parseInt(req.params.contactId);
    const tagId = parseInt(req.params.tagId);
    
    if (isNaN(contactId) || isNaN(tagId)) {
      return res.status(400).json({ message: 'Invalid contact or tag ID' });
    }
    
    const removed = await storage.removeTagFromContact(contactId, tagId);
    if (!removed) {
      return res.status(404).json({ message: 'Tag not associated with contact' });
    }
    
    res.status(204).end();
  });

  // Authentication routes (simplified for demo)
  app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    
    const user = await storage.getUserByUsername(username);
    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const { password: _, ...userWithoutPassword } = user;
    res.json({ 
      message: 'Login successful',
      user: userWithoutPassword
    });
  });

  return httpServer;
}
