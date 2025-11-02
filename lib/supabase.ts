import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import "react-native-url-polyfill/auto";

// --- IMPORTANT: REPLACE WITH YOUR SUPABASE CREDENTIALS ---
// You can find these in your Supabase project settings under "API"
const supabaseUrl = "https://hxclgbrlnpyaedxgrbeg.supabase.co";
const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh4Y2xnYnJsbnB5YWVkeGdyYmVnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNDY5NjIsImV4cCI6MjA1NzYyMjk2Mn0.yvyJRvfGBtgxNrrRgO-PIahUYxAoa51iFmXBTAWaIyo";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
