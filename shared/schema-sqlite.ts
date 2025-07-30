import { sql } from 'drizzle-orm';
import {
  index,
  text,
  integer,
  sqliteTable,
  primaryKey,
} from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Sessions table for SQLite
export const sessions = sqliteTable(
  "sessions",
  {
    sid: text("sid").primaryKey(),
    sess: text("sess", { mode: 'json' }).notNull(),
    expire: integer("expire", { mode: 'timestamp' }).notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table for SQLite
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

// Friendships table for SQLite
export const friendships = sqliteTable("friendships", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  friendId: text("friend_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: text("status", { enum: ['pending', 'accepted', 'declined'] }).notNull().default('pending'),
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

// Yo messages table for SQLite
export const yoMessages = sqliteTable("yo_messages", {
  id: text("id").primaryKey().default(sql`(lower(hex(randomblob(16))))`),
  senderId: text("sender_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  recipientId: text("recipient_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  isRead: integer("is_read", { mode: 'boolean' }).default(false),
  createdAt: integer("created_at", { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  sentFriendships: many(friendships, { relationName: "userFriendships" }),
  receivedFriendships: many(friendships, { relationName: "friendFriendships" }),
  sentYos: many(yoMessages, { relationName: "senderYos" }),
  receivedYos: many(yoMessages, { relationName: "recipientYos" }),
}));

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  user: one(users, {
    fields: [friendships.userId],
    references: [users.id],
    relationName: "userFriendships",
  }),
  friend: one(users, {
    fields: [friendships.friendId],
    references: [users.id],
    relationName: "friendFriendships",
  }),
}));

export const yoMessagesRelations = relations(yoMessages, ({ one }) => ({
  sender: one(users, {
    fields: [yoMessages.senderId],
    references: [users.id],
    relationName: "senderYos",
  }),
  recipient: one(users, {
    fields: [yoMessages.recipientId],
    references: [users.id],
    relationName: "recipientYos",
  }),
}));

// Types
export type User = typeof users.$inferSelect;
export type UpsertUser = typeof users.$inferInsert;
export type Friendship = typeof friendships.$inferSelect;
export type InsertFriendship = typeof friendships.$inferInsert;
export type YoMessage = typeof yoMessages.$inferSelect;
export type InsertYoMessage = typeof yoMessages.$inferInsert;

// Zod schemas
export const insertUserSchema = createInsertSchema(users);
export const insertFriendshipSchema = createInsertSchema(friendships);
export const insertYoMessageSchema = createInsertSchema(yoMessages);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertFriendshipType = z.infer<typeof insertFriendshipSchema>;
export type InsertYoMessageType = z.infer<typeof insertYoMessageSchema>;