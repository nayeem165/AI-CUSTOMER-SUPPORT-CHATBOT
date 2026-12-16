
import { supabase } from "./supabase";
import type { User } from "@supabase/supabase-js";

export async function getOrCreateAnonymousUser(): Promise<User> {
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) throw sessionError;

  if (sessionData.session?.user) {
    return sessionData.session.user;
  }

  const { data, error } =
    await supabase.auth.signInAnonymously();

  if (error) throw error;

  if (!data.user) {
    throw new Error("Unable to create anonymous user.");
  }

  return data.user;
}
