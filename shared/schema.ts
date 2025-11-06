import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
  json,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  rubotUserId: text("rubot_user_id").unique(), // UserIdOut from RuBOT API - will become primary identifier
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name"),
  nickname: text("nickname"),
  avatar: text("avatar"),
  status: text("status"),
  phone: text("phone"),
  countryCode: text("country_code"),
  email: text("email"),
  company: text("company"),
  location: text("location"),
  source: text("source"), // 'whatsapp', 'instagram', 'telegram', 'facebook', 'web'
  enableAudioTranscription: boolean("enable_audio_transcription").default(
    false,
  ), // Novo campo para ativar/desativar transcrição de áudio
  clientSettings: json("client_settings").default({}), // JSON para configurações específicas do cliente
  metadata: text("metadata"), // Campo para armazenar metadados extras como campanhaGuid, chatId, etc.
});

export const insertUserSchema = createInsertSchema(users).pick({
  rubotUserId: true,
  username: true,
  password: true,
  fullName: true,
  nickname: true,
  avatar: true,
  status: true,
  phone: true,
  countryCode: true,
  email: true,
  company: true,
  location: true,
  source: true,
  enableAudioTranscription: true,
  clientSettings: true,
  metadata: true,
});

export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  contactId: integer("contact_id").notNull(),
  isGroup: boolean("is_group").default(false),
  unreadCount: integer("unread_count").default(0),
  lastMessageId: integer("last_message_id"),
  ticketNumber: text("ticket_number"),
});

export const insertContactSchema = createInsertSchema(contacts).pick({
  userId: true,
  contactId: true,
  isGroup: true,
  unreadCount: true,
  lastMessageId: true,
  ticketNumber: true,
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").notNull(),
  receiverId: integer("receiver_id").notNull(),
  content: text("content"),
  mediaUrl: text("media_url"),
  mediaType: text("media_type"),
  transcription: text("transcription"),
  replyToId: integer("reply_to_id"),
  timestamp: timestamp("timestamp").defaultNow(),
  isRead: boolean("is_read").default(false),
  metadata: text("metadata"), // Campo para armazenar metadados extras como campanhaGuid
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  senderId: true,
  receiverId: true,
  content: true,
  mediaUrl: true,
  mediaType: true,
  transcription: true,
  replyToId: true,
  timestamp: true,
  isRead: true,
  metadata: true,
});

export const sharedMedia = pgTable("shared_media", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").notNull(),
  mediaUrl: text("media_url").notNull(),
  mediaType: text("media_type").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const insertSharedMediaSchema = createInsertSchema(sharedMedia).pick({
  messageId: true,
  mediaUrl: true,
  mediaType: true,
  timestamp: true,
});

// Tag entity
export const tags = pgTable("tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull(), // CSS color code like '#FF5733'
  userId: integer("user_id").notNull(), // Who created the tag
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTagSchema = createInsertSchema(tags).pick({
  name: true,
  color: true,
  userId: true,
  createdAt: true,
});

// Junction table for contact-tag many-to-many relationship
export const contactTags = pgTable("contact_tags", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").notNull(),
  tagId: integer("tag_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertContactTagSchema = createInsertSchema(contactTags).pick({
  contactId: true,
  tagId: true,
  createdAt: true,
});

// Definição do tipo para campanha
export type Campanha = {
  EncurtadorURLGUID: string;
  EncurtadorURLCampanha: string;
  EncurtadorURLImagem: string;
  EncurtadorURLImagem_GXI: string;
  EncurtadorURLStatusService: number;
  EncurtadorURLStatusWhats: number;
  EncurtadorURLWhatsOficial: string;
  EncurtadorURLStatusTelegram: number;
  EncurtadorURLStatusFace: number;
  EncurtadorURLStatusChatInterno: number;
};

// Definição do tipo para os dados de autenticação do RuBOT
export type RubotAuth = {
  userGuid: string;
  token: string;
  campanhas: Campanha[];
  campanhaAtual?: Campanha;
  clienteCodigo: string;
};

export type InsertUser = z.infer<typeof insertUserSchema>;
// Extendendo o tipo User para incluir dados da autenticação RuBOT
export type User = typeof users.$inferSelect & { rubotAuth?: RubotAuth };

export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

export type InsertSharedMedia = z.infer<typeof insertSharedMediaSchema>;
export type SharedMedia = typeof sharedMedia.$inferSelect;

export type InsertTag = z.infer<typeof insertTagSchema>;
export type Tag = typeof tags.$inferSelect;

export type InsertContactTag = z.infer<typeof insertContactTagSchema>;
export type ContactTag = typeof contactTags.$inferSelect;

// Departamentos
export const departamentos = pgTable("departamentos", {
  codigo: serial("codigo").primaryKey(),
  nome: text("nome").notNull(),
  ativo: boolean("ativo").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDepartamentoSchema = createInsertSchema(departamentos).pick({
  nome: true,
  ativo: true,
});

export type InsertDepartamento = z.infer<typeof insertDepartamentoSchema>;
export type Departamento = typeof departamentos.$inferSelect;
