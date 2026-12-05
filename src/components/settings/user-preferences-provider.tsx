"use client";

import { createContext, useContext, useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { defaultUserSettings, updatePreferenceSnapshot, USER_SETTINGS_STORAGE_KEY, type UserSettings } from "@/lib/preference-snapshot";

type UserPreferencesValue = { settings: UserSettings; setSettings: Dispatch<SetStateAction<UserSettings>>; ready: boolean };
const UserPreferencesContext = createContext<UserPreferencesValue | null>(null);

export function UserPreferencesProvider({ children }: { children: ReactNode }) {
  const [settings,setSettings]=useState<UserSettings>(defaultUserSettings);
  const [ready,setReady]=useState(false);

  updatePreferenceSnapshot(settings.preferences);

  useEffect(()=>{
    let active=true;
    queueMicrotask(()=>{
      if(!active)return;
      try{
        const raw=localStorage.getItem(USER_SETTINGS_STORAGE_KEY);
        if(raw){const saved=JSON.parse(raw) as Partial<UserSettings>;setSettings({profile:{...defaultUserSettings.profile,...saved.profile},preferences:{...defaultUserSettings.preferences,...saved.preferences},notifications:{...defaultUserSettings.notifications,...saved.notifications}});}
      }catch{localStorage.removeItem(USER_SETTINGS_STORAGE_KEY);}
      setReady(true);
    });
    return ()=>{active=false;};
  },[]);

  useEffect(()=>{if(ready)localStorage.setItem(USER_SETTINGS_STORAGE_KEY,JSON.stringify(settings));},[ready,settings]);
  useEffect(()=>{
    if(!ready)return;
    const media=window.matchMedia("(prefers-color-scheme: light)");
    const apply=()=>{const light=settings.preferences.theme==="Light"||(settings.preferences.theme==="System"&&media.matches);document.documentElement.dataset.theme=light?"light":"dark";};
    apply();
    if(settings.preferences.theme!=="System")return;
    media.addEventListener("change",apply);
    return ()=>media.removeEventListener("change",apply);
  },[ready,settings.preferences.theme]);

  const value=useMemo(()=>({settings,setSettings,ready}),[settings,ready]);
  return <UserPreferencesContext.Provider value={value}>{children}</UserPreferencesContext.Provider>;
}

export function useUserPreferences() {
  const value=useContext(UserPreferencesContext);
  if(!value)throw new Error("useUserPreferences must be used within UserPreferencesProvider");
  return value;
}
