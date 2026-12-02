import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Loader2, UsersRound } from "lucide-react";
import { PENDING_INVITE_KEY } from "@/hooks/useFirm";

const JoinFirm = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"idle" | "joining" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (loading || !token) return;
    if (!user) { localStorage.setItem(PENDING_INVITE_KEY, token); return; }
    setStatus("joining");
    supabase.rpc("redeem_firm_invite", { _token: token }).then(({ error }) => {
      localStorage.removeItem(PENDING_INVITE_KEY);
      if (error) { setStatus("error"); setError(error.message); }
      else navigate("/team?joined=1", { replace: true });
    });
  }, [user, loading, token, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-md w-full rounded-xl border border-border/30 bg-card p-8 text-center space-y-4">
        <UsersRound className="w-10 h-10 text-secondary mx-auto" />
        <h1 className="font-serif text-2xl font-bold">Join your firm</h1>
        {!token && <p className="text-muted-foreground text-sm">This invite link is incomplete.</p>}
        {token && !loading && !user && (
          <>
            <p className="text-muted-foreground text-sm">Sign in or create an account with the email address this invite was sent to. You'll join the firm automatically.</p>
            <div className="flex gap-2 justify-center">
              <Button asChild className="bg-secondary text-secondary-foreground hover:bg-accent"><Link to="/auth?mode=signin">Sign in</Link></Button>
              <Button asChild variant="outline"><Link to="/auth?mode=signup">Create account</Link></Button>
            </div>
          </>
        )}
        {status === "joining" && <p className="flex items-center justify-center gap-2 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Joining…</p>}
        {status === "error" && (
          <>
            <p className="text-destructive text-sm">{error}</p>
            <Button asChild variant="outline"><Link to="/dashboard">Go to dashboard</Link></Button>
          </>
        )}
      </div>
    </div>
  );
};
export default JoinFirm;
