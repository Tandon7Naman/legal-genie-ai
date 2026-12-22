import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFirm, type FirmRole } from "@/hooks/useFirm";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Building2, Check, Copy, Loader2, LogOut, Plus, RefreshCw, Shield, UserRound, UsersRound, X } from "lucide-react";

interface Member {
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  member_role: FirmRole;
  joined_at: string;
}

interface Invite {
  id: string;
  kind: string;
  invite_role: "member" | "admin";
  expires_at: string;
  revoked_at: string | null;
  max_uses: number | null;
  use_count: number;
  created_at: string;
}

export default function Team() {
  const { user, profile, roles } = useAuth();
  const { firm, myRole, isManager, loading: firmLoading, refresh: refreshFirm } = useFirm();
  const { toast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [firmName, setFirmName] = useState(profile?.firm_name ?? "");
  const [joinCode, setJoinCode] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [newInviteLink, setNewInviteLink] = useState("");
  const [inviteCopied, setInviteCopied] = useState(false);

  const canCreateFirm = roles.includes("law_firm") || roles.includes("organization");
  const activeInvites = useMemo(
    () => invites.filter((invite) => !invite.revoked_at && new Date(invite.expires_at) > new Date() && (invite.max_uses === null || invite.use_count < invite.max_uses)),
    [invites],
  );

  const loadWorkspace = useCallback(async () => {
    if (!firm) {
      setMembers([]);
      setInvites([]);
      return;
    }
    setDataLoading(true);
    const [{ data: roster, error: rosterError }, { data: inviteRows, error: inviteError }] = await Promise.all([
      supabase.rpc("get_my_firm_roster"),
      isManager
        ? supabase.from("firm_invites").select("id, kind, invite_role, expires_at, revoked_at, max_uses, use_count, created_at").eq("firm_id", firm.id).eq("kind", "code").order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (rosterError) toast({ title: "Could not load team", description: rosterError.message, variant: "destructive" });
    if (inviteError) toast({ title: "Could not load invite codes", description: inviteError.message, variant: "destructive" });
    setMembers((roster ?? []) as Member[]);
    setInvites((inviteRows ?? []) as Invite[]);
    setDataLoading(false);
  }, [firm, isManager, toast]);

  useEffect(() => { void loadWorkspace(); }, [loadWorkspace]);

  const createWorkspace = async () => {
    if (!firmName.trim()) return;
    setWorking(true);
    const { error } = await supabase.rpc("create_firm", { _name: firmName.trim() });
    if (error) toast({ title: "Workspace not created", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Workspace created" });
      await refreshFirm();
    }
    setWorking(false);
  };

  const joinWorkspace = async () => {
    const token = joinCode.trim().toUpperCase();
    if (!token) return;
    setWorking(true);
    const { error } = await supabase.rpc("redeem_firm_invite", { _token: token });
    if (error) toast({ title: "Could not join workspace", description: error.message, variant: "destructive" });
    else {
      toast({ title: "You joined the workspace" });
      setJoinCode("");
      await refreshFirm();
    }
    setWorking(false);
  };

  const createInvite = async () => {
    if (!firm) return;
    setWorking(true);
    const { data, error } = await supabase.rpc("create_firm_invite", {
      _kind: "code",
      _email: null,
      _role: inviteRole,
      _max_uses: 10,
    });
    const token = data && typeof data === "object" && "token" in data && typeof data.token === "string" ? data.token : null;
    if (error || !token) {
      toast({ title: "Invite code not created", description: error?.message ?? "Please try again.", variant: "destructive" });
    } else {
      const link = `${window.location.origin}/join-firm?token=${encodeURIComponent(token)}`;
      setNewInviteLink(link);
      setInviteCopied(false);
      toast({ title: "Invite link created", description: "Copy it now; the code itself is only shown once." });
      await loadWorkspace();
    }
    setWorking(false);
  };

  const copyInvite = async () => {
    if (!newInviteLink) return;
    try {
      await navigator.clipboard.writeText(newInviteLink);
      setInviteCopied(true);
      toast({ title: "Invite link copied" });
    } catch {
      toast({ title: "Could not copy link", description: "Select and copy the link manually.", variant: "destructive" });
    }
  };

  const revokeInvite = async (inviteId: string) => {
    const { error } = await supabase.rpc("revoke_firm_invite", { _invite_id: inviteId });
    if (error) toast({ title: "Invite not revoked", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Invite revoked" });
      setInvites((current) => current.map((invite) => invite.id === inviteId ? { ...invite, revoked_at: new Date().toISOString() } : invite));
    }
  };

  const updateMemberRole = async (memberId: string, role: "member" | "admin") => {
    const { error } = await supabase.rpc("set_firm_member_role", { _user_id: memberId, _role: role });
    if (error) toast({ title: "Role not changed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Team role updated" });
      setMembers((current) => current.map((member) => member.user_id === memberId ? { ...member, member_role: role } : member));
    }
  };

  const removeMember = async (member: Member) => {
    if (!user) return;
    const { error } = await supabase.rpc("remove_firm_member", { _user_id: member.user_id });
    if (error) toast({ title: "Member not removed", description: error.message, variant: "destructive" });
    else if (member.user_id === user.id) {
      toast({ title: "You left the workspace" });
      await refreshFirm();
    } else {
      toast({ title: "Member removed" });
      setMembers((current) => current.filter((entry) => entry.user_id !== member.user_id));
    }
  };

  if (firmLoading) {
    return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-secondary" /></div>;
  }

  if (!firm) {
    return (
      <div className="mx-auto max-w-3xl space-y-8 p-6">
        <div>
          <h1 className="font-serif text-2xl font-bold">Team workspace</h1>
          <p className="mt-1 text-sm text-muted-foreground">Create a shared workspace or join one with an invite code.</p>
        </div>
        {canCreateFirm && (
          <section className="space-y-4 border-b border-border/30 pb-8">
            <div className="flex items-center gap-3"><Building2 className="h-5 w-5 text-secondary" /><h2 className="font-semibold">Create a workspace</h2></div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input value={firmName} onChange={(event) => setFirmName(event.target.value)} maxLength={120} placeholder="Firm or organization name" />
              <Button onClick={createWorkspace} disabled={working || firmName.trim().length < 2} className="shrink-0"><Plus className="mr-2 h-4 w-4" />Create workspace</Button>
            </div>
            <p className="text-xs text-muted-foreground">The workspace includes up to 10 people, including its owner.</p>
          </section>
        )}
        <section className="space-y-4">
          <div className="flex items-center gap-3"><UsersRound className="h-5 w-5 text-secondary" /><h2 className="font-semibold">Join with an invite code</h2></div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input value={joinCode} onChange={(event) => setJoinCode(event.target.value.toUpperCase())} maxLength={10} placeholder="Enter invite code" aria-label="Invite code" className="font-mono uppercase" />
            <Button onClick={joinWorkspace} disabled={working || !joinCode.trim()} variant="outline" className="shrink-0">Join workspace</Button>
          </div>
          {!canCreateFirm && <p className="text-xs text-muted-foreground">Only firm and organization accounts can create a workspace. Any signed-in professional can join by code.</p>}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2"><Building2 className="h-5 w-5 text-secondary" /><h1 className="font-serif text-2xl font-bold">{firm.name}</h1></div>
          <p className="mt-1 text-sm text-muted-foreground">Team workspace</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right"><p className="text-xs text-muted-foreground">Seats used</p><p className="font-semibold">{members.length} / {firm.seat_limit}</p></div>
          <Button variant="ghost" size="icon" onClick={() => void loadWorkspace()} aria-label="Refresh team"><RefreshCw className={`h-4 w-4 ${dataLoading ? "animate-spin" : ""}`} /></Button>
        </div>
      </div>

      {isManager && (
        <section className="space-y-4 border-y border-border/30 py-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Label htmlFor="invite-role">New invite role</Label>
              <Select value={inviteRole} onValueChange={(value) => setInviteRole(value as "member" | "admin")}>
                <SelectTrigger id="invite-role" className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Member</SelectItem>
                  {myRole === "owner" && <SelectItem value="admin">Admin</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={createInvite} disabled={working || members.length >= firm.seat_limit}><Plus className="mr-2 h-4 w-4" />Create invite code</Button>
          </div>
          {members.length >= firm.seat_limit && <p className="text-sm text-destructive">All workspace seats are in use.</p>}
          {newInviteLink && (
            <div className="flex flex-col gap-2 border-l-2 border-secondary pl-3 sm:flex-row sm:items-center">
              <Input readOnly value={newInviteLink} aria-label="New invite link" className="font-mono text-xs" />
              <Button variant="outline" onClick={copyInvite} className="shrink-0">{inviteCopied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{inviteCopied ? "Copied" : "Copy link"}</Button>
            </div>
          )}
          {activeInvites.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">Active codes</h2>
              {activeInvites.map((invite) => (
                <div key={invite.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border/20 py-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge variant="outline" className="capitalize">{invite.invite_role}</Badge>
                    <span className="text-muted-foreground">{invite.max_uses === null ? "Unlimited uses" : `${Math.max(0, invite.max_uses - invite.use_count)} uses left`}</span>
                    <span className="text-xs text-muted-foreground">Expires {new Date(invite.expires_at).toLocaleDateString()}</span>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild><Button variant="ghost" size="sm" aria-label="Revoke invite"><X className="mr-1 h-4 w-4" />Revoke</Button></AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader><AlertDialogTitle>Revoke invite?</AlertDialogTitle><AlertDialogDescription>Anyone who has not used this code will no longer be able to join with it.</AlertDialogDescription></AlertDialogHeader>
                      <AlertDialogFooter><AlertDialogCancel>Keep invite</AlertDialogCancel><AlertDialogAction onClick={() => void revokeInvite(invite.id)}>Revoke</AlertDialogAction></AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">People ({members.length})</h2>
        {dataLoading ? <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-secondary" /></div> : (
          <div className="divide-y divide-border/30">
            {members.map((member) => {
              const isSelf = member.user_id === user?.id;
              const canChangeRole = myRole === "owner" && member.member_role !== "owner";
              const canRemove = member.member_role !== "owner" && (isSelf || isManager && (member.member_role !== "admin" || myRole === "owner"));
              return (
                <Card key={member.user_id} className="rounded-md border-0 shadow-none">
                  <CardContent className="flex flex-col gap-3 px-0 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">{member.full_name?.trim().split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || <UserRound className="h-4 w-4" />}</div>
                      <div className="min-w-0"><p className="truncate font-medium">{member.full_name || "Team member"}{isSelf ? " (you)" : ""}</p><p className="text-xs text-muted-foreground">Joined {new Date(member.joined_at).toLocaleDateString()}</p></div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {member.member_role === "owner" ? <Badge variant="secondary"><Shield className="mr-1 h-3 w-3" />Owner</Badge> : canChangeRole ? (
                        <Select value={member.member_role} onValueChange={(value) => void updateMemberRole(member.user_id, value as "member" | "admin")}>
                          <SelectTrigger aria-label={`Role for ${member.full_name || "team member"}`} className="h-8 w-32"><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="member">Member</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent>
                        </Select>
                      ) : <Badge variant="outline" className="capitalize">{member.member_role}</Badge>}
                      {canRemove && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild><Button variant="ghost" size="sm" aria-label={isSelf ? "Leave workspace" : `Remove ${member.full_name || "member"}`}><LogOut className="mr-1 h-4 w-4" />{isSelf ? "Leave" : "Remove"}</Button></AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>{isSelf ? "Leave this workspace?" : "Remove this person?"}</AlertDialogTitle><AlertDialogDescription>{isSelf ? "You will lose access to shared records. Records you shared will stay with the workspace." : "This person will lose access to shared workspace records. Their shared records will remain with the workspace."}</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => void removeMember(member)}>{isSelf ? "Leave workspace" : "Remove member"}</AlertDialogAction></AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-xs text-muted-foreground">Shared cases, clients, and documents are available to current workspace members. Shared invoices are visible only to owners and admins. <Link to="/cases" className="text-secondary underline">Open cases</Link></p>
    </div>
  );
}