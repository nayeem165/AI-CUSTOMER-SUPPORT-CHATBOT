import { supabase } from "../lib/supabase";

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  is_active: boolean;
  created_at: string;
}

export async function getFAQs(): Promise<FAQ[]> {
  const { data, error } = await supabase
    .from("faqs")
    .select("*")
    .eq("is_active", true);

  if (error) {
    throw error;
  }

  return data ?? [];
}