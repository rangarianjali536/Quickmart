import { createClient } from "@supabase/supabase-js";

const url = "https://tallsvgnzrfhuxhhlqmf.supabase.co";
const key = "sb_publishable_wLodRj8VOZXairBKcuNy2w_f8ut65Rw";

export const supabase = createClient(url, key);