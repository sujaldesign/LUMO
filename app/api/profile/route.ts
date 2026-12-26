import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [user, memoryCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, username: true, image: true, bio: true, location: true, createdAt: true },
    }),
    prisma.memory.count({ where: { userId: session.user.id } }),
  ]);
  if (!user) return Response.json({ error: "Profile not found." }, { status: 404 });
  return Response.json({ profile: user, stats: { memories: memoryCount } });
}

export async function PATCH(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  let body: { name?: unknown; username?: unknown; bio?: unknown; location?: unknown; image?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase().replace(/^@/, "") : "";
  const bio = typeof body.bio === "string" ? body.bio.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";

  if (name.length < 2 || name.length > 60) return Response.json({ error: "Name must be between 2 and 60 characters." }, { status: 400 });
  if (username && !/^[a-z0-9_]{3,24}$/.test(username)) return Response.json({ error: "Username must be 3–24 characters using letters, numbers or underscores." }, { status: 400 });
  if (bio.length > 180 || location.length > 80) return Response.json({ error: "Bio or location is too long." }, { status: 400 });
  if (image && (!/^https:\/\//i.test(image) || image.length > 500)) return Response.json({ error: "Profile image must be a valid HTTPS URL." }, { status: 400 });

  try {
    const profile = await prisma.user.update({
      where: { id: session.user.id },
      data: { name, username: username || null, bio: bio || null, location: location || null, image: image || null },
      select: { id: true, name: true, email: true, username: true, image: true, bio: true, location: true, createdAt: true },
    });
    return Response.json({ profile });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return Response.json({ error: "That username is already taken." }, { status: 409 });
    }
    console.error("LUMO profile update failed", error);
    return Response.json({ error: "Unable to update your profile right now." }, { status: 500 });
  }
}
