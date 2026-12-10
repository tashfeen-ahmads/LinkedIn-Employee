import { describe, expect, it } from "vitest";
import { UnipileProvider } from "../src/unipile.js";

/*
 * Nothing was ever withdrawn on any account: the call went to
 * `/users/invite/{id}`, which the provider refuses, instead of
 * `/users/invite/sent/{id}`. The refusal was skipped without a word, and the
 * piles of unanswered invitations grew until LinkedIn stopped taking new ones.
 */
describe("withdrawing an invitation", () => {
  it("cancels at /users/invite/sent/{id} for the account, with DELETE", async () => {
    const seen: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen.push({ url, init });
      return new Response(JSON.stringify({ object: "InvitationCanceled" }), { status: 200 });
    }) as typeof fetch;
    const provider = new UnipileProvider({ dsn: "https://api.test", accessToken: "t", fetchImpl });

    const result = await provider.withdrawInvitation({ accountId: "acct", invitationId: "inv 7" });

    expect(result.ok).toBe(true);
    expect(seen[0]!.init.method).toBe("DELETE");
    const url = new URL(seen[0]!.url);
    expect(url.pathname).toBe("/api/v1/users/invite/sent/inv%207");
    expect(url.searchParams.get("account_id")).toBe("acct");
  });

  it("hands back the provider's refusal rather than reporting a withdrawal", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ type: "errors/invalid_invitation_id", title: "Invalid invitation id" }), {
        status: 400,
      })) as typeof fetch;
    const provider = new UnipileProvider({ dsn: "https://api.test", accessToken: "t", fetchImpl });
    const result = await provider.withdrawInvitation({ accountId: "acct", invitationId: "nope" });
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });
});

describe("reading a long pending list (audit 10 Dec 2026)", () => {
  function pagedProvider(total: number) {
    let calls = 0;
    const fetchImpl = (async (url: string) => {
      calls += 1;
      const u = new URL(url);
      const start = Number(u.searchParams.get("cursor") ?? 0);
      const size = Number(u.searchParams.get("limit"));
      const items = Array.from({ length: Math.max(0, Math.min(size, total - start)) }, (_, i) => ({
        invitation_id: `inv-${start + i}`,
      }));
      const next = start + items.length < total ? String(start + items.length) : null;
      return new Response(JSON.stringify({ items, cursor: next }), { status: 200 });
    }) as typeof fetch;
    return { provider: new UnipileProvider({ dsn: "https://api.test", accessToken: "t", fetchImpl }), calls: () => calls };
  }

  it("reads past five hundred when asked, so the oldest invitations are seen", async () => {
    const { provider } = pagedProvider(1_200);
    const { invitations, truncated } = await provider.listPendingInvitations({ accountId: "a", limit: 2_000 });
    expect(invitations).toHaveLength(1_200);
    expect(invitations.at(-1)?.invitationId).toBe("inv-1199");
    expect(truncated).toBe(false);
  });

  it("says the list was cut short when it stopped with more to read", async () => {
    const { provider, calls } = pagedProvider(800);
    const { invitations, truncated } = await provider.listPendingInvitations({ accountId: "a", limit: 500 });
    expect(invitations).toHaveLength(500);
    expect(truncated).toBe(true);
    expect(calls()).toBe(5);
  });

  it("never asks more than two thousand", async () => {
    const { provider, calls } = pagedProvider(5_000);
    const { invitations, truncated } = await provider.listPendingInvitations({ accountId: "a", limit: 99_999 });
    expect(invitations).toHaveLength(2_000);
    expect(truncated).toBe(true);
    expect(calls()).toBe(20);
  });
});
