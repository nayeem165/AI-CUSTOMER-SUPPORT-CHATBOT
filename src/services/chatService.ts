
// import { supabase } from "../lib/supabase";

// // Create a new conversation
// export async function createConversation(
//   userId: string,
//   title: string
// ) {
//   const { data, error } = await supabase
//     .from("conversations")
//     .insert({
//       user_id: userId,
//       title,
//     })
//     .select()
//     .single();

//   if (error) throw error;

//   return data;
// }

// // Save a message
// export async function saveMessage(
//   conversationId: string,
//   userId: string,
//   role: "user" | "assistant",
//   content: string
// ) {
//   const { data, error } = await supabase
//     .from("messages")
//     .insert({
//       conversation_id: conversationId,
//       user_id: userId,
//       role,
// content: content,    })
//     .select()
//     .single();

//   if (error) throw error;

//   return data;
// }




// import { supabase } from "../lib/supabase";

// // Create a new conversation
// export async function createConversation(
//   userId: string,
//   title: string
// ) {
//   const { data, error } = await supabase
//     .from("conversations")
//     .insert({
//       user_id: userId,
//       title,
//     })
//     .select()
//     .single();

//   if (error) throw error;

//   return data;
// }

// // Load all conversations belonging to the current user
// export async function getConversations(userId: string) {
//   const { data, error } = await supabase
//     .from("conversations")
//     .select("*")
//     .eq("user_id", userId)
//     .order("updated_at", { ascending: false });

//   if (error) throw error;

//   return data ?? [];
// }

// // Load messages from a selected conversation
// export async function getConversationMessages(
//   conversationId: string,
//   userId: string
// ) {
//   const { data, error } = await supabase
//     .from("messages")
//     .select("*")
//     .eq("conversation_id", conversationId)
//     .eq("user_id", userId)
//     .order("created_at", { ascending: true });

//   if (error) throw error;

//   return data ?? [];
// }

// // Save a message
// export async function saveMessage(
//   conversationId: string,
//   userId: string,
//   role: "user" | "assistant",
//   content: string
// ) {
//   const { data, error } = await supabase
//     .from("messages")
//     .insert({
//       conversation_id: conversationId,
//       user_id: userId,
//       role,
//       content,
//     })
//     .select()
//     .single();

//   if (error) throw error;

//   return data;
// }






import { supabase } from "../lib/supabase";

// Create a new conversation
export async function createConversation(
  userId: string,
  title: string
) {
  const { data, error } = await supabase
    .from("conversations")
    .insert({
      user_id: userId,
      title,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Load all conversations belonging to the current user
export async function getConversations(userId: string) {
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return data ?? [];
}

// Load messages from a selected conversation
export async function getConversationMessages(
  conversationId: string,
  userId: string
) {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data ?? [];
}

// Save a message
export async function saveMessage(
  conversationId: string,
  userId: string,
  role: "user" | "assistant",
  content: string
) {
  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      role,
      content,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Delete a conversation belonging to the current user
export async function deleteConversation(
  conversationId: string,
  userId: string
) {
  const { error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId);

  if (error) throw error;
}

