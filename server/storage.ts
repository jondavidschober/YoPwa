import {
  users,
  friendships,
  yoMessages,
  type User,
  type UpsertUser,
  type Friendship,
  type InsertFriendship,
  type YoMessage,
  type InsertYoMessage,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, count } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  
  // Friendship operations
  getFriends(userId: string): Promise<(Friendship & { friend: User })[]>;
  addFriend(friendship: InsertFriendship): Promise<Friendship>;
  acceptFriendRequest(userId: string, friendId: string): Promise<void>;
  getFriendship(userId: string, friendId: string): Promise<Friendship | undefined>;
  
  // Yo message operations
  sendYo(yo: InsertYoMessage): Promise<YoMessage>;
  getRecentYos(userId: string, limit?: number): Promise<(YoMessage & { sender: User; recipient: User })[]>;
  markYoAsRead(yoId: string): Promise<void>;
  getUnreadYoCount(userId: string): Promise<number>;
  
  // Stats
  getUserStats(userId: string): Promise<{
    yosSent: number;
    yosReceived: number;
    friendsCount: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  // Friendship operations
  async getFriends(userId: string): Promise<(Friendship & { friend: User })[]> {
    const result = await db
      .select({
        id: friendships.id,
        userId: friendships.userId,
        friendId: friendships.friendId,
        status: friendships.status,
        createdAt: friendships.createdAt,
        friend: users,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.friendId, users.id))
      .where(
        and(
          eq(friendships.userId, userId),
          eq(friendships.status, "accepted")
        )
      );
    
    return result;
  }

  async addFriend(friendship: InsertFriendship): Promise<Friendship> {
    const [result] = await db
      .insert(friendships)
      .values(friendship)
      .returning();
    return result;
  }

  async acceptFriendRequest(userId: string, friendId: string): Promise<void> {
    await db
      .update(friendships)
      .set({ status: "accepted" })
      .where(
        and(
          eq(friendships.userId, friendId),
          eq(friendships.friendId, userId)
        )
      );
  }

  async getFriendship(userId: string, friendId: string): Promise<Friendship | undefined> {
    const [friendship] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId, userId), eq(friendships.friendId, friendId)),
          and(eq(friendships.userId, friendId), eq(friendships.friendId, userId))
        )
      );
    return friendship;
  }

  // Yo message operations
  async sendYo(yo: InsertYoMessage): Promise<YoMessage> {
    const [result] = await db
      .insert(yoMessages)
      .values(yo)
      .returning();
    return result;
  }

  async getRecentYos(userId: string, limit: number = 20): Promise<(YoMessage & { sender: User; recipient: User })[]> {
    const result = await db
      .select({
        id: yoMessages.id,
        senderId: yoMessages.senderId,
        recipientId: yoMessages.recipientId,
        isRead: yoMessages.isRead,
        createdAt: yoMessages.createdAt,
        sender: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
        recipient: users,
      })
      .from(yoMessages)
      .innerJoin(users, eq(yoMessages.senderId, users.id))
      .where(
        or(
          eq(yoMessages.senderId, userId),
          eq(yoMessages.recipientId, userId)
        )
      )
      .orderBy(desc(yoMessages.createdAt))
      .limit(limit);

    return result.map(row => ({
      ...row,
      sender: row.sender,
      recipient: row.recipient
    }));
  }

  async markYoAsRead(yoId: string): Promise<void> {
    await db
      .update(yoMessages)
      .set({ isRead: true })
      .where(eq(yoMessages.id, yoId));
  }

  async getUnreadYoCount(userId: string): Promise<number> {
    const result = await db
      .select({ count: count() })
      .from(yoMessages)
      .where(
        and(
          eq(yoMessages.recipientId, userId),
          eq(yoMessages.isRead, false)
        )
      );
    
    return result[0]?.count || 0;
  }

  async getUserStats(userId: string): Promise<{
    yosSent: number;
    yosReceived: number;
    friendsCount: number;
  }> {
    const [yosSentResult] = await db
      .select({ count: count() })
      .from(yoMessages)
      .where(eq(yoMessages.senderId, userId));

    const [yosReceivedResult] = await db
      .select({ count: count() })
      .from(yoMessages)
      .where(eq(yoMessages.recipientId, userId));

    const [friendsResult] = await db
      .select({ count: count() })
      .from(friendships)
      .where(
        and(
          eq(friendships.userId, userId),
          eq(friendships.status, "accepted")
        )
      );

    return {
      yosSent: yosSentResult?.count || 0,
      yosReceived: yosReceivedResult?.count || 0,
      friendsCount: friendsResult?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();
