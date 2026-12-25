import { createHash, randomBytes } from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ conversationId: string }> };

export async function POST(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { conversationId } = await context.params;
  const membership = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.user.id } },
    include: { conversation: { select: { type: true, title: true } } },
  });
  if (!membership || membership.conversation.type !== "GROUP") return Response.json({ error: "Group not found." }, { status: 404 });
  if (membership.role !== "OWNER" && membership.role !== "ADMIN") return Response.json({ error: "Only group admins can create invitations." }, { status: 403 });

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.groupInvite.create({
    data: { conversationId, tokenHash, createdById: session.user.id, expiresAt, maxUses: 25 },
  });
  const origin = process.env.BETTER_AUTH_URL || new URL(request.url).origin;
  return Response.json({
    invite: { id: (await prisma.groupInvite.findUnique({ where: { tokenHash }, select: { id: true } }))?.id, url: `${origin}/join/${token}`, expiresAt: expiresAt.toISOString(), maxUses: 25 },
  }, { status: 201 });
}

export async function DELETE(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { conversationId } = await context.params;
  const membership = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.user.id } },
  });
  if (!membership || (membership.role !== "OWNER" && membership.role !== "ADMIN")) {
    return Response.json({ error: "Only group admins can revoke invitations." }, { status: 403 });
  }

  let body: { inviteId?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body.inviteId) return Response.json({ error: "Invite ID is required." }, { status: 400 });
  const result = await prisma.groupInvite.updateMany({
    where: { id: body.inviteId, conversationId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (result.count === 0) return Response.json({ error: "Invitation not found or already revoked." }, { status: 404 });
  return Response.json({ revoked: true });
}
