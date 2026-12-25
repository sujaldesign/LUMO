import { createHash } from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ token: string }> };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function GET(request: Request, context: RouteContext) {
  const { token } = await context.params;
  const invite = await prisma.groupInvite.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      conversation: {
        select: {
          id: true, title: true, description: true,
          _count: { select: { members: true } },
        },
      },
    },
  });
  if (!invite || invite.revokedAt || invite.expiresAt <= new Date() || (invite.maxUses !== null && invite.useCount >= invite.maxUses)) {
    return Response.json({ error: "This invitation is invalid or has expired." }, { status: 404 });
  }
  return Response.json({
    invite: {
      groupId: invite.conversation.id,
      name: invite.conversation.title,
      description: invite.conversation.description,
      memberCount: invite.conversation._count.members,
      expiresAt: invite.expiresAt,
    },
  });
}

export async function POST(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Sign in to join this group." }, { status: 401 });
  const { token } = await context.params;
  const tokenHash = hashToken(token);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const invite = await tx.groupInvite.findUnique({ where: { tokenHash } });
      if (!invite || invite.revokedAt || invite.expiresAt <= new Date() || (invite.maxUses !== null && invite.useCount >= invite.maxUses)) {
        throw new Error("INVITE_INVALID");
      }
      const existing = await tx.conversationMember.findUnique({
        where: { conversationId_userId: { conversationId: invite.conversationId, userId: session.user.id } },
      });
      if (!existing) {
        const usage = await tx.groupInvite.updateMany({
          where: {
            id: invite.id,
            revokedAt: null,
            expiresAt: { gt: new Date() },
            ...(invite.maxUses !== null ? { useCount: { lt: invite.maxUses } } : {}),
          },
          data: { useCount: { increment: 1 } },
        });
        if (usage.count !== 1) throw new Error("INVITE_INVALID");
        await tx.conversationMember.create({
          data: { conversationId: invite.conversationId, userId: session.user.id, role: "MEMBER" },
        });
      }
      return tx.conversation.findUnique({ where: { id: invite.conversationId }, select: { id: true, title: true } });
    });
    return Response.json({ joined: true, conversation: result });
  } catch (error) {
    if (error instanceof Error && error.message === "INVITE_INVALID") {
      return Response.json({ error: "This invitation is invalid or has expired." }, { status: 404 });
    }
    console.error("Failed to accept LUMO group invite", error);
    return Response.json({ error: "Unable to join this group right now." }, { status: 500 });
  }
}
