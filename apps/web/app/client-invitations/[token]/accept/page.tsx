"use client";

import { useEffect, useState, type JSX } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth/client";
import { BrandedShell } from "@/components/brand/BrandedShell";
import { useBrandTitle } from "@/hooks/useBrandTitle";
import { parseBrand } from "@/lib/brand";
import { ClientAcceptMessage, ClientAcceptView } from "@/components/parent/ClientAcceptView";
import {
  NOT_AVAILABLE_MESSAGE, ParentApiError, acceptClientInvitation, acceptClientInvitationNewAccount, acceptViewMode,
  fetchClientInvitation, fetchOwnWorkspace, linkExistingView, linkExistingWorkspace, type AcceptForm, type ClientInvitationMeta, type NewAccountForm, type OwnWorkspace,
} from "@/lib/parent-orgs";

const API_URL = process.env["NEXT_PUBLIC_API_URL"] ?? "http://localhost:4000";

export default function AcceptClientInvitationPage(): JSX.Element {
  const { token } = useParams<{ token: string }>();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [meta, setMeta] = useState<ClientInvitationMeta | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The signed-in account's own workspace (null: none). Read with its own bearer, never from the public preview.
  const [workspace, setWorkspace] = useState<OwnWorkspace | null>(null);

  useEffect(() => {
    void fetchClientInvitation(API_URL, token)
      .then(setMeta)
      .catch((err: unknown) => {
        // Unknown, used, revoked and expired links are indistinguishable by design; flag off is a 404 too.
        setMetaError(err instanceof ParentApiError && err.code === "INVALID_TOKEN"
          ? "This invitation link is invalid or has expired."
          : err instanceof ParentApiError && err.status === 404 ? NOT_AVAILABLE_MESSAGE : "Could not load the invitation. Please try again.");
      });
  }, [token]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    void getToken().then((t) => (t ? fetchOwnWorkspace(API_URL, t) : null)).then(setWorkspace).catch(() => setWorkspace(null));
  }, [isLoaded, isSignedIn, getToken]);

  // Signed in with a workspace of their own: explicit confirm, then the server links THEIR workspace.
  async function linkExisting() {
    setBusy(true);
    setError(null);
    try {
      const accessToken = await getToken();
      if (!accessToken) throw new ParentApiError(401, "UNAUTHORIZED", "Please sign in to accept this invitation.");
      await linkExistingWorkspace(API_URL, token, accessToken);
      window.location.assign("/dashboard");
    } catch (err) {
      setError(err instanceof ParentApiError ? err.message : "Network error. Please try again.");
      setBusy(false);
    }
  }

  // Signed in (an account without a workspace yet): bearer call to the existing accept route.
  async function accept(form: AcceptForm) {
    setBusy(true);
    setError(null);
    try {
      const accessToken = await getToken();
      if (!accessToken) throw new ParentApiError(401, "UNAUTHORIZED", "Please sign in to accept this invitation.");
      await acceptClientInvitation(API_URL, token, accessToken, form);
      window.location.assign("/dashboard");
    } catch (err) {
      // Safety net: the profile lookup missed a workspace, so show the link prompt instead of a dead end.
      if (err instanceof ParentApiError && err.code === "ALREADY_MEMBER") {
        setWorkspace((w) => w ?? { role: "admin", hasParent: null });
        setError(null); // the link prompt replaces the form: do not leave the old error under it
        setBusy(false);
        return;
      }
      setError(err instanceof ParentApiError ? err.message : "Network error. Please try again.");
      setBusy(false);
    }
  }

  // New person: the auth proxy creates the account, organization and link, and sets the session cookies
  // (same flow as the team-invite page).
  async function createAccount(form: NewAccountForm) {
    setBusy(true);
    setError(null);
    try {
      const step = await acceptClientInvitationNewAccount(token, form);
      if (step.kind === "done") {
        window.location.assign("/dashboard");
        return;
      }
      if (step.kind === "account_exists") {
        setMeta((m) => (m ? { ...m, accountExists: true } : m));
        setError("You already have an account. Sign in to accept this invitation.");
      } else {
        setError(step.message);
      }
    } catch {
      setError("Network error. Please try again.");
    }
    setBusy(false);
  }

  useBrandTitle(meta ? parseBrand(meta.brand) : null);

  if (metaError) return <ClientAcceptMessage message={metaError} />;
  if (!meta || !isLoaded) return <ClientAcceptMessage message="Loading invitation..." />;

  // The inviter's brand arrives with the preview; anything malformed is the default brand (today's page).
  return (
    <BrandedShell brand={parseBrand(meta.brand)}>
      <ClientAcceptView
        meta={meta}
        mode={acceptViewMode(meta, isSignedIn)}
        busy={busy}
        error={error}
        redirectPath={`/client-invitations/${encodeURIComponent(token)}/accept`}
        onSubmit={(form) => { void accept(form); }}
        onCreateAccount={(form) => { void createAccount(form); }}
        linkExisting={linkExistingView(workspace)}
        onLinkExisting={() => { void linkExisting(); }}
      />
    </BrandedShell>
  );
}
