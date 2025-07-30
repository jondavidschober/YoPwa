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
} from "@shared/schema-sqlite";
import { db } from "./db-sqlite";
import { eq, and, or, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Friendship operations
  addFriend(userId: string, friendEmail: string): Promise<{ success: boolean; message: string; friendship?: Friendship }>;
  getFriends(userId: string): Promise<Array<Friendship & { friend: User }>>;
  acceptFriendship(friendshipId: string): Promise<boolean>;

  // Yo message operations
  sendYo(senderId: string, recipientId: string): Promise<YoMessage>;
  getRecentYos(userId: string, limit?: number): Promise<Array<YoMessage & { sender: User; recipient: User }>>;
  markYoAsRead(yoId: string): Promise<boolean>;
  getUnreadCount(userId: string): Promise<number>;

  // Stats
  getUserStats(userId: string): Promise<{ yosSent: number; yosReceived: number; friendsCount: number }>;
}

export class SQLiteStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      // Try to insert new user
      const [user] = await db
        .insert(users)
        .values({
          ...userData,
          updatedAt: new Date(),
        })
        .returning();
      return user;
    } catch (error) {
      // If user exists, update
      const [user] = await db
        .update(users)
        .set({
          ...userData,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userData.id!))
        .returning();
      return user;
    }
  }

  async addFriend(userId: string, friendEmail: string): Promise<{ success: boolean; message: string; friendship?: Friendship }> {
    // Find friend by email
    const friend = await this.getUserByEmail(friendEmail);
    if (!friend) {
      return { success: false, message: "User not found" };
    }

    if (friend.id === userId) {
      return { success: false, message: "Cannot add yourself as a friend" };
    }

    // Check if friendship already exists
    const existingFriendship = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId, userId), eq(friendships.friendId, friend.id)),
          and(eq(friendships.userId, friend.id), eq(friendships.friendId, userId))
        )
      );

    if (existingFriendship.length > 0) {
      return { success: false, message: "Friendship already exists" };
    }

    // Create bidirectional friendship
    const [friendship1] = await db
      .insert(friendships)
      .values({
        userId: userId,
        friendId: friend.id,
        status: "accepted",
      })
      .returning();

    await db
      .insert(friendships)
      .values({
        userId: friend.id,
        friendId: userId,
        status: "accepted",
      });

    return { success: true, message: "Friend added successfully", friendship: friendship1 };
  }

  async getFriends(userId: string): Promise<Array<Friendship & { friend: User }>> {
    const results = await db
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
      .where(and(eq(friendships.userId, userId), eq(friendships.status, "accepted")));

    return results;
  }

  async acceptFriendship(friendshipId: string): Promise<boolean> {
    const result = await db
      .update(friendships)
      .set({ status: "accepted" })
      .where(eq(friendships.id, friendshipId));

    return result.changes > 0;
  }

  async sendYo(senderId: string, recipientId: string): Promise<YoMessage> {
    const [yo] = await db
      .insert(yoMessages)
      .values({
        senderId,
        recipientId,
        isRead: false,
      })
      .returning();

    return yo;
  }

  async getRecentYos(userId: string, limit: number = 50): Promise<Array<YoMessage & { sender: User; recipient: User }>> {
    const results = await db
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
      .where(or(eq(yoMessages.senderId, userId), eq(yoMessages.recipientId, userId)))
      .orderBy(desc(yoMessages.createdAt))
      .limit(limit);

    // We need to get recipient data separately since we can't join the same table twice easily
    const yosWithFullData = await Promise.all(
      results.map(async (yo) => {
        const [recipient] = await db.select().from(users).where(eq(users.id, yo.recipientId));
        return {
          ...yo,
          recipient,
        };
      })
    );

    return yosWithFullData;
  }

  async markYoAsRead(yoId: string): Promise<boolean> {
    const result = await db
      .update(yoMessages)
      .set({ isRead: true })
      .where(eq(yoMessages.id, yoId));

    return result.changes > 0;
  }

  async getUnreadCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(yoMessages)
      .where(and(eq(yoMessages.recipientId, userId), eq(yoMessages.isRead, false)));

    return result.count;
  }

  async getUserStats(userId: string): Promise<{ yosSent: number; yosReceived: number; friendsCount: number }> {
    const [yosSent] = await db
      .select({ count: sql<number>`count(*)` })
      .from(yoMessages)
      .where(eq(yoMessages.senderId, userId));

    const [yosReceived] = await db
      .select({ count: sql<number>`count(*)` })
      .from(yoMessages)
      .where(eq(yoMessages.recipientId, userId));

    const [friendsCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(friendships)
      .where(and(eq(friendships.userId, userId), eq(friendships.status, "accepted")));

    return {
      yosSent: yosSent.count,
      yosReceived: yosReceived.count,
      friendsCount: friendsCount.count,
    };
  }
}

export const storage = new SQLiteStorage();