import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ conversationId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { conversationId } = await context.params;
  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.user.id } },
    select: { id: true },
  });
  if (!member) return Response.json({ error: "Conversation not found." }, { status: 404 });

  const url = new URL(request.url);
  const cursor = url.searchParams.get("before");
  const before = cursor ? new Date(cursor) : null;
  if (cursor && (!before || Number.isNaN(before.getTime()))) {
    return Response.json({ error: "Invalid message cursor." }, { status: 400 });
  }
  const messages = await prisma.message.findMany({
    where: { conversationId, deletedAt: null, ...(before ? { createdAt: { lt: before } } : {}) },
    include: { sender: { select: { id: true, name: true, image: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return Response.json({ messages: messages.reverse() });
}

export async function POST(request: Request, context: RouteContext) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { conversationId } = await context.params;
  const member = await prisma.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.user.id } },
    select: { id: true },
  });
  if (!member) return Response.json({ error: "Conversation not found." }, { status: 404 });

  let body: { content?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const content = body.content?.trim();
  if (!content || content.length > 4000) return Response.json({ error: "Messages must contain 1–4000 characters." }, { status: 400 });

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: { conversationId, senderId: session.user.id, content },
      include: { sender: { select: { id: true, name: true, image: true } } },
    });
    await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
    return created;
  });
  return Response.json({ message }, { status: 201 });
}
