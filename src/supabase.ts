/// <reference types="vite/client" />
import { createClient } from "@supabase/supabase-js";

const direct = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Di situs yang sudah di-hosting, permintaan lewat alamat situs sendiri (/supabase)
// yang diteruskan Netlify ke Supabase, supaya tidak terhalang DNS jaringan pengguna.
const isLocal = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
export const viaProxy = !isLocal;

export const isConfigured = Boolean(direct && key);
const url = viaProxy ? `${window.location.origin}/supabase` : direct;
export const supabase = createClient(url || "https://placeholder.supabase.co", key || "placeholder");
