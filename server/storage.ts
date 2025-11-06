import { 
  users, type User, type InsertUser,
  contacts, type Contact, type InsertContact,
  messages, type Message, type InsertMessage,
  sharedMedia, type SharedMedia, type InsertSharedMedia,
  tags, type Tag, type InsertTag,
  contactTags, type ContactTag, type InsertContactTag,
  departamentos, type Departamento, type InsertDepartamento
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByRubotUserId(rubotUserId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, userData: Partial<User>): Promise<User | undefined>;
  
  // Contact operations
  getContacts(userId: number): Promise<User[]>;
  getContact(userId: number, contactId: number): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  updateUnreadCount(userId: number, contactId: number, count: number): Promise<Contact | undefined>;
  
  // Message operations
  getMessages(senderId: number, receiverId: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  getMessageById(id: number): Promise<Message | undefined>;
  markMessageAsRead(id: number): Promise<Message | undefined>;
  updateMessageTranscription(id: number, transcription: string): Promise<Message | undefined>;
  
  // Shared media operations
  getSharedMedia(userId: number, contactId: number): Promise<SharedMedia[]>;
  createSharedMedia(media: InsertSharedMedia): Promise<SharedMedia>;
  
  // Tag operations
  getTags(userId: number): Promise<Tag[]>;
  getTag(id: number): Promise<Tag | undefined>;
  createTag(tag: InsertTag): Promise<Tag>;
  
  // Contact-Tag operations
  getContactTags(contactId: number): Promise<Tag[]>;
  addTagToContact(contactId: number, tagId: number): Promise<ContactTag>;
  removeTagFromContact(contactId: number, tagId: number): Promise<boolean>;
  
  // Departamento operations
  getDepartamentos(page?: number, limit?: number, search?: string): Promise<{data: Departamento[], total: number}>;
  getDepartamento(codigo: number): Promise<Departamento | undefined>;
  createDepartamento(departamento: InsertDepartamento): Promise<Departamento>;
  updateDepartamento(codigo: number, departamentoData: Partial<Departamento>): Promise<Departamento | undefined>;
  deleteDepartamento(codigo: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private usersByRubotId: Map<string, User>; // Index by rubotUserId
  private contacts: Map<number, Contact>;
  private messages: Map<number, Message>;
  private sharedMedia: Map<number, SharedMedia>;
  private tags: Map<number, Tag>;
  private contactTags: Map<number, ContactTag>;
  private departamentos: Map<number, Departamento>;
  
  currentUserId: number;
  currentContactId: number;
  currentMessageId: number;
  currentSharedMediaId: number;
  currentTagId: number;
  currentContactTagId: number;
  currentDepartamentoCodigo: number;

  constructor() {
    this.users = new Map();
    this.usersByRubotId = new Map();
    this.contacts = new Map();
    this.messages = new Map();
    this.sharedMedia = new Map();
    this.tags = new Map();
    this.contactTags = new Map();
    this.departamentos = new Map();
    
    this.currentUserId = 1;
    this.currentContactId = 1;
    this.currentMessageId = 1;
    this.currentSharedMediaId = 1;
    this.currentTagId = 1;
    this.currentContactTagId = 1;
    this.currentDepartamentoCodigo = 1;
    
    // Initialize with some mock users
    this.initMockDepartamentos();
    // Inicializar dados assíncronos sem bloquear o construtor
    this.initializeMockData().catch(console.error);
  }
  
  // Método para inicializar alguns departamentos para testes
  private initMockDepartamentos() {
    const departamentos: InsertDepartamento[] = [
      { nome: "Comercial", ativo: true },
      { nome: "Financeiro", ativo: true },
      { nome: "Recursos Humanos", ativo: true },
      { nome: "Tecnologia da Informação", ativo: true },
      { nome: "Marketing", ativo: false }
    ];
    
    // Criar cada departamento mock
    for (const dept of departamentos) {
      const codigo = this.currentDepartamentoCodigo++;
      const now = new Date();
      const newDepartamento: Departamento = {
        codigo,
        nome: dept.nome,
        ativo: dept.ativo ?? true,
        createdAt: now,
        updatedAt: now
      };
      this.departamentos.set(codigo, newDepartamento);
    }
  }

  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserByRubotUserId(rubotUserId: string): Promise<User | undefined> {
    return this.usersByRubotId.get(rubotUserId);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    
    // Ensure nullable fields have correct null values
    const user: User = { 
      id,
      rubotUserId: insertUser.rubotUserId ?? null,
      username: insertUser.username,
      password: insertUser.password,
      fullName: insertUser.fullName ?? null,
      nickname: insertUser.nickname ?? null,
      avatar: insertUser.avatar ?? null,
      status: insertUser.status ?? null,
      phone: insertUser.phone ?? null,
      countryCode: insertUser.countryCode ?? null,
      email: insertUser.email ?? null,
      company: insertUser.company ?? null,
      location: insertUser.location ?? null,
      source: insertUser.source ?? null,
      enableAudioTranscription: insertUser.enableAudioTranscription ?? null,
      clientSettings: insertUser.clientSettings ?? {},
      metadata: insertUser.metadata ?? null
    };
    
    this.users.set(id, user);
    
    // Also index by rubotUserId if available
    if (user.rubotUserId) {
      this.usersByRubotId.set(user.rubotUserId, user);
    }
    
    return user;
  }
  
  async updateUser(id: number, userData: Partial<User>): Promise<User | undefined> {
    const existingUser = this.users.get(id);
    if (!existingUser) {
      return undefined;
    }
    
    // If rubotUserId is being updated, remove old index
    if (userData.rubotUserId && existingUser.rubotUserId && userData.rubotUserId !== existingUser.rubotUserId) {
      this.usersByRubotId.delete(existingUser.rubotUserId);
    }
    
    // Merge with existing user data
    const updatedUser = {
      ...existingUser,
      ...userData,
      id, // Ensure ID cannot be changed
    };
    
    this.users.set(id, updatedUser);
    
    // Update rubotUserId index if present
    if (updatedUser.rubotUserId) {
      this.usersByRubotId.set(updatedUser.rubotUserId, updatedUser);
    }
    
    return updatedUser;
  }

  // Contact operations
  async getContacts(userId: number): Promise<User[]> {
    const userContacts = Array.from(this.contacts.values())
      .filter(contact => contact.userId === userId);
    
    const contactUsers: User[] = [];
    for (const contact of userContacts) {
      const user = await this.getUser(contact.contactId);
      if (user) {
        contactUsers.push(user);
      }
    }
    
    return contactUsers;
  }

  async getContact(userId: number, contactId: number): Promise<Contact | undefined> {
    return Array.from(this.contacts.values()).find(
      contact => contact.userId === userId && contact.contactId === contactId
    );
  }

  async createContact(insertContact: InsertContact): Promise<Contact> {
    const id = this.currentContactId++;
    // Generate ticket number if not provided
    const ticketNumber = insertContact.ticketNumber || `AT-${100000 + id}`;
    
    // Ensure nullable fields have correct null values
    const contact: Contact = { 
      id,
      userId: insertContact.userId,
      contactId: insertContact.contactId,
      isGroup: insertContact.isGroup ?? null,
      unreadCount: insertContact.unreadCount ?? null,
      lastMessageId: insertContact.lastMessageId ?? null,
      ticketNumber: ticketNumber ?? null
    };
    
    this.contacts.set(id, contact);
    return contact;
  }

  async updateUnreadCount(userId: number, contactId: number, count: number): Promise<Contact | undefined> {
    const contact = await this.getContact(userId, contactId);
    if (contact) {
      const updatedContact = { ...contact, unreadCount: count };
      this.contacts.set(contact.id, updatedContact);
      return updatedContact;
    }
    return undefined;
  }

  // Message operations
  async getMessages(senderId: number, receiverId: number): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => 
        (message.senderId === senderId && message.receiverId === receiverId) ||
        (message.senderId === receiverId && message.receiverId === senderId)
      )
      .sort((a, b) => {
        const aTime = a.timestamp?.getTime() || 0;
        const bTime = b.timestamp?.getTime() || 0;
        return aTime - bTime;
      });
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = this.currentMessageId++;
    
    // Ensure nullable fields have correct null values
    const message: Message = {
      id,
      senderId: insertMessage.senderId,
      receiverId: insertMessage.receiverId,
      content: insertMessage.content ?? null,
      mediaUrl: insertMessage.mediaUrl ?? null,
      mediaType: insertMessage.mediaType ?? null,
      transcription: insertMessage.transcription ?? null,
      replyToId: insertMessage.replyToId ?? null,
      timestamp: insertMessage.timestamp ?? null,
      isRead: insertMessage.isRead ?? null,
      metadata: insertMessage.metadata ?? null
    };
    
    this.messages.set(id, message);
    return message;
  }

  async getMessageById(id: number): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async markMessageAsRead(id: number): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (message) {
      const updatedMessage = { ...message, isRead: true };
      this.messages.set(id, updatedMessage);
      return updatedMessage;
    }
    return undefined;
  }
  
  async updateMessageTranscription(id: number, transcription: string): Promise<Message | undefined> {
    const message = this.messages.get(id);
    if (message) {
      const updatedMessage = { ...message, transcription };
      this.messages.set(id, updatedMessage);
      return updatedMessage;
    }
    return undefined;
  }

  // Shared media operations
  async getSharedMedia(userId: number, contactId: number): Promise<SharedMedia[]> {
    // Get all messages between these users
    const messagesBetweenUsers = await this.getMessages(userId, contactId);
    const messageIds = messagesBetweenUsers.map(message => message.id);
    
    // Find shared media for those messages
    return Array.from(this.sharedMedia.values())
      .filter(media => messageIds.includes(media.messageId))
      .sort((a, b) => {
        const aTime = a.timestamp?.getTime() || 0;
        const bTime = b.timestamp?.getTime() || 0;
        return bTime - aTime; // newest first
      });
  }

  async createSharedMedia(insertMedia: InsertSharedMedia): Promise<SharedMedia> {
    const id = this.currentSharedMediaId++;
    
    // Ensure nullable fields have correct null values
    const media: SharedMedia = {
      id,
      mediaUrl: insertMedia.mediaUrl,
      mediaType: insertMedia.mediaType,
      messageId: insertMedia.messageId,
      timestamp: insertMedia.timestamp ?? null
    };
    
    this.sharedMedia.set(id, media);
    return media;
  }
  
  // Tag operations
  async getTags(userId: number): Promise<Tag[]> {
    return Array.from(this.tags.values())
      .filter(tag => tag.userId === userId);
  }
  
  async getTag(id: number): Promise<Tag | undefined> {
    return this.tags.get(id);
  }
  
  async createTag(insertTag: InsertTag): Promise<Tag> {
    const id = this.currentTagId++;
    
    // Ensure nullable fields have correct null values
    const tag: Tag = {
      id,
      name: insertTag.name,
      color: insertTag.color,
      userId: insertTag.userId,
      createdAt: insertTag.createdAt ?? null
    };
    
    this.tags.set(id, tag);
    return tag;
  }
  
  // Contact-Tag operations
  async getContactTags(contactId: number): Promise<Tag[]> {
    // Find all contactTag entries for this contact
    const contactTagEntries = Array.from(this.contactTags.values())
      .filter(ct => ct.contactId === contactId);
    
    // Get the actual tags
    const tags: Tag[] = [];
    for (const ct of contactTagEntries) {
      const tag = await this.getTag(ct.tagId);
      if (tag) {
        tags.push(tag);
      }
    }
    
    return tags;
  }
  
  async addTagToContact(contactId: number, tagId: number): Promise<ContactTag> {
    // Check if this tag is already associated with this contact
    const existing = Array.from(this.contactTags.values())
      .find(ct => ct.contactId === contactId && ct.tagId === tagId);
    
    if (existing) {
      return existing;
    }
    
    // Create new association
    const id = this.currentContactTagId++;
    const contactTag: ContactTag = {
      id,
      contactId,
      tagId,
      createdAt: new Date()
    };
    
    this.contactTags.set(id, contactTag);
    return contactTag;
  }
  
  async removeTagFromContact(contactId: number, tagId: number): Promise<boolean> {
    const contactTag = Array.from(this.contactTags.values())
      .find(ct => ct.contactId === contactId && ct.tagId === tagId);
    
    if (contactTag) {
      this.contactTags.delete(contactTag.id);
      return true;
    }
    
    return false;
  }
  
  // Departamento operations
  async getDepartamentos(page: number = 1, limit: number = 10, search: string = ''): Promise<{data: Departamento[], total: number}> {
    const allDepartamentos = Array.from(this.departamentos.values());
    
    // Filtrar por termo de busca, se fornecido
    const filteredData = search
      ? allDepartamentos.filter(dept => 
          dept.nome.toLowerCase().includes(search.toLowerCase())
        )
      : allDepartamentos;
    
    // Ordenar por nome para uma melhor experiência do usuário
    const sortedData = filteredData.sort((a, b) => a.nome.localeCompare(b.nome));
    
    // Aplicar paginação
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = sortedData.slice(startIndex, endIndex);
    
    return {
      data: paginatedData,
      total: filteredData.length
    };
  }
  
  async getDepartamento(codigo: number): Promise<Departamento | undefined> {
    return this.departamentos.get(codigo);
  }
  
  async createDepartamento(departamento: InsertDepartamento): Promise<Departamento> {
    const codigo = this.currentDepartamentoCodigo++;
    
    const now = new Date();
    const newDepartamento: Departamento = {
      codigo,
      nome: departamento.nome,
      ativo: departamento.ativo ?? true, // Default para true se não fornecido
      createdAt: now,
      updatedAt: now
    };
    
    this.departamentos.set(codigo, newDepartamento);
    return newDepartamento;
  }
  
  async updateDepartamento(codigo: number, departamentoData: Partial<Departamento>): Promise<Departamento | undefined> {
    const existingDepartamento = this.departamentos.get(codigo);
    
    if (!existingDepartamento) {
      return undefined;
    }
    
    const updatedDepartamento = {
      ...existingDepartamento,
      ...departamentoData,
      codigo, // Garantir que o código não seja alterado
      updatedAt: new Date() // Atualizar a data de modificação
    };
    
    this.departamentos.set(codigo, updatedDepartamento);
    return updatedDepartamento;
  }
  
  async deleteDepartamento(codigo: number): Promise<boolean> {
    if (!this.departamentos.has(codigo)) {
      return false;
    }
    
    return this.departamentos.delete(codigo);
  }

  // Initialize with some mock data
  private async initializeMockData() {
    // Create mock users with hashed passwords
    const { hashPassword } = await import('./auth');
    
    const mockUsers: InsertUser[] = [
      {
        username: "john",
        password: await hashPassword("password123"),
        fullName: "John Doe",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
        status: "Available",
        phone: "+1 (555) 123-4567",
        email: "john.doe@example.com",
        company: "ACME Inc.",
        location: "New York, NY",
        source: "web",
        enableAudioTranscription: true,
        clientSettings: { language: "pt-BR", maxAudioLength: 60 },
        metadata: null
      },
      {
        username: "sarah",
        password: await hashPassword("password123"),
        fullName: "Sarah Johnson",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
        status: "Online",
        phone: "+1 (555) 987-6543",
        email: "sarah.johnson@example.com",
        company: "Acme Inc.",
        location: "San Francisco, CA",
        source: "whatsapp",
        enableAudioTranscription: false,
        clientSettings: { language: "en-US" },
        metadata: null
      },
      {
        username: "david",
        password: await hashPassword("password123"),
        fullName: "David Kim",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
        status: "Offline",
        phone: "+1 (555) 456-7890",
        email: "david.kim@example.com",
        company: "Tech Corp",
        location: "Seattle, WA",
        source: "telegram",
        enableAudioTranscription: true,
        clientSettings: { language: "en-US", maxAudioLength: 120 },
        metadata: null
      },
      {
        username: "elena",
        password: await hashPassword("password123"),
        fullName: "Elena Martinez",
        avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
        status: "Online",
        phone: "+1 (555) 321-6549",
        email: "elena.martinez@example.com",
        company: "Design Studio",
        location: "Los Angeles, CA",
        source: "instagram",
        enableAudioTranscription: true,
        clientSettings: { language: "es-ES", maxAudioLength: 90 },
        metadata: null
      },
      {
        username: "michael",
        password: await hashPassword("password123"),
        fullName: "Michael Chen",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
        status: "Offline",
        phone: "+1 (555) 852-9631",
        email: "michael.chen@example.com",
        company: "Global Solutions",
        location: "Chicago, IL",
        source: "facebook",
        enableAudioTranscription: false,
        clientSettings: { language: "en-US" },
        metadata: null
      },
      {
        username: "jessica",
        password: await hashPassword("password123"),
        fullName: "Jessica Taylor",
        avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&auto=format&fit=crop&w=100&q=80",
        status: "Online",
        phone: "+1 (555) 741-2580",
        email: "jessica.taylor@example.com",
        company: "Creative Agency",
        location: "Miami, FL",
        source: "whatsapp",
        enableAudioTranscription: true,
        clientSettings: { language: "en-US", maxAudioLength: 30 },
        metadata: null
      }
    ];

    // Add users to storage
    for (const user of mockUsers) {
      await this.createUser(user);
    }

    // Create contacts for John (user 1)
    // Each contact will have a different type of last message (text, image, audio, video, vcard, location)
    [2, 3, 4, 5, 6].forEach((contactId, index) => {
      this.createContact({
        userId: 1,
        contactId,
        isGroup: false,
        unreadCount: 0,
        lastMessageId: undefined,
        ticketNumber: `AT-${100000 + index}`
      });
    });

    // Create team group
    this.createUser({
      username: "team_project",
      password: "password123",
      fullName: "Team Project",
      avatar: "",
      status: "Group",
      phone: "",
      email: "",
      company: "",
      location: "",
      source: "web",
      enableAudioTranscription: false,
      clientSettings: {},
      metadata: null
    });

    this.createContact({
      userId: 1,
      contactId: 7,
      isGroup: true,
      unreadCount: 0,
      lastMessageId: undefined,
      ticketNumber: `AT-${100005}`
    });

    // Add some messages between John and Sarah
    const now = new Date();
    const messages: InsertMessage[] = [
      {
        senderId: 2,
        receiverId: 1,
        content: "Hey there! Do you have time to meet later today to discuss the project?",
        mediaUrl: undefined,
        mediaType: undefined,
        replyToId: undefined,
        timestamp: new Date(now.getTime() - 20 * 60000), // 20 minutes ago
        isRead: true
      },
      {
        senderId: 1,
        receiverId: 2,
        content: "Hi Sarah! Sure, what time works for you?",
        mediaUrl: undefined,
        mediaType: undefined,
        replyToId: undefined,
        timestamp: new Date(now.getTime() - 18 * 60000), // 18 minutes ago
        isRead: true
      },
      {
        senderId: 2,
        receiverId: 1,
        content: "How about 3 PM at the coffee shop? Here's the location:",
        mediaUrl: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?ixlib=rb-1.2.1&ixid=MnwxMjA3fDB8MHxzZWFyY2h8M3x8Y2FmZXxlbnwwfHwwfHw%3D&auto=format&fit=crop&w=500&q=60",
        mediaType: "image",
        replyToId: undefined,
        timestamp: new Date(now.getTime() - 15 * 60000), // 15 minutes ago
        isRead: true
      },
      {
        senderId: 1,
        receiverId: 2,
        content: "Perfect! I'll see you there at 3 PM.",
        mediaUrl: undefined,
        mediaType: undefined,
        replyToId: 3, // Reply to the previous message
        timestamp: new Date(now.getTime() - 13 * 60000), // 13 minutes ago
        isRead: true
      },
      {
        senderId: 2,
        receiverId: 1,
        content: "",
        mediaUrl: "audio-message-1", // This would be a real URL in a production app
        mediaType: "audio",
        replyToId: undefined,
        timestamp: new Date(now.getTime() - 5 * 60000), // 5 minutes ago
        isRead: false
      }
    ];

    // Add messages
    messages.forEach(async message => {
      const createdMessage = await this.createMessage(message);
      
      // If message has media, add to shared media
      if (message.mediaUrl && message.mediaType === "image") {
        this.createSharedMedia({
          messageId: createdMessage.id,
          mediaUrl: message.mediaUrl,
          mediaType: message.mediaType,
          timestamp: message.timestamp
        });
      }
    });

    // Update last message for contacts
    this.updateContact(1, 2, 5, 1); // 1 unread message for Sarah
    
    // Create some tags for John
    const tags = [
      { name: "Cliente", color: "#4CAF50", userId: 1 }, // Green
      { name: "Fornecedor", color: "#2196F3", userId: 1 }, // Blue
      { name: "VIP", color: "#FFC107", userId: 1 }, // Amber
      { name: "Urgente", color: "#F44336", userId: 1 }, // Red
      { name: "Suporte", color: "#9C27B0", userId: 1 } // Purple
    ];
    
    // Add tags
    const createdTags = tags.map(async tag => {
      return await this.createTag({
        name: tag.name,
        color: tag.color,
        userId: tag.userId,
        createdAt: new Date()
      });
    });
    
    // Wait for all tags to be created
    Promise.all(createdTags).then(tagResults => {
      // Assign tags to contacts
      // Sarah - Cliente, VIP
      this.addTagToContact(1, 1); // Contact ID 1 (Sarah), Tag ID 1 (Cliente)
      this.addTagToContact(1, 3); // Contact ID 1 (Sarah), Tag ID 3 (VIP)
      
      // David - Fornecedor
      this.addTagToContact(2, 2); // Contact ID 2 (David), Tag ID 2 (Fornecedor)
      
      // Elena - Cliente, Urgente
      this.addTagToContact(3, 1); // Contact ID 3 (Elena), Tag ID 1 (Cliente)
      this.addTagToContact(3, 4); // Contact ID 3 (Elena), Tag ID 4 (Urgente)
      
      // Michael - Suporte
      this.addTagToContact(4, 5); // Contact ID 4 (Michael), Tag ID 5 (Suporte)
    });
  }

  private async updateContact(userId: number, contactId: number, messageId: number, unreadCount: number) {
    const contact = await this.getContact(userId, contactId);
    if (contact) {
      const updatedContact = { 
        ...contact, 
        lastMessageId: messageId,
        unreadCount
      };
      this.contacts.set(contact.id, updatedContact);
    }
  }
}

export const storage = new MemStorage();
