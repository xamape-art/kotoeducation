import { createClient } from '@/lib/supabase/server'
import { isAdmin } from '@/lib/admin'

// The logged-in admin, or null. For API routes.
export async function getAdminUser() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  return isAdmin(data.user) ? data.user : null
}
