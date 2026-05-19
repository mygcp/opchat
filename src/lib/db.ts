import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Profile, Chat, Folder, AppSettings } from '../types'

interface ChatDB extends DBSchema {
  profiles: {
    key: string
    value: Profile
  }
  chats: {
    key: string
    value: Chat
    indexes: { 'by-profile': string; 'by-folder': string | null; 'by-updated': number }
  }
  folders: {
    key: string
    value: Folder
  }
  settings: {
    key: string
    value: AppSettings
  }
}

const DB_NAME = 'nexus-ai-db'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<ChatDB>> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<ChatDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('profiles', { keyPath: 'id' })
        const chatStore = db.createObjectStore('chats', { keyPath: 'id' })
        chatStore.createIndex('by-profile', 'profileId')
        chatStore.createIndex('by-folder', 'folderId')
        chatStore.createIndex('by-updated', 'updatedAt')
        db.createObjectStore('folders', { keyPath: 'id' })
        db.createObjectStore('settings', { keyPath: 'id' })
      }
    })
  }
  return dbPromise
}

export const storage = {
  async getProfiles(): Promise<Profile[]> {
    const db = await getDB()
    return db.getAll('profiles')
  },
  async getProfile(id: string): Promise<Profile | undefined> {
    const db = await getDB()
    return db.get('profiles', id)
  },
  async saveProfile(profile: Profile): Promise<void> {
    const db = await getDB()
    await db.put('profiles', profile)
  },
  async deleteProfile(id: string): Promise<void> {
    const db = await getDB()
    const tx = db.transaction(['profiles', 'chats'], 'readwrite')
    await tx.objectStore('profiles').delete(id)
    const chats = await tx.objectStore('chats').index('by-profile').getAll(id)
    for (const chat of chats) {
      await tx.objectStore('chats').delete(chat.id)
    }
    await tx.done
  },
  async getChats(profileId?: string): Promise<Chat[]> {
    const db = await getDB()
    if (profileId) return db.getAllFromIndex('chats', 'by-profile', profileId)
    return db.getAll('chats')
  },
  async getChat(id: string): Promise<Chat | undefined> {
    const db = await getDB()
    return db.get('chats', id)
  },
  async saveChat(chat: Chat): Promise<void> {
    const db = await getDB()
    await db.put('chats', chat)
  },
  async deleteChat(id: string): Promise<void> {
    const db = await getDB()
    await db.delete('chats', id)
  },
  async deleteChats(ids: string[]): Promise<void> {
    const db = await getDB()
    const tx = db.transaction('chats', 'readwrite')
    for (const id of ids) {
      await tx.objectStore('chats').delete(id)
    }
    await tx.done
  },
  async getFolders(): Promise<Folder[]> {
    const db = await getDB()
    return db.getAll('folders')
  },
  async saveFolder(folder: Folder): Promise<void> {
    const db = await getDB()
    await db.put('folders', folder)
  },
  async deleteFolder(id: string): Promise<void> {
    const db = await getDB()
    const tx = db.transaction(['folders', 'chats'], 'readwrite')
    await tx.objectStore('folders').delete(id)
    const chats = await tx.objectStore('chats').index('by-folder').getAll(id)
    for (const chat of chats) {
      await tx.objectStore('chats').put({ ...chat, folderId: null })
    }
    await tx.done
  },
  async getSettings(): Promise<AppSettings | undefined> {
    const db = await getDB()
    return db.get('settings', 'app')
  },
  async saveSettings(settings: AppSettings): Promise<void> {
    const db = await getDB()
    await db.put('settings', { ...settings, id: 'app' })
  }
}
