import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
import { nanoid } from 'nanoid'
import { storage } from '../lib/db'
import type { Profile, Folder, AppSettings } from '../types'

const defaultSettings: AppSettings = {
  theme: 'dark',
  fontSize: 'medium',
  streamEnabled: true,
  sendShortcut: 'enter',
  codeWrap: false
}

interface AppContextType {
  profiles: Profile[]
  activeProfile: Profile | null
  folders: Folder[]
  settings: AppSettings
  setActiveProfile: (profile: Profile | null) => void
  createProfile: (data: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Profile>
  updateProfile: (id: string, data: Partial<Profile>) => Promise<void>
  deleteProfile: (id: string) => Promise<void>
  createFolder: (name: string, color?: string) => Promise<Folder>
  updateFolder: (id: string, data: Partial<Folder>) => Promise<void>
  deleteFolder: (id: string) => Promise<void>
  updateSettings: (data: Partial<AppSettings>) => Promise<void>
}

const AppContext = createContext<AppContextType | null>(null)

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [activeProfile, setActiveProfileState] = useState<Profile | null>(null)
  const [folders, setFolders] = useState<Folder[]>([])
  const [settings, setSettings] = useState<AppSettings>(defaultSettings)

  const profilesRef = useRef(profiles)
  profilesRef.current = profiles
  const foldersRef = useRef(folders)
  foldersRef.current = folders
  const settingsRef = useRef(settings)
  settingsRef.current = settings

  useEffect(() => {
    Promise.all([storage.getProfiles(), storage.getFolders(), storage.getSettings()]).then(([profiles, folders, settings]) => {
      setProfiles(profiles)
      setFolders(folders)
      setSettings(settings || defaultSettings)
      setActiveProfileState(profiles[0] || null)
    })
  }, [])

  const setActiveProfile = useCallback((profile: Profile | null) => {
    setActiveProfileState(profile)
  }, [])

  const createProfile = useCallback(async (data: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = Date.now()
    const profile: Profile = { ...data, id: nanoid(), createdAt: now, updatedAt: now }
    await storage.saveProfile(profile)
    setProfiles(prev => [...prev, profile])
    return profile
  }, [])

  const updateProfile = useCallback(async (id: string, data: Partial<Profile>) => {
    const profile = profilesRef.current.find(p => p.id === id)
    if (!profile) return
    const updated = { ...profile, ...data, updatedAt: Date.now() }
    await storage.saveProfile(updated)
    setProfiles(prev => prev.map(p => p.id === id ? updated : p))
    setActiveProfileState(current => current?.id === id ? updated : current)
  }, [])

  const deleteProfile = useCallback(async (id: string) => {
    await storage.deleteProfile(id)
    setProfiles(prev => prev.filter(p => p.id !== id))
    setActiveProfileState(current => current?.id === id ? null : current)
  }, [])

  const createFolder = useCallback(async (name: string, color = '#6b7280') => {
    const folder: Folder = { id: nanoid(), name, color, order: foldersRef.current.length, createdAt: Date.now() }
    await storage.saveFolder(folder)
    setFolders(prev => [...prev, folder])
    return folder
  }, [])

  const updateFolder = useCallback(async (id: string, data: Partial<Folder>) => {
    const folder = foldersRef.current.find(f => f.id === id)
    if (!folder) return
    const updated = { ...folder, ...data }
    await storage.saveFolder(updated)
    setFolders(prev => prev.map(f => f.id === id ? updated : f))
  }, [])

  const deleteFolder = useCallback(async (id: string) => {
    await storage.deleteFolder(id)
    setFolders(prev => prev.filter(f => f.id !== id))
  }, [])

  const updateSettings = useCallback(async (data: Partial<AppSettings>) => {
    const updated = { ...settingsRef.current, ...data }
    await storage.saveSettings(updated)
    setSettings(updated)
  }, [])

  return (
    <AppContext.Provider value={{
      profiles, activeProfile, folders, settings,
      setActiveProfile, createProfile, updateProfile, deleteProfile,
      createFolder, updateFolder, deleteFolder, updateSettings
    }}>
      {children}
    </AppContext.Provider>
  )
}
