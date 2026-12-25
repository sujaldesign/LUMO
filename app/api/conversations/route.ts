import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const conversations = await prisma.conversation.findMany({
    where: { members: { some: { userId: session.user.id } } },
    include: {
      members: {
        include: { user: { select: { id: true, name: true, username: true, image: true } } },
      },
      messages: { orderBy: { createdAt: "desc" }, take: 1, include: { sender: { select: { id: true, name: true } } } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return Response.json({ conversations });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: { type?: string; recipientUserId?: string; name?: string; description?: string; memberIds?: string[] };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }

  if (body.type === "direct") {
    const recipientId = body.recipientUserId?.trim();
    if (!recipientId || recipientId === session.user.id) return Response.json({ error: "Choose another LUMO member." }, { status: 400 });
    const recipient = await prisma.user.findUnique({ where: { id: recipientId }, select: { id: true } });
    if (!recipient) return Response.json({ error: "User not found." }, { status: 404 });

    const directKey = [session.user.id, recipientId].sort().join(":");
    let conversation = await prisma.conversation.findUnique({ where: { directKey } });
    if (!conversation) {
      try {
        conversation = await prisma.conversation.create({
          data: {
            type: "DIRECT",
            directKey,
            createdById: session.user.id,
            members: { create: [{ userId: session.user.id, role: "OWNER" }, { userId: recipientId, role: "MEMBER" }] },
          },
        });
      } catch {
        conversation = await prisma.conversation.findUnique({ where: { directKey } });
      }
    }
    if (!conversation) return Response.json({ error: "Unable to create conversation." }, { status: 500 });
    return Response.json({ conversation }, { status: 201 });
  }

  if (body.type === "group") {
    const name = body.name?.trim();
    const description = body.description?.trim() ?? "";
    if (!name || name.length > 48 || description.length > 180) {
      return Response.json({ error: "Enter a group name (max 48 characters) and a description (max 180 characters)." }, { status: 400 });
    }
    const requestedIds = Array.isArray(body.memberIds) ? [...new Set(body.memberIds)].filter((id) => typeof id === "string" && id !== session.user.id) : [];
    const existingUsers = requestedIds.length ? await prisma.user.findMany({ where: { id: { in: requestedIds } }, select: { id: true } }) : [];
    const memberIds = existingUsers.map((user) => user.id);
    const conversation = await prisma.conversation.create({
      data: {
        type: "GROUP",
        title: name,
        description,
        createdById: session.user.id,
        members: {
          create: [
            { userId: session.user.id, role: "OWNER" },
            ...memberIds.map((userId) => ({ userId, role: "MEMBER" as const })),
          ],
        },
      },
      include: { members: { include: { user: { select: { id: true, name: true, username: true, image: true } } } } },
    });
    return Response.json({ conversation }, { status: 201 });
  }

  return Response.json({ error: "Conversation type must be direct or group." }, { status: 400 });
}
