import type { createClient } from "@/lib/supabase/server";

export type MyUnit = { lease_id: string; unit_id: string; unit_name: string; address: string; city: string };

// Units the signed-in tenant leases or has leased, with their addresses.
export async function getMyUnits(supabase: Awaited<ReturnType<typeof createClient>>): Promise<MyUnit[]> {
  const { data } = await supabase.rpc("get_my_units");
  return (data as MyUnit[] | null) ?? [];
}
