"use client";
import { env } from "@niveshghar/env/web";
import { useSyncExternalStore } from "react";

export type MapProvider = "google" | "osm" | "gujarat";

export const GUJARAT_MAP_URL = env.NEXT_PUBLIC_GUJARAT_MAP_URL;

/** Whether a Google map can be shown here at all: a key exists and Google is not switched off. */
export const GOOGLE_AVAILABLE = !!env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY && env.NEXT_PUBLIC_MAP_PROVIDER !== "leaflet";

const KEY = "niveshghar:map-provider";
/** The Gujarat pilot and Google Maps are opt-in. */
const DEFAULT: MapProvider = "osm";
let sessionChoice: MapProvider | undefined;
const listeners = new Set<() => void>();

function read(): MapProvider {
  if (sessionChoice) return sessionChoice;
  try {
    const selected = localStorage.getItem(KEY);
    if (selected === "gujarat" && GUJARAT_MAP_URL) return "gujarat";
    if (selected === "google" && GOOGLE_AVAILABLE) return "google";
    return DEFAULT;
  } catch {
    return DEFAULT;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changing the setting applies here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Shared by the profile and map layer controls, including before login. */
export function useMapProvider(): MapProvider {
  return useSyncExternalStore(subscribe, read, () => DEFAULT);
}

export function setMapProvider(provider: MapProvider) {
  try {
    localStorage.setItem(KEY, provider);
    sessionChoice = undefined;
  } catch {
    sessionChoice = provider;
  }
  for (const l of listeners) l();
}
