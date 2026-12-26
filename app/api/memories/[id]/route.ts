import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const result = await prisma.memory.deleteMany({ where: { id, userId: session.user.id } });
  if (!result.count) return Response.json({ error: "Memory not found." }, { status: 404 });
  return Response.json({ success: true });
}


export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  let body: { isPublic?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (typeof body.isPublic !== "boolean") return Response.json({ error: "Choose whether this memory is public." }, { status: 400 });
  const result = await prisma.memory.updateMany({ where: { id, userId: session.user.id }, data: { isPublic: body.isPublic } });
  if (!result.count) return Response.json({ error: "Memory not found." }, { status: 404 });
  return Response.json({ success: true, isPublic: body.isPublic });
}
