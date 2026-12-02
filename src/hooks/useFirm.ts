import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type FirmRole = "owner" | "admin" | "member";
export interface Firm { id: string; name: string; seat_limit: number; owner_id: string }

/** The signed-in user's firm workspace (null if personal only). */
export function useFirm() {
  const { user } = useAuth();
  const [firm, setFirm] = useState<Firm | null>(null);
  const [myRole, setMyRole] = useState<FirmRole | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) { setFirm(null); setMyRole(null); setLoading(false); return; }
    setLoading(true);
    const { data: m } = await supabase.from("firm_members").select("firm_id, member_role").eq("user_id", user.id).maybeSingle();
    if (m) {
      const { data: f } = await supabase.from("firms").select("id, name, seat_limit, owner_id").eq("id", m.firm_id).maybeSingle();
      setFirm(f as Firm | null);
      setMyRole(m.member_role as FirmRole);
    } else { setFirm(null); setMyRole(null); }
    setLoading(false);
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  return { firm, myRole, isManager: myRole === "owner" || myRole === "admin", loading, refresh };
}

export const PENDING_INVITE_KEY = "pending_firm_invite";
