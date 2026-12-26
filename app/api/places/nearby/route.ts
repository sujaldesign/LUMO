import { NextRequest } from "next/server";

export const runtime = "nodejs";
const allowed = new Set(["cafe","restaurant","shopping_mall","park","tourist_attraction","museum","art_gallery","library","movie_theater","bar","hotel","stadium","amusement_park","zoo","aquarium","bakery","book_store","clothing_store","department_store","night_club","university","church","hindu_temple","mosque","hospital","train_station","airport"]);
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lat = Number(params.get("lat")), lng = Number(params.get("lng"));
  const category = params.get("category") ?? "cafe";
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180 || !allowed.has(category)) return Response.json({ error: "Choose a valid map location and place category." }, { status: 400 });
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return Response.json({ error: "Nearby place discovery is not configured yet." }, { status: 503 });
  const response = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.primaryType,places.types" },
    body: JSON.stringify({ includedTypes: [category], maxResultCount: 20, rankPreference: "POPULARITY", locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius: 2500 } } }), cache: "no-store",
  });
  if (!response.ok) return Response.json({ error: "The place provider could not complete nearby search." }, { status: 502 });
  const data = await response.json();
  const places = (data.places ?? []).filter((p: any) => Number.isFinite(p.location?.latitude) && Number.isFinite(p.location?.longitude)).map((p: any) => ({ placeId: p.id, name: p.displayName?.text ?? "", address: p.formattedAddress ?? "", latitude: p.location.latitude, longitude: p.location.longitude, primaryType: p.primaryType ?? null, types: p.types ?? [] }));
  return Response.json({ places });
}
